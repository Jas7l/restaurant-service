from flask import Blueprint, request, jsonify

from injectors import services

employee_bp = Blueprint('employee_bp', __name__, url_prefix='/api/employees')

@employee_bp.route('/', methods=['POST'])
def create_employee():
    data = request.get_json()
    employee = services.employee_dao().create(
        name=data['name'],
        role=data.get('role', 'waiter'),
        phone=data.get('phone'),
    )
    return jsonify(employee), 201

@employee_bp.route('/', methods=['GET'])
def get_all_employees():
    employees = services.employee_dao().get_all()
    return jsonify(employees), 200

@employee_bp.route('/<int:employee_id>', methods=['GET'])
def get_employee(employee_id):
    employee = services.employee_dao().get_by_id(employee_id)
    return jsonify(employee), 200

@employee_bp.route('/role/<role>', methods=['GET'])
def get_employees_by_role(role):
    employees = services.employee_dao().get_by_role(role)
    return jsonify(employees), 200

@employee_bp.route('/search', methods=['GET'])
def search_employees():
    name = request.args.get('name', '')
    employees = services.employee_dao().get_by_name(name)
    return jsonify(employees), 200

@employee_bp.route('/<int:employee_id>', methods=['PATCH'])
def update_employee(employee_id):
    data = request.get_json()
    employee = services.employee_dao().update(employee_id, **data)
    return jsonify(employee), 200

@employee_bp.route('/<int:employee_id>', methods=['DELETE'])
def delete_employee(employee_id):
    employee = services.employee_dao().delete(employee_id)
    return jsonify(employee), 200
