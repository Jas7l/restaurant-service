import dataclasses as dc
import typing
from datetime import datetime

import sqlalchemy as sa
from base_module.models import BaseOrmMappedModel

SCHEMA_NAME = 'restaurant'

@dc.dataclass
class Payment(BaseOrmMappedModel):
    """SQL модель платежа"""

    __tablename__ = 'payments'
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
                ondelete='RESTRICT',
                use_alter=True,
                name='fk_payment_order_id',
            ),
            nullable=False,
        )}
    )
    amount: float = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.Numeric(10, 2), nullable=False
        )},
    )
    payment_method: str = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.Enum('cash', 'card', 'qr', name='payment_method_enum'),
            nullable=False,
        )},
    )
    payment_time: datetime = dc.field(
        default_factory=datetime.utcnow,
        metadata={'sa': sa.Column(
            sa.DateTime(),
        )},
    )


BaseOrmMappedModel.REGISTRY.mapped(Payment)

