import { History } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatDateTimeAr } from '../../lib/format';

export function AdminAuditLogsPage() {
  const { db } = useStore();

  return (
    <div className="animate-fade-rise space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-950">سجل العمليات الإدارية</h1>
        <p className="mt-1 text-sm text-ink-muted">تتبّع كل تغيير في الأسعار، المخزون الإلكتروني، الطلبات، ومناطق التوصيل.</p>
      </div>

      <div className="card-surface divide-y divide-line">
        {db.auditLogs.length === 0 ? (
          <div className="p-10 text-center text-sm text-ink-muted">لا توجد عمليات مسجلة بعد.</div>
        ) : (
          db.auditLogs.map((log) => (
            <div key={log.id} className="flex flex-wrap items-start justify-between gap-3 p-4 text-sm">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-800">
                  <History className="h-4 w-4" />
                </span>
                <div>
                  <div className="font-semibold text-ink">{log.summary}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                    <span>بواسطة: {log.actorName}</span>
                    <span>·</span>
                    <span className="font-mono">{log.action}</span>
                  </div>
                </div>
              </div>
              <span className="text-xs text-ink-muted">{formatDateTimeAr(log.createdAt)}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
