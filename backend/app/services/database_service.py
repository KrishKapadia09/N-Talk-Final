"""Service for managing database_master and internal_db_config operations."""
import logging
from typing import Optional, List
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import desc, select
from sqlalchemy.orm import selectinload

from app.models.database_master import DatabaseMaster
from app.models.internal_db_config import InternalDBConfig
from app.models.internal_user_database_access import InternalUserDatabaseAccess
from app.utils.errors import ResourceNotFoundError, ValidationError, DatabaseError, ConflictError
from app.utils.security import validate_database_url, normalize_database_url
from app.utils.schema_introspection import get_live_schema, invalidate_cache, SchemaIntrospectionError

logger = logging.getLogger(__name__)


class DatabaseService:
    """Service for database management operations."""

    def __init__(self, db: AsyncSession):
        self.db = db

    # ===================== DatabaseMaster CRUD =====================

    async def get_all_databases(self, active_only: bool = True, db_type: Optional[str] = None) -> List[DatabaseMaster]:
        query = select(DatabaseMaster).options(selectinload(DatabaseMaster.internal_config))
        if active_only:
            query = query.where(DatabaseMaster.is_active == True)
        if db_type:
            query = query.where(DatabaseMaster.db_type == db_type)
        query = query.order_by(desc(DatabaseMaster.created_at))

        result = await self.db.execute(query)
        return result.scalars().all()

    async def get_database_by_id(self, database_id: str) -> Optional[DatabaseMaster]:
        try:
            query = select(DatabaseMaster).options(
                selectinload(DatabaseMaster.internal_config)
            ).where(
                DatabaseMaster.id == UUID(database_id)
            )
            result = await self.db.execute(query)
            return result.scalar_one_or_none()
        except Exception as e:
            logger.error(f"Error fetching database by ID: {str(e)}")
            return None

    async def create_database(
        self,
        db_name: str,
        database_url: str,
        db_type: str,
        is_active: bool = True,
        # Internal DB config fields (only for internal_db)
        database_name: Optional[str] = None,
        database_type: Optional[str] = None,
        version: Optional[str] = None,
        description: Optional[str] = None,
        database_schema: Optional[str] = None,
        allowed_tables: Optional[str] = None,
        allowed_columns: Optional[str] = None,
        prohibited_items: Optional[str] = None,
    ) -> DatabaseMaster:
        if db_type not in ('client_db', 'internal_db'):
            raise ValidationError("db_type must be 'client_db' or 'internal_db'")

        # Auto-encode a raw password's special characters (@, :, /, %, # etc)
        # before it ever gets parsed downstream — without this, a password
        # with an unescaped '@' breaks host parsing (getaddrinfo failures).
        database_url = normalize_database_url(database_url)

        try:
            validate_database_url(database_url)
        except ValueError as e:
            raise ValidationError(str(e))

        db_master = DatabaseMaster(
            db_name=db_name,
            database_url=database_url,
            db_type=db_type,
            is_active=is_active,
        )
        self.db.add(db_master)
        await self.db.flush()  # Get the ID

        # Create internal_db_config if internal_db
        if db_type == 'internal_db':
            if not all([database_name, database_type, version, database_schema, allowed_tables]):
                await self.db.rollback()
                raise ValidationError(
                    "database_name, database_type, version, database_schema, and allowed_tables are required for internal_db"
                )

            config = InternalDBConfig(
                database_master_id=db_master.id,
                database_name=database_name,
                database_type=database_type,
                version=version,
                description=description,
                database_schema=database_schema,
                allowed_tables=allowed_tables,
                allowed_columns=allowed_columns,
                prohibited_items=prohibited_items,
            )
            self.db.add(config)

        await self.db.commit()
        # Re-fetch with eager loading to include internal_config
        return await self.get_database_by_id(str(db_master.id))

    async def update_database(
        self,
        database_id: str,
        expected_config_updated_at: Optional[str] = None,
        **kwargs
    ) -> DatabaseMaster:
        """
        expected_config_updated_at: optimistic-concurrency check for the
        internal_db_config fields (allowed_tables, allowed_columns, etc).
        Pass the `updated_at` the caller's edit form was loaded with; if it
        no longer matches what's actually in the DB, someone else changed
        this database's config in the meantime (e.g. two admins editing
        the same database at once) and we refuse to blindly overwrite
        their change with this caller's now-stale form data. Omit this
        (leave None) to skip the check, e.g. for internal/system callers
        that intentionally always want last-write-wins.
        """
        db_master = await self.get_database_by_id(database_id)
        if not db_master:
            raise ResourceNotFoundError("Database", database_id)

        # Separate internal_config fields from master fields
        config_fields = {'database_name', 'database_type', 'version', 'description',
                         'database_schema', 'allowed_tables', 'allowed_columns',
                         'prohibited_items'}
        master_updates = {k: v for k, v in kwargs.items() if k not in config_fields}
        config_updates = {k: v for k, v in kwargs.items() if k in config_fields}

        # Update master fields
        for key, value in master_updates.items():
            if key == "database_url" and value:
                value = normalize_database_url(value)
                try:
                    validate_database_url(value)
                except ValueError as e:
                    raise ValidationError(str(e))
            if hasattr(db_master, key):
                setattr(db_master, key, value)

        # Update internal_db_config if applicable
        if config_updates and db_master.db_type == 'internal_db':
            query = select(InternalDBConfig).where(
                InternalDBConfig.database_master_id == db_master.id
            )
            result = await self.db.execute(query)
            config = result.scalar_one_or_none()

            if config:
                if expected_config_updated_at:
                    actual = config.updated_at.isoformat() if config.updated_at else None
                    if actual != expected_config_updated_at:
                        raise ConflictError(
                            "This database's settings (allowed tables/columns/schema) were "
                            "changed by someone else since you opened this form. Reload the "
                            "database list and re-apply your changes."
                        )
                for key, value in config_updates.items():
                    if hasattr(config, key):
                        setattr(config, key, value)
            else:
                # Create config if it doesn't exist yet
                if all(k in config_updates for k in ['database_name', 'database_type', 'version',
                                                      'database_schema', 'allowed_tables']):
                    config = InternalDBConfig(
                        database_master_id=db_master.id,
                        **config_updates,
                    )
                    self.db.add(config)

        await self.db.commit()
        invalidate_cache()
        # Re-fetch with eager loading to include internal_config
        logger.info(f"Database updated: {db_master.db_name}")
        return await self.get_database_by_id(database_id)

    async def delete_database(self, database_id: str) -> bool:
        db_master = await self.get_database_by_id(database_id)
        if not db_master:
            raise ResourceNotFoundError("Database", database_id)
        db_master.is_active = False
        await self.db.commit()
        logger.info(f"Database deactivated: {db_master.db_name}")
        return True

    # ===================== InternalDBConfig queries =====================

    async def get_internal_config_by_master_id(self, database_master_id: str) -> Optional[InternalDBConfig]:
        try:
            query = select(InternalDBConfig).where(
                InternalDBConfig.database_master_id == UUID(database_master_id)
            )
            result = await self.db.execute(query)
            return result.scalar_one_or_none()
        except Exception as e:
            logger.error(f"Error fetching internal config: {str(e)}")
            return None

    # ===================== Multi-database access per user =====================
    #
    # One internal user can now be granted access to several database_master
    # rows (e.g. "Sales DB", "Support DB"). InternalUserDatabaseAccess is the
    # junction table; internal_users.database_master_id keeps working as a
    # legacy/default pointer for backward compat but is no longer the source
    # of truth for "can this user use this DB" — get_databases_for_user() is.

    async def get_databases_for_user(self, user_id: str) -> List[DatabaseMaster]:
        """All active databases this internal user is allowed to query, default first."""
        query = (
            select(DatabaseMaster, InternalUserDatabaseAccess.is_default)
            .join(InternalUserDatabaseAccess, InternalUserDatabaseAccess.database_master_id == DatabaseMaster.id)
            .where(
                InternalUserDatabaseAccess.user_id == UUID(user_id),
                DatabaseMaster.is_active == True,
            )
            .order_by(desc(InternalUserDatabaseAccess.is_default), DatabaseMaster.db_name)
        )
        result = await self.db.execute(query)
        rows = result.all()
        return [db_master for db_master, _ in rows]

    async def get_default_database_for_user(self, user_id: str) -> Optional[DatabaseMaster]:
        """The user's is_default=True database, or their first assigned one if none is flagged."""
        databases = await self.get_databases_for_user(user_id)
        return databases[0] if databases else None

    async def user_has_database_access(self, user_id: str, database_master_id: str) -> bool:
        query = select(InternalUserDatabaseAccess).where(
            InternalUserDatabaseAccess.user_id == UUID(user_id),
            InternalUserDatabaseAccess.database_master_id == UUID(database_master_id),
        )
        result = await self.db.execute(query)
        return result.scalar_one_or_none() is not None

    async def grant_database_access(
        self,
        user_id: str,
        database_master_id: str,
        is_default: bool = False,
        granted_by: Optional[str] = None,
    ) -> InternalUserDatabaseAccess:
        """Grant (or update) one user's access to one database. Mirrors dataset-access grant pattern."""
        user_uuid = UUID(user_id)
        db_uuid = UUID(database_master_id)

        query = select(InternalUserDatabaseAccess).where(
            InternalUserDatabaseAccess.user_id == user_uuid,
            InternalUserDatabaseAccess.database_master_id == db_uuid,
        )
        result = await self.db.execute(query)
        access = result.scalar_one_or_none()

        if is_default:
            # only one default per user — clear any existing default first
            await self._clear_default_for_user(user_uuid)

        if access is None:
            access = InternalUserDatabaseAccess(
                user_id=user_uuid,
                database_master_id=db_uuid,
                is_default=is_default,
                created_by=UUID(granted_by) if granted_by else None,
            )
            self.db.add(access)
        else:
            access.is_default = is_default

        await self.db.commit()
        await self.db.refresh(access)
        return access

    async def revoke_database_access(self, user_id: str, database_master_id: str) -> bool:
        query = select(InternalUserDatabaseAccess).where(
            InternalUserDatabaseAccess.user_id == UUID(user_id),
            InternalUserDatabaseAccess.database_master_id == UUID(database_master_id),
        )
        result = await self.db.execute(query)
        access = result.scalar_one_or_none()
        if not access:
            raise ResourceNotFoundError("Database access mapping", database_master_id)

        was_default = access.is_default
        await self.db.delete(access)
        await self.db.flush()

        if was_default:
            # promote another assigned database to default so the user
            # isn't left with access but no default to fall back to
            remaining = await self.db.execute(
                select(InternalUserDatabaseAccess).where(InternalUserDatabaseAccess.user_id == UUID(user_id))
            )
            first_remaining = remaining.scalars().first()
            if first_remaining:
                first_remaining.is_default = True

        await self.db.commit()
        return True

    async def set_user_default_database(self, user_id: str, database_master_id: str) -> InternalUserDatabaseAccess:
        """Flip which of the user's already-granted databases is the default one."""
        if not await self.user_has_database_access(user_id, database_master_id):
            raise ValidationError("User does not have access to this database — grant access first.")

        await self._clear_default_for_user(UUID(user_id))

        query = select(InternalUserDatabaseAccess).where(
            InternalUserDatabaseAccess.user_id == UUID(user_id),
            InternalUserDatabaseAccess.database_master_id == UUID(database_master_id),
        )
        result = await self.db.execute(query)
        access = result.scalar_one()
        access.is_default = True
        await self.db.commit()
        await self.db.refresh(access)
        return access

    async def _clear_default_for_user(self, user_uuid: UUID) -> None:
        result = await self.db.execute(
            select(InternalUserDatabaseAccess).where(
                InternalUserDatabaseAccess.user_id == user_uuid,
                InternalUserDatabaseAccess.is_default == True,
            )
        )
        for row in result.scalars().all():
            row.is_default = False
        await self.db.flush()

    # ===================== Live schema sync =====================

    async def refresh_schema_from_source(self, database_id: str) -> InternalDBConfig:
        """
        Connect to the real database behind this database_master entry and
        overwrite the stored `database_schema` text with what's actually
        there — table/column shapes only.

        Does NOT touch `allowed_tables`. That field is a permission
        boundary the admin sets deliberately; syncing schema used to also
        overwrite it with "every table currently in the database," which
        silently erased whatever restriction was configured every time
        someone clicked "Sync Schema." Schema sync and table permissions
        are two different concerns now — sync updates what the model knows
        the database looks like, admins update allowed_tables separately
        and explicitly if it needs to change.

        This does NOT need to run before every query — SQLService already
        introspects live at query time and only falls back to this stored
        copy if the live database is unreachable. This method exists so
        admins have a "Sync Schema" action that makes the stored text
        (visible in the UI, used as the offline fallback) match reality.
        """
        db_master = await self.get_database_by_id(database_id)
        if not db_master:
            raise ResourceNotFoundError("Database", database_id)
        if db_master.db_type != "internal_db":
            raise ValidationError("Schema sync is only available for internal_db entries")

        config = await self.get_internal_config_by_master_id(str(db_master.id))
        if not config:
            raise ResourceNotFoundError("InternalDBConfig", database_id)

        try:
            schema_text, table_names = await get_live_schema(
                db_master.database_url,
                allowed_tables=None,  # full introspection so admins can see everything real when editing allowed_tables by hand
                force_refresh=True,
            )
        except SchemaIntrospectionError as exc:
            raise DatabaseError(f"Could not connect to database to read its schema: {exc}")

        config.database_schema = schema_text
        # allowed_tables intentionally left untouched — see docstring.
        await self.db.commit()
        invalidate_cache()  # next query-time introspection re-reads fresh too

        logger.info(
            f"Refreshed live schema for database {db_master.db_name}: {len(table_names)} tables"
        )
        return await self.get_internal_config_by_master_id(str(db_master.id))
