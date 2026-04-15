import dataclasses as dc
import typing
from datetime import datetime

import sqlalchemy as sa
from base_module.models import BaseOrmMappedModel

SCHEMA_NAME = 'restaurant'

@dc.dataclass
class Product(BaseOrmMappedModel):
    """SQL модель продукта/ингредиента"""

    __tablename__ = 'products'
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
    unit: str = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.String(20), nullable=False
        )},
    )
    quantity: typing.Optional[float] = dc.field(
        default=0,
        metadata={'sa': sa.Column(
            sa.Numeric(10, 2), nullable=False, server_default='0'
        )},
    )
    min_stock: typing.Optional[float] = dc.field(
        default=0,
        metadata={'sa': sa.Column(
            sa.Numeric(10, 2), nullable=False, server_default='0'
        )},
    )
    price: float = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.Numeric(10, 2), nullable=False
        )},
    )
    created_at: datetime = dc.field(
        default_factory=datetime.utcnow,
        metadata={'sa': sa.Column(
            sa.DateTime(),
        )},
    )


BaseOrmMappedModel.REGISTRY.mapped(Product)

