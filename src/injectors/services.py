from services.dao.product_dao import ProductDAO
from services.dao.dish_dao import DishDAO
from services.dao.recipe_dao import RecipeDAO
from services.dao.table_dao import TableDAO
from services.dao.employee_dao import EmployeeDAO
from services.dao.order_dao import OrderDAO
from services.dao.order_item_dao import OrderItemDAO
from services.dao.payment_dao import PaymentDAO
from services.dao.stock_movement_dao import StockMovementDAO
from services.dao.analytics_dao import AnalyticsDAO

from . import connections

def product_dao() -> ProductDAO:
    """DAO для работы с продуктами"""
    return ProductDAO(pg_connection=connections.pg.acquire_session())

def dish_dao() -> DishDAO:
    """DAO для работы с блюдами"""
    return DishDAO(pg_connection=connections.pg.acquire_session())

def recipe_dao() -> RecipeDAO:
    """DAO для работы с рецептурой"""
    return RecipeDAO(pg_connection=connections.pg.acquire_session())

def table_dao() -> TableDAO:
    """DAO для работы со столами"""
    return TableDAO(pg_connection=connections.pg.acquire_session())

def employee_dao() -> EmployeeDAO:
    """DAO для работы с сотрудниками"""
    return EmployeeDAO(pg_connection=connections.pg.acquire_session())

def order_dao() -> OrderDAO:
    """DAO для работы с заказами"""
    return OrderDAO(pg_connection=connections.pg.acquire_session())

def order_item_dao() -> OrderItemDAO:
    """DAO для работы с позициями заказа"""
    return OrderItemDAO(pg_connection=connections.pg.acquire_session())

def payment_dao() -> PaymentDAO:
    """DAO для работы с платежами"""
    return PaymentDAO(pg_connection=connections.pg.acquire_session())

def stock_movement_dao() -> StockMovementDAO:
    """DAO для работы с движением товара"""
    return StockMovementDAO(pg_connection=connections.pg.acquire_session())

def analytics_dao() -> AnalyticsDAO:
    """DAO для работы с аналитикой"""
    return AnalyticsDAO(pg_connection=connections.pg.acquire_session())
