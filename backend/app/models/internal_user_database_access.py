"""Many-to-many mapping: which databases (database_master) an internal user can query.

Mirrors app/models/dataset_access.py::InternalUserDatasetAccess exactly, but
for SQL-mode database connections instead of RAG datasets. A user can be
granted access to N databases; one of them is flagged is_default so the
SQL-mode dropdown (and any request that doesn't explicitly pick one) has a
sane fallback.
"""
from datetime import datetime, timezone
import uuid

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.db.base import Base


class InternalUserDatabaseAccess(Base):
    """Admin-managed per-user database permission mapping for internal users."""

    __tablename__ = "internal_user_database_access"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("internal_users.id", ondelete="CASCADE"), nullable=False, index=True)
    database_master_id = Column(UUID(as_uuid=True), ForeignKey("database_master.id", ondelete="CASCADE"), nullable=False, index=True)

    # Exactly one row per user should have is_default=True — enforced in
    # DatabaseService.set_user_default_database(), not at the DB layer.
    is_default = Column(Boolean, default=False, nullable=False)

    created_by = Column(UUID(as_uuid=True), ForeignKey("internal_users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc),
                        onupdate=lambda: datetime.now(timezone.utc), nullable=False)

    database_master = relationship("DatabaseMaster")

    __table_args__ = (
        UniqueConstraint("user_id", "database_master_id", name="uq_internal_user_database_access"),
    )

    def __repr__(self):
        return f"<InternalUserDatabaseAccess(user_id={self.user_id}, database_master_id={self.database_master_id}, is_default={self.is_default})>"

    def to_dict(self):
        return {
            "id": str(self.id),
            "user_id": str(self.user_id),
            "database_master_id": str(self.database_master_id),
            "is_default": self.is_default,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
