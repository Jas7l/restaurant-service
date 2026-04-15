from typing import Dict, List, Any, Optional
from datetime import datetime

from base_module.models import ModuleException
from base_module.models.logger import ClassesLoggerAdapter
from models.payment import Payment
from models.order import Order
from sqlalchemy.orm import Session as PGSession


class PaymentDAO:
    """DAO для работы с платежами"""

    VALID_METHODS = {'cash', 'card', 'qr'}

    def __init__(self, pg_connection: PGSession):
        self._pg = pg_connection
        self._logger = ClassesLoggerAdapter.create(self)

    def create(
        self,
        order_id: int,
        amount: float,
        payment_method: str,
    ) -> Dict[str, Any]:
        """Создание новой записи платежа"""

        if payment_method not in self.VALID_METHODS:
            raise ModuleException(
                f'Invalid payment method. Must be one of: {", ".join(self.VALID_METHODS)}',
                {'data': ''},
                400
            )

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

            payment = Payment(
                order_id=order_id,
                amount=amount,
                payment_method=payment_method,
            )
            self._pg.add(payment)
            self._pg.flush()
            self._pg.refresh(payment)

            self._logger.debug(
                'Платёж успешно создан',
                extra={
                    'order_id': order_id,
                    'amount': amount,
                    'id': payment.id
                }
            )

        return payment.dump()

    def get_by_order_id(self, order_id: int) -> List[Dict[str, Any]]:
        """Получение всех платежей по заказу"""

        with self._pg.begin():
            payments = self._pg.query(Payment).filter(
                Payment.order_id == order_id
            ).all()

            self._logger.debug(
                f'Получено {len(payments)} платежей по заказу',
                extra={'order_id': order_id}
            )
            return [p.dump() for p in payments]

    def get_by_period(
        self,
        start_date: str,
        end_date: str,
    ) -> List[Dict[str, Any]]:
        """Получение платежей за период"""

        with self._pg.begin():
            start_dt = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
            end_dt = datetime.fromisoformat(end_date.replace('Z', '+00:00'))

            payments = self._pg.query(Payment).filter(
                Payment.payment_time >= start_dt,
                Payment.payment_time <= end_dt,
            ).all()

            self._logger.debug(
                f'Получено {len(payments)} платежей за период',
                extra={'start_date': start_date, 'end_date': end_date}
            )
            return [p.dump() for p in payments]

    def get_all(self) -> List[Dict[str, Any]]:
        """Получение всех платежей"""

        with self._pg.begin():
            payments = self._pg.query(Payment).all()

            self._logger.debug(f'Получено {len(payments)} платежей')
            return [p.dump() for p in payments]
