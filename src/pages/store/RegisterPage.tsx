import { Lock, Phone, User } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandMark } from '../../components/ui/BrandMark';
import { useStore } from '../../context/StoreContext';
import { customerRegisterSchema } from '../../lib/validation';

export function RegisterPage() {
  const { registerCustomer, isDemoMode } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/products';

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = customerRegisterSchema.safeParse({ fullName, phone, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'يرجى التحقق من البيانات المدخلة.');
      return;
    }
    try {
      setError(null);
      registerCustomer(parsed.data.fullName, parsed.data.phone);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إنشاء الحساب.');
    }
  };

  return (
    <div className="animate-fade-rise mx-auto max-w-md px-4 py-14">
      <div className="card-surface p-7 sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandMark />
          <h1 className="mt-5 text-2xl font-bold text-brand-950">إنشاء حساب عميل</h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            احتفظ بعناوينك في طرابلس وتابع حالة طلباتك وفواتيرك بسهولة.
          </p>
        </div>

        {isDemoMode && (
          <div className="mb-5 rounded-xl border border-jasmine-100 bg-jasmine-50 px-3.5 py-2.5 text-xs leading-relaxed text-jasmine-700">
            في وضع المعاينة المحلية لا تُخزّن كلمة المرور أبدًا؛ التحقق الحقيقي يتم عبر Supabase Auth بعد الربط.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="mb-1.5 block text-sm font-medium text-ink">
              الاسم الكامل
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                id="reg-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="مثال: أحمد علي"
                className="input-field pr-9"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-phone" className="mb-1.5 block text-sm font-medium text-ink">
              رقم الهاتف الليبي
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                id="reg-phone"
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
            <label htmlFor="reg-password" className="mb-1.5 block text-sm font-medium text-ink">
              كلمة المرور
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                id="reg-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8 أحرف على الأقل"
                autoComplete="new-password"
                className="input-field pr-9"
              />
            </div>
          </div>

          {error && <p className="rounded-lg bg-danger-bg px-3 py-2 text-xs font-medium text-danger">{error}</p>}

          <button type="submit" className="btn-primary w-full py-3 text-sm">
            إنشاء الحساب والمتابعة
          </button>
        </form>

        <p className="mt-5 border-t border-line pt-4 text-center text-sm text-ink-secondary">
          لديك حساب بالفعل؟{' '}
          <Link to="/login" state={{ from: redirectTo }} className="font-bold text-brand-800 hover:underline">
            تسجيل الدخول
          </Link>
        </p>
      </div>
    </div>
  );
}
