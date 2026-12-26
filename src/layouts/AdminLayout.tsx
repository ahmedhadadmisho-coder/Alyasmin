import {
  Boxes,
  ClipboardList,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  RotateCcw,
  Tags,
  Truck,
  X,
  ExternalLink,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BrandMark } from '../components/ui/BrandMark';
import { useStore } from '../context/StoreContext';

const ADMIN_NAV = [
  { to: '/admin', end: true, label: 'لوحة الإحصائيات', icon: LayoutDashboard },
  { to: '/admin/orders', label: 'الطلبات والتوصيل', icon: ClipboardList },
  { to: '/admin/products', label: 'المنتجات والأسعار', icon: Package },
  { to: '/admin/inventory', label: 'المخزون الإلكتروني', icon: Boxes },
  { to: '/admin/categories', label: 'التصنيفات والعلامات', icon: Tags },
  { to: '/admin/delivery', label: 'المناطق والمواعيد', icon: Truck },
  { to: '/admin/invoices', label: 'الفواتير المجمدة', icon: FileText },
  { to: '/admin/reviews', label: 'مراجعات العملاء', icon: MessageSquare },
  { to: '/admin/audit-logs', label: 'سجل العمليات', icon: History },
];

export function AdminLayout() {
  const { adminSession, logoutAdmin, isDemoMode, adminResetDemoData } = useStore();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logoutAdmin();
    navigate('/admin/login', { replace: true });
  };

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-white/14 text-white shadow-xs'
        : 'text-brand-100/80 hover:bg-white/8 hover:text-white'
    }`;

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-brand-950 p-4 text-white">
      <div>
        <div className="mb-6 flex items-center justify-between px-1">
          <BrandMark tone="light" subtitle="لوحة الإدارة (/admin)" />
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="rounded-lg p-1.5 text-brand-100 hover:bg-white/10 lg:hidden"
            aria-label="إغلاق القائمة"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1" aria-label="قائمة لوحة الإدارة">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setDrawerOpen(false)}
                className={navClass}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="mt-6 space-y-2 border-t border-white/12 pt-4">
        <Link
          to="/"
          className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-brand-100/80 hover:bg-white/8 hover:text-white"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span>معاينة واجهة المتجر</span>
        </Link>

        {isDemoMode && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm('هل تريد استعادة بيانات المعاينة المحلية إلى حالتها الافتراضية؟')) {
                adminResetDemoData();
              }
            }}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-jasmine-100 hover:bg-white/8 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>إعادة ضبط بيانات المعاينة</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#f7baba] hover:bg-white/10 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>تسجيل خروج المدير</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F2F4F2]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{SidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 max-w-[82vw]">{SidebarContent}</div>
          <button
            type="button"
            aria-label="إغلاق الخلفية"
            className="flex-1 bg-black/45"
            onClick={() => setDrawerOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-line bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-xl border border-line p-2 text-ink lg:hidden"
              aria-label="فتح قائمة الإدارة"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <div className="text-sm font-bold text-brand-950">إدارة متجر الياسمين</div>
              <div className="text-xs text-ink-muted">
                {isDemoMode ? 'وضع المعاينة المحلية — منفصل عن قاعدة الإنتاج' : 'متصل عبر Supabase Auth و RLS'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="hidden rounded-full bg-brand-50 px-3 py-1 font-semibold text-brand-900 sm:inline-flex">
              {adminSession?.fullName ?? 'مدير المتجر'}
            </span>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
