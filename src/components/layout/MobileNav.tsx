import { Coins, IndianRupee, LayoutDashboard, Menu, Users, X } from 'lucide-react';
import { SIDEBAR_NAV_ITEMS } from '@/src/components/layout/Sidebar';
import { useGirviStore } from '@/src/hooks/useGirviStore';
import type { NavRoute } from '@/src/types';

interface MobileDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function MobileDrawer({ open, onClose }: MobileDrawerProps) {
  const { activeRoute, navigate, settings } = useGirviStore();

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden flex no-print" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-slate-900/50" onClick={onClose} aria-hidden="true" />
      <aside className="relative w-72 max-w-[85vw] bg-[#0F1D3A] text-white flex flex-col h-full shadow-xl">
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#1C2F59]">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={settings.shopLogoUrl}
              alt={settings.shopName}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-lg object-cover border border-[#C99A2E]/40 shrink-0"
            />
            <div className="min-w-0">
              <p
                className="text-sm font-bold text-[#F3D57E] truncate"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {settings.shopName}
              </p>
              <p className="text-[11px] text-slate-300">Girvi Manager</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {SIDEBAR_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  navigate(item.id);
                  onClose();
                }}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#C99A2E]/20 text-[#F6DA86] border border-[#C99A2E]/40'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>
    </div>
  );
}

export function MobileBottomNav({ onOpenMore }: { onOpenMore: () => void }) {
  const { activeRoute, navigate } = useGirviStore();

  const items: Array<{ id: NavRoute; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'girvi', label: 'Girvi', icon: Coins },
    { id: 'payments', label: 'Pay', icon: IndianRupee },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white border-t border-slate-200 grid grid-cols-5 no-print"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active =
          activeRoute === item.id ||
          (item.id === 'customers' && activeRoute === 'customer-detail') ||
          (item.id === 'girvi' && activeRoute === 'girvi-detail');
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => navigate(item.id)}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              active ? 'text-[#0F1D3A]' : 'text-slate-500'
            }`}
          >
            <Icon className={`w-4 h-4 ${active ? 'text-[#9C7216]' : ''}`} />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
      <button
        type="button"
        onClick={onOpenMore}
        className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-500"
      >
        <Menu className="w-4 h-4" />
        <span>More</span>
      </button>
    </nav>
  );
}
