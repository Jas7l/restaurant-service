from flask import Blueprint, request, jsonify

from injectors import services

product_bp = Blueprint('product_bp', __name__, url_prefix='/api/products')

@product_bp.route('/', methods=['POST'])
def create_product():
    data = request.get_json()
    product = services.product_dao().create(
        name=data['name'],
        unit=data['unit'],
        price=data['price'],
        min_stock=data.get('min_stock', 0),
    )
    return jsonify(product), 201

@product_bp.route('/', methods=['GET'])
def get_all_products():
    products = services.product_dao().get_all()
    return jsonify(products), 200

@product_bp.route('/<int:product_id>', methods=['GET'])
def get_product(product_id):
    product = services.product_dao().get_by_id(product_id)
    return jsonify(product), 200

@product_bp.route('/search', methods=['GET'])
def search_products():
    name = request.args.get('name', '')
    products = services.product_dao().get_by_name(name)
    return jsonify(products), 200

@product_bp.route('/low-stock', methods=['GET'])
def get_low_stock_products():
    products = services.product_dao().get_low_stock()
    return jsonify(products), 200

@product_bp.route('/<int:product_id>', methods=['PATCH'])
def update_product(product_id):
    data = request.get_json()
    product = services.product_dao().update(product_id, **data)
    return jsonify(product), 200

@product_bp.route('/<int:product_id>/quantity', methods=['PATCH'])
def update_product_quantity(product_id):
    change = float(request.args.get('change', 0))
    product = services.product_dao().update_quantity(product_id, change)
    return jsonify(product), 200

@product_bp.route('/<int:product_id>', methods=['DELETE'])
def delete_product(product_id):
    product = services.product_dao().delete(product_id)
    return jsonify(product), 200
