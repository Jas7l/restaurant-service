from flask import Blueprint, request, jsonify

from injectors import services

recipe_bp = Blueprint('recipe_bp', __name__, url_prefix='/api/recipes')

@recipe_bp.route('/', methods=['GET'])
def get_all_recipes():
    recipes = services.recipe_dao().get_all()
    return jsonify(recipes), 200

@recipe_bp.route('/', methods=['POST'])
def create_recipe():
    data = request.get_json()
    recipe = services.recipe_dao().create(
        dish_id=data['dish_id'],
        product_id=data['product_id'],
        quantity=data['quantity'],
    )
    return jsonify(recipe), 201

@recipe_bp.route('/by-dish/<int:dish_id>', methods=['GET'])
def get_recipes_by_dish(dish_id):
    recipes = services.recipe_dao().get_by_dish_id(dish_id)
    return jsonify(recipes), 200

@recipe_bp.route('/by-product/<int:product_id>', methods=['GET'])
def get_recipes_by_product(product_id):
    recipes = services.recipe_dao().get_by_product_id(product_id)
    return jsonify(recipes), 200

@recipe_bp.route('/<int:recipe_id>', methods=['PATCH'])
def update_recipe(recipe_id):
    data = request.get_json()
    recipe = services.recipe_dao().update(recipe_id, quantity=data['quantity'])
    return jsonify(recipe), 200

@recipe_bp.route('/<int:recipe_id>', methods=['DELETE'])
def delete_recipe(recipe_id):
    recipe = services.recipe_dao().delete(recipe_id)
    return jsonify(recipe), 200
