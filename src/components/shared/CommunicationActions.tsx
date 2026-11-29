import { Copy, MessageCircle, MessageSquare, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { useGirviStore } from '@/src/hooks/useGirviStore';
import type { CustomerComputedSummary } from '@/src/types';
import {
  buildCustomerStatementMessage,
  buildTelUrl,
  getSmsReminderUrl,
  getWhatsAppReminderUrl,
  getWhatsAppStatementUrl,
} from '@/src/utils/communications';

interface CommunicationActionsProps {
  summary: CustomerComputedSummary;
  compact?: boolean;
}

export function CommunicationActions({ summary, compact = false }: CommunicationActionsProps) {
  const { settings } = useGirviStore();

  const handleCopySummary = async () => {
    const text = buildCustomerStatementMessage(summary, settings);
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Customer balance summary copied to clipboard');
    } catch {
      toast.error('Unable to copy to clipboard');
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={getWhatsAppStatementUrl(summary, settings)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-600 text-white text-xs font-medium rounded-lg hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0"
      >
        <MessageCircle className="w-3.5 h-3.5" />
        {compact ? 'WA Statement' : 'WhatsApp Statement'}
      </a>

      <a
        href={getWhatsAppReminderUrl(summary, settings)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-medium rounded-lg hover:border-emerald-600 hover:text-emerald-700 transition-colors whitespace-nowrap shrink-0"
      >
        <MessageCircle className="w-3.5 h-3.5" />
        {compact ? 'WA Reminder' : 'Payment Reminder'}
      </a>

      <a
        href={getSmsReminderUrl(summary, settings)}
        className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-medium rounded-lg hover:border-[#0F1D3A] hover:text-[#0F1D3A] transition-colors whitespace-nowrap shrink-0"
      >
        <MessageSquare className="w-3.5 h-3.5" />
        SMS
      </a>

      <a
        href={buildTelUrl(summary.customer.phone)}
        className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-medium rounded-lg hover:border-[#0F1D3A] hover:text-[#0F1D3A] transition-colors whitespace-nowrap shrink-0"
      >
        <Phone className="w-3.5 h-3.5" />
        Call
      </a>

      <button
        type="button"
        onClick={handleCopySummary}
        className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-medium rounded-lg hover:border-[#0F1D3A] hover:text-[#0F1D3A] transition-colors whitespace-nowrap shrink-0"
      >
        <Copy className="w-3.5 h-3.5" />
        Copy Summary
      </button>
    </div>
  );
}
