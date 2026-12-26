import { Lock, Phone, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandMark } from '../../components/ui/BrandMark';
import { useStore } from '../../context/StoreContext';
import { customerLoginSchema } from '../../lib/validation';

export function LoginPage() {
  const { loginCustomer, isDemoMode, dataModeError } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/products';

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = customerLoginSchema.safeParse({ phone, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'يرجى التحقق من البيانات المدخلة.');
      return;
    }
    try {
      setError(null);
      loginCustomer(parsed.data.phone);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول.');
    }
  };

  return (
    <div className="animate-fade-rise mx-auto max-w-md px-4 py-14">
      <div className="card-surface p-7 sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandMark />
          <h1 className="mt-5 text-2xl font-bold text-brand-950">تسجيل دخول العملاء</h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            سجّل دخولك برقم الهاتف لإتمام الطلب ومتابعة طلباتك وفواتيرك.
          </p>
        </div>

        {isDemoMode ? (
          <div className="mb-5 rounded-xl border border-jasmine-100 bg-jasmine-50 px-3.5 py-2.5 text-xs leading-relaxed text-jasmine-700">
            <strong>وضع المعاينة المحلية:</strong> أدخل أي رقم هاتف ليبي صحيح (مثل{' '}
            <span className="font-mono" dir="ltr">0910000101</span>) وكلمة مرور من 6 أحرف فأكثر. لا يتم حفظ كلمة المرور في المتصفح.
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
            <label htmlFor="customer-login-phone" className="mb-1.5 block text-sm font-medium text-ink">
              رقم الهاتف الليبي
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                id="customer-login-phone"
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0912345678"
                autoComplete="tel"
                className="input-field pr-9 text-right"
              />
            </div>
          </div>

          <div>
            <label htmlFor="customer-login-password" className="mb-1.5 block text-sm font-medium text-ink">
              كلمة المرور
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                id="customer-login-password"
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
            تسجيل الدخول
          </button>
        </form>

        <div className="mt-5 flex items-center justify-center gap-1.5 text-xs text-ink-muted">
          <ShieldCheck className="h-3.5 w-3.5 text-brand-700" />
          <span>حسابات العملاء مفصولة تمامًا عن حساب الإدارة.</span>
        </div>

        <p className="mt-5 border-t border-line pt-4 text-center text-sm text-ink-secondary">
          ليس لديك حساب؟{' '}
          <Link to="/register" state={{ from: redirectTo }} className="font-bold text-brand-800 hover:underline">
            إنشاء حساب جديد
          </Link>
        </p>
      </div>
    </div>
  );
}
