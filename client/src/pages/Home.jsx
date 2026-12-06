import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { fetchProducts } from '../services/api';
import ProductCard from '../components/ProductCard';
import VoiceSearchBar from '../components/VoiceSearchBar';
import { Sprout, ShieldCheck, Languages, ArrowRight, Zap } from 'lucide-react';

// Field photography pool — a random selection is shown on every visit.
const FIELD_PHOTOS = [
  'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1471193945509-9ad0617afabf?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1628352081506-83c43123ed6d?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1591857177580-dc82b9ac4e1e?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=900&q=80'
];

function pickFieldPhotos(count) {
  return [...FIELD_PHOTOS].sort(() => Math.random() - 0.5).slice(0, count);
}

export default function Home() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [popularProducts, setPopularProducts] = useState([]);
  const [heroSearch, setHeroSearch] = useState('');
  const [fieldPhotos] = useState(() => pickFieldPhotos(6));

  useEffect(() => {
    async function load() {
      try {
        const res = await fetchProducts('all');
        if (res.success && res.products) {
          setPopularProducts(res.products.slice(0, 4));
        }
      } catch (e) {
        console.error('Failed to load products:', e);
      }
    }
    load();
  }, []);

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-agro-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-950 dark:to-slate-950 pt-12 pb-16 border-b border-agro-100 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-agro-100 border border-agro-300/60 text-agro-800 text-xs sm:text-sm font-bold shadow-2xs">
                <span>{t.home.badge}</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-[1.15]">
                {t.home.heroTitle}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                {t.home.heroSubtitle}
              </p>

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <Link
                  to="/shop"
                  className="flex items-center justify-center gap-2 px-6 py-3.5 bg-agro-600 hover:bg-agro-700 active:scale-98 text-white rounded-xl font-bold shadow-md transition"
                >
                  <Sprout className="w-5 h-5" />
                  <span>{t.home.shopBtn}</span>
                </Link>
              </div>

              {/* Multilingual Voice Search Bar */}
              <div className="pt-2 max-w-xl">
                <VoiceSearchBar
                  compact
                  value={heroSearch}
                  onChange={setHeroSearch}
                  onSubmit={(query) => {
                    const clean = (typeof query === 'string' ? query : heroSearch).trim();
                    navigate(clean ? `/shop?search=${encodeURIComponent(clean)}` : '/shop');
                  }}
                />
              </div>

              {/* Regional language badge */}
              <div className="pt-2 flex items-center gap-2 text-xs text-slate-500 font-medium">
                <Languages className="w-4 h-4 text-agro-600" />
                <span>Available in: <strong>తెలుగు</strong>, <strong>ಕನ್ನಡ</strong>, <strong>हिंदी</strong>, &amp; <strong>English</strong></span>
              </div>
            </div>

            {/* Right Visual Card — Storefront Highlight */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md bg-white rounded-3xl p-5 shadow-xl border border-slate-200">
                <div className="relative rounded-2xl overflow-hidden aspect-4/3 mb-4">
                  <img
                    src="https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=700&q=80"
                    alt="Healthy green crop field"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end p-4">
                    <div className="text-white">
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 bg-agro-600 rounded-md">
                        Certified Inputs
                      </span>
                      <h4 className="text-sm font-bold mt-1">NPK, Bio-Nutrients &amp; Micronutrients</h4>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="p-3 bg-agro-50 rounded-xl border border-agro-200/80">
                    <div className="flex items-center justify-between text-xs font-bold text-agro-900 mb-1">
                      <span>Featured Crop Nutrition:</span>
                      <span className="text-agro-700">NPK 19:19:19 &amp; Bio-Neem</span>
                    </div>
                    <p className="text-[11px] text-agro-800">
                      Every product lists exact dosage, target crops, and pack sizes for direct village delivery.
                    </p>
                  </div>

                  <Link
                    to="/shop"
                    className="w-full py-2.5 bg-agro-600 hover:bg-agro-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition"
                  >
                    <span>Browse All Fertilizers</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
            {t.home.featuresTitle}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition">
            <div className="w-12 h-12 rounded-xl bg-agro-100 text-agro-700 flex items-center justify-center mb-4">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg text-slate-900 mb-2">{t.home.f1Title}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{t.home.f1Desc}</p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition">
            <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-4">
              <Languages className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg text-slate-900 mb-2">{t.home.f2Title}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{t.home.f2Desc}</p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition">
            <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg text-slate-900 mb-2">{t.home.f3Title}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{t.home.f3Desc}</p>
          </div>
        </div>
      </section>

      {/* Popular Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              {t.home.popularTitle}
            </h2>
            <p className="text-sm text-slate-500 mt-1">High-grade bio and chemical nutrients for maximum field output</p>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-agro-600 hover:text-agro-700"
          >
            <span>View All Fertilizers</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {popularProducts.map((prod) => (
            <ProductCard key={prod.id} product={prod} />
          ))}
        </div>
      </section>

      {/* Field photography */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 gap-3">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">From the fields</h2>
            <p className="text-sm text-slate-500 mt-1">
              A fresh set of crop and field photos every time you visit.
            </p>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-agro-600 hover:text-agro-700"
          >
            <span>Shop field inputs</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
          {fieldPhotos.map((photo) => (
            <div
              key={photo}
              className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 aspect-[4/3]"
            >
              <img
                src={photo}
                alt="Crop and field conditions"
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = '/placeholder-product.svg';
                }}
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
