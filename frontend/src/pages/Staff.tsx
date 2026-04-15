import { useState, useEffect } from 'react';
import api from '../api/client';
import { Employee } from '../types';
import { normalizeEmployee } from '../utils/normalizers';
import Layout from '../components/Layout';

const Staff = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [filteredEmployees, setFilteredEmployees] = useState<Employee[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('Все роли');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [formData, setFormData] = useState({ name: '', role: 'waiter', phone: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchEmployees();
  }, []);

  useEffect(() => {
    filterEmployees();
  }, [employees, searchTerm, roleFilter]);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const res = await api.get('/employees');
      setEmployees(res.data.map(normalizeEmployee));
      setError(null);
    } catch (err: any) {
      console.error('Failed to load employees:', err);
      setError(err.message || 'Ошибка при загрузке сотрудников');
    } finally {
      setLoading(false);
    }
  };

  const filterEmployees = () => {
    let filtered = employees;
    if (searchTerm) {
      filtered = filtered.filter(emp =>
        emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.phone?.includes(searchTerm)
      );
    }
    if (roleFilter !== 'Все роли') {
      filtered = filtered.filter(emp => emp.role === roleFilter.toLowerCase());
    }
    setFilteredEmployees(filtered);
  };

  const openAddModal = () => {
    setFormData({ name: '', role: 'waiter', phone: '' });
    setShowAddModal(true);
  };

  const openEditModal = (employee: Employee) => {
    setSelectedEmployee(employee);
    setFormData({
      name: employee.name,
      role: employee.role,
      phone: employee.phone || '',
    });
    setShowEditModal(true);
  };

  const addEmployee = async () => {
    if (!formData.name) {
      setError('Пожалуйста, введите имя сотрудника');
      return;
    }

    try {
      const res = await api.post('/employees', {
        name: formData.name,
        role: formData.role,
        phone: formData.phone || undefined,
      });

      if (res.status >= 200 && res.status < 300) {
        setShowAddModal(false);
        setSuccessMessage('Сотрудник успешно добавлен');
        fetchEmployees();
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        setError(res.data?.message || 'Ошибка при добавлении сотрудника');
      }
    } catch (err: any) {
      console.error('Failed to add employee:', err);
      setError(err.message || 'Ошибка при добавлении сотрудника');
    }
  };

  const updateEmployee = async () => {
    if (!selectedEmployee) return;
    try {
      const res = await api.patch(`/employees/${selectedEmployee.id}`, {
        name: formData.name,
        role: formData.role,
        phone: formData.phone || undefined,
      });

      if (res.status >= 200 && res.status < 300) {
        setShowEditModal(false);
        setSuccessMessage('Сотрудник успешно обновлён');
        fetchEmployees();
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        setError(res.data?.message || 'Ошибка при обновлении сотрудника');
      }
    } catch (err: any) {
      console.error('Failed to update employee:', err);
      setError(err.message || 'Ошибка при обновлении сотрудника');
    }
  };

  const deleteEmployee = async (id: number) => {
    if (!confirm('Вы уверены, что хотите удалить этого сотрудника?')) return;
    try {
      const res = await api.delete(`/employees/${id}`);
      if (res.status >= 200 && res.status < 300) {
        setSuccessMessage('Сотрудник удалён');
        fetchEmployees();
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        setError('Ошибка при удалении сотрудника');
      }
    } catch (err: any) {
      console.error('Failed to delete employee:', err);
      setError(err.message || 'Ошибка при удалении сотрудника');
    }
  };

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

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div className="flex flex-1 w-full max-w-2xl gap-3">
          <div className="relative flex-1">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-stone-400">search</span>
            <input
              className="w-full pl-10 pr-4 py-3 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl shadow-sm focus:ring-2 focus:ring-primary/20 text-on-surface"
              placeholder="Поиск по имени или телефону..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="relative">
            <select
              className="px-4 py-3 text-sm font-headline font-semibold cursor-pointer pr-12 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option>Все роли</option>
              <option>Официант</option>
              <option>Повар</option>
              <option>Администратор</option>
            </select>
            <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant text-sm">expand_more</span>
          </div>
        </div>
        <button
          className="bg-primary text-white px-6 py-4 rounded-xl font-headline font-extrabold flex items-center gap-2 shadow-lg shadow-green-900/20 hover:scale-105 active:scale-95 transition-all duration-150"
          onClick={openAddModal}
        >
          <span className="material-symbols-outlined">person_add</span>
          Добавить сотрудника
        </button>
      </div>

      <div className="bg-white dark:bg-stone-900 rounded-2xl shadow-sm overflow-hidden border border-stone-100 dark:border-stone-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-stone-50 dark:bg-stone-950">
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-stone-500 font-headline">ФИО</th>
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-stone-500 font-headline">Должность</th>
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-stone-500 font-headline">Телефон</th>
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-stone-500 font-headline">Статус</th>
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-stone-500 font-headline text-right">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {filteredEmployees.map((employee) => (
                <tr key={employee.id} className="hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors">
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-blue-500 flex items-center justify-center text-white font-bold text-xs">
                        {employee.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <span className="font-headline font-bold text-stone-800 dark:text-stone-200">{employee.name}</span>
                    </div>
                   </td>
                  <td className="px-6 py-5">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                      employee.role === 'waiter' ? 'bg-emerald-100 text-emerald-800' :
                      employee.role === 'chef' ? 'bg-amber-100 text-amber-800' :
                      'bg-purple-100 text-purple-800'
                    }`}>
                      {employee.role === 'waiter' ? 'Официант' : employee.role === 'chef' ? 'Повар' : 'Администратор'}
                    </span>
                   </td>
                  <td className="px-6 py-5 text-stone-600 dark:text-stone-400 font-medium">{employee.phone || '-'}</td>
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-primary"></div>
                      <span className="text-xs font-bold text-primary">АКТИВЕН</span>
                    </div>
                   </td>
                  <td className="px-6 py-5 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        className="p-2 text-stone-400 border border-stone-200 dark:border-stone-700 rounded-lg hover:border-stone-400 hover:text-stone-600 transition-colors"
                        onClick={() => openEditModal(employee)}
                      >
                        <span className="material-symbols-outlined text-lg">edit</span>
                      </button>
                      <button
                        className="p-2 text-error hover:bg-red-50 dark:hover:bg-red-900/10 rounded-lg transition-colors"
                        onClick={() => deleteEmployee(employee.id)}
                      >
                        <span className="material-symbols-outlined text-lg">delete</span>
                      </button>
                    </div>
                   </td>
                 </tr>
              ))}
            </tbody>
           </table>
        </div>
      </div>

      {/* Модальное окно добавления сотрудника */}
      {showAddModal && (
        <div className="fixed inset-0 z-[100] bg-stone-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-stone-900 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden ring-1 ring-black/5">
            <div className="p-6 border-b border-stone-100 dark:border-stone-800 flex justify-between items-center">
              <h3 className="text-xl font-extrabold font-headline text-green-900 dark:text-green-500">Добавить сотрудника</h3>
              <button className="text-stone-400 hover:text-stone-600 transition-colors" onClick={() => setShowAddModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-stone-500 block">ФИО</label>
                <input
                  className="w-full p-4 bg-stone-50 dark:bg-stone-950 rounded-xl border-none focus:ring-2 focus:ring-green-800/20"
                  placeholder="например, Иван Петров"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                   <label className="text-[10px] font-bold uppercase tracking-widest text-stone-500 block">Должность</label>
                   <div className="relative">
                     <select
                       className="w-full p-4 bg-stone-50 dark:bg-stone-950 rounded-xl border-none focus:ring-2 focus:ring-green-800/20 font-medium pr-10"
                       value={formData.role}
                       onChange={(e) => setFormData({...formData, role: e.target.value})}
                     >
                       <option value="waiter">Официант</option>
                       <option value="chef">Повар</option>
                       <option value="admin">Администратор</option>
                     </select>
                     <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant text-sm">expand_more</span>
                   </div>
                 </div>
                 <div className="space-y-1">
                   <label className="text-[10px] font-bold uppercase tracking-widest text-stone-500 block">Телефон</label>
                   <input
                     className="w-full p-4 bg-stone-50 dark:bg-stone-950 rounded-xl border-none focus:ring-2 focus:ring-green-800/20"
                     placeholder="+7 000-000-0000"
                     value={formData.phone}
                     onChange={(e) => setFormData({...formData, phone: e.target.value})}
                   />
                </div>
              </div>
            </div>
            <div className="p-6 bg-stone-50 dark:bg-stone-950 flex gap-3 justify-end">
              <button className="px-6 py-3 font-headline font-bold text-stone-500 hover:text-stone-700 transition-colors" onClick={() => setShowAddModal(false)}>
                Отмена
              </button>
              <button className="bg-primary text-white px-8 py-3 rounded-xl font-headline font-extrabold shadow-lg shadow-green-900/20" onClick={addEmployee}>
                Создать
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно редактирования сотрудника */}
      {showEditModal && (
        <div className="fixed inset-0 z-[100] bg-stone-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-stone-900 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden ring-1 ring-black/5">
            <div className="p-6 border-b border-stone-100 dark:border-stone-800 flex justify-between items-center">
              <h3 className="text-xl font-extrabold font-headline text-green-900 dark:text-green-500">Редактировать сотрудника</h3>
              <button className="text-stone-400 hover:text-stone-600 transition-colors" onClick={() => setShowEditModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-stone-500 block">ФИО</label>
                <input
                  className="w-full p-4 bg-stone-50 dark:bg-stone-950 rounded-xl border-none focus:ring-2 focus:ring-green-800/20"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-1">
                   <label className="text-[10px] font-bold uppercase tracking-widest text-stone-500 block">Должность</label>
                   <div className="relative">
                     <select
                       className="w-full p-4 bg-stone-50 dark:bg-stone-950 rounded-xl border-none focus:ring-2 focus:ring-green-800/20 font-medium pr-10"
                       value={formData.role}
                       onChange={(e) => setFormData({...formData, role: e.target.value})}
                     >
                       <option value="waiter">Официант</option>
                       <option value="chef">Повар</option>
                       <option value="admin">Администратор</option>
                     </select>
                     <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant text-sm">expand_more</span>
                   </div>
                 </div>
                 <div className="space-y-1">
                   <label className="text-[10px] font-bold uppercase tracking-widest text-stone-500 block">Телефон</label>
                   <input
                     className="w-full p-4 bg-stone-50 dark:bg-stone-950 rounded-xl border-none focus:ring-2 focus:ring-green-800/20"
                     value={formData.phone}
                     onChange={(e) => setFormData({...formData, phone: e.target.value})}
                   />
                </div>
              </div>
            </div>
            <div className="p-6 bg-stone-50 dark:bg-stone-950 flex justify-between">
              <button
                className="px-6 py-3 font-headline font-bold text-error hover:bg-red-50 dark:hover:bg-red-900/10 rounded-xl transition-colors flex items-center gap-2"
                onClick={() => selectedEmployee && deleteEmployee(selectedEmployee.id)}
              >
                <span className="material-symbols-outlined">delete</span> Удалить
              </button>
              <div className="flex gap-3">
                <button className="px-6 py-3 font-headline font-bold text-stone-500 hover:text-stone-700 transition-colors" onClick={() => setShowEditModal(false)}>
                  Отмена
                </button>
                <button className="bg-primary text-white px-8 py-3 rounded-xl font-headline font-extrabold shadow-lg shadow-green-900/20" onClick={updateEmployee}>
                  Обновить
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default Staff;
