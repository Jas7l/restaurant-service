import { useState, useEffect } from 'react';
import api from '../api/client';
import { Table, Employee, Dish, Order, OrderItemWithDish } from '../types';
import { normalizeTable, normalizeEmployee, normalizeDish, normalizeOrder } from '../utils/normalizers';
import Layout from '../components/Layout';

const FloorPlan = () => {
  const [tables, setTables] = useState<Table[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [activeOrders, setActiveOrders] = useState<{ [key: number]: Order & { items: OrderItemWithDish[] } }>({});
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [showCreateOrderModal, setShowCreateOrderModal] = useState(false);
  const [showOrderDetailsModal, setShowOrderDetailsModal] = useState(false);
  const [showAddTableModal, setShowAddTableModal] = useState(false);
  const [selectedWaiter, setSelectedWaiter] = useState<number | null>(null);
  const [selectedGuests, setSelectedGuests] = useState(2);
  const [newTableNumber, setNewTableNumber] = useState<number>(1);
  const [newSeats, setNewSeats] = useState<number>(2);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'active' | 'inactive'>('active');

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [tablesRes, employeesRes, dishesRes] = await Promise.all([
        api.get(`/tables/${activeTab}`),
        api.get('/employees'),
        api.get('/dishes/available'),
      ]);
      setTables(tablesRes.data.map(normalizeTable));
      setEmployees(employeesRes.data.map(normalizeEmployee));
      setDishes(dishesRes.data.map(normalizeDish));

      // Загружаем активные заказы для каждого стола
      const activeOrdersData: { [key: number]: Order & { items: OrderItemWithDish[] } } = {};
      for (const table of tablesRes.data) {
        try {
          const orderRes = await api.get(`/orders/table/${table.id}/active`);
          if (orderRes.data && orderRes.data.length > 0) {
            const order = normalizeOrder(orderRes.data[0]);
            const itemsRes = await api.get(`/order-items/by-order/${order.id}`);
            activeOrdersData[table.id] = { ...order, items: itemsRes.data || [] };
          }
        } catch (err) {
          // Нет активного заказа
        }
      }
      setActiveOrders(activeOrdersData);
      setError(null);
    } catch (err: any) {
      console.error('Failed to load data:', err);
      setError(err.message || 'Ошибка при загрузке данных');
    } finally {
      setLoading(false);
    }
  };

  const updateTableStatus = async (tableId: number, status: string) => {
    try {
      await api.patch(`/tables/${tableId}/status?status=${status}`);
    } catch (err: any) {
      console.error('Failed to update table status:', err);
      setError(err.message || 'Ошибка при обновлении статуса стола');
    }
  };

  const handleTableClick = (table: Table) => {
    if (table.status === 'occupied' || !table.is_active) return;
    setSelectedTable(table);
    setSelectedGuests(table.seats || 2);
    if (table.status === 'free' || !activeOrders[table.id]) {
      setShowCreateOrderModal(true);
    } else {
      setShowOrderDetailsModal(true);
    }
  };

  const handleDeleteTable = async (tableId: number, tableNumber: number) => {
    if (!confirm(`Удалить стол №${tableNumber}?`)) return;
    try {
      await api.delete(`/tables/${tableId}`);
      fetchData();
      setSuccessMessage('Стол удален');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      console.error('Failed to delete table:', err);
      setError(err.message || 'Ошибка при удалении стола');
    }
  };

  const handleDeactivateTable = async (tableId: number, tableNumber: number) => {
    if (!confirm(`Деактивировать стол №${tableNumber}?`)) return;
    try {
      await api.patch(`/tables/${tableId}/deactivate`);
      fetchData();
      setSuccessMessage('Стол деактивирован');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      console.error('Failed to deactivate table:', err);
      setError(err.message || 'Ошибка при деактивации стола');
    }
  };

  const handleActivateTable = async (tableId: number, tableNumber: number) => {
    if (!confirm(`Активировать стол №${tableNumber}?`)) return;
    try {
      await api.patch(`/tables/${tableId}/activate`);
      fetchData();
      setSuccessMessage('Стол активирован');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      console.error('Failed to activate table:', err);
      setError(err.message || 'Ошибка при активации стола');
    }
  };

  const createTable = async () => {
    if (!newTableNumber || newTableNumber <= 0) {
      setError('Введите корректный номер стола');
      return;
    }
    try {
      await api.post('/tables', {
        table_number: newTableNumber,
        seats: newSeats,
      });
      setShowAddTableModal(false);
      setNewTableNumber(1);
      setNewSeats(2);
      fetchData();
      setSuccessMessage('Стол создан');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      console.error('Failed to create table:', err);
      setError(err.message || 'Ошибка при создании стола');
    }
  };

  const createOrder = async () => {
    if (!selectedTable || !selectedWaiter) {
      setError('Пожалуйста, выберите официанта');
      return;
    }
    try {
      const res = await api.post('/orders', {
        table_id: selectedTable.id,
        waiter_id: selectedWaiter,
      });

      if (res.status >= 200 && res.status < 300) {
        await updateTableStatus(selectedTable.id, 'occupied');
        setShowCreateOrderModal(false);
        setSelectedWaiter(null);
        setSuccessMessage('Заказ создан');
        fetchData();
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        setError(res.data?.message || 'Ошибка при создании заказа');
      }
    } catch (err: any) {
      console.error('Failed to create order:', err);
      setError(err.message || 'Ошибка при создании заказа');
    }
  };

  const updateOrderStatus = async (orderId: number, status: string) => {
    try {
      const res = await api.patch(`/orders/${orderId}/status?status=${status}`);
      if (res.status >= 200 && res.status < 300) {
        fetchData();
      } else {
        setError('Ошибка при обновлении статуса заказа');
      }
    } catch (err: any) {
      console.error('Failed to update order status:', err);
      setError(err.message || 'Ошибка при обновлении статуса');
    }
  };

  const closeOrder = async (orderId: number) => {
    if (!selectedTable) return;
    try {
      const order = activeOrders[selectedTable.id];
      const res = await api.post('/payments', {
        order_id: orderId,
        amount: order.total_amount,
        payment_method: 'cash',
      });

      if (res.status >= 200 && res.status < 300) {
        await updateOrderStatus(orderId, 'closed');
        await updateTableStatus(selectedTable.id, 'free');
        setShowOrderDetailsModal(false);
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

  if (loading) return <Layout><div className="text-center py-8">Загрузка...</div></Layout>;

  const freeTables = tables.filter(t => t.status === 'free').length;
  const occupiedTables = tables.filter(t => t.status === 'occupied').length;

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
          <h1 className="text-4xl font-headline font-extrabold tracking-tight text-on-surface">План первого этажа</h1>
          <p className="text-on-surface-variant font-medium mt-1">Всего столов: {tables.length} • Свободно: {freeTables} • Занято: {occupiedTables}</p>
        </div>
        <button
          className="flex items-center gap-2 bg-primary text-on-primary px-6 py-3 rounded-xl font-headline font-bold shadow-lg shadow-primary/20 hover:scale-[0.98] transition-transform"
          onClick={() => setShowAddTableModal(true)}
        >
          <span className="material-symbols-outlined">add</span>
          Добавить стол
        </button>
      </header>

      {/* Вкладки */}
      <div className="flex mb-6">
        <button
          className={`px-6 py-3 rounded-l-xl font-bold ${activeTab === 'active' ? 'bg-primary text-on-primary' : 'bg-surface-container-low text-on-surface-variant'}`}
          onClick={() => setActiveTab('active')}
        >
          Активные столы
        </button>
        <button
          className={`px-6 py-3 rounded-r-xl font-bold ${activeTab === 'inactive' ? 'bg-primary text-on-primary' : 'bg-surface-container-low text-on-surface-variant'}`}
          onClick={() => setActiveTab('inactive')}
        >
          Неактивные столы
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {[...tables].sort((a, b) => a.table_number - b.table_number).map((table) => {
          const activeOrder = activeOrders[table.id];
          const isActive = table.is_active;
          return (
            <div
              key={table.id}
              className={`group relative bg-surface-container-lowest p-6 rounded-xl shadow-sm transition-all ${isActive && table.status === 'free' ? 'cursor-pointer hover:shadow-xl' : 'cursor-default'} ${!isActive ? 'opacity-60 bg-gray-100' : ''} ${isActive ? 'border-l-4' : ''} ${
                activeOrder ? 'border-secondary ring-1 ring-black/5' : isActive ? 'bg-surface-container-low hover:bg-primary-container ring-1 ring-black/5' : 'ring-1 ring-black/5'
              }`}
              onClick={() => isActive && handleTableClick(table)}
            >
              <div className="flex justify-between items-start mb-6">
                <span className="text-5xl font-headline font-black text-on-surface">{table.table_number}</span>
                <div className="flex items-center gap-2">
                  {isActive ? (
                    <>
                      <button
                        className="p-1 text-gray-500 hover:bg-gray-100 rounded-full transition-colors"
                        onClick={(e) => { e.stopPropagation(); handleDeactivateTable(table.id, table.table_number); }}
                      >
                        <span className="material-symbols-outlined text-sm">power_settings_new</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="p-1 text-green-500 hover:bg-green-100 rounded-full transition-colors"
                        onClick={(e) => { e.stopPropagation(); handleActivateTable(table.id, table.table_number); }}
                      >
                        <span className="material-symbols-outlined text-sm">power_settings_new</span>
                      </button>
                    </>
                  )}
                  <div className={`px-3 py-1 text-[10px] font-bold rounded-full tracking-widest uppercase ${
                    activeOrder ? 'bg-secondary-container text-on-secondary-container' : 'bg-primary text-on-primary'
                  }`}>
                    {activeOrder ? 'Занят' : 'Свободен'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 text-on-surface-variant">
                <span className="material-symbols-outlined text-lg">group</span>
                <span className="font-bold text-sm">{table.seats} мест</span>
              </div>
              {activeOrder && isActive ? (
                <div className="mt-4 pt-4 border-t border-surface-container flex justify-between items-center">
                  <p className="text-[10px] font-bold text-on-surface-variant/70 uppercase mb-1">Статус: {activeOrder.status === 'open' ? 'Открыт' : activeOrder.status === 'preparing' ? 'Готовится' : activeOrder.status === 'ready' ? 'Готов' : activeOrder.status === 'paid' ? 'Оплачен' : 'Закрыт'}</p>
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-xs font-medium text-on-surface-variant">Официант: {employees.find(e => e.id === activeOrder.waiter_id)?.name}</span>
                    <span className="text-sm font-black text-secondary">{activeOrder.total_amount?.toFixed(2) || '0.00'} ₽</span>
                  </div>
                </div>
              ) : isActive ? (
                <div className="mt-8 opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="text-xs font-bold text-primary flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm">add</span> Начать заказ
                  </span>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Модальное окно добавления стола */}
      {showAddTableModal && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden ring-1 ring-black/10">
            <div className="p-6 bg-primary text-on-primary flex justify-between items-center">
              <div>
                <h3 className="font-headline font-extrabold text-xl">Добавить стол</h3>
                <p className="text-xs font-medium opacity-80 uppercase tracking-widest">Создать новый стол</p>
              </div>
              <button className="p-2 hover:bg-white/10 rounded-full transition-colors" onClick={() => setShowAddTableModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-8">
              <div className="mb-8">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-3">Номер стола</label>
                <input
                  type="number"
                  className="w-full h-14 pl-4 pr-4 bg-surface-container-high border-none rounded-xl font-bold"
                  value={newTableNumber}
                  onChange={(e) => setNewTableNumber(Number(e.target.value))}
                  min="1"
                />
              </div>
              <div className="mb-8">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-3">Количество мест</label>
                <div className="grid grid-cols-3 gap-4">
                  {[1, 2, 3, 4, 5, 6].map(seats => (
                    <div
                      key={seats}
                      className={`p-4 rounded-xl flex flex-col items-center gap-2 border-2 cursor-pointer ${
                        newSeats === seats ? 'border-primary bg-primary/10' : 'border-transparent opacity-50 bg-surface-container-low'
                      }`}
                      onClick={() => setNewSeats(seats)}
                    >
                      <span className="text-2xl font-black">{seats}</span>
                      <span className="text-[10px] font-bold text-on-surface-variant uppercase">Мест</span>
                    </div>
                  ))}
                </div>
              </div>
              <button
                className="w-full bg-primary text-on-primary py-5 rounded-xl font-headline font-extrabold text-lg flex items-center justify-center gap-3 shadow-xl shadow-primary/30 hover:translate-y-[-2px] active:translate-y-0 transition-all"
                onClick={createTable}
              >
                <span className="material-symbols-outlined">add</span>
                Создать стол
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно создания заказа */}
      {showCreateOrderModal && selectedTable && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden ring-1 ring-black/10">
            <div className="p-6 bg-primary text-on-primary flex justify-between items-center">
              <div>
                <h3 className="font-headline font-extrabold text-xl">Стол {selectedTable.table_number}</h3>
                <p className="text-xs font-medium opacity-80 uppercase tracking-widest">Готов к посадке</p>
              </div>
              <button className="p-2 hover:bg-white/10 rounded-full transition-colors" onClick={() => setShowCreateOrderModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-8">
              <div className="mb-8">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-3">Назначить официанта</label>
                <div className="relative">
                  <select
                    className="w-full h-14 pl-12 pr-12 bg-surface-container-high text-on-surface border-2 border-outline rounded-xl font-bold appearance-none focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-colors cursor-pointer"
                    value={selectedWaiter || ''}
                    onChange={(e) => setSelectedWaiter(Number(e.target.value))}
                  >
                    <option value="">Выберите официанта</option>
                    {employees.filter(e => e.role === 'waiter').map(emp => (
                      <option key={emp.id} value={emp.id}>{emp.name}</option>
                    ))}
                  </select>
                  <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-primary pointer-events-none">person</span>
                  <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant">expand_more</span>
                </div>
              </div>
              <div className="mb-8 grid grid-cols-3 gap-4">
                {Array.from({length: selectedTable.seats}, (_, i) => i + 1).map(seats => (
                  <div
                    key={seats}
                    className={`p-4 rounded-xl flex flex-col items-center gap-2 border-2 cursor-pointer ${
                      selectedGuests === seats ? 'border-primary bg-primary/10' : 'border-transparent opacity-50 bg-surface-container-low'
                    }`}
                    onClick={() => setSelectedGuests(seats)}
                  >
                    <span className="text-2xl font-black">{seats}</span>
                    <span className="text-[10px] font-bold text-on-surface-variant uppercase">Гостей</span>
                  </div>
                ))}
              </div>
              <button
                className="w-full bg-primary text-on-primary py-5 rounded-xl font-headline font-extrabold text-lg flex items-center justify-center gap-3 shadow-xl shadow-primary/30 hover:translate-y-[-2px] active:translate-y-0 transition-all"
                onClick={createOrder}
              >
                <span className="material-symbols-outlined">rocket_launch</span>
                Создать заказ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно деталей заказа */}
      {showOrderDetailsModal && selectedTable && activeOrders[selectedTable.id] && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden ring-1 ring-black/10">
            <div className="p-6 bg-secondary text-on-secondary flex justify-between items-center">
              <div>
                <h3 className="font-headline font-extrabold text-xl">Стол {selectedTable.table_number}</h3>
                <p className="text-xs font-medium opacity-80 uppercase tracking-widest">Активный заказ #{activeOrders[selectedTable.id].id}</p>
              </div>
              <button className="p-2 hover:bg-white/10 rounded-full transition-colors" onClick={() => setShowOrderDetailsModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-6">
               <div className="mb-4">
                 <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-2">Изменить статус</label>
                 <div className="relative">
                   <select
                     className="w-full h-12 pl-4 pr-12 bg-surface-container-high text-on-surface border-2 border-outline rounded-xl font-bold appearance-none focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-colors cursor-pointer"
                     value={activeOrders[selectedTable.id].status}
                     onChange={(e) => updateOrderStatus(activeOrders[selectedTable.id].id, e.target.value)}
                   >
                     <option value="open">Открыт</option>
                     <option value="preparing">Готовится</option>
                     <option value="ready">Готов</option>
                     <option value="paid">Оплачен</option>
                     <option value="closed">Закрыт</option>
                   </select>
                   <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant">expand_more</span>
                 </div>
               </div>
              <div className="space-y-1 mb-8">
                <div className="flex justify-between text-[10px] font-bold text-on-surface-variant uppercase tracking-tighter mb-2 px-2">
                  <span className="w-1/2">Блюдо</span>
                  <span className="w-1/6 text-center">Кол-во</span>
                  <span className="w-1/6 text-right">Цена</span>
                  <span className="w-1/6 text-right">Сумма</span>
                </div>
                {activeOrders[selectedTable.id].items?.map((item) => (
                  <div key={item.id} className="flex justify-between items-center p-3 hover:bg-surface-container-low rounded-xl transition-colors">
                    <div className="w-1/2">
                      <p className="font-bold text-sm">{item.dish_name || 'Неизвестно'}</p>
                    </div>
                    <span className="w-1/6 text-center font-medium">{item.quantity}</span>
                    <span className="w-1/6 text-right font-medium">{item.price_at_order?.toFixed(2) || '0.00'} ₽</span>
                    <span className="w-1/6 text-right font-bold">{(item.quantity * item.price_at_order).toFixed(2)} ₽</span>
                  </div>
                ))}
              </div>
              <div className="pt-6 border-t border-surface-container flex flex-col items-end gap-1 mb-8">
                <div className="flex justify-between w-full text-on-surface-variant font-medium">
                  <span>Обслуживание (10%)</span>
                  <span>{(activeOrders[selectedTable.id].total_amount * 0.1).toFixed(2)} ₽</span>
                </div>
                <div className="flex justify-between w-full mt-2">
                  <span className="font-headline font-bold text-lg">Итого</span>
                  <span className="font-headline font-black text-3xl text-secondary">{activeOrders[selectedTable.id].total_amount?.toFixed(2) || '0.00'} ₽</span>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <button className="bg-primary text-on-primary py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:brightness-110 transition-all">
                  <span className="material-symbols-outlined">add</span>
                  Добавить
                </button>
                <button className="bg-white border-2 border-stone-300 text-stone-600 py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-stone-50 transition-all">
                  <span className="material-symbols-outlined">remove</span>
                  Удалить
                </button>
                <button
                  className="bg-primary text-on-primary py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:brightness-110 transition-all"
                  onClick={() => closeOrder(activeOrders[selectedTable.id].id)}
                >
                  <span className="material-symbols-outlined">payments</span>
                  Закрыть
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default FloorPlan;
