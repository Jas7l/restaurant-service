import dataclasses as dc
import typing
from datetime import datetime

import sqlalchemy as sa
from base_module.models import BaseOrmMappedModel

SCHEMA_NAME = 'restaurant'

@dc.dataclass
class OrderItem(BaseOrmMappedModel):
    """SQL модель позиции заказа"""

    __tablename__ = 'order_items'
    __table_args__ = {'schema': SCHEMA_NAME}

    id: int = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.Integer, autoincrement=True, primary_key=True
        )},
    )
    order_id: int = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.Integer,
            sa.ForeignKey(
                'restaurant.orders.id',
                ondelete='CASCADE',
                use_alter=True,
                name='fk_orderitem_order_id',
            ),
            nullable=False,
        )}
    )
    dish_id: int = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.Integer,
            sa.ForeignKey(
                'restaurant.dishes.id',
                ondelete='RESTRICT',
                use_alter=True,
                name='fk_orderitem_dish_id',
            ),
            nullable=False,
        )}
    )
    quantity: int = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.Integer, nullable=False
        )},
    )
    price_at_order: float = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.Numeric(10, 2), nullable=False
        )},
    )


BaseOrmMappedModel.REGISTRY.mapped(OrderItem)

