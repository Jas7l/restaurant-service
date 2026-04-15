import dataclasses as dc
import typing
from datetime import datetime

import sqlalchemy as sa
from base_module.models import BaseOrmMappedModel

SCHEMA_NAME = 'restaurant'

@dc.dataclass
class Order(BaseOrmMappedModel):
    """SQL модель заказа"""

    __tablename__ = 'orders'
    __table_args__ = {'schema': SCHEMA_NAME}

    id: int = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.Integer, autoincrement=True, primary_key=True
        )},
    )
    table_id: int = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.Integer,
            sa.ForeignKey(
                'restaurant.tables.id',
                ondelete='RESTRICT',
                use_alter=True,
                name='fk_order_table_id',
            ),
            nullable=False,
        )}
    )
    waiter_id: int = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.Integer,
            sa.ForeignKey(
                'restaurant.employees.id',
                ondelete='RESTRICT',
                use_alter=True,
                name='fk_order_waiter_id',
            ),
            nullable=False,
        )}
    )
    order_time: datetime = dc.field(
        default_factory=datetime.utcnow,
        metadata={'sa': sa.Column(
            sa.DateTime(),
        )},
    )
    status: str = dc.field(
        default='open',
        metadata={'sa': sa.Column(
            sa.Enum('open', 'preparing', 'ready', 'closed', name='order_status'),
            nullable=False,
            server_default='open'
        )},
    )
    total_amount: typing.Optional[float] = dc.field(
        default=0,
        metadata={'sa': sa.Column(
            sa.Numeric(10, 2), nullable=False, server_default='0'
        )},
    )


BaseOrmMappedModel.REGISTRY.mapped(Order)

