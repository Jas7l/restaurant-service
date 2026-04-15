from typing import Dict, List, Any

from base_module.models import ModuleException
from base_module.models.logger import ClassesLoggerAdapter
from models.order import Order
from models.table import Table
from sqlalchemy.orm import Session as PGSession


class TableDAO:
    """DAO для работы со столами"""

    VALID_STATUSES = {'free', 'occupied', 'reserved'}

    def __init__(self, pg_connection: PGSession):
        self._pg = pg_connection
        self._logger = ClassesLoggerAdapter.create(self)

    def create(
        self,
        table_number: int,
        seats: int = 2,
    ) -> Dict[str, Any]:
        """Создание нового стола"""

        with self._pg.begin():
            table = Table(
                table_number=table_number,
                seats=seats,
                status='free',
            )
            self._pg.add(table)
            self._pg.flush()
            self._pg.refresh(table)

            self._logger.debug(
                'Стол успешно создан',
                extra={'table_number': table_number, 'id': table.id}
            )

        return table.dump()

    def get_by_id(self, table_id: int) -> Dict[str, Any]:
        """Получение стола по ID"""

        with self._pg.begin():
            table = self._pg.query(Table).filter(
                Table.id == table_id
            ).first()

            if not table:
                raise ModuleException(
                    'Table not found',
                    {'data': ''},
                    404
                )

            self._logger.debug('Стол получен', extra={'id': table_id})
            return table.dump()

    def get_all(self) -> List[Dict[str, Any]]:
        """Получение всех столов"""

        with self._pg.begin():
            tables = self._pg.query(Table).all()

            self._logger.debug(f'Получено {len(tables)} столов')
            return [t.dump() for t in tables]

    def get_free_tables(self) -> List[Dict[str, Any]]:
        """Получение свободных столов"""

        with self._pg.begin():
            tables = self._pg.query(Table).filter(
                Table.status == 'free'
            ).all()

            self._logger.debug(f'Получено {len(tables)} свободных столов')
            return [t.dump() for t in tables]

    def get_all_active(self) -> List[Dict[str, Any]]:
        """Получение всех активных столов"""

        with self._pg.begin():
            tables = self._pg.query(Table).filter(
                Table.is_active == True
            ).all()

            self._logger.debug(f'Получено {len(tables)} активных столов')
            return [t.dump() for t in tables]

    def get_all_inactive(self) -> List[Dict[str, Any]]:
        """Получение всех неактивных столов"""

        with self._pg.begin():
            tables = self._pg.query(Table).filter(
                Table.is_active == False
            ).all()

            self._logger.debug(f'Получено {len(tables)} неактивных столов')
            return [t.dump() for t in tables]

    def update(
        self,
        table_id: int,
        **kwargs,
    ) -> Dict[str, Any]:
        """Обновление стола"""

        with self._pg.begin():
            table = self._pg.query(Table).filter(
                Table.id == table_id
            ).first()

            if not table:
                raise ModuleException(
                    'Table not found',
                    {'data': ''},
                    404
                )

            for key, value in kwargs.items():
                if hasattr(table, key) and value is not None:
                    setattr(table, key, value)

            self._pg.add(table)
            self._pg.flush()
            self._pg.refresh(table)

            self._logger.debug('Стол обновлён', extra={'id': table_id})

        return table.dump()

    def update_status(
        self,
        table_id: int,
        status: str,
    ) -> Dict[str, Any]:
        """Обновление статуса стола"""

        if status not in self.VALID_STATUSES:
            raise ModuleException(
                f'Invalid status. Must be one of: {", ".join(self.VALID_STATUSES)}',
                {'data': ''},
                400
            )

        with self._pg.begin():
            table = self._pg.query(Table).filter(
                Table.id == table_id
            ).first()

            if not table:
                raise ModuleException(
                    'Table not found',
                    {'data': ''},
                    404
                )

            table.status = status
            self._pg.add(table)
            self._pg.flush()
            self._pg.refresh(table)

            self._logger.debug(
                'Статус стола обновлён',
                extra={'id': table_id, 'status': status}
            )

        return table.dump()

    def deactivate(self, table_id: int) -> Dict[str, Any]:
        """Деактивация стола"""

        with self._pg.begin():
            table = self._pg.query(Table).filter(
                Table.id == table_id
            ).first()

            if not table:
                raise ModuleException(
                    'Table not found',
                    {'data': ''},
                    404
                )

            table.is_active = False
            self._pg.add(table)
            self._pg.flush()
            self._pg.refresh(table)

            self._logger.debug('Стол деактивирован', extra={'id': table_id})

        return table.dump()

    def activate(self, table_id: int) -> Dict[str, Any]:
        """Активация стола"""

        with self._pg.begin():
            table = self._pg.query(Table).filter(
                Table.id == table_id
            ).first()

            if not table:
                raise ModuleException(
                    'Table not found',
                    {'data': ''},
                    404
                )

            table.is_active = True
            self._pg.add(table)
            self._pg.flush()
            self._pg.refresh(table)

            self._logger.debug('Стол активирован', extra={'id': table_id})

        return table.dump()
