import dataclasses as dc
import typing
from datetime import datetime

import sqlalchemy as sa
from base_module.models import BaseOrmMappedModel

SCHEMA_NAME = 'restaurant'

@dc.dataclass
class Dish(BaseOrmMappedModel):
    """SQL модель блюда в меню"""

    __tablename__ = 'dishes'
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
    category: typing.Optional[str] = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.String(50), nullable=True
        )},
    )
    price: float = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.Numeric(10, 2), nullable=False
        )},
    )
    is_available: bool = dc.field(
        default=True,
        metadata={'sa': sa.Column(
            sa.Boolean, nullable=False, server_default='true'
        )},
    )
    description: typing.Optional[str] = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.Text, nullable=True
        )},
    )
    created_at: datetime = dc.field(
        default_factory=datetime.utcnow,
        metadata={'sa': sa.Column(
            sa.DateTime(),
        )},
    )


BaseOrmMappedModel.REGISTRY.mapped(Dish)

