from typing import Dict, List, Any, Optional
from datetime import datetime
from decimal import Decimal

from base_module.models import ModuleException
from base_module.models.logger import ClassesLoggerAdapter
from models.order import Order
from models.table import Table
from models.employee import Employee
from models.orderitem import OrderItem
from models.recipe import Recipe
from models.product import Product
from sqlalchemy.orm import Session as PGSession
import sqlalchemy as sa


class OrderDAO:
    """DAO для работы с заказами"""

    VALID_STATUSES = {'open', 'preparing', 'ready', 'paid', 'closed'}
    ACTIVE_STATUSES = {'open', 'preparing', 'ready'}

    def __init__(self, pg_connection: PGSession):
        self._pg = pg_connection
        self._logger = ClassesLoggerAdapter.create(self)

    def create(
        self,
        table_id: int,
        waiter_id: int,
    ) -> Dict[str, Any]:
        """Создание нового заказа"""

        with self._pg.begin():
            # Проверяем существование стола
            table = self._pg.query(Table).filter(
                Table.id == table_id
            ).first()
            if not table:
                raise ModuleException(
                    'Table not found',
                    {'data': ''},
                    404
                )

            # Проверяем существование официанта
            employee = self._pg.query(Employee).filter(
                Employee.id == waiter_id
            ).first()
            if not employee:
                raise ModuleException(
                    'Employee not found',
                    {'data': ''},
                    404
                )

            order = Order(
                table_id=table_id,
                waiter_id=waiter_id,
                status='open',
                total_amount=0,
            )
            self._pg.add(order)
            self._pg.flush()
            self._pg.refresh(order)

            self._logger.debug(
                'Заказ успешно создан',
                extra={
                    'table_id': table_id,
                    'waiter_id': waiter_id,
                    'id': order.id
                }
            )

        return order.dump()

    def get_all(self) -> List[Dict[str, Any]]:
        """Получение всех заказов"""

        with self._pg.begin():
            orders = self._pg.query(Order).all()

        self._logger.debug(f'Получено {len(orders)} заказов')
        return [o.dump() for o in orders]

    def get_by_id(self, order_id: int) -> Dict[str, Any]:
        """Получение заказа по ID"""

        with self._pg.begin():
            order = self._pg.query(Order).filter(
                Order.id == order_id
            ).first()

            if not order:
                raise ModuleException(
                    'Order not found',
                    {'data': ''},
                    404
                )

            self._logger.debug('Заказ получен', extra={'id': order_id})
            return order.dump()

    def get_by_table_id(self, table_id: int) -> List[Dict[str, Any]]:
        """Получение всех заказов за столом"""

        with self._pg.begin():
            orders = self._pg.query(Order).filter(
                Order.table_id == table_id
            ).all()

            self._logger.debug(
                f'Получено {len(orders)} заказов за столом',
                extra={'table_id': table_id}
            )
            return [o.dump() for o in orders]

    def get_active_by_table(self, table_id: int) -> List[Dict[str, Any]]:
        """Получение активных заказов за столом"""

        with self._pg.begin():
            orders = self._pg.query(Order).filter(
                Order.table_id == table_id,
                Order.status.in_(self.ACTIVE_STATUSES),
            ).all()

            self._logger.debug(
                f'Получено {len(orders)} активных заказов за столом',
                extra={'table_id': table_id}
            )
            return [o.dump() for o in orders]

    def get_all_active(self) -> List[Dict[str, Any]]:
        """Получение всех активных заказов"""

        with self._pg.begin():
            orders = self._pg.query(Order).filter(
                Order.status.in_(self.ACTIVE_STATUSES),
            ).all()

            self._logger.debug(f'Получено {len(orders)} активных заказов')
            return [o.dump() for o in orders]

    def get_by_waiter(
        self,
        waiter_id: int,
        start_date: Optional[str] = None,
        end_date: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        """Получение заказов официанта в диапазоне дат"""

        with self._pg.begin():
            query = self._pg.query(Order).filter(
                Order.waiter_id == waiter_id
            )

            if start_date:
                start_dt = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
                query = query.filter(Order.order_time >= start_dt)

            if end_date:
                end_dt = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
                query = query.filter(Order.order_time <= end_dt)

            orders = query.all()

            self._logger.debug(
                f'Получено {len(orders)} заказов официанта',
                extra={
                    'waiter_id': waiter_id,
                    'start_date': start_date,
                    'end_date': end_date
                }
            )
            return [o.dump() for o in orders]

    def _check_ingredients_availability(self, order: Order) -> None:
        """Проверка наличия ингредиентов на складе для заказа
        
        Поднимает ModuleException(409) если недостаточно ингредиентов
        """
        # Получаем все позиции заказа
        order_items = self._pg.query(OrderItem).filter(
            OrderItem.order_id == order.id
        ).all()

        if not order_items:
            self._logger.debug('Заказ пустой, проверка не требуется', extra={'order_id': order.id})
            return

        # Собираем требуемые ингредиенты: {product_id: total_quantity_needed}
        required_products = {}

        for order_item in order_items:
            # Получаем рецепт для этого блюда
            recipes = self._pg.query(Recipe).filter(
                Recipe.dish_id == order_item.dish_id
            ).all()

            for recipe in recipes:
                product_id = recipe.product_id
                # Количество ингредиента = рецепт.quantity * позиция.quantity
                needed_quantity = Decimal(str(recipe.quantity)) * Decimal(str(order_item.quantity))

                if product_id not in required_products:
                    required_products[product_id] = Decimal('0')

                required_products[product_id] += needed_quantity

        # Проверяем наличие каждого продукта
        insufficient_products = []

        for product_id, required_qty in required_products.items():
            product = self._pg.query(Product).filter(
                Product.id == product_id
            ).first()

            if not product:
                continue

            available_qty = Decimal(str(product.quantity or 0))

            if available_qty < required_qty:
                insufficient_products.append({
                    'product_id': product_id,
                    'name': product.name,
                    'unit': product.unit,
                    'required': float(required_qty),
                    'available': float(available_qty),
                    'shortage': float(required_qty - available_qty),
                })

        if insufficient_products:
            self._logger.warning(
                'Недостаточно ингредиентов для заказа',
                extra={
                    'order_id': order.id,
                    'insufficient': insufficient_products
                }
            )
            raise ModuleException(
                'Insufficient ingredients in stock',
                {'ingredients': insufficient_products},
                409
            )

        self._logger.debug('Все ингредиенты в наличии', extra={'order_id': order.id})

    def _deduct_ingredients(self, order: Order) -> None:
        """Списание ингредиентов со склада при закрытии заказа"""
        # Получаем все позиции заказа
        order_items = self._pg.query(OrderItem).filter(
            OrderItem.order_id == order.id
        ).all()

        for order_item in order_items:
            # Получаем рецепт для этого блюда
            recipes = self._pg.query(Recipe).filter(
                Recipe.dish_id == order_item.dish_id
            ).all()

            for recipe in recipes:
                product = self._pg.query(Product).filter(
                    Product.id == recipe.product_id
                ).first()

                if not product:
                    continue

                # Количество для списания = рецепт.quantity * позиция.quantity
                quantity_to_deduct = Decimal(str(recipe.quantity)) * Decimal(str(order_item.quantity))

                # Обновляем остаток
                product.quantity = (Decimal(str(product.quantity or 0))) - quantity_to_deduct
                self._pg.add(product)

                self._logger.debug(
                    f'Продукт списан со склада',
                    extra={
                        'product_id': product.id,
                        'product_name': product.name,
                        'quantity_deducted': float(quantity_to_deduct),
                        'remaining': float(product.quantity),
                        'order_id': order.id
                    }
                )

    def update_status(
        self,
        order_id: int,
        status: str,
    ) -> Dict[str, Any]:
        """Обновление статуса заказа"""

        if status not in self.VALID_STATUSES:
            raise ModuleException(
                f'Invalid status. Must be one of: {", ".join(self.VALID_STATUSES)}',
                {'data': ''},
                400
            )

        with self._pg.begin():
            order = self._pg.query(Order).filter(
                Order.id == order_id
            ).first()

            if not order:
                raise ModuleException(
                    'Order not found',
                    {'data': ''},
                    404
                )

            # Проверка ингредиентов при переходе в статус 'ready'
            if status == 'ready' and order.status != 'ready':
                self._check_ingredients_availability(order)

            # Списание ингредиентов при закрытии заказа
            if status == 'closed' and order.status != 'closed':
                self._deduct_ingredients(order)

            order.status = status
            self._pg.add(order)
            self._pg.flush()
            self._pg.refresh(order)

            self._logger.debug(
                'Статус заказа обновлён',
                extra={'id': order_id, 'status': status}
            )

        return order.dump()

    def delete(self, order_id: int) -> Dict[str, Any]:
        """Удаление заказа"""

        with self._pg.begin():
            order = self._pg.query(Order).filter(
                Order.id == order_id
            ).first()

            if not order:
                raise ModuleException(
                    'Order not found',
                    {'data': ''},
                    404
                )

            order_dict = order.dump()
            self._pg.delete(order)

            self._logger.debug('Заказ удалён', extra={'id': order_id})

        return order_dict
