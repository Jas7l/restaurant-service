import { Link, useLocation } from 'react-router-dom';

const Sidebar = () => {
  const location = useLocation();

  const navItems = [
    { path: '/', icon: 'grid_view', label: 'План этажа' },
    { path: '/kitchen', icon: 'receipt_long', label: 'Активные заказы' },
    { path: '/menu-stock', icon: 'restaurant_menu', label: 'Меню и склад' },
    { path: '/staff', icon: 'badge', label: 'Персонал' },
    { path: '/reports', icon: 'query_stats', label: 'Отчёты' },
  ];

  return (
    <aside className="h-screen w-64 fixed left-0 top-0 z-40 bg-stone-50 dark:bg-stone-950 flex flex-col pt-20 pb-6 hidden md:flex border-r border-transparent">
      <div className="px-6 mb-8">
        <h2 className="text-xl font-black text-green-900 dark:text-green-500 font-['Manrope'] mb-1">Verdant Hearth</h2>
        <p className="text-stone-500 text-[10px] font-bold uppercase tracking-widest font-['Manrope']">Modern Maître D'</p>
      </div>
      <nav className="flex-1 space-y-2 flex flex-col">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`mx-2 my-1 flex items-center gap-3 px-4 py-3 font-['Manrope'] text-sm font-bold uppercase tracking-widest transition-all duration-200 ease-in-out active:scale-[0.98] rounded-xl ${
              location.pathname === item.path
                ? 'bg-green-800 text-white shadow-lg shadow-green-900/20'
                : 'text-stone-600 dark:text-stone-400 hover:text-green-800 dark:hover:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20'
            }`}
          >
            <span className="material-symbols-outlined">{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
