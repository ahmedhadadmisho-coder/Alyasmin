interface BrandMarkProps {
  tone?: 'dark' | 'light';
  subtitle?: string;
}

export function BrandMark({ tone = 'dark', subtitle = 'لمواد التنظيف — طرابلس' }: BrandMarkProps) {
  const isLight = tone === 'light';
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`flex h-10 w-10 items-center justify-center rounded-2xl transition-transform ${
          isLight
            ? 'bg-white/12 text-white ring-1 ring-white/20'
            : 'bg-brand-800 text-white shadow-sm'
        }`}
        aria-hidden="true"
      >
        {/* Minimalist 5-petal jasmine blossom geometric emblem */}
        <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none">
          <circle cx="16" cy="10.2" r="3.6" fill="currentColor" opacity="0.92" />
          <circle cx="21.5" cy="14.2" r="3.6" fill="currentColor" opacity="0.88" />
          <circle cx="19.4" cy="20.6" r="3.6" fill="currentColor" opacity="0.84" />
          <circle cx="12.6" cy="20.6" r="3.6" fill="currentColor" opacity="0.84" />
          <circle cx="10.5" cy="14.2" r="3.6" fill="currentColor" opacity="0.88" />
          <circle cx="16" cy="16" r="2.2" fill="#E8C984" />
        </svg>
      </span>
      <div className="leading-tight">
        <div className={`text-lg font-bold tracking-tight ${isLight ? 'text-white' : 'text-brand-950'}`}>
          الياسمين
        </div>
        <div className={`text-[11px] font-medium ${isLight ? 'text-brand-100/80' : 'text-ink-muted'}`}>
          {subtitle}
        </div>
      </div>
    </div>
  );
}
