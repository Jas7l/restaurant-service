from flask import Blueprint, request, jsonify

from injectors import services

order_item_bp = Blueprint('order_item_bp', __name__, url_prefix='/api/order-items')

@order_item_bp.route('/', methods=['POST'])
def create_order_item():
    data = request.get_json()
    order_item = services.order_item_dao().create(
        order_id=data['order_id'],
        dish_id=data['dish_id'],
        quantity=data['quantity'],
        price_at_order=data['price_at_order'],
    )
    return jsonify(order_item), 201

@order_item_bp.route('/', methods=['GET'])
def get_all_order_items():
    order_items = services.order_item_dao().get_all()
    return jsonify(order_items), 200

@order_item_bp.route('/by-order/<int:order_id>', methods=['GET'])
def get_order_items_by_order(order_id):
    order_items = services.order_item_dao().get_by_order_id(order_id)
    return jsonify(order_items), 200

@order_item_bp.route('/<int:order_item_id>', methods=['PATCH'])
def update_order_item_quantity(order_item_id):
    data = request.get_json()
    order_item = services.order_item_dao().update_quantity(order_item_id, data['quantity'])
    return jsonify(order_item), 200

@order_item_bp.route('/<int:order_item_id>', methods=['DELETE'])
def delete_order_item(order_item_id):
    order_item = services.order_item_dao().delete(order_item_id)
    return jsonify(order_item), 200
