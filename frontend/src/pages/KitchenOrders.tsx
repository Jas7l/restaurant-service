import { useState, useEffect } from 'react';
import api from '../api/client';
import { Order, OrderItemWithDish, Dish, Employee, Table } from '../types';
import { normalizeOrder, normalizeDish, normalizeEmployee, normalizeTable } from '../utils/normalizers';
import Layout from '../components/Layout';

interface ActiveOrder extends Order {
  table_number: number;
  waiter_name: string;
  items: OrderItemWithDish[];
}

const KitchenOrders = () => {
  const [orders, setOrders] = useState<ActiveOrder[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<ActiveOrder | null>(null);
  const [showAddDishModal, setShowAddDishModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [newDishId, setNewDishId] = useState<number | null>(null);
  const [newQuantity, setNewQuantity] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'qr'>('cash');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'open' | 'preparing' | 'ready'>('all');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [ordersRes, dishesRes, employeesRes, tablesRes] = await Promise.all([
        api.get('/orders/active'),
        api.get('/dishes/available'),
        api.get('/employees'),
        api.get('/tables'),
      ]);

      const normalizedOrders = ordersRes.data.map(normalizeOrder);
      const activeOrders: ActiveOrder[] = [];

      for (const order of normalizedOrders) {
        const itemsRes = await api.get(`/order-items/by-order/${order.id}`);
        const table = tablesRes.data.find((t: any) => t.id === order.table_id);
        const waiter = employeesRes.data.find((e: any) => e.id === order.waiter_id);
        activeOrders.push({
          ...order,
          table_number: table?.table_number || 0,
          waiter_name: waiter?.name || 'Неизвестно',
          items: itemsRes.data || [],
        });
      }

      setOrders(activeOrders);
      setDishes(dishesRes.data.map(normalizeDish));
      setEmployees(employeesRes.data.map(normalizeEmployee));
      setTables(tablesRes.data.map(normalizeTable));
      setError(null);
    } catch (err: any) {
      console.error('Failed to load data:', err);
      setError(err.message || 'Ошибка при загрузке данных');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (orderId: number, newStatus: string) => {
    try {
      const res = await api.patch(`/orders/${orderId}/status?status=${newStatus}`);
      if (res.status >= 200 && res.status < 300) {
        setSuccessMessage('Статус заказа обновлён');
        fetchData();
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        setError('Ошибка при обновлении статуса');
      }
    } catch (err: any) {
      console.error('Failed to update order status:', err);

      // Обработка ошибок при проверке ингредиентов
      if (err.response?.status === 409 && err.response?.data?.details?.ingredients) {
        const missingIngredients = err.response.data.details.ingredients;
        const ingredientsList = missingIngredients
          .map((item: any) => `${item.name} (${item.unit}): не хватает ${item.shortage.toFixed(2)}, в наличии ${item.available.toFixed(2)}`)
          .join('\n');
        setError(`Недостаточно ингредиентов:\n${ingredientsList}`);
      } else {
        setError(err.response?.data?.error || err.message || 'Ошибка при обновлении статуса');
      }
    }
  };

  const handleAddDish = async () => {
    if (!selectedOrder || !newDishId) return;
    const dish = dishes.find(d => d.id === newDishId);
    if (!dish) return;

    try {
      const res = await api.post('/order-items', {
        order_id: selectedOrder.id,
        dish_id: newDishId,
        quantity: newQuantity,
        price_at_order: dish.price,
      });
      if (res.status >= 200 && res.status < 300) {
        setShowAddDishModal(false);
        setNewDishId(null);
        setNewQuantity(1);
        fetchData();
        setSuccessMessage('Блюдо добавлено');
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        setError('Ошибка при добавлении блюда');
      }
    } catch (err: any) {
      console.error('Failed to add dish:', err);
      setError(err.message || 'Ошибка при добавлении блюда');
    }
  };

  const handleUpdateQuantity = async (itemId: number, newQuantity: number) => {
    if (newQuantity < 1 || newQuantity > 99) return;
    try {
      const res = await api.patch(`/order-items/${itemId}`, { quantity: newQuantity });
      if (res.status >= 200 && res.status < 300) {
        fetchData();
      } else {
        setError('Ошибка при обновлении количества');
      }
    } catch (err: any) {
      console.error('Failed to update quantity:', err);
      setError(err.message || 'Ошибка при обновлении количества');
    }
  };

  const handleDeleteItem = async (itemId: number) => {
    try {
      const res = await api.delete(`/order-items/${itemId}`);
      if (res.status >= 200 && res.status < 300) {
        fetchData();
        setSuccessMessage('Блюдо удалено');
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        setError('Ошибка при удалении блюда');
      }
    } catch (err: any) {
      console.error('Failed to delete item:', err);
      setError(err.message || 'Ошибка при удалении блюда');
    }
  };

  const handleCloseOrder = async () => {
    if (!selectedOrder) return;
    try {
      const res = await api.post('/payments', {
        order_id: selectedOrder.id,
        amount: selectedOrder.total_amount,
        payment_method: paymentMethod,
      });
      if (res.status >= 200 && res.status < 300) {
        await handleStatusChange(selectedOrder.id, 'closed');
        await api.patch(`/tables/${selectedOrder.table_id}/status?status=free`);
        setShowPaymentModal(false);
        setSelectedOrder(null);
        setSuccessMessage('Заказ закрыт');
        fetchData();
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        setError('Ошибка при закрытии заказа');
      }
    } catch (err: any) {
      console.error('Failed to close order:', err);
      setError(err.message || 'Ошибка при закрытии заказа');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-gray-500';
      case 'preparing': return 'bg-blue-500';
      case 'ready': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const getCardBorder = (status: string) => {
    switch (status) {
      case 'open': return 'border-gray-300';
      case 'preparing': return 'border-blue-300';
      case 'ready': return 'border-green-300';
      default: return 'border-gray-300';
    }
  };

  const getActionButton = (order: ActiveOrder) => {
    switch (order.status) {
      case 'open':
        return (
          <button
            className="bg-green-500 text-white px-4 py-2 rounded-lg font-bold hover:bg-green-600 transition-colors flex items-center gap-2"
            onClick={() => handleStatusChange(order.id, 'preparing')}
          >
            <span className="material-symbols-outlined">arrow_forward</span>
            Начать готовку
          </button>
        );
      case 'preparing':
        return (
          <button
            className="bg-blue-500 text-white px-4 py-2 rounded-lg font-bold hover:bg-blue-600 transition-colors"
            onClick={() => handleStatusChange(order.id, 'ready')}
          >
            Заказ готов
          </button>
        );
      case 'ready':
        return (
          <button
            className="bg-green-500 text-white px-4 py-2 rounded-lg font-bold hover:bg-green-600 transition-colors"
            onClick={() => {
              setSelectedOrder(order);
              setShowPaymentModal(true);
            }}
          >
            Оплатить
          </button>
        );
      default:
        return null;
    }
  };

  const filteredOrders = orders.filter(order => order.status !== 'closed').filter(order => {
    const matchesTab = activeTab === 'all' || order.status === activeTab;
    const matchesSearch = searchQuery === '' ||
      order.id.toString().includes(searchQuery) ||
      order.table_number.toString().includes(searchQuery);
    return matchesTab && matchesSearch;
  });

  const getTimeAgo = (dateString: string) => {
    const now = new Date();
    const orderTime = new Date(dateString);
    const diffMs = now.getTime() - orderTime.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    return `${diffMins} мин назад`;
  };

  // Группировка блюд по категориям
  const groupedDishes = dishes.reduce((acc, dish) => {
    const category = dish.category || 'Другое';
    if (!acc[category]) acc[category] = [];
    acc[category].push(dish);
    return acc;
  }, {} as Record<string, Dish[]>);

  if (loading) return <Layout><div className="text-center py-8">Загрузка...</div></Layout>;

  return (
    <Layout>
      {error && (
        <div className="mb-4 p-4 bg-error-container/20 border border-error rounded-lg text-error">
          {error}
          <button className="float-right ml-4" onClick={() => setError(null)}>✕</button>
        </div>
      )}
      {successMessage && (
        <div className="mb-4 p-4 bg-primary/20 border border-primary rounded-lg text-primary">
          {successMessage}
        </div>
      )}

      <header className="flex justify-between items-end mb-10">
        <div>
          <h1 className="text-4xl font-headline font-extrabold tracking-tight text-on-surface">Активные заказы</h1>
          <p className="text-on-surface-variant font-medium mt-1">Активных заказов: {filteredOrders.length}</p>
        </div>
        <button
          className="flex items-center gap-2 bg-primary text-on-primary px-6 py-3 rounded-xl font-headline font-bold shadow-lg shadow-primary/20 hover:scale-[0.98] transition-transform"
          onClick={fetchData}
        >
          <span className="material-symbols-outlined">refresh</span>
          Обновить
        </button>
      </header>

      <div className="mb-6">
        <div className="flex gap-2 mb-4">
          {['all', 'open', 'preparing', 'ready'].map(tab => (
            <button
              key={tab}
              className={`px-4 py-2 rounded-lg font-bold ${
                activeTab === tab ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface-variant'
              }`}
              onClick={() => setActiveTab(tab as any)}
            >
              {tab === 'all' ? 'Все' : tab === 'open' ? 'Открыты' : tab === 'preparing' ? 'Готовятся' : 'Готовы'}
            </button>
          ))}
        </div>
        <input
          type="text"
          placeholder="Поиск по номеру заказа или стола..."
          className="w-full h-12 pl-4 pr-4 bg-surface-container-high border-none rounded-xl font-bold"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredOrders.map((order) => (
          <div
            key={order.id}
            className={`bg-surface-container-lowest p-6 rounded-xl shadow-sm border-l-4 ${getCardBorder(order.status)}`}
          >
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-headline font-extrabold">Заказ №{order.id}</h3>
                <p className="text-sm text-on-surface-variant">Стол {order.table_number} • {getTimeAgo(order.order_time)}</p>
                <p className="text-sm text-on-surface-variant">Официант: {order.waiter_name}</p>
              </div>
              <div className={`px-3 py-1 text-xs font-bold rounded-full ${getStatusColor(order.status)} text-white`}>
                {order.status === 'open' ? 'Открыт' : order.status === 'preparing' ? 'Готовится' : 'Готов'}
              </div>
            </div>

            {order.status !== 'open' && (
              <div className="space-y-2 mb-4">
                {order.items.map((item) => (
                  <div key={item.id} className="flex justify-between items-center p-2 bg-surface-container-high rounded-lg">
                    <div className="flex-1">
                      <p className="font-bold text-sm">{item.dish_name}</p>
                      <p className="text-xs text-on-surface-variant">{parseFloat(item.price_at_order.toString()).toFixed(2)} ₽</p>
                    </div>
                    {(order.status === 'preparing' || order.status === 'ready') ? (
                      <div className="flex items-center gap-2">
                        <button
                          className="w-8 h-8 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600"
                          onClick={() => handleDeleteItem(item.id)}
                        >
                          <span className="material-symbols-outlined text-sm">delete</span>
                        </button>
                        <button
                          className="w-8 h-8 bg-gray-500 text-white rounded-full flex items-center justify-center hover:bg-gray-600"
                          onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                        >
                          -
                        </button>
                        <span className="w-8 text-center font-bold">{item.quantity}</span>
                        <button
                          className="w-8 h-8 bg-gray-500 text-white rounded-full flex items-center justify-center hover:bg-gray-600"
                          onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                        >
                          +
                        </button>
                      </div>
                    ) : (
                      <span className="font-bold">x{item.quantity}</span>
                    )}
                    <span className="font-bold ml-2">{(item.quantity * parseFloat(item.price_at_order.toString())).toFixed(2)} ₽</span>
                  </div>
                ))}
              </div>
            )}

            {(order.status === 'preparing' || order.status === 'ready') && (
              <button
                className="w-full bg-primary text-on-primary py-2 rounded-lg font-bold mb-4 hover:bg-primary/80 transition-colors"
                onClick={() => {
                  setSelectedOrder(order);
                  setShowAddDishModal(true);
                }}
              >
                Добавить блюдо
              </button>
            )}

            <div className="flex justify-between items-center">
              <span className="text-lg font-headline font-black">Итого: {parseFloat(order.total_amount.toString()).toFixed(2)} ₽</span>
              {getActionButton(order)}
            </div>
          </div>
        ))}
      </div>

      {/* Модальное окно добавления блюда */}
      {showAddDishModal && selectedOrder && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden ring-1 ring-black/10">
            <div className="p-6 bg-primary text-on-primary flex justify-between items-center">
              <div>
                <h3 className="font-headline font-extrabold text-xl">Добавить блюдо в заказ №{selectedOrder.id}</h3>
                <p className="text-xs font-medium opacity-80 uppercase tracking-widest">Выберите блюдо и количество</p>
              </div>
              <button className="p-2 hover:bg-white/10 rounded-full transition-colors" onClick={() => setShowAddDishModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-8">
               <div className="mb-8">
                 <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-3">Блюдо</label>
                 <div className="relative">
                   <select
                     className="w-full h-14 pl-4 pr-12"
                     value={newDishId || ''}
                     onChange={(e) => setNewDishId(Number(e.target.value))}
                   >
                     <option value="">Выберите блюдо</option>
                     {Object.entries(groupedDishes).map(([category, categoryDishes]) => (
                       <optgroup key={category} label={category}>
                         {categoryDishes.map(dish => (
                           <option key={dish.id} value={dish.id}>{dish.name} - {parseFloat(dish.price.toString()).toFixed(2)} ₽</option>
                         ))}
                       </optgroup>
                     ))}
                   </select>
                   <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant">expand_more</span>
                 </div>
               </div>
              <div className="mb-8">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-3">Количество</label>
                <input
                  type="number"
                  className="w-full h-14 pl-4 pr-4 bg-surface-container-high border-none rounded-xl font-bold"
                  value={newQuantity}
                  onChange={(e) => setNewQuantity(Number(e.target.value))}
                  min="1"
                  max="99"
                />
              </div>
              <button
                className="w-full bg-primary text-on-primary py-5 rounded-xl font-headline font-extrabold text-lg flex items-center justify-center gap-3 shadow-xl shadow-primary/30 hover:translate-y-[-2px] active:translate-y-0 transition-all"
                onClick={handleAddDish}
              >
                <span className="material-symbols-outlined">add</span>
                Добавить в заказ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно оплаты */}
      {showPaymentModal && selectedOrder && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden ring-1 ring-black/10">
            <div className="p-6 bg-secondary text-on-secondary flex justify-between items-center">
              <div>
                <h3 className="font-headline font-extrabold text-xl">Оплата заказа №{selectedOrder.id}</h3>
                <p className="text-xs font-medium opacity-80 uppercase tracking-widest">Сумма к оплате: {parseFloat(selectedOrder.total_amount.toString()).toFixed(2)} ₽</p>
              </div>
              <button className="p-2 hover:bg-white/10 rounded-full transition-colors" onClick={() => setShowPaymentModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-8">
              <div className="mb-8">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-3">Сумма</label>
                <div className="w-full h-14 pl-4 pr-4 bg-surface-container-high border-none rounded-xl font-bold flex items-center">
                  {parseFloat(selectedOrder.total_amount.toString()).toFixed(2)} ₽
                </div>
              </div>
              <div className="mb-8">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-3">Способ оплаты</label>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    className={`p-3 rounded-xl border-2 transition-all ${
                      paymentMethod === 'cash' ? 'border-primary bg-primary/10' : 'border-gray-200'
                    }`}
                    onClick={() => setPaymentMethod('cash')}
                  >
                    <span className="material-symbols-outlined">payments</span>
                    <p className="text-xs mt-1">Наличные</p>
                  </button>
                  <button
                    className={`p-3 rounded-xl border-2 transition-all ${
                      paymentMethod === 'card' ? 'border-primary bg-primary/10' : 'border-gray-200'
                    }`}
                    onClick={() => setPaymentMethod('card')}
                  >
                    <span className="material-symbols-outlined">credit_card</span>
                    <p className="text-xs mt-1">Карта</p>
                  </button>
                  <button
                    className={`p-3 rounded-xl border-2 transition-all ${
                      paymentMethod === 'qr' ? 'border-primary bg-primary/10' : 'border-gray-200'
                    }`}
                    onClick={() => setPaymentMethod('qr')}
                  >
                    <span className="material-symbols-outlined">qr_code</span>
                    <p className="text-xs mt-1">QR-код</p>
                  </button>
                </div>
              </div>
              <button
                className="w-full bg-secondary text-on-secondary py-5 rounded-xl font-headline font-extrabold text-lg flex items-center justify-center gap-3 shadow-xl shadow-secondary/30 hover:translate-y-[-2px] active:translate-y-0 transition-all"
                onClick={handleCloseOrder}
              >
                <span className="material-symbols-outlined">payments</span>
                Подтвердить оплату
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default KitchenOrders;
