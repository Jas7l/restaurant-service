from typing import Dict, List, Any
from datetime import datetime

from base_module.models import ModuleException
from base_module.models.logger import ClassesLoggerAdapter
from models.order import Order
from models.payment import Payment
from models.orderitem import OrderItem
from models.dish import Dish
from models.employee import Employee
from models.product import Product
from sqlalchemy.orm import Session as PGSession
from sqlalchemy import func, cast, Date


class AnalyticsDAO:
    """DAO для получения аналитики и статистики"""

    def __init__(self, pg_connection: PGSession):
        self._pg = pg_connection
        self._logger = ClassesLoggerAdapter.create(self)

    def get_sales_by_period(self, start_date: str, end_date: str) -> Dict[str, Any]:
        """
        Получение статистики по продажам за период
        
        Args:
            start_date: Начальная дата (YYYY-MM-DD)
            end_date: Конечная дата (YYYY-MM-DD)
            
        Returns:
            Dict с total_revenue, orders_count, avg_check, daily_sales
        """
        try:
            # Преобразование дат
            start_dt = datetime.strptime(start_date, '%Y-%m-%d')
            end_dt = datetime.strptime(end_date, '%Y-%m-%d')
            
            with self._pg.begin():
                # Общая выручка и количество заказов
                sales_data = self._pg.query(
                    func.sum(Payment.amount).label('total_revenue'),
                    func.count(func.distinct(Payment.order_id)).label('orders_count')
                ).filter(
                    Payment.payment_time >= start_dt,
                    Payment.payment_time < end_dt
                ).first()
                
                total_revenue = float(sales_data.total_revenue or 0)
                orders_count = int(sales_data.orders_count or 0)
                avg_check = total_revenue / orders_count if orders_count > 0 else 0
                
                # Продажи по дням
                daily_sales_query = self._pg.query(
                    cast(Payment.payment_time, Date).label('date'),
                    func.sum(Payment.amount).label('revenue'),
                    func.count(func.distinct(Payment.order_id)).label('orders')
                ).filter(
                    Payment.payment_time >= start_dt,
                    Payment.payment_time < end_dt
                ).group_by(
                    cast(Payment.payment_time, Date)
                ).order_by(
                    cast(Payment.payment_time, Date)
                )
                
                daily_sales = [
                    {
                        'date': row.date.strftime('%Y-%m-%d'),
                        'revenue': float(row.revenue or 0),
                        'orders': int(row.orders or 0)
                    }
                    for row in daily_sales_query.all()
                ]
                
                result = {
                    'total_revenue': total_revenue,
                    'orders_count': orders_count,
                    'avg_check': avg_check,
                    'daily_sales': daily_sales
                }
                
                self._logger.debug(
                    'Получена статистика по продажам',
                    extra={'start_date': start_date, 'end_date': end_date, 'revenue': total_revenue}
                )
                
                return result
                
        except ValueError as e:
            self._logger.error('Ошибка формата даты', extra={'error': str(e)})
            raise ModuleException(
                'Неверный формат даты. Используйте YYYY-MM-DD',
                {'error': str(e)},
                400
            )
        except Exception as e:
            self._logger.error('Ошибка при получении статистики по продажам', extra={'error': str(e)})
            raise ModuleException(
                'Ошибка при получении статистики по продажам',
                {'error': str(e)},
                500
            )

    def get_top_dishes(self, start_date: str, end_date: str, limit: int = 5) -> List[Dict[str, Any]]:
        """
        Получение топ блюд по объему продаж
        
        Args:
            start_date: Начальная дата (YYYY-MM-DD)
            end_date: Конечная дата (YYYY-MM-DD)
            limit: Количество блюд в результате
            
        Returns:
            List[Dict] с dish_id, name, category, total_quantity, total_revenue
        """
        try:
            start_dt = datetime.strptime(start_date, '%Y-%m-%d')
            end_dt = datetime.strptime(end_date, '%Y-%m-%d')
            
            with self._pg.begin():
                # JOIN: order_items -> orders -> payments -> dishes
                top_dishes = self._pg.query(
                    Dish.id,
                    Dish.name,
                    Dish.category,
                    func.sum(OrderItem.quantity).label('total_quantity'),
                    func.sum(OrderItem.quantity * OrderItem.price_at_order).label('total_revenue')
                ).join(
                    OrderItem, OrderItem.dish_id == Dish.id
                ).join(
                    Order, Order.id == OrderItem.order_id
                ).join(
                    Payment, Payment.order_id == Order.id
                ).filter(
                    Payment.payment_time >= start_dt,
                    Payment.payment_time < end_dt
                ).group_by(
                    Dish.id, Dish.name, Dish.category
                ).order_by(
                    func.sum(OrderItem.quantity * OrderItem.price_at_order).desc()
                ).limit(limit).all()
                
                result = [
                    {
                        'dish_id': dish.id,
                        'name': dish.name,
                        'category': dish.category,
                        'total_quantity': int(dish.total_quantity or 0),
                        'total_revenue': float(dish.total_revenue or 0)
                    }
                    for dish in top_dishes
                ]
                
                self._logger.debug(
                    'Получены топ блюда',
                    extra={'start_date': start_date, 'end_date': end_date, 'limit': limit}
                )
                
                return result
                
        except ValueError as e:
            self._logger.error('Ошибка формата даты', extra={'error': str(e)})
            raise ModuleException(
                'Неверный формат даты. Используйте YYYY-MM-DD',
                {'error': str(e)},
                400
            )
        except Exception as e:
            self._logger.error('Ошибка при получении топ блюд', extra={'error': str(e)})
            raise ModuleException(
                'Ошибка при получении топ блюд',
                {'error': str(e)},
                500
            )

    def get_waiter_stats(self, start_date: str, end_date: str) -> List[Dict[str, Any]]:
        """
        Получение статистики по официантам
        
        Args:
            start_date: Начальная дата (YYYY-MM-DD)
            end_date: Конечная дата (YYYY-MM-DD)
            
        Returns:
            List[Dict] с waiter_id, name, orders_count, total_revenue, avg_check
        """
        try:
            start_dt = datetime.strptime(start_date, '%Y-%m-%d')
            end_dt = datetime.strptime(end_date, '%Y-%m-%d')
            
            with self._pg.begin():
                # JOIN: orders -> payments -> employees
                waiter_stats = self._pg.query(
                    Employee.id,
                    Employee.name,
                    func.count(func.distinct(Order.id)).label('orders_count'),
                    func.sum(Payment.amount).label('total_revenue')
                ).join(
                    Order, Order.waiter_id == Employee.id
                ).join(
                    Payment, Payment.order_id == Order.id
                ).filter(
                    Payment.payment_time >= start_dt,
                    Payment.payment_time < end_dt
                ).group_by(
                    Employee.id, Employee.name
                ).order_by(
                    func.sum(Payment.amount).desc()
                ).all()
                
                result = []
                for waiter in waiter_stats:
                    orders_count = int(waiter.orders_count or 0)
                    total_revenue = float(waiter.total_revenue or 0)
                    avg_check = total_revenue / orders_count if orders_count > 0 else 0
                    
                    result.append({
                        'waiter_id': waiter.id,
                        'name': waiter.name,
                        'orders_count': orders_count,
                        'total_revenue': total_revenue,
                        'avg_check': avg_check
                    })
                
                self._logger.debug(
                    'Получена статистика по официантам',
                    extra={'start_date': start_date, 'end_date': end_date}
                )
                
                return result
                
        except ValueError as e:
            self._logger.error('Ошибка формата даты', extra={'error': str(e)})
            raise ModuleException(
                'Неверный формат даты. Используйте YYYY-MM-DD',
                {'error': str(e)},
                400
            )
        except Exception as e:
            self._logger.error('Ошибка при получении статистики по официантам', extra={'error': str(e)})
            raise ModuleException(
                'Ошибка при получении статистики по официантам',
                {'error': str(e)},
                500
            )

    def get_stock_alerts(self) -> List[Dict[str, Any]]:
        """
        Получение продуктов с низким уровнем запаса
        
        Returns:
            List[Dict] с id, name, unit, quantity, min_stock, shortage
        """
        try:
            with self._pg.begin():
                # Продукты где quantity < min_stock
                low_stock_products = self._pg.query(
                    Product.id,
                    Product.name,
                    Product.unit,
                    Product.quantity,
                    Product.min_stock
                ).filter(
                    Product.quantity < Product.min_stock
                ).order_by(
                    (Product.min_stock - Product.quantity).desc()
                ).all()
                
                result = [
                    {
                        'id': product.id,
                        'name': product.name,
                        'unit': product.unit,
                        'quantity': float(product.quantity or 0),
                        'min_stock': float(product.min_stock or 0),
                        'shortage': float((product.min_stock or 0) - (product.quantity or 0))
                    }
                    for product in low_stock_products
                ]
                
                self._logger.debug(
                    'Получены алерты по складу',
                    extra={'count': len(result)}
                )
                
                return result
                
        except Exception as e:
            self._logger.error('Ошибка при получении алертов по складу', extra={'error': str(e)})
            raise ModuleException(
                'Ошибка при получении алертов по складу',
                {'error': str(e)},
                500
            )

    def get_orders_daily_stats(self, start_date: str, end_date: str) -> List[Dict[str, Any]]:
        """
        Получение статистики по заказам по дням
        
        Args:
            start_date: Начальная дата (YYYY-MM-DD)
            end_date: Конечная дата (YYYY-MM-DD)
            
        Returns:
            List[Dict] с date, total_orders, avg_completion_time
        """
        try:
            start_dt = datetime.strptime(start_date, '%Y-%m-%d')
            end_dt = datetime.strptime(end_date, '%Y-%m-%d')
            
            with self._pg.begin():
                # Статистика по дням: количество заказов и среднее время выполнения
                daily_stats = self._pg.query(
                    cast(Order.order_time, Date).label('date'),
                    func.count(func.distinct(Order.id)).label('total_orders'),
                    func.avg(
                        func.extract('epoch', Payment.payment_time - Order.order_time)
                    ).label('avg_completion_seconds')
                ).join(
                    Payment, Payment.order_id == Order.id
                ).filter(
                    Order.order_time >= start_dt,
                    Order.order_time < end_dt
                ).group_by(
                    cast(Order.order_time, Date)
                ).order_by(
                    cast(Order.order_time, Date)
                ).all()
                
                result = [
                    {
                        'date': row.date.strftime('%Y-%m-%d'),
                        'total_orders': int(row.total_orders or 0),
                        'avg_completion_time': int(row.avg_completion_seconds or 0)  # в секундах
                    }
                    for row in daily_stats
                ]
                
                self._logger.debug(
                    'Получена статистика по заказам',
                    extra={'start_date': start_date, 'end_date': end_date}
                )
                
                return result
                
        except ValueError as e:
            self._logger.error('Ошибка формата даты', extra={'error': str(e)})
            raise ModuleException(
                'Неверный формат даты. Используйте YYYY-MM-DD',
                {'error': str(e)},
                400
            )
        except Exception as e:
            self._logger.error('Ошибка при получении статистики по заказам', extra={'error': str(e)})
            raise ModuleException(
                'Ошибка при получении статистики по заказам',
                {'error': str(e)},
                500
            )

