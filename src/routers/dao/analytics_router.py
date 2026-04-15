from flask import Blueprint, request, jsonify

from injectors import services

analytics_bp = Blueprint('analytics_bp', __name__, url_prefix='/api/analytics')


@analytics_bp.route('/sales', methods=['GET'])
def get_sales():
    """
    Получение статистики по продажам за период
    
    Query Parameters:
        start: Начальная дата (YYYY-MM-DD)
        end: Конечная дата (YYYY-MM-DD)
    """
    start = request.args.get('start')
    end = request.args.get('end')
    
    if not start or not end:
        return jsonify({
            'error': 'Missing required parameters',
            'message': 'Требуются параметры: start, end (YYYY-MM-DD)'
        }), 400
    
    result = services.analytics_dao().get_sales_by_period(start, end)
    return jsonify(result), 200


@analytics_bp.route('/top-dishes', methods=['GET'])
def get_top_dishes():
    """
    Получение топ блюд по объему продаж
    
    Query Parameters:
        start: Начальная дата (YYYY-MM-DD)
        end: Конечная дата (YYYY-MM-DD)
        limit: Количество блюд (по умолчанию 5)
    """
    start = request.args.get('start')
    end = request.args.get('end')
    limit = request.args.get('limit', 5, type=int)
    
    if not start or not end:
        return jsonify({
            'error': 'Missing required parameters',
            'message': 'Требуются параметры: start, end (YYYY-MM-DD)'
        }), 400
    
    result = services.analytics_dao().get_top_dishes(start, end, limit)
    return jsonify(result), 200


@analytics_bp.route('/waiter-stats', methods=['GET'])
def get_waiter_stats():
    """
    Получение статистики по официантам
    
    Query Parameters:
        start: Начальная дата (YYYY-MM-DD)
        end: Конечная дата (YYYY-MM-DD)
    """
    start = request.args.get('start')
    end = request.args.get('end')
    
    if not start or not end:
        return jsonify({
            'error': 'Missing required parameters',
            'message': 'Требуются параметры: start, end (YYYY-MM-DD)'
        }), 400
    
    result = services.analytics_dao().get_waiter_stats(start, end)
    return jsonify(result), 200


@analytics_bp.route('/stock-alerts', methods=['GET'])
def get_stock_alerts():
    """
    Получение продуктов с низким уровнем запаса
    """
    result = services.analytics_dao().get_stock_alerts()
    return jsonify(result), 200


@analytics_bp.route('/orders-daily', methods=['GET'])
def get_orders_daily():
    """
    Получение статистики по заказам по дням
    
    Query Parameters:
        start: Начальная дата (YYYY-MM-DD)
        end: Конечная дата (YYYY-MM-DD)
    """
    start = request.args.get('start')
    end = request.args.get('end')
    
    if not start or not end:
        return jsonify({
            'error': 'Missing required parameters',
            'message': 'Требуются параметры: start, end (YYYY-MM-DD)'
        }), 400
    
    result = services.analytics_dao().get_orders_daily_stats(start, end)
    return jsonify(result), 200

