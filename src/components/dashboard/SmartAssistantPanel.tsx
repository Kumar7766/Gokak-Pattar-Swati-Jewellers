import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CheckCircle2,
  Lightbulb,
  MessageCircle,
} from 'lucide-react';
import { useGirviStore } from '@/src/hooks/useGirviStore';
import { getWhatsAppReminderUrl } from '@/src/utils/communications';
import { formatINR } from '@/src/utils/formatters';

export function SmartAssistantPanel() {
  const {
    customerSummaries,
    girviSummaries,
    settings,
    navigate,
  } = useGirviStore();

  const overdueCustomers = customerSummaries
    .filter((c) => c.overdueGirviCount > 0)
    .sort((a, b) => b.totalPendingPrincipal - a.totalPendingPrincipal);

  const pendingInterestTotal = girviSummaries.reduce(
    (s, g) => s + g.outstandingInterest,
    0
  );
  const pendingPrincipalTotal = girviSummaries.reduce(
    (s, g) => s + g.pendingPrincipal,
    0
  );
  const activeCount = girviSummaries.filter(
    (g) => g.effectiveStatus !== 'Closed'
  ).length;
  const goldPrincipal = girviSummaries
    .filter((g) => g.girvi.metalType === 'Gold')
    .reduce((s, g) => s + g.pendingPrincipal, 0);
  const silverPrincipal = girviSummaries
    .filter((g) => g.girvi.metalType === 'Silver')
    .reduce((s, g) => s + g.pendingPrincipal, 0);

  const goldSharePct =
    pendingPrincipalTotal > 0
      ? Math.round((goldPrincipal / pendingPrincipalTotal) * 100)
      : 0;

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#0F1D3A] text-[#F6DA86] flex items-center justify-center shrink-0">
            <Lightbulb className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#0F1D3A]">
              Smart Business Assistant
            </h3>
            <p className="text-xs text-slate-500">
              Locally calculated ledger insights and collection priorities
            </p>
          </div>
        </div>
        <span className="text-xs text-slate-400">Live Ledger Summary</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Business Summary */}
        <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1.5">
          <p className="text-xs font-semibold text-[#0F1D3A]">Business Summary</p>
          <p className="text-xs text-slate-600 leading-relaxed">
            {activeCount} active Girvi pledges holding{' '}
            <span className="font-semibold text-slate-900 tabular-nums">
              {formatINR(pendingPrincipalTotal)}
            </span>{' '}
            in pending principal ({goldSharePct}% Gold, {100 - goldSharePct}% Silver/Other).
          </p>
        </div>

        {/* 2. Pending Collections */}
        <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1.5">
          <p className="text-xs font-semibold text-[#0F1D3A]">Pending Collections</p>
          <p className="text-xs text-slate-600 leading-relaxed">
            <span className="font-semibold text-amber-700 tabular-nums">
              {formatINR(pendingInterestTotal)}
            </span>{' '}
            in accrued simple interest is currently due across active accounts.
          </p>
          <button
            type="button"
            onClick={() =>
              navigate('payments', { paymentPrefill: { tab: 'interest' } })
            }
            className="inline-flex items-center gap-1 text-xs font-medium text-[#9C7216] hover:underline pt-0.5"
          >
            Collect Interest
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {/* 3. Overdue Suggestions */}
        <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1.5">
          <p className="text-xs font-semibold text-red-700 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            Overdue Priority ({overdueCustomers.length})
          </p>
          {overdueCustomers.length === 0 ? (
            <p className="text-xs text-emerald-700 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              No overdue accounts right now.
            </p>
          ) : (
            <div className="space-y-1.5">
              <p className="text-xs text-slate-600">
                Top priority: <strong>{overdueCustomers[0].customer.name}</strong> (
                <span className="tabular-nums">
                  {formatINR(
                    overdueCustomers[0].totalPendingPrincipal +
                      overdueCustomers[0].totalOutstandingInterest
                  )}
                </span>{' '}
                due).
              </p>
              <div className="flex items-center gap-2 pt-0.5">
                <a
                  href={getWhatsAppReminderUrl(overdueCustomers[0], settings)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                >
                  <MessageCircle className="w-3 h-3" />
                  Send Reminder
                </a>
                <button
                  type="button"
                  onClick={() =>
                    navigate('customer-detail', {
                      customerId: overdueCustomers[0].customer.id,
                    })
                  }
                  className="text-xs font-medium text-[#0F1D3A] hover:underline"
                >
                  View Ledger
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 4. Performance Insight */}
        <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1.5">
          <p className="text-xs font-semibold text-[#0F1D3A] flex items-center gap-1.5">
            <BellRing className="w-3.5 h-3.5 text-[#9C7216]" />
            Follow-up Recommendation
          </p>
          <p className="text-xs text-slate-600 leading-relaxed">
            {silverPrincipal > 0
              ? `Silver pledges account for ${formatINR(
                  silverPrincipal
                )} pending. Review overdue silver locks and send monthly interest notices.`
              : 'Send WhatsApp account statements to customers with 2+ completed interest months.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('reports')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#0F1D3A] hover:underline pt-0.5"
          >
            Open Overdue Report
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </section>
  );
}
