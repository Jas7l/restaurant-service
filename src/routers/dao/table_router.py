from flask import Blueprint, request, jsonify

from injectors import services

table_bp = Blueprint('table_bp', __name__, url_prefix='/api/tables')

@table_bp.route('/', methods=['POST'])
def create_table():
    data = request.get_json()
    table = services.table_dao().create(
        table_number=data['table_number'],
        seats=data.get('seats', 2),
    )
    return jsonify(table), 201

@table_bp.route('/', methods=['GET'])
def get_all_tables():
    tables = services.table_dao().get_all()
    return jsonify(tables), 200

@table_bp.route('/<int:table_id>', methods=['GET'])
def get_table(table_id):
    table = services.table_dao().get_by_id(table_id)
    return jsonify(table), 200

@table_bp.route('/free', methods=['GET'])
def get_free_tables():
    tables = services.table_dao().get_free_tables()
    return jsonify(tables), 200

@table_bp.route('/active', methods=['GET'])
def get_active_tables():
    tables = services.table_dao().get_all_active()
    return jsonify(tables), 200

@table_bp.route('/inactive', methods=['GET'])
def get_inactive_tables():
    tables = services.table_dao().get_all_inactive()
    return jsonify(tables), 200

@table_bp.route('/<int:table_id>', methods=['PATCH'])
def update_table(table_id):
    data = request.get_json()
    table = services.table_dao().update(table_id, **data)
    return jsonify(table), 200

@table_bp.route('/<int:table_id>/status', methods=['PATCH'])
def update_table_status(table_id):
    status = request.args.get('status')
    table = services.table_dao().update_status(table_id, status)
    return jsonify(table), 200

@table_bp.route('/<int:table_id>/deactivate', methods=['PATCH'])
def deactivate_table(table_id):
    table = services.table_dao().deactivate(table_id)
    return jsonify(table), 200

@table_bp.route('/<int:table_id>/activate', methods=['PATCH'])
def activate_table(table_id):
    table = services.table_dao().activate(table_id)
    return jsonify(table), 200
