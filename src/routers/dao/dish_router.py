from flask import Blueprint, request, jsonify

from injectors import services

dish_bp = Blueprint('dish_bp', __name__, url_prefix='/api/dishes')

@dish_bp.route('/', methods=['POST'])
def create_dish():
    data = request.get_json()
    dish = services.dish_dao().create(
        name=data['name'],
        price=data['price'],
        category=data.get('category'),
        description=data.get('description'),
    )
    return jsonify(dish), 201

@dish_bp.route('/', methods=['GET'])
def get_all_dishes():
    dishes = services.dish_dao().get_all()
    return jsonify(dishes), 200

@dish_bp.route('/<int:dish_id>', methods=['GET'])
def get_dish(dish_id):
    dish = services.dish_dao().get_by_id(dish_id)
    return jsonify(dish), 200

@dish_bp.route('/search', methods=['GET'])
def search_dishes():
    name = request.args.get('name', '')
    dishes = services.dish_dao().get_by_name(name)
    return jsonify(dishes), 200

@dish_bp.route('/category/<category>', methods=['GET'])
def get_dishes_by_category(category):
    dishes = services.dish_dao().get_by_category(category)
    return jsonify(dishes), 200

@dish_bp.route('/available', methods=['GET'])
def get_available_dishes():
    dishes = services.dish_dao().get_available()
    return jsonify(dishes), 200

@dish_bp.route('/<int:dish_id>', methods=['PATCH'])
def update_dish(dish_id):
    data = request.get_json()
    dish = services.dish_dao().update(dish_id, **data)
    return jsonify(dish), 200

@dish_bp.route('/<int:dish_id>/toggle-availability', methods=['PATCH'])
def toggle_dish_availability(dish_id):
    dish = services.dish_dao().toggle_availability(dish_id)
    return jsonify(dish), 200

@dish_bp.route('/<int:dish_id>', methods=['DELETE'])
def delete_dish(dish_id):
    dish = services.dish_dao().delete(dish_id)
    return jsonify(dish), 200
