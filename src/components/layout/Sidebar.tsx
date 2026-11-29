import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Coins,
  FileSpreadsheet,
  IndianRupee,
  LayoutDashboard,
  Settings,
  Users,
  Wallet,
} from 'lucide-react';
import { useGirviStore } from '@/src/hooks/useGirviStore';
import type { NavRoute } from '@/src/types';

export interface NavItem {
  id: NavRoute;
  label: string;
  icon: typeof LayoutDashboard;
}

export const SIDEBAR_NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'girvi', label: 'Girvi Management', icon: Coins },
  { id: 'payments', label: 'Receive Payment', icon: IndianRupee },
  { id: 'advances', label: 'Advance Payments', icon: Wallet },
  { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
  { id: 'analytics', label: 'Business Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function Sidebar({ collapsed, onToggleCollapse }: SidebarProps) {
  const { activeRoute, navigate, settings } = useGirviStore();

  const isRouteActive = (id: NavRoute) => {
    if (id === 'customers' && activeRoute === 'customer-detail') return true;
    if (id === 'girvi' && activeRoute === 'girvi-detail') return true;
    return activeRoute === id;
  };

  return (
    <aside
      className={`hidden lg:flex flex-col fixed inset-y-0 left-0 z-30 bg-[#0F1D3A] text-white border-r border-[#1C2F59] transition-all duration-200 no-print ${
        collapsed ? 'w-[76px]' : 'w-[260px]'
      }`}
    >
      {/* Shop Brand */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#1C2F59]">
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="flex items-center gap-3 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99A2E] rounded-lg"
        >
          <img
            src={settings.shopLogoUrl}
            alt={settings.shopName}
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-lg object-cover border border-[#C99A2E]/40 shrink-0"
          />
          {!collapsed && (
            <div className="min-w-0">
              <p
                className="text-sm font-bold text-[#F3D57E] leading-tight truncate"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {settings.shopName}
              </p>
              <p className="text-[11px] text-slate-300 truncate">Girvi Manager</p>
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {SIDEBAR_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isRouteActive(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#C99A2E]/18 text-[#F6DA86] border border-[#C99A2E]/35'
                  : 'text-slate-200 hover:bg-white/8 hover:text-white border border-transparent'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${active ? 'text-[#F6DA86]' : 'text-slate-300'}`}
                aria-hidden="true"
              />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Gold / Silver Rate Reference Footer */}
      {!collapsed && (
        <div className="p-4 border-t border-[#1C2F59] text-xs text-slate-300 space-y-1">
          <div className="flex items-center justify-between">
            <span>22K Gold Rate</span>
            <span className="font-mono text-[#F6DA86] tabular-nums">
              ₹{settings.currentGoldRate22K.toLocaleString('en-IN')}/g
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Silver Rate</span>
            <span className="font-mono text-slate-200 tabular-nums">
              ₹{settings.currentSilverRate.toLocaleString('en-IN')}/g
            </span>
          </div>
        </div>
      )}
    </aside>
  );
}
