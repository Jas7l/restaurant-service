import dataclasses as dc
import typing
from datetime import datetime

import sqlalchemy as sa
from base_module.models import BaseOrmMappedModel

SCHEMA_NAME = 'restaurant'

@dc.dataclass
class Employee(BaseOrmMappedModel):
    """SQL модель сотрудника"""

    __tablename__ = 'employees'
    __table_args__ = {'schema': SCHEMA_NAME}

    id: int = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.Integer, autoincrement=True, primary_key=True
        )},
    )
    name: str = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.String(100), nullable=False
        )},
    )
    role: str = dc.field(
        default='waiter',
        metadata={'sa': sa.Column(
            sa.Enum('waiter', 'chef', 'admin', name='employee_role'),
            nullable=False,
            server_default='waiter'
        )},
    )
    phone: typing.Optional[str] = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.String(20), nullable=True
        )},
    )
    created_at: datetime = dc.field(
        default_factory=datetime.utcnow,
        metadata={'sa': sa.Column(
            sa.DateTime(),
        )},
    )


BaseOrmMappedModel.REGISTRY.mapped(Employee)

