import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { fetchProducts } from '../services/api';
import ProductCard from '../components/ProductCard';
import VoiceSearchBar from '../components/VoiceSearchBar';
import { Loader2 } from 'lucide-react';

export default function Shop() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('search') || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const categories = [
    { id: 'all', label: t.shop.all },
    { id: 'npk', label: t.shop.npk },
    { id: 'organic', label: t.shop.organic },
    { id: 'micronutrient', label: t.shop.micronutrient },
    { id: 'fungicide_pesticide', label: t.shop.fungicide_pesticide }
  ];

  const loadProducts = useCallback(async (category, query) => {
    setLoading(true);
    setError(false);
    try {
      const res = await fetchProducts(category, query);
      if (res.success && res.products) {
        setProducts(res.products);
      } else {
        setError(true);
        setProducts([]);
      }
    } catch (e) {
      console.error(e);
      setError(true);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts(selectedCategory, searchQuery);
  }, [selectedCategory, searchQuery, loadProducts]);

  const handleSearchSubmit = (query) => {
    const nextQuery = typeof query === 'string' ? query : searchQuery;
    if (nextQuery.trim()) {
      setSearchParams({ search: nextQuery.trim() }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
    loadProducts(selectedCategory, nextQuery);
  };

  const handleReset = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setSearchParams({}, { replace: true });
    loadProducts('all', '');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="space-y-2 text-center max-w-2xl mx-auto">
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
          {t.shop.title}
        </h1>
        <p className="text-sm text-slate-600">
          {t.shop.subtitle}
        </p>
      </div>

      {/* Search & Category Filter Controls */}
      <div className="space-y-4">
        {/* Multilingual Search + Voice Search Bar */}
        <VoiceSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          onSubmit={handleSearchSubmit}
        />

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2" role="group" aria-label="Filter by category">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              aria-pressed={selectedCategory === cat.id}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                selectedCategory === cat.id
                  ? 'bg-agro-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-2" aria-live="polite">
          <Loader2 className="w-8 h-8 animate-spin text-agro-600" />
          <span className="text-sm">{t.shop.loading || 'Loading products...'}</span>
        </div>
      ) : error ? (
        <div className="py-16 text-center bg-white rounded-3xl border border-rose-100 p-8 space-y-3">
          <p className="text-base font-bold text-rose-700">Could not load products. Is the server running?</p>
          <p className="text-xs text-slate-500">Make sure the backend server is started on the configured port.</p>
          <button
            onClick={() => loadProducts(selectedCategory, searchQuery)}
            className="px-4 py-2 bg-agro-600 text-white text-xs font-bold rounded-xl"
          >
            Retry
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-3xl border border-slate-200 p-8 space-y-3">
          <p className="text-base font-bold text-slate-700">{t.shop.noResults || 'No products found matching your query.'}</p>
          <p className="text-xs text-slate-500">Try a different crop name or category.</p>
          <button
            onClick={handleReset}
            className="px-4 py-2 bg-agro-600 text-white text-xs font-bold rounded-xl"
          >
            {t.shop.resetFilters || 'Reset Filters'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
