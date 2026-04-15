from flask import Blueprint, request, jsonify

from injectors import services

stock_movement_bp = Blueprint('stock_movement_bp', __name__, url_prefix='/api/stock-movements')

@stock_movement_bp.route('/', methods=['POST'])
def create_stock_movement():
    data = request.get_json()
    movement = services.stock_movement_dao().create(
        product_id=data['product_id'],
        quantity=data['quantity'],
        price=data['price'],
    )
    return jsonify(movement), 201

@stock_movement_bp.route('/', methods=['GET'])
def get_all_stock_movements():
    movements = services.stock_movement_dao().get_all()
    return jsonify(movements), 200

@stock_movement_bp.route('/by-product/<int:product_id>', methods=['GET'])
def get_movements_by_product(product_id):
    movements = services.stock_movement_dao().get_by_product_id(product_id)
    return jsonify(movements), 200

@stock_movement_bp.route('/by-period', methods=['GET'])
def get_movements_by_period():
    start_date = request.args.get('start')
    end_date = request.args.get('end')
    movements = services.stock_movement_dao().get_by_period(start_date, end_date)
    return jsonify(movements), 200
