import { useState, useEffect } from 'react';
import api from '../api/client';
import { Dish, Product, Recipe, StockMovement } from '../types';
import { normalizeDish, normalizeProduct, normalizeRecipe, normalizeStockMovement } from '../utils/normalizers';
import Layout from '../components/Layout';

// Временная функция форматирования цены в рублях
const formatPrice = (price: number) => `${price.toFixed(2)} ₽`;

const MenuStock = () => {
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredDishes, setFilteredDishes] = useState<Dish[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Все категории');
  const [activeTab, setActiveTab] = useState<'menu' | 'recipes' | 'products' | 'stockMovements'>('menu');
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [selectedDish, setSelectedDish] = useState<Dish | null>(null);
  const [showAddDishModal, setShowAddDishModal] = useState(false);
  const [newDish, setNewDish] = useState({ name: '', category: '', price: '', description: '' });
  const [showEditDishModal, setShowEditDishModal] = useState(false);
  const [editingDish, setEditingDish] = useState<Dish | null>(null);
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [newProduct, setNewProduct] = useState({ name: '', unit: '', min_stock: '', price: '' });
  const [showEditProductModal, setShowEditProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
   const [showStockArrivalModal, setShowStockArrivalModal] = useState(false);
   const [stockArrival, setStockArrival] = useState({ product_id: '', quantity: '' });
  const [showAddIngredientModal, setShowAddIngredientModal] = useState(false);
  const [newIngredient, setNewIngredient] = useState({ product_id: '', quantity: '' });
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [dishRecipes, setDishRecipes] = useState<Recipe[]>([]);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    filterDishes();
  }, [dishes, searchTerm, categoryFilter]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [dishesRes, productsRes, recipesRes, stockMovementsRes] = await Promise.all([
        api.get('/dishes'),
        api.get('/products'),
        api.get('/recipes'),
        api.get('/stock-movements'),
      ]);

      setDishes(dishesRes.data.map(normalizeDish));
      setProducts(productsRes.data.map(normalizeProduct));
      setRecipes(recipesRes.data.map(normalizeRecipe));
      setStockMovements(stockMovementsRes.data.map(normalizeStockMovement));
      setError(null);
    } catch (err: any) {
      console.error('Failed to load data:', err);
      setError(err.message || 'Ошибка при загрузке данных');
    } finally {
      setLoading(false);
    }
  };

  const filterDishes = () => {
    let filtered = dishes;
    if (searchTerm) {
      filtered = filtered.filter(dish =>
        dish.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (categoryFilter !== 'Все категории') {
      filtered = filtered.filter(dish => dish.category === categoryFilter);
    }
    setFilteredDishes(filtered);
  };

  const toggleDishAvailability = async (dishId: number) => {
    try {
      const res = await api.patch(`/dishes/${dishId}/toggle-availability`);
      if (res.status >= 200 && res.status < 300) {
        setSuccessMessage('Статус блюда обновлён');
        fetchData();
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        setError('Ошибка при обновлении статуса блюда');
      }
    } catch (err: any) {
      console.error('Failed to update dish availability:', err);
      setError(err.message || 'Ошибка при обновлении блюда');
    }
  };

  const addDish = async () => {
    if (!newDish.name || !newDish.price) {
      setError('Пожалуйста, заполните все обязательные поля');
      return;
    }

    try {
      const res = await api.post('/dishes', {
        name: newDish.name,
        price: parseFloat(newDish.price),
        category: newDish.category || undefined,
        description: newDish.description || undefined,
      });

      if (res.status >= 200 && res.status < 300) {
        setShowAddDishModal(false);
        setNewDish({ name: '', category: '', price: '', description: '' });
        setSuccessMessage('Блюдо успешно добавлено');
        fetchData();
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        setError(res.data?.message || 'Ошибка при добавлении блюда');
      }
    } catch (err: any) {
      console.error('Failed to add dish:', err);
      setError(err.message || 'Ошибка при добавлении блюда');
    }
  };

  const fetchDishRecipes = async (dishId: number) => {
    try {
      const res = await api.get(`/recipes/by-dish/${dishId}`);
      setDishRecipes(res.data.map(normalizeRecipe));
    } catch (err: any) {
      console.error('Failed to load dish recipes:', err);
      setDishRecipes([]);
    }
  };

  const handleDishSelect = (dishId: string) => {
    const dish = dishes.find(d => d.id === parseInt(dishId, 10));
    setSelectedDish(dish || null);
    if (dish) {
      fetchDishRecipes(dish.id);
    } else {
      setDishRecipes([]);
    }
  };

  const addIngredient = async () => {
    if (!selectedDish || !newIngredient.product_id || !newIngredient.quantity) {
      setError('Пожалуйста, выберите продукт и укажите количество');
      return;
    }

    try {
      const res = await api.post('/recipes', {
        dish_id: selectedDish.id,
        product_id: parseInt(newIngredient.product_id, 10),
        quantity: parseFloat(newIngredient.quantity),
      });

      if (res.status >= 200 && res.status < 300) {
        setShowAddIngredientModal(false);
        setNewIngredient({ product_id: '', quantity: '' });
        setSuccessMessage('Ингредиент успешно добавлен');
        fetchDishRecipes(selectedDish.id);
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        setError(res.data?.message || 'Ошибка при добавлении ингредиента');
      }
    } catch (err: any) {
      console.error('Failed to add ingredient:', err);
      setError(err.message || 'Ошибка при добавлении ингредиента');
    }
  };

  const updateRecipe = async (recipeId: number, quantity: number) => {
    try {
      const res = await api.patch(`/recipes/${recipeId}`, {
        quantity: quantity,
      });

      if (res.status >= 200 && res.status < 300) {
        setSuccessMessage('Ингредиент успешно обновлён');
        if (selectedDish) fetchDishRecipes(selectedDish.id);
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        setError(res.data?.message || 'Ошибка при обновлении ингредиента');
      }
    } catch (err: any) {
      console.error('Failed to update recipe:', err);
      setError(err.message || 'Ошибка при обновлении ингредиента');
    }
  };

  const deleteRecipe = async (recipeId: number) => {
    try {
      const res = await api.delete(`/recipes/${recipeId}`);

      if (res.status >= 200 && res.status < 300) {
        setSuccessMessage('Ингредиент успешно удалён');
        if (selectedDish) fetchDishRecipes(selectedDish.id);
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        setError(res.data?.message || 'Ошибка при удалении ингредиента');
      }
    } catch (err: any) {
      console.error('Failed to delete recipe:', err);
      setError(err.message || 'Ошибка при удалении ингредиента');
    }
  };

  const deleteProduct = async (productId: number) => {
    try {
      // Проверяем, используется ли продукт в рецептах
      const isUsed = recipes.some(recipe => recipe.product_id === productId);
      if (isUsed) {
        setError('Невозможно удалить продукт, который используется в рецептах');
        return;
      }
      const res = await api.delete(`/products/${productId}`);

      if (res.status >= 200 && res.status < 300) {
        setSuccessMessage('Продукт успешно удалён');
        fetchData();
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        setError(res.data?.message || 'Ошибка при удалении продукта');
      }
    } catch (err: any) {
      console.error('Failed to delete product:', err);
      setError(err.message || 'Ошибка при удалении продукта');
    }
  };

  const categories = ['Все категории', ...Array.from(new Set(dishes.map(d => d.category).filter(Boolean)))];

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

      <div className="flex gap-8 border-b border-outline-variant/20 mb-8">
        <button
          className={`pb-4 border-b-2 font-headline font-bold text-sm tracking-tight ${
            activeTab === 'menu' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant hover:text-on-surface'
          }`}
          onClick={() => setActiveTab('menu')}
        >
          Управление меню
        </button>
        <button
          className={`pb-4 border-b-2 font-headline font-bold text-sm tracking-tight ${
            activeTab === 'recipes' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant hover:text-on-surface'
          }`}
          onClick={() => setActiveTab('recipes')}
        >
          Управление рецептами
        </button>
        <button
          className={`pb-4 border-b-2 font-headline font-bold text-sm tracking-tight ${
            activeTab === 'products' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant hover:text-on-surface'
          }`}
          onClick={() => setActiveTab('products')}
        >
          Управление продуктами
        </button>
        <button
          className={`pb-4 border-b-2 font-headline font-bold text-sm tracking-tight ${
            activeTab === 'stockMovements' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant hover:text-on-surface'
          }`}
          onClick={() => setActiveTab('stockMovements')}
        >
          Движение товаров
        </button>
      </div>

      {activeTab === 'menu' && (
        <>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div>
              <h3 className="font-headline font-bold text-xl text-on-surface">Каталог блюд</h3>
              <p className="text-sm text-on-surface-variant font-body">Управляйте видимостью и ценами блюд для всех активных точек.</p>
            </div>
            <button
              className="flex items-center gap-2 bg-primary text-on-primary px-6 py-3 rounded-xl font-headline font-bold shadow-lg shadow-primary/20 hover:scale-[0.98] transition-transform"
              onClick={() => setShowAddDishModal(true)}
            >
              <span className="material-symbols-outlined">add</span>
              Добавить блюдо
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm relative overflow-hidden group">
              <div className="absolute top-0 left-0 h-full w-1 bg-primary"></div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Всего блюд</p>
              <p className="text-3xl font-headline font-extrabold mt-1">{dishes.length}</p>
            </div>
            <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm relative overflow-hidden group">
              <div className="absolute top-0 left-0 h-full w-1 bg-secondary"></div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">В стоп-листе</p>
              <p className="text-3xl font-headline font-extrabold mt-1">{dishes.filter(d => !d.is_available).length}</p>
            </div>
            <div className="md:col-span-2 bg-surface-container-lowest p-4 rounded-xl shadow-sm flex items-center gap-4">
              <div className="flex-1 relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
                <input
                  className="w-full bg-surface-container-high border-none rounded-lg pl-10 text-sm focus:ring-1 focus:ring-primary"
                  placeholder="Фильтр по названию..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="relative">
                <select
                  className="h-11 pl-4 pr-12 text-sm font-headline font-bold min-w-[140px]"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  {categories.map(cat => <option key={cat}>{cat}</option>)}
                </select>
                <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant text-sm">expand_more</span>
              </div>
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden border border-black/5">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-black/5">
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Название блюда</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Категория</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Цена</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant text-center">Статус</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant text-right">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {filteredDishes.map((dish) => (
                  <tr key={dish.id} className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="px-6 py-5">
                      <span className="font-headline font-bold text-on-surface">{dish.name}</span>
                    </td>
                    <td className="px-6 py-5 text-sm text-on-surface-variant">{dish.category || '-'}</td>
                    <td className="px-6 py-5 font-headline font-bold text-primary">{formatPrice(dish.price)}</td>
                    <td className="px-6 py-5 text-center">
                      <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-tight ${
                        dish.is_available ? 'bg-green-100 text-primary' : 'bg-error-container/20 text-error'
                      }`}>
                        {dish.is_available ? 'Доступно' : 'В стоп-листе'}
                      </span>
                    </td>
                    <td className="px-6 py-5 text-right space-x-2">
                      <button className="p-2 border border-stone-200 rounded-lg text-stone-500 hover:text-primary transition-colors" onClick={() => {
                        setEditingDish(dish);
                        setShowEditDishModal(true);
                      }}>
                        <span className="material-symbols-outlined">edit</span>
                      </button>
                      <button
                        className="p-2 hover:bg-red-50 rounded-lg text-error transition-colors"
                        onClick={() => toggleDishAvailability(dish.id)}
                      >
                        <span className="material-symbols-outlined">{dish.is_available ? 'block' : 'undo'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeTab === 'recipes' && (
        <>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div>
              <h3 className="font-headline font-bold text-xl text-on-surface">Управление рецептами</h3>
              <p className="text-sm text-on-surface-variant font-body">Управляйте ингредиентами для каждого блюда.</p>
            </div>
            <div className="flex gap-3">
             <div className="relative">
               <select
                 className="px-4 py-3 text-sm font-headline font-bold pr-12 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl"
                 value={selectedDish?.id || ''}
                 onChange={(e) => handleDishSelect(e.target.value)}
               >
                 <option value="">Выберите блюдо</option>
                 {dishes.map((dish) => (
                   <option key={dish.id} value={dish.id}>
                     {dish.name}
                   </option>
                 ))}
               </select>
               <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant text-sm">expand_more</span>
             </div>
              <button
                className="flex items-center gap-2 bg-primary text-on-primary px-6 py-3 rounded-xl font-headline font-bold shadow-lg shadow-primary/20 hover:scale-[0.98] transition-all"
                onClick={() => setShowAddIngredientModal(true)}
                disabled={!selectedDish}
              >
                <span className="material-symbols-outlined">add</span>
                Добавить ингредиент
              </button>
            </div>
          </div>
          {selectedDish && (
            <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden border border-black/5">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-surface-container-low">
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Название продукта</th>
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Количество на порцию</th>
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant text-right">Действия</th>
                   </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {dishRecipes.map((recipe) => {
                    const product = products.find(p => p.id === recipe.product_id);
                    return (
                      <tr key={recipe.id}>
                        <td className="px-6 py-4 font-bold">{product?.name || 'Неизвестно'}</td>
                        <td className="px-6 py-4">
                          <input
                            className="w-20 bg-surface-container-high border-none rounded-lg px-2 py-1 text-sm focus:ring-1 focus:ring-primary"
                            type="number"
                            step="0.01"
                            value={recipe.quantity}
                            onChange={(e) => updateRecipe(recipe.id, parseFloat(e.target.value))}
                          />
                          {product?.unit}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            className="p-2 hover:bg-red-50 rounded-lg text-error transition-colors"
                            onClick={() => deleteRecipe(recipe.id)}
                          >
                            <span className="material-symbols-outlined">delete</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {dishRecipes.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-6 py-8 text-center text-on-surface-variant">
                        Ингредиенты еще не добавлены. Нажмите "Добавить ингредиент", чтобы начать.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {activeTab === 'products' && (
        <>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div>
              <h3 className="font-headline font-bold text-xl text-on-surface">Управление продуктами</h3>
              <p className="text-sm text-on-surface-variant font-body">Управляйте информацией о продуктах и ценами.</p>
            </div>
            <div className="flex gap-3">
              <button
                className="flex items-center gap-2 bg-secondary text-on-secondary px-6 py-3 rounded-xl font-headline font-bold shadow-lg shadow-secondary/20 hover:scale-[0.98] transition-all"
                onClick={() => setShowAddProductModal(true)}
              >
                <span className="material-symbols-outlined">add</span>
                Добавить продукт
              </button>
            </div>
          </div>
          <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden border border-black/5">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-surface-container-low">
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Название продукта</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Ед. изм.</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Текущий запас</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Мин. порог</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Цена закупки</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Статус</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant text-right">Действия</th>
                 </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {products.map((product) => (
                  <tr key={product.id} className={product.quantity < product.min_stock ? 'bg-error-container/5' : ''}>
                    <td className="px-6 py-4 font-bold">{product.name}</td>
                    <td className="px-6 py-4 text-sm">{product.unit}</td>
                    <td className="px-6 py-4 font-headline font-bold">{product.quantity}</td>
                    <td className="px-6 py-4 font-headline font-bold">{product.min_stock}</td>
                    <td className="px-6 py-4 font-headline font-bold text-primary">{formatPrice(product.price)}</td>
                    <td className="px-6 py-4">
                      {product.quantity < product.min_stock ? (
                        <span className="bg-error text-on-error px-2 py-0.5 rounded text-[10px] font-bold uppercase">Критично</span>
                      ) : (
                        <span className="text-primary font-bold text-[10px] uppercase">Норма</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        className="p-2 border border-stone-200 rounded-lg text-stone-500 hover:text-primary transition-colors"
                        onClick={() => {
                          setEditingProduct(product);
                          setShowEditProductModal(true);
                        }}
                      >
                        <span className="material-symbols-outlined">edit</span>
                      </button>
                      <button
                        className="p-2 hover:bg-red-50 rounded-lg text-error transition-colors ml-2"
                        onClick={() => deleteProduct(product.id)}
                      >
                        <span className="material-symbols-outlined">delete</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeTab === 'stockMovements' && (
        <>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div>
              <h3 className="font-headline font-bold text-xl text-on-surface">Движение товаров</h3>
              <p className="text-sm text-on-surface-variant font-body">Просмотр и управление записями о поступлении товаров.</p>
            </div>
            <button
              className="flex items-center gap-2 bg-primary text-on-primary px-6 py-3 rounded-xl font-headline font-bold shadow-lg shadow-primary/20 hover:scale-[0.98] transition-all"
              onClick={() => setShowStockArrivalModal(true)}
            >
              <span className="material-symbols-outlined">add</span>
              Добавить поступление
            </button>
          </div>
          <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden border border-black/5">
            <table className="w-full text-left">
               <thead>
                 <tr className="bg-surface-container-low">
                   <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Название продукта</th>
                   <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Количество</th>
                   <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Ед. изм.</th>
                   <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Стоимость поступления</th>
                   <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Дата</th>
                 </tr>
               </thead>
              <tbody className="divide-y divide-black/5">
                {stockMovements.map((movement) => {
                  const product = products.find(p => p.id === movement.product_id);
                  return (
                    <tr key={movement.id}>
                       <td className="px-6 py-4 font-bold">{product?.name || 'Неизвестно'}</td>
                       <td className="px-6 py-4">{movement.quantity}</td>
                       <td className="px-6 py-4 text-sm">{product?.unit || '-'}</td>
                       <td className="px-6 py-4 text-primary font-headline font-bold">{formatPrice(movement.price)}</td>
                       <td className="px-6 py-4">{new Date(movement.movement_date).toLocaleDateString('ru-RU')}</td>
                     </tr>
                  );
                })}
                 {stockMovements.length === 0 && (
                   <tr>
                     <td colSpan={5} className="px-6 py-8 text-center text-on-surface-variant">
                       Записи о поступлении товаров не найдены.
                     </td>
                   </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Модальное окно добавления блюда */}
      {showAddDishModal && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-8 py-6 border-b border-black/5 flex justify-between items-center">
              <h3 className="font-headline font-bold text-xl text-on-surface">Добавить блюдо</h3>
              <button className="text-on-surface-variant hover:text-on-surface transition-colors" onClick={() => setShowAddDishModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Название блюда</label>
                <input
                  className="w-full bg-surface-container-high border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary"
                  value={newDish.name}
                  onChange={(e) => setNewDish({...newDish, name: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-2">
                   <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Категория</label>
                   <div className="relative">
                     <select
                          className="w-full px-4 py-3 text-sm font-headline font-bold pr-12"
                          value={newDish.category}
                          onChange={(e) => setNewDish({...newDish, category: e.target.value})}
                        >
                          <option value="">Выберите категорию</option>
                          <option value="Холодные закуски">Холодные закуски</option>
                          <option value="Салаты">Салаты</option>
                          <option value="Супы">Супы</option>
                          <option value="Горячие блюда">Горячие блюда</option>
                          <option value="Блины и выпечка">Блины и выпечка</option>
                          <option value="Гарниры">Гарниры</option>
                          <option value="Десерты">Десерты</option>
                          <option value="Напитки">Напитки</option>
                     </select>
                     <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant text-sm">expand_more</span>
                   </div>
                 </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Цена (₽)</label>
                  <input
                    className="w-full bg-surface-container-high border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary"
                    type="number"
                    step="0.01"
                    value={newDish.price}
                    onChange={(e) => setNewDish({...newDish, price: e.target.value})}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Описание</label>
                <textarea
                  className="w-full bg-surface-container-high border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary"
                  rows={3}
                  value={newDish.description}
                  onChange={(e) => setNewDish({...newDish, description: e.target.value})}
                />
              </div>
            </div>
            <div className="px-8 py-6 bg-surface-container-low flex justify-end gap-3">
              <button className="px-6 py-3 rounded-xl text-on-surface font-headline font-bold hover:bg-surface-container-high transition-colors" onClick={() => setShowAddDishModal(false)}>
                Отмена
              </button>
              <button className="bg-primary text-on-primary px-8 py-3 rounded-xl font-headline font-bold shadow-lg shadow-primary/20" onClick={addDish}>
                Создать блюдо
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно редактирования блюда */}
      {showEditDishModal && editingDish && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-8 py-6 border-b border-black/5 flex justify-between items-center">
              <h3 className="font-headline font-bold text-xl text-on-surface">Редактировать блюдо</h3>
              <button className="text-on-surface-variant hover:text-on-surface transition-colors" onClick={() => setShowEditDishModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Название блюда</label>
                <input
                  className="w-full bg-surface-container-high border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary"
                  value={editingDish.name}
                  onChange={(e) => setEditingDish({...editingDish, name: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-2">
                   <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Категория</label>
                   <div className="relative">
                     <select
                          className="w-full px-4 py-3 text-sm font-headline font-bold pr-12"
                          value={editingDish.category}
                          onChange={(e) => setEditingDish({...editingDish, category: e.target.value})}
                        >
                          <option value="">Выберите категорию</option>
                          <option value="Холодные закуски">Холодные закуски</option>
                          <option value="Салаты">Салаты</option>
                          <option value="Супы">Супы</option>
                          <option value="Горячие блюда">Горячие блюда</option>
                          <option value="Блины и выпечка">Блины и выпечка</option>
                          <option value="Гарниры">Гарниры</option>
                          <option value="Десерты">Десерты</option>
                          <option value="Напитки">Напитки</option>
                     </select>
                     <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant text-sm">expand_more</span>
                   </div>
                 </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Цена (₽)</label>
                  <input
                    className="w-full bg-surface-container-high border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary"
                    type="number"
                    step="0.01"
                    value={editingDish.price}
                    onChange={(e) => setEditingDish({...editingDish, price: e.target.value})}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Описание</label>
                <textarea
                  className="w-full bg-surface-container-high border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary"
                  rows={3}
                  value={editingDish.description}
                  onChange={(e) => setEditingDish({...editingDish, description: e.target.value})}
                />
              </div>
            </div>
            <div className="px-8 py-6 bg-surface-container-low flex justify-end gap-3">
              <button className="px-6 py-3 rounded-xl text-on-surface font-headline font-bold hover:bg-surface-container-high transition-colors" onClick={() => setShowEditDishModal(false)}>
                Отмена
              </button>
              <button className="bg-primary text-on-primary px-8 py-3 rounded-xl font-headline font-bold shadow-lg shadow-primary/20" onClick={async () => {
                if (!editingDish) return;
                try {
                  const res = await api.patch(`/dishes/${editingDish.id}`, {
                    name: editingDish.name,
                    price: parseFloat(editingDish.price),
                    category: editingDish.category || undefined,
                    description: editingDish.description || undefined,
                  });

                  if (res.status >= 200 && res.status < 300) {
                    setShowEditDishModal(false);
                    setEditingDish(null);
                    setSuccessMessage('Блюдо успешно обновлено');
                    fetchData();
                    setTimeout(() => setSuccessMessage(null), 3000);
                  } else {
                    setError(res.data?.message || 'Ошибка при обновлении блюда');
                  }
                } catch (err: any) {
                  console.error('Failed to update dish:', err);
                  setError(err.message || 'Ошибка при обновлении блюда');
                }
              }}>
                Сохранить изменения
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно добавления продукта */}
      {showAddProductModal && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-8 py-6 border-b border-black/5 flex justify-between items-center">
              <h3 className="font-headline font-bold text-xl text-on-surface">Добавить продукт</h3>
              <button className="text-on-surface-variant hover:text-on-surface transition-colors" onClick={() => setShowAddProductModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Название продукта</label>
                <input
                  className="w-full bg-surface-container-high border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary"
                  value={newProduct.name}
                  onChange={(e) => setNewProduct({...newProduct, name: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Ед. изм.</label>
                  <input
                    className="w-full bg-surface-container-high border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary"
                    value={newProduct.unit}
                    onChange={(e) => setNewProduct({...newProduct, unit: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                   <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Мин. запас</label>
                   <input
                     className="w-full bg-surface-container-high border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary"
                     type="number"
                     step="0.01"
                     value={newProduct.min_stock}
                     onChange={(e) => setNewProduct({...newProduct, min_stock: e.target.value})}
                   />
                 </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Цена (₽)</label>
                <input
                  className="w-full bg-surface-container-high border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary"
                  type="number"
                  step="0.01"
                  value={newProduct.price}
                  onChange={(e) => setNewProduct({...newProduct, price: e.target.value})}
                />
              </div>
            </div>
            <div className="px-8 py-6 bg-surface-container-low flex justify-end gap-3">
              <button className="px-6 py-3 rounded-xl text-on-surface font-headline font-bold hover:bg-surface-container-high transition-colors" onClick={() => setShowAddProductModal(false)}>
                Отмена
              </button>
               <button className="bg-primary text-on-primary px-8 py-3 rounded-xl font-headline font-bold shadow-lg shadow-primary/20" onClick={async () => {
                 try {
                   const res = await api.post('/products', {
                     name: newProduct.name,
                     unit: newProduct.unit,
                     min_stock: parseFloat(newProduct.min_stock),
                     price: parseFloat(newProduct.price),
                   });

                  if (res.status >= 200 && res.status < 300) {
                    setShowAddProductModal(false);
                    setNewProduct({ name: '', unit: '', min_stock: '', price: '' });
                    setSuccessMessage('Продукт успешно добавлен');
                    fetchData();
                    setTimeout(() => setSuccessMessage(null), 3000);
                  } else {
                    setError(res.data?.message || 'Ошибка при добавлении продукта');
                  }
                } catch (err: any) {
                  console.error('Failed to add product:', err);
                  setError(err.message || 'Ошибка при добавлении продукта');
                }
              }}>
                Создать продукт
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно редактирования продукта */}
      {showEditProductModal && editingProduct && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-8 py-6 border-b border-black/5 flex justify-between items-center">
              <h3 className="font-headline font-bold text-xl text-on-surface">Редактировать продукт</h3>
              <button className="text-on-surface-variant hover:text-on-surface transition-colors" onClick={() => setShowEditProductModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Название продукта</label>
                <input
                  className="w-full bg-surface-container-high border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary"
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({...editingProduct, name: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Ед. изм.</label>
                  <input
                    className="w-full bg-surface-container-high border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary"
                    value={editingProduct.unit}
                    onChange={(e) => setEditingProduct({...editingProduct, unit: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                   <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Мин. запас</label>
                   <input
                     className="w-full bg-surface-container-high border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary"
                     type="number"
                     step="0.01"
                     value={editingProduct.min_stock}
                     onChange={(e) => setEditingProduct({...editingProduct, min_stock: e.target.value})}
                   />
                 </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Цена (₽)</label>
                <input
                  className="w-full bg-surface-container-high border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary"
                  type="number"
                  step="0.01"
                  value={editingProduct.price}
                  onChange={(e) => setEditingProduct({...editingProduct, price: e.target.value})}
                />
              </div>
            </div>
            <div className="px-8 py-6 bg-surface-container-low flex justify-end gap-3">
              <button className="px-6 py-3 rounded-xl text-on-surface font-headline font-bold hover:bg-surface-container-high transition-colors" onClick={() => setShowEditProductModal(false)}>
                Отмена
              </button>
               <button className="bg-primary text-on-primary px-8 py-3 rounded-xl font-headline font-bold shadow-lg shadow-primary/20" onClick={async () => {
                 if (!editingProduct) return;
                 try {
                   const res = await api.patch(`/products/${editingProduct.id}`, {
                      name: editingProduct.name,
                      unit: editingProduct.unit,
                      min_stock: parseFloat(editingProduct.min_stock),
                      price: parseFloat(editingProduct.price),
                    });

                  if (res.status >= 200 && res.status < 300) {
                    setShowEditProductModal(false);
                    setEditingProduct(null);
                    setSuccessMessage('Продукт успешно обновлён');
                    fetchData();
                    setTimeout(() => setSuccessMessage(null), 3000);
                  } else {
                    setError(res.data?.message || 'Ошибка при обновлении продукта');
                  }
                } catch (err: any) {
                  console.error('Failed to update product:', err);
                  setError(err.message || 'Ошибка при обновлении продукта');
                }
              }}>
                Сохранить изменения
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно поступления товара */}
      {showStockArrivalModal && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-8 py-6 border-b border-black/5 flex justify-between items-center">
              <h3 className="font-headline font-bold text-xl text-on-surface">Запись поступления товара</h3>
              <button className="text-on-surface-variant hover:text-on-surface transition-colors" onClick={() => setShowStockArrivalModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-8 space-y-6">
               <div className="space-y-2">
                 <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Продукт</label>
                 <div className="relative">
                   <select
                     className="w-full px-4 py-3 text-sm pr-12"
                     value={stockArrival.product_id}
                     onChange={(e) => setStockArrival({...stockArrival, product_id: e.target.value})}
                   >
                     <option value="">Выберите продукт</option>
                     {products.map((product) => (
                       <option key={product.id} value={product.id}>
                         {product.name} ({product.unit})
                       </option>
                     ))}
                   </select>
                   <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant text-sm">expand_more</span>
                 </div>
               </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Количество</label>
                  <input
                    className="w-full bg-surface-container-high border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary"
                    type="number"
                    step="0.01"
                    value={stockArrival.quantity}
                    onChange={(e) => setStockArrival({...stockArrival, quantity: e.target.value})}
                  />
                </div>
                {stockArrival.product_id && (
                  <div className="space-y-4 p-4 bg-surface-container-low rounded-lg border border-primary/20">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Цена за ед.</span>
                      <p className="text-lg font-headline font-bold text-primary">{(products.find(p => p.id === parseInt(stockArrival.product_id, 10))?.price || 0).toFixed(2)} ₽</p>
                    </div>
                    <div className="flex justify-between items-center pt-3 border-t border-primary/10">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Общая стоимость</span>
                      <p className="text-lg font-headline font-bold text-primary">{((products.find(p => p.id === parseInt(stockArrival.product_id, 10))?.price || 0) * parseFloat(stockArrival.quantity || '0')).toFixed(2)} ₽</p>
                    </div>
                  </div>
                )}
            </div>
            <div className="px-8 py-6 bg-surface-container-low flex justify-end gap-3">
              <button className="px-6 py-3 rounded-xl text-on-surface font-headline font-bold hover:bg-surface-container-high transition-colors" onClick={() => setShowStockArrivalModal(false)}>
                Отмена
              </button>
                <button className="bg-primary text-on-primary px-8 py-3 rounded-xl font-headline font-bold shadow-lg shadow-primary/20" onClick={async () => {
                  try {
                    const selectedProduct = products.find(p => p.id === parseInt(stockArrival.product_id, 10));
                    if (!selectedProduct) {
                      setError('Пожалуйста, выберите продукт');
                      return;
                    }

                    const quantity = parseFloat(stockArrival.quantity);
                    if (!quantity || quantity <= 0) {
                      setError('Пожалуйста, укажите корректное количество');
                      return;
                    }

                    // Вычисляем полную стоимость закупки
                    const totalCost = selectedProduct.price * quantity;

                    const res = await api.post('/stock-movements', {
                      product_id: stockArrival.product_id,
                      quantity: quantity,
                      price: totalCost,
                    });

                   if (res.status >= 200 && res.status < 300) {
                     setShowStockArrivalModal(false);
                     setStockArrival({ product_id: '', quantity: '' });
                     setSuccessMessage('Приход товара успешно зафиксирован');
                     fetchData();
                     setTimeout(() => setSuccessMessage(null), 3000);
                   } else {
                     setError(res.data?.message || 'Ошибка при фиксации прихода товара');
                   }
                 } catch (err: any) {
                   console.error('Failed to record stock arrival:', err);
                   setError(err.message || 'Ошибка при фиксации прихода товара');
                 }
               }}>
                Зафиксировать поступление
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно добавления ингредиента */}
      {showAddIngredientModal && selectedDish && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-8 py-6 border-b border-black/5 flex justify-between items-center">
              <h3 className="font-headline font-bold text-xl text-on-surface">Добавить ингредиент в {selectedDish.name}</h3>
              <button className="text-on-surface-variant hover:text-on-surface transition-colors" onClick={() => setShowAddIngredientModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-8 space-y-6">
               <div className="space-y-2">
                 <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Продукт</label>
                 <div className="relative">
                   <select
                     className="w-full px-4 py-3 text-sm pr-12"
                     value={newIngredient.product_id}
                     onChange={(e) => setNewIngredient({...newIngredient, product_id: e.target.value})}
                   >
                     <option value="">Выберите продукт</option>
                     {products.map((product) => (
                       <option key={product.id} value={product.id}>
                         {product.name} ({product.unit})
                       </option>
                     ))}
                   </select>
                   <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant text-sm">expand_more</span>
                 </div>
               </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Количество на порцию</label>
                <input
                  className="w-full bg-surface-container-high border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary"
                  type="number"
                  step="0.01"
                  value={newIngredient.quantity}
                  onChange={(e) => setNewIngredient({...newIngredient, quantity: e.target.value})}
                />
              </div>
            </div>
            <div className="px-8 py-6 bg-surface-container-low flex justify-end gap-3">
              <button className="px-6 py-3 rounded-xl text-on-surface font-headline font-bold hover:bg-surface-container-high transition-colors" onClick={() => setShowAddIngredientModal(false)}>
                Отмена
              </button>
              <button className="bg-primary text-on-primary px-8 py-3 rounded-xl font-headline font-bold shadow-lg shadow-primary/20" onClick={addIngredient}>
                Добавить ингредиент
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default MenuStock;
