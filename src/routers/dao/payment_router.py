from flask import Blueprint, request, jsonify

from injectors import services

payment_bp = Blueprint('payment_bp', __name__, url_prefix='/api/payments')

@payment_bp.route('/', methods=['POST'])
def create_payment():
    data = request.get_json()
    payment = services.payment_dao().create(
        order_id=data['order_id'],
        amount=data['amount'],
        payment_method=data['payment_method'],
    )
    return jsonify(payment), 201

@payment_bp.route('/', methods=['GET'])
def get_all_payments():
    payments = services.payment_dao().get_all()
    return jsonify(payments), 200

@payment_bp.route('/by-order/<int:order_id>', methods=['GET'])
def get_payments_by_order(order_id):
    payments = services.payment_dao().get_by_order_id(order_id)
    return jsonify(payments), 200

@payment_bp.route('/by-period', methods=['GET'])
def get_payments_by_period():
    start_date = request.args.get('start')
    end_date = request.args.get('end')
    payments = services.payment_dao().get_by_period(start_date, end_date)
    return jsonify(payments), 200
