from .product_router import product_bp
from .dish_router import dish_bp
from .recipe_router import recipe_bp
from .table_router import table_bp
from .employee_router import employee_bp
from .order_router import order_bp
from .order_item_router import order_item_bp
from .payment_router import payment_bp
from .stock_movement_router import stock_movement_bp
from .analytics_router import analytics_bp

blueprints = [
    product_bp,
    dish_bp,
    recipe_bp,
    table_bp,
    employee_bp,
    order_bp,
    order_item_bp,
    payment_bp,
    stock_movement_bp,
    analytics_bp,
]
