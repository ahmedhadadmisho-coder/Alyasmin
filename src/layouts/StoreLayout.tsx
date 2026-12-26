import { Menu, Package, Search, ShoppingBag, User, X, MapPin, LogOut, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { formatLYD } from '../lib/format';
import { BrandMark } from '../components/ui/BrandMark';

export function StoreLayout() {
  const { db, cartCount, customerSession, logoutCustomer, isDemoMode } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/products?q=${encodeURIComponent(q)}` : '/products');
    setMobileOpen(false);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
      isActive ? 'bg-brand-50 text-brand-900 font-semibold' : 'text-ink-secondary hover:bg-canvas hover:text-brand-900'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      {/* Announcement Strip */}
      <div className="no-print bg-brand-900 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-jasmine-100" />
            <span>
              توصيل داخل <strong>طرابلس فقط</strong> — توصيل مجاني للطلبات بقيمة{' '}
              <strong className="tabular-nums text-jasmine-100">
                {formatLYD(db.settings.freeDeliveryThreshold)}
              </strong>{' '}
              فأكثر · الدفع عند الاستلام
            </span>
          </div>
          {isDemoMode && (
            <span className="rounded-full bg-white/12 px-2.5 py-0.5 text-[11px] font-medium text-jasmine-100">
              وضع معاينة محلية (بيانات تجريبية)
            </span>
          )}
        </div>
      </div>

      {/* Main Header */}
      <header className="no-print sticky top-0 z-40 border-b border-line bg-white/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link to="/" aria-label="العودة إلى الصفحة الرئيسية">
              <BrandMark />
            </Link>

            <nav className="hidden items-center gap-1 md:flex" aria-label="التنقل الرئيسي">
              <NavLink to="/" end className={navLinkClass}>
                الرئيسية
              </NavLink>
              <NavLink to="/categories" className={navLinkClass}>
                التصنيفات
              </NavLink>
              <NavLink to="/products" className={navLinkClass}>
                المنتجات
              </NavLink>
              {customerSession && (
                <NavLink to="/orders" className={navLinkClass}>
                  طلباتي
                </NavLink>
              )}
            </nav>
          </div>

          {/* Search Bar (desktop) */}
          <form onSubmit={handleSearch} className="relative hidden max-w-sm flex-1 lg:block">
            <Search className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن سائل غسيل، مطهر، أدوات..."
              aria-label="البحث عن المنتجات"
              className="w-full rounded-full border border-line bg-canvas py-2 pr-10 pl-4 text-sm text-ink placeholder:text-ink-muted focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-600/15"
            />
          </form>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {customerSession ? (
              <div className="hidden items-center gap-1.5 sm:flex">
                <Link
                  to="/account/addresses"
                  className="btn-ghost text-sm"
                  title="عناوين التوصيل وحسابي"
                >
                  <User className="h-4 w-4 text-brand-800" />
                  <span className="max-w-28 truncate">{customerSession.fullName}</span>
                </Link>
                <button
                  type="button"
                  onClick={logoutCustomer}
                  className="rounded-xl p-2 text-ink-muted hover:bg-danger-bg hover:text-danger"
                  title="تسجيل الخروج"
                  aria-label="تسجيل الخروج"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link to="/login" className="btn-ghost hidden text-sm sm:inline-flex">
                <User className="h-4 w-4" />
                <span>تسجيل الدخول</span>
              </Link>
            )}

            <Link
              to="/cart"
              className="relative inline-flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-900 transition-colors hover:bg-brand-100"
              aria-label={`سلة المشتريات (${cartCount} منتج)`}
            >
              <ShoppingBag className="h-4 w-4 text-brand-800" />
              <span className="hidden sm:inline">السلة</span>
              <span className="tabular-nums flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-800 px-1.5 text-[11px] font-bold text-white">
                {cartCount}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="rounded-xl border border-line p-2 text-ink md:hidden"
              aria-label="فتح القائمة"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-line bg-white px-4 py-4 md:hidden">
            <form onSubmit={handleSearch} className="relative mb-4">
              <Search className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن منتج..."
                className="input-field pr-10"
              />
            </form>
            <nav className="flex flex-col gap-1">
              <NavLink to="/" end onClick={() => setMobileOpen(false)} className={navLinkClass}>
                الرئيسية
              </NavLink>
              <NavLink to="/categories" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                التصنيفات
              </NavLink>
              <NavLink to="/products" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                المنتجات
              </NavLink>
              {customerSession ? (
                <>
                  <NavLink to="/orders" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                    <span className="inline-flex items-center gap-2">
                      <Package className="h-4 w-4" />
                      طلباتي وفواتيري
                    </span>
                  </NavLink>
                  <NavLink to="/account/addresses" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                    <span className="inline-flex items-center gap-2">
                      <User className="h-4 w-4" />
                      عناوين التوصيل ({customerSession.fullName})
                    </span>
                  </NavLink>
                  <button
                    type="button"
                    onClick={() => {
                      logoutCustomer();
                      setMobileOpen(false);
                    }}
                    className="rounded-xl px-3 py-2 text-right text-sm font-medium text-danger hover:bg-danger-bg"
                  >
                    تسجيل الخروج
                  </button>
                </>
              ) : (
                <NavLink to="/login" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                  تسجيل الدخول / إنشاء حساب
                </NavLink>
              )}
            </nav>
          </div>
        )}
      </header>

      {/* Page Body */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="no-print mt-16 border-t border-line bg-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div className="space-y-3">
            <BrandMark />
            <p className="max-w-xs text-sm leading-relaxed text-ink-muted">
              متجر الياسمين يوفر لك أجود مواد التنظيف ومستلزمات العناية بالبيت مع توصيل موثوق داخل طرابلس والدفع عند الاستلام.
            </p>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold text-ink">التسوق</h3>
            <ul className="space-y-2 text-sm text-ink-muted">
              <li>
                <Link to="/products" className="hover:text-brand-800">
                  جميع المنتجات
                </Link>
              </li>
              <li>
                <Link to="/categories" className="hover:text-brand-800">
                  التصنيفات
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-brand-800">
                  سلة المشتريات
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold text-ink">حسابي وطلباتي</h3>
            <ul className="space-y-2 text-sm text-ink-muted">
              <li>
                <Link to="/login" className="hover:text-brand-800">
                  تسجيل الدخول
                </Link>
              </li>
              <li>
                <Link to="/orders" className="hover:text-brand-800">
                  متابعة الطلبات والفواتير
                </Link>
              </li>
              <li>
                <Link to="/account/addresses" className="hover:text-brand-800">
                  العناوين في طرابلس
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-sm text-ink-muted">
            <h3 className="mb-3 text-sm font-bold text-ink">التوصيل والخدمة</h3>
            <p>{db.settings.orderHoursNote}</p>
            <p className="inline-flex items-center gap-1.5 text-brand-900">
              <ShieldCheck className="h-4 w-4 text-brand-700" />
              <span>دفع عند الاستلام · فاتورة محفوظة لكل طلب</span>
            </p>
            <div className="pt-2">
              <Link
                to="/admin/login"
                className="text-xs text-ink-muted/75 underline-offset-4 hover:text-brand-800 hover:underline"
              >
                بوابة إدارة المتجر
              </Link>
            </div>
          </div>
        </div>
        <div className="border-t border-line bg-canvas px-4 py-4 text-center text-xs text-ink-muted">
          © {new Date().getFullYear()} {db.settings.storeName} — {db.settings.city}. جميع الحقوق محفوظة.
        </div>
      </footer>
    </div>
  );
}
