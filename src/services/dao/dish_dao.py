from typing import Dict, List, Any

from base_module.models import ModuleException
from base_module.models.logger import ClassesLoggerAdapter
from models.dish import Dish
from sqlalchemy.orm import Session as PGSession


class DishDAO:
    """DAO для работы с блюдами"""

    def __init__(self, pg_connection: PGSession):
        self._pg = pg_connection
        self._logger = ClassesLoggerAdapter.create(self)

    def create(
        self,
        name: str,
        price: float,
        category: str = None,
        description: str = None,
    ) -> Dict[str, Any]:
        """Создание нового блюда"""

        with self._pg.begin():
            dish = Dish(
                name=name,
                price=price,
                category=category,
                description=description,
                is_available=True,
            )
            self._pg.add(dish)
            self._pg.flush()
            self._pg.refresh(dish)

            self._logger.debug(
                'Блюдо успешно создано',
                extra={'name': name, 'id': dish.id}
            )

        return dish.dump()

    def get_by_id(self, dish_id: int) -> Dict[str, Any]:
        """Получение блюда по ID"""

        with self._pg.begin():
            dish = self._pg.query(Dish).filter(
                Dish.id == dish_id
            ).first()

            if not dish:
                raise ModuleException(
                    'Dish not found',
                    {'data': ''},
                    404
                )

            self._logger.debug('Блюдо получено', extra={'id': dish_id})
            return dish.dump()

    def get_all(self) -> List[Dict[str, Any]]:
        """Получение всех блюд"""

        with self._pg.begin():
            dishes = self._pg.query(Dish).all()

            self._logger.debug(f'Получено {len(dishes)} блюд')
            return [d.dump() for d in dishes]

    def get_by_name(
        self,
        name: str,
        partial: bool = True,
    ) -> List[Dict[str, Any]]:
        """Получение блюда по названию"""

        with self._pg.begin():
            query = self._pg.query(Dish)

            if partial:
                query = query.filter(Dish.name.ilike(f'%{name}%'))
            else:
                query = query.filter(Dish.name == name)

            dishes = query.all()

            self._logger.debug(
                f'Найдено {len(dishes)} блюд по названию',
                extra={'name': name}
            )
            return [d.dump() for d in dishes]

    def get_by_category(self, category: str) -> List[Dict[str, Any]]:
        """Получение блюд по категории"""

        with self._pg.begin():
            dishes = self._pg.query(Dish).filter(
                Dish.category == category
            ).all()

            self._logger.debug(
                f'Найдено {len(dishes)} блюд в категории',
                extra={'category': category}
            )
            return [d.dump() for d in dishes]

    def get_available(self) -> List[Dict[str, Any]]:
        """Получение доступных блюд"""

        with self._pg.begin():
            dishes = self._pg.query(Dish).filter(
                Dish.is_available == True
            ).all()

            self._logger.debug(f'Получено {len(dishes)} доступных блюд')
            return [d.dump() for d in dishes]

    def update(
        self,
        dish_id: int,
        **kwargs,
    ) -> Dict[str, Any]:
        """Обновление блюда"""

        with self._pg.begin():
            dish = self._pg.query(Dish).filter(
                Dish.id == dish_id
            ).first()

            if not dish:
                raise ModuleException(
                    'Dish not found',
                    {'data': ''},
                    404
                )

            for key, value in kwargs.items():
                if hasattr(dish, key) and value is not None:
                    setattr(dish, key, value)

            self._pg.add(dish)
            self._pg.flush()
            self._pg.refresh(dish)

            self._logger.debug('Блюдо обновлено', extra={'id': dish_id})

        return dish.dump()

    def toggle_availability(self, dish_id: int) -> Dict[str, Any]:
        """Включение/отключение блюда"""

        with self._pg.begin():
            dish = self._pg.query(Dish).filter(
                Dish.id == dish_id
            ).first()

            if not dish:
                raise ModuleException(
                    'Dish not found',
                    {'data': ''},
                    404
                )

            dish.is_available = not dish.is_available
            self._pg.add(dish)
            self._pg.flush()
            self._pg.refresh(dish)

            self._logger.debug(
                'Доступность блюда изменена',
                extra={
                    'id': dish_id,
                    'is_available': dish.is_available
                }
            )

        return dish.dump()

    def delete(self, dish_id: int) -> Dict[str, Any]:
        """Удаление блюда"""

        with self._pg.begin():
            dish = self._pg.query(Dish).filter(
                Dish.id == dish_id
            ).first()

            if not dish:
                raise ModuleException(
                    'Dish not found',
                    {'data': ''},
                    404
                )

            dish_dict = dish.dump()
            self._pg.delete(dish)

            self._logger.debug('Блюдо удалено', extra={'id': dish_id})

        return dish_dict
