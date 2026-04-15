import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import api from '../api/client';
import Layout from '../components/Layout';

interface SalesData {
  total_revenue: number;
  orders_count: number;
  avg_check: number;
  daily_sales: { date: string; revenue: number }[];
}

interface TopDish {
  name: string;
  total_quantity: number;
  total_revenue: number;
}

interface Waiter {
  name: string;
  orders_count: number;
  total_revenue: number;
  avg_check: number;
}

interface StockItem {
  id: number;
  name: string;
  quantity: number;
  min_stock: number;
}

const formatDate = (date: Date) =>
  date.toISOString().split('T')[0];

const addOneDay = (date: Date) => {
  const d = new Date(date);
  d.setDate(d.getDate() + 1);
  return d;
};

const Reports = () => {
  const navigate = useNavigate();

  const [startDate, setStartDate] = useState('2024-01-01');
  const [endDate, setEndDate] = useState(formatDate(addOneDay(new Date())));

  const [sales, setSales] = useState<SalesData | null>(null);
  const [topDishes, setTopDishes] = useState<TopDish[]>([]);
  const [waiters, setWaiters] = useState<Waiter[]>([]);
  const [stockAlerts, setStockAlerts] = useState<StockItem[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);

      const [salesRes, dishesRes, waitersRes, stockRes] = await Promise.all([
        api.get('/analytics/sales', { params: { start: startDate, end: endDate } }),
        api.get('/analytics/top-dishes', { params: { start: startDate, end: endDate } }),
        api.get('/analytics/waiter-stats', { params: { start: startDate, end: endDate } }),
        api.get('/analytics/stock-alerts'),
      ]);

      setSales(salesRes.data);
      setTopDishes(dishesRes.data);
      setWaiters(waitersRes.data);
      setStockAlerts(stockRes.data);

      setError(null);
    } catch (err: any) {
      setError(err.message || 'Ошибка загрузки данных');
    } finally {
      setLoading(false);
    }
  };

  // Быстрые фильтры дат

  const setToday = () => {
    const today = new Date();
    const tomorrow = addOneDay(today);

    setStartDate(formatDate(today));
    setEndDate(formatDate(tomorrow));
  };

  const setLast7Days = () => {
    const today = new Date();
    const end = addOneDay(today);

    const start = new Date(today);
    start.setDate(start.getDate() - 6);

    setStartDate(formatDate(start));
    setEndDate(formatDate(end));
  };

  const setThisMonth = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = addOneDay(now);

    setStartDate(formatDate(start));
    setEndDate(formatDate(end));
  };

  const setLastMonth = () => {
    const now = new Date();

    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastDayPrevMonth = new Date(now.getFullYear(), now.getMonth(), 0);
    const end = addOneDay(lastDayPrevMonth);

    setStartDate(formatDate(start));
    setEndDate(formatDate(end));
  };

  if (loading) {
    return (
      <Layout>
        <div className="text-center py-10">Загрузка...</div>
      </Layout>
    );
  }

  return (
    <Layout>
      {error && (
        <div className="mb-4 p-4 bg-red-100 text-red-600 rounded-lg">
          {error}
        </div>
      )}

      {/* Фильтр */}
      <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="text-xs">С</label>
          <input
            type="date"
            className="block mt-1 p-2 rounded-lg"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>

        <div>
          <label className="text-xs">По</label>
          <input
            type="date"
            className="block mt-1 p-2 rounded-lg"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>

        <button
          onClick={fetchData}
          className="bg-primary text-white px-4 py-2 rounded-lg"
        >
          Применить
        </button>

        <div className="flex gap-2 ml-auto">
          <button onClick={setToday}>Сегодня</button>
          <button onClick={setLast7Days}>Последние 7 дней</button>
          <button onClick={setThisMonth}>Этот месяц</button>
          <button onClick={setLastMonth}>Прошлый месяц</button>
        </div>
      </div>

      {/* Метрики */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card title="Выручка" value={`${sales?.total_revenue ?? 0} ₽`} />
        <Card title="Заказов" value={sales?.orders_count ?? 0} />
        <Card title="Средний чек" value={`${sales?.avg_check?.toFixed(2) ?? 0} ₽`} />
        <Card
          title="Низкий запас"
          value={stockAlerts.length}
          onClick={() => navigate('/menu-stock')}
        />
      </div>

      {/* График */}
      <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm mb-6">
        <h2 className="mb-4 font-bold">График продаж</h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={sales?.daily_sales || []}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip formatter={(value) => [`${value} ₽`, 'Выручка']} />
            <Line type="monotone" dataKey="revenue" stroke="#1c6d25" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Таблицы */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Топ блюда */}
        <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm">
          <h2 className="mb-4 font-bold">Популярные блюда</h2>
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th>Блюдо</th>
                <th>Кол-во</th>
                <th>Выручка</th>
              </tr>
            </thead>
            <tbody>
              {topDishes.map((d, i) => (
                <tr key={i}>
                  <td>{d.name}</td>
                  <td>{d.total_quantity}</td>
                  <td>{d.total_revenue} ₽</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Официанты */}
        <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm">
          <h2 className="mb-4 font-bold">Официанты</h2>
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th>Имя</th>
                <th>Заказов</th>
                <th>Выручка</th>
                <th>Средний чек</th>
              </tr>
            </thead>
            <tbody>
              {waiters.map((w, i) => (
                <tr key={i}>
                  <td>{w.name}</td>
                  <td>{w.orders_count}</td>
                  <td>{w.total_revenue} ₽</td>
                  <td>{w.avg_check.toFixed(2)} ₽</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Склад */}
      <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm mt-6">
        <h2 className="mb-4 font-bold">Сигналы о запасах</h2>

        {stockAlerts.length === 0 ? (
          <p>Нет проблем со складом</p>
        ) : (
          <ul className="space-y-2">
            {stockAlerts.map((item) => (
              <li key={item.id} className="flex justify-between">
                <span>
                  {item.name} ({item.quantity} / {item.min_stock})
                </span>
                <button
                  className="text-primary"
                  onClick={() => navigate('/menu-stock')}
                >
                  Перейти к складу
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Layout>
  );
};

const Card = ({ title, value, onClick }: any) => (
  <div
    onClick={onClick}
    className="bg-surface-container-lowest p-4 rounded-xl shadow-sm cursor-pointer"
  >
    <p className="text-sm text-gray-500">{title}</p>
    <h3 className="text-xl font-bold">{value}</h3>
  </div>
);

export default Reports;
