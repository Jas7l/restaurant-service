import dataclasses as dc
import typing
from datetime import datetime

import sqlalchemy as sa
from base_module.models import BaseOrmMappedModel

SCHEMA_NAME = 'restaurant'

@dc.dataclass
class Table(BaseOrmMappedModel):
    """SQL модель стола в зале"""

    __tablename__ = 'tables'
    __table_args__ = {'schema': SCHEMA_NAME}

    id: int = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.Integer, autoincrement=True, primary_key=True
        )},
    )
    table_number: int = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.Integer, nullable=False, unique=True
        )},
    )
    seats: int = dc.field(
        default=2,
        metadata={'sa': sa.Column(
            sa.Integer, nullable=False, server_default='2'
        )},
    )
    status: str = dc.field(
        default='free',
        metadata={'sa': sa.Column(
            sa.Enum('free', 'occupied', name='table_status'),
            nullable=False,
            server_default='free'
        )},
    )
    is_active: bool = dc.field(
        default=True,
        metadata={'sa': sa.Column(
            sa.Boolean, nullable=False, server_default='true'
        )},
    )


BaseOrmMappedModel.REGISTRY.mapped(Table)
