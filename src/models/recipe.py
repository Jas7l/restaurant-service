import dataclasses as dc
import typing
from datetime import datetime

import sqlalchemy as sa
from base_module.models import BaseOrmMappedModel

SCHEMA_NAME = 'restaurant'

@dc.dataclass
class Recipe(BaseOrmMappedModel):
    """SQL модель рецептуры — связь блюда с продуктами"""

    __tablename__ = 'recipes'
    __table_args__ = (
        sa.UniqueConstraint('dish_id', 'product_id', name='uq_recipe_dish_product'),
        {'schema': SCHEMA_NAME}
    )

    id: int = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.Integer, autoincrement=True, primary_key=True
        )},
    )
    dish_id: int = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.Integer,
            sa.ForeignKey(
                'restaurant.dishes.id',
                ondelete='CASCADE',
                use_alter=True,
                name='fk_recipe_dish_id',
            ),
            nullable=False,
        )}
    )
    product_id: int = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.Integer,
            sa.ForeignKey(
                'restaurant.products.id',
                ondelete='CASCADE',
                use_alter=True,
                name='fk_recipe_product_id',
            ),
            nullable=False,
        )}
    )
    quantity: float = dc.field(
        default=None,
        metadata={'sa': sa.Column(
            sa.Numeric(10, 2), nullable=False
        )},
    )


BaseOrmMappedModel.REGISTRY.mapped(Recipe)

