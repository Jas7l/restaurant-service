from flask import Blueprint, request, jsonify

from injectors import services

order_bp = Blueprint('order_bp', __name__, url_prefix='/api/orders')

@order_bp.route('/', methods=['POST'])
def create_order():
    data = request.get_json()
    order = services.order_dao().create(
        table_id=data['table_id'],
        waiter_id=data['waiter_id'],
    )
    return jsonify(order), 201

@order_bp.route('/', methods=['GET'])
def get_all_orders():
    orders = services.order_dao().get_all()
    return jsonify(orders), 200

@order_bp.route('/<int:order_id>', methods=['GET'])
def get_order(order_id):
    order = services.order_dao().get_by_id(order_id)
    return jsonify(order), 200

@order_bp.route('/table/<int:table_id>', methods=['GET'])
def get_orders_by_table(table_id):
    orders = services.order_dao().get_by_table_id(table_id)
    return jsonify(orders), 200

@order_bp.route('/table/<int:table_id>/active', methods=['GET'])
def get_active_orders_by_table(table_id):
    orders = services.order_dao().get_active_by_table(table_id)
    return jsonify(orders), 200

@order_bp.route('/active', methods=['GET'])
def get_all_active_orders():
    orders = services.order_dao().get_all_active()
    return jsonify(orders), 200

@order_bp.route('/waiter/<int:waiter_id>', methods=['GET'])
def get_orders_by_waiter(waiter_id):
    start_date = request.args.get('start')
    end_date = request.args.get('end')
    orders = services.order_dao().get_by_waiter(waiter_id, start_date, end_date)
    return jsonify(orders), 200

@order_bp.route('/<int:order_id>/status', methods=['PATCH'])
def update_order_status(order_id):
    status = request.args.get('status')
    order = services.order_dao().update_status(order_id, status)
    return jsonify(order), 200

@order_bp.route('/<int:order_id>', methods=['DELETE'])
def delete_order(order_id):
    order = services.order_dao().delete(order_id)
    return jsonify(order), 200
