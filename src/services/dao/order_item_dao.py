from typing import Dict, List, Any, Optional

from base_module.models import ModuleException
from base_module.models.logger import ClassesLoggerAdapter
from models.orderitem import OrderItem
from models.order import Order
from models.dish import Dish
from sqlalchemy.orm import Session as PGSession
import sqlalchemy as sa


class OrderItemDAO:
    """DAO для работы с позициями заказа"""

    def __init__(self, pg_connection: PGSession):
        self._pg = pg_connection
        self._logger = ClassesLoggerAdapter.create(self)

    def create(
        self,
        order_id: int,
        dish_id: int,
        quantity: int,
        price_at_order: float,
    ) -> Dict[str, Any]:
        """Создание новой позиции заказа"""

        with self._pg.begin():
            # Проверяем существование заказа
            order = self._pg.query(Order).filter(
                Order.id == order_id
            ).first()
            if not order:
                raise ModuleException(
                    'Order not found',
                    {'data': ''},
                    404
                )

            # Проверяем существование блюда
            dish = self._pg.query(Dish).filter(
                Dish.id == dish_id
            ).first()
            if not dish:
                raise ModuleException(
                    'Dish not found',
                    {'data': ''},
                    404
                )

            order_item = OrderItem(
                order_id=order_id,
                dish_id=dish_id,
                quantity=quantity,
                price_at_order=price_at_order,
            )
            self._pg.add(order_item)
            self._pg.flush()
            self._pg.refresh(order_item)

            # Пересчёт общей суммы
            total = self._pg.query(sa.func.sum(OrderItem.quantity * OrderItem.price_at_order)).filter(OrderItem.order_id == order_id).scalar() or 0
            order.total_amount = total
            self._pg.add(order)

            self._logger.debug(
                'Позиция заказа успешно создана',
                extra={
                    'order_id': order_id,
                    'dish_id': dish_id,
                    'id': order_item.id
                }
            )

        return order_item.dump()

    def get_by_order_id(self, order_id: int) -> List[Dict[str, Any]]:
        """Получение всех позиций заказа"""

        with self._pg.begin():
            order_items = self._pg.query(OrderItem).filter(
                OrderItem.order_id == order_id
            ).all()

            self._logger.debug(
                f'Получено {len(order_items)} позиций заказа',
                extra={'order_id': order_id}
            )
            return [oi.dump() for oi in order_items]

    def get_all(self) -> List[Dict[str, Any]]:
        """Получение всех позиций заказов"""

        with self._pg.begin():
            order_items = self._pg.query(OrderItem).all()

            self._logger.debug(f'Получено {len(order_items)} позиций заказов')
            return [oi.dump() for oi in order_items]

    def update_quantity(
        self,
        order_item_id: int,
        quantity: int,
    ) -> Dict[str, Any]:
        """Обновление количества позиции"""

        with self._pg.begin():
            order_item = self._pg.query(OrderItem).filter(
                OrderItem.id == order_item_id
            ).first()

            if not order_item:
                raise ModuleException(
                    'Order item not found',
                    {'data': ''},
                    404
                )

            order_item.quantity = quantity
            self._pg.add(order_item)
            self._pg.flush()
            self._pg.refresh(order_item)

            # Пересчёт общей суммы
            order_id = order_item.order_id
            total = self._pg.query(sa.func.sum(OrderItem.quantity * OrderItem.price_at_order)).filter(OrderItem.order_id == order_id).scalar() or 0
            order = self._pg.query(Order).get(order_id)
            order.total_amount = total
            self._pg.add(order)

            self._logger.debug(
                'Количество позиции обновлено',
                extra={'id': order_item_id, 'quantity': quantity}
            )

        return order_item.dump()

    def delete(self, order_item_id: int) -> Dict[str, Any]:
        """Удаление позиции заказа"""

        with self._pg.begin():
            order_item = self._pg.query(OrderItem).filter(
                OrderItem.id == order_item_id
            ).first()

            if not order_item:
                raise ModuleException(
                    'Order item not found',
                    {'data': ''},
                    404
                )

            order_item_dict = order_item.dump()
            order_id = order_item.order_id
            self._pg.delete(order_item)

            # Пересчёт общей суммы
            total = self._pg.query(sa.func.sum(OrderItem.quantity * OrderItem.price_at_order)).filter(OrderItem.order_id == order_id).scalar() or 0
            order = self._pg.query(Order).get(order_id)
            order.total_amount = total
            self._pg.add(order)

            self._logger.debug('Позиция заказа удалена', extra={'id': order_item_id})

        return order_item_dict

    def delete_by_order_id(self, order_id: int) -> None:
        """Удаление всех позиций заказа"""

        with self._pg.begin():
            order_items = self._pg.query(OrderItem).filter(
                OrderItem.order_id == order_id
            ).all()

            for item in order_items:
                self._pg.delete(item)

            # Пересчёт общей суммы
            order = self._pg.query(Order).get(order_id)
            order.total_amount = 0
            self._pg.add(order)

            self._logger.debug(
                f'Удалено {len(order_items)} позиций заказа',
                extra={'order_id': order_id}
            )
