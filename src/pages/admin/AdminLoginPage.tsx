import { Lock, Mail, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandMark } from '../../components/ui/BrandMark';
import { useStore } from '../../context/StoreContext';
import { adminLoginSchema } from '../../lib/validation';

export function AdminLoginPage() {
  const { loginAdmin, isDemoMode, dataModeError, customerSession } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/admin';

  const [email, setEmail] = useState(isDemoMode ? 'admin@alyasamin.ly' : '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = adminLoginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'يرجى التحقق من البيانات.');
      return;
    }
    try {
      setError(null);
      loginAdmin(parsed.data.email);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول.');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-950 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-white/12 bg-white p-7 shadow-2xl sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandMark subtitle="بوابة الإدارة المحمية (/admin)" />
          <h1 className="mt-5 text-2xl font-bold text-brand-950">دخول مدير المتجر</h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            مخصصة لحساب الإدارة الوحيد. لا يُسمح لحسابات العملاء بالدخول إلى هذه المنطقة.
          </p>
        </div>

        {customerSession && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-[#e7d4ad] bg-warn-bg px-3.5 py-2.5 text-xs text-warn">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              أنت مسجل حاليًا كعميل ({customerSession.fullName})؛ حساب العملاء لا يمنح صلاحية دخول الإدارة.
            </span>
          </div>
        )}

        {isDemoMode ? (
          <div className="mb-5 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-xs leading-relaxed text-brand-900">
            <strong>وضع المعاينة المحلية:</strong> استخدم البريد التجريبي أعلاه مع أي كلمة مرور من 6 أحرف فأكثر. لا يتم حفظ كلمة المرور. في الإنتاج يتم التحقق فعليًا عبر Supabase Auth و RLS.
          </div>
        ) : (
          dataModeError && (
            <div className="mb-5 rounded-xl border border-[#ecc4c4] bg-danger-bg px-3.5 py-2.5 text-xs leading-relaxed text-danger">
              {dataModeError}
            </div>
          )
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="mb-1.5 block text-sm font-medium text-ink">
              البريد الإلكتروني الإداري
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                id="admin-email"
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@alyasamin.ly"
                autoComplete="username"
                className="input-field pr-9 text-right"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-password" className="mb-1.5 block text-sm font-medium text-ink">
              كلمة المرور
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                className="input-field pr-9"
              />
            </div>
          </div>

          {error && <p className="rounded-lg bg-danger-bg px-3 py-2 text-xs font-medium text-danger">{error}</p>}

          <button type="submit" className="btn-primary w-full py-3 text-sm">
            دخول إلى لوحة الإدارة
          </button>
        </form>

        <div className="mt-6 border-t border-line pt-4 text-center">
          <Link to="/" className="text-xs font-medium text-ink-muted hover:text-brand-800">
            → العودة إلى واجهة المتجر
          </Link>
        </div>
      </div>
    </div>
  );
}
