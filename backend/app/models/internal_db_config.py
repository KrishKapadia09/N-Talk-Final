# PASTE OVER: backend\app\models\internal_db_config.py
"""Configuration for internal databases used by internal users."""
import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, String, Text, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.db.base import Base


class InternalDBConfig(Base):
    """Configuration for internal databases used by internal users."""
    __tablename__ = "internal_db_config"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)

    # Foreign key to database_master
    database_master_id = Column(UUID(as_uuid=True), ForeignKey("database_master.id", ondelete="CASCADE"),
                                nullable=False, index=True)

    # Database Configuration (used for dynamic prompt generation)
    database_name = Column(String(255), nullable=False)
    database_type = Column(String(50), nullable=False)  # PostgreSQL, MySQL, Oracle, MSSQL, SQLite
    version = Column(String(20), nullable=False)
    description = Column(Text, nullable=True)
    database_schema = Column(Text, nullable=False)  # JSON or formatted schema
    allowed_tables = Column(Text, nullable=False)    # JSON array of allowed table names
    allowed_columns = Column(Text, nullable=True)    # JSON: {"table": ["col1","col2"]}
    prohibited_items = Column(Text, nullable=True)   # JSON array of forbidden things

    # Metadata
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc),
                        onupdate=lambda: datetime.now(timezone.utc), nullable=False)

    # Relationships
    database_master = relationship("DatabaseMaster", back_populates="internal_config")

    def __repr__(self):
        return f"<InternalDBConfig(id={self.id}, database_name={self.database_name}, database_type={self.database_type})>"

    def to_dict(self):
        return {
            "id": str(self.id),
            "database_master_id": str(self.database_master_id),
            "database_name": self.database_name,
            "database_type": self.database_type,
            "version": self.version,
            "description": self.description,
            "database_schema": self.database_schema,
            "allowed_tables": self.allowed_tables,
            "allowed_columns": self.allowed_columns,
            "prohibited_items": self.prohibited_items,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }