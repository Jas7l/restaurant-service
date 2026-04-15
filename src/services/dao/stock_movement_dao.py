from typing import Dict, List, Any, Optional
from datetime import datetime
from decimal import Decimal

from base_module.models import ModuleException
from base_module.models.logger import ClassesLoggerAdapter
from models.stockmovement import StockMovement
from models.product import Product
from sqlalchemy.orm import Session as PGSession


class StockMovementDAO:
    """DAO для работы с движением товара на складе"""

    def __init__(self, pg_connection: PGSession):
        self._pg = pg_connection
        self._logger = ClassesLoggerAdapter.create(self)

    def create(
        self,
        product_id: int,
        quantity: float,
        price: float,
    ) -> Dict[str, Any]:
        """Создание записи о приходе товара на склад"""

        with self._pg.begin():
            # Проверяем существование продукта
            product = self._pg.query(Product).filter(
                Product.id == product_id
            ).first()
            if not product:
                raise ModuleException(
                    'Product not found',
                    {'data': ''},
                    404
                )

            movement = StockMovement(
                product_id=product_id,
                quantity=quantity,
                price=price,
            )
            self._pg.add(movement)
            self._pg.flush()
            self._pg.refresh(movement)

            # Увеличиваем количество продукта
            product.quantity = Decimal(str(product.quantity or 0)) + Decimal(str(quantity))
            self._pg.add(product)

            self._logger.debug(
                'Движение товара успешно создано',
                extra={
                    'product_id': product_id,
                    'quantity': quantity,
                    'id': movement.id
                }
            )

        return movement.dump()

    def get_by_product_id(self, product_id: int) -> List[Dict[str, Any]]:
        """Получение всех движений товара по продукту"""

        with self._pg.begin():
            movements = self._pg.query(StockMovement).filter(
                StockMovement.product_id == product_id
            ).order_by(StockMovement.movement_date.desc()).all()

            self._logger.debug(
                f'Получено {len(movements)} движений товара',
                extra={'product_id': product_id}
            )
            return [m.dump() for m in movements]

    def get_by_period(
        self,
        start_date: str,
        end_date: str,
    ) -> List[Dict[str, Any]]:
        """Получение движений товара за период"""

        with self._pg.begin():
            start_dt = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
            end_dt = datetime.fromisoformat(end_date.replace('Z', '+00:00'))

            movements = self._pg.query(StockMovement).filter(
                StockMovement.movement_date >= start_dt,
                StockMovement.movement_date <= end_dt,
            ).order_by(StockMovement.movement_date.desc()).all()

            self._logger.debug(
                f'Получено {len(movements)} движений товара за период',
                extra={'start_date': start_date, 'end_date': end_date}
            )
            return [m.dump() for m in movements]

    def get_all(self) -> List[Dict[str, Any]]:
        """Получение всех движений товара"""

        with self._pg.begin():
            movements = self._pg.query(StockMovement).all()

            self._logger.debug(f'Получено {len(movements)} движений товара')
            return [m.dump() for m in movements]
