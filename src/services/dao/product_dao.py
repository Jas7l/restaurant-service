from typing import Dict, List, Any

import sqlalchemy as sa
from decimal import Decimal
from base_module.models import ModuleException
from base_module.models.logger import ClassesLoggerAdapter
from models.product import Product
from sqlalchemy.orm import Session as PGSession


class ProductDAO:
    """DAO для работы с продуктами"""

    def __init__(self, pg_connection: PGSession):
        self._pg = pg_connection
        self._logger = ClassesLoggerAdapter.create(self)

    def create(
        self,
        name: str,
        unit: str,
        price: float,
        min_stock: float = 0,
    ) -> Dict[str, Any]:
        """Создание нового продукта"""

        with self._pg.begin():
            product = Product(
                name=name,
                unit=unit,
                price=price,
                min_stock=min_stock,
                quantity=0,
            )
            self._pg.add(product)
            self._pg.flush()
            self._pg.refresh(product)

            self._logger.debug(
                'Продукт успешно создан',
                extra={'name': name, 'id': product.id}
            )

        return product.dump()

    def get_by_id(self, product_id: int) -> Dict[str, Any]:
        """Получение продукта по ID"""

        with self._pg.begin():
            product = self._pg.query(Product).filter(
                Product.id == product_id
            ).first()

            if not product:
                raise ModuleException(
                    'Product not found',
                    {'data': ''},
                    404
                )

            self._logger.debug('Продукт получен', extra={'id': product_id})
            return product.dump()

    def get_all(self) -> List[Dict[str, Any]]:
        """Получение всех продуктов"""

        with self._pg.begin():
            products = self._pg.query(Product).all()

            self._logger.debug(f'Получено {len(products)} продуктов')
            return [p.dump() for p in products]

    def get_by_name(
        self,
        name: str,
        partial: bool = True,
    ) -> List[Dict[str, Any]]:
        """Получение продукта по названию"""

        with self._pg.begin():
            query = self._pg.query(Product)

            if partial:
                query = query.filter(Product.name.ilike(f'%{name}%'))
            else:
                query = query.filter(Product.name == name)

            products = query.all()

            self._logger.debug(
                f'Найдено {len(products)} продуктов по названию',
                extra={'name': name}
            )
            return [p.dump() for p in products]

    def get_low_stock(self) -> List[Dict[str, Any]]:
        """Получение продуктов с низким запасом"""

        with self._pg.begin():
            products = self._pg.query(Product).filter(
                Product.quantity < Product.min_stock
            ).all()

            self._logger.debug(
                f'Найдено {len(products)} продуктов с низким запасом'
            )
            return [p.dump() for p in products]

    def update(
        self,
        product_id: int,
        **kwargs,
    ) -> Dict[str, Any]:
        """Обновление продукта"""

        with self._pg.begin():
            product = self._pg.query(Product).filter(
                Product.id == product_id
            ).first()

            if not product:
                raise ModuleException(
                    'Product not found',
                    {'data': ''},
                    404
                )

            for key, value in kwargs.items():
                if hasattr(product, key) and value is not None:
                    setattr(product, key, value)

            self._pg.add(product)
            self._pg.flush()
            self._pg.refresh(product)

            self._logger.debug(
                'Продукт обновлён',
                extra={'id': product_id}
            )

        return product.dump()

    def update_quantity(
        self,
        product_id: int,
        quantity_change: float,
    ) -> Dict[str, Any]:
        """Изменение количества продукта"""

        with self._pg.begin():
            product = self._pg.query(Product).filter(
                Product.id == product_id
            ).first()

            if not product:
                raise ModuleException(
                    'Product not found',
                    {'data': ''},
                    404
                )

            new_quantity = Decimal(str(product.quantity or 0)) + Decimal(str(quantity_change))

            if new_quantity < 0:
                raise ModuleException(
                    'Insufficient stock',
                    {
                        'data': {
                            'current_quantity': product.quantity,
                            'requested_change': quantity_change,
                        }
                    },
                    409
                )

            product.quantity = new_quantity
            self._pg.add(product)
            self._pg.flush()
            self._pg.refresh(product)

            self._logger.debug(
                'Количество продукта обновлено',
                extra={
                    'id': product_id,
                    'change': quantity_change,
                    'new_quantity': new_quantity
                }
            )

        return product.dump()

    def delete(self, product_id: int) -> Dict[str, Any]:
        """Удаление продукта"""

        with self._pg.begin():
            product = self._pg.query(Product).filter(
                Product.id == product_id
            ).first()

            if not product:
                raise ModuleException(
                    'Product not found',
                    {'data': ''},
                    404
                )

            product_dict = product.dump()
            self._pg.delete(product)

            self._logger.debug('Продукт удалён', extra={'id': product_id})

        return product_dict

