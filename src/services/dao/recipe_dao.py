from typing import Dict, List, Any

from base_module.models import ModuleException
from base_module.models.logger import ClassesLoggerAdapter
from models.recipe import Recipe
from models.product import Product
from models.dish import Dish
from sqlalchemy.orm import Session as PGSession


class RecipeDAO:
    """DAO для работы с рецептурой"""

    def __init__(self, pg_connection: PGSession):
        self._pg = pg_connection
        self._logger = ClassesLoggerAdapter.create(self)

    def create(
        self,
        dish_id: int,
        product_id: int,
        quantity: float,
    ) -> Dict[str, Any]:
        """Создание нового рецепта"""

        with self._pg.begin():
            # Проверяем существование блюда
            dish = self._pg.query(Dish).filter(Dish.id == dish_id).first()
            if not dish:
                raise ModuleException(
                    'Dish not found',
                    {'data': ''},
                    404
                )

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

            recipe = Recipe(
                dish_id=dish_id,
                product_id=product_id,
                quantity=quantity,
            )
            self._pg.add(recipe)
            self._pg.flush()
            self._pg.refresh(recipe)

            self._logger.debug(
                'Рецепт успешно создан',
                extra={
                    'dish_id': dish_id,
                    'product_id': product_id,
                    'id': recipe.id
                }
            )

        return recipe.dump()

    def get_by_dish_id(self, dish_id: int) -> List[Dict[str, Any]]:
        """Получение всех ингредиентов блюда"""

        with self._pg.begin():
            recipes = self._pg.query(Recipe).filter(
                Recipe.dish_id == dish_id
            ).all()

            self._logger.debug(
                f'Получено {len(recipes)} ингредиентов для блюда',
                extra={'dish_id': dish_id}
            )
            return [r.dump() for r in recipes]

    def get_by_product_id(self, product_id: int) -> List[Dict[str, Any]]:
        """Получение всех блюд где используется продукт"""

        with self._pg.begin():
            recipes = self._pg.query(Recipe).filter(
                Recipe.product_id == product_id
            ).all()

            self._logger.debug(
                f'Получено {len(recipes)} блюд с этим продуктом',
                extra={'product_id': product_id}
            )
            return [r.dump() for r in recipes]

    def get_all(self) -> List[Dict[str, Any]]:
        """Получение всех рецептов"""

        with self._pg.begin():
            recipes = self._pg.query(Recipe).all()

            self._logger.debug(f'Получено {len(recipes)} рецептов')
            return [r.dump() for r in recipes]

    def update(
        self,
        recipe_id: int,
        quantity: float,
    ) -> Dict[str, Any]:
        """Обновление количества в рецепте"""

        with self._pg.begin():
            recipe = self._pg.query(Recipe).filter(
                Recipe.id == recipe_id
            ).first()

            if not recipe:
                raise ModuleException(
                    'Recipe not found',
                    {'data': ''},
                    404
                )

            recipe.quantity = quantity
            self._pg.add(recipe)
            self._pg.flush()
            self._pg.refresh(recipe)

            self._logger.debug(
                'Рецепт обновлён',
                extra={'id': recipe_id, 'quantity': quantity}
            )

        return recipe.dump()

    def delete(self, recipe_id: int) -> Dict[str, Any]:
        """Удаление рецепта"""

        with self._pg.begin():
            recipe = self._pg.query(Recipe).filter(
                Recipe.id == recipe_id
            ).first()

            if not recipe:
                raise ModuleException(
                    'Recipe not found',
                    {'data': ''},
                    404
                )

            recipe_dict = recipe.dump()
            self._pg.delete(recipe)

            self._logger.debug('Рецепт удалён', extra={'id': recipe_id})

        return recipe_dict

    def _recipe_to_dict(self, recipe: Recipe) -> Dict[str, Any]:
        """Преобразование рецепта в словарь"""
        return {
            'id': recipe.id,
            'dish_id': recipe.dish_id,
            'product_id': recipe.product_id,
            'quantity': recipe.quantity,
        }
