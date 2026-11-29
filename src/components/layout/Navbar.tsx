import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Lock,
  LogOut,
  Menu,
  Search,
  Settings,
  User,
} from 'lucide-react';
import { useGirviStore } from '@/src/hooks/useGirviStore';
import { formatINR } from '@/src/utils/formatters';
import type { NavRoute } from '@/src/types';

const ROUTE_TITLES: Record<NavRoute, string> = {
  dashboard: 'Dashboard',
  customers: 'Customers',
  'customer-detail': 'Customer Account',
  girvi: 'Girvi Management',
  'girvi-detail': 'Girvi Pledge Details',
  payments: 'Receive Payment',
  advances: 'Advance Payments',
  reports: 'Reports',
  analytics: 'Business Analytics',
  settings: 'Settings',
};

interface NavbarProps {
  onOpenMobileDrawer: () => void;
}

export function Navbar({ onOpenMobileDrawer }: NavbarProps) {
  const {
    activeRoute,
    navigate,
    customers,
    girviSummaries,
    settings,
    user,
    lockApp,
    signOut,
  } = useGirviStore();

  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) {
        setSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(target)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { matchedCustomers: [], matchedGirvis: [] };

    const matchedCustomers = customers
      .filter((c) => c.name.toLowerCase().includes(q) || c.phone.includes(q))
      .slice(0, 4);

    const matchedGirvis = girviSummaries
      .filter(
        (g) =>
          g.girvi.pledgeNumber.toLowerCase().includes(q) ||
          g.girvi.itemType.toLowerCase().includes(q)
      )
      .slice(0, 4);

    return { matchedCustomers, matchedGirvis };
  }, [query, customers, girviSummaries]);

  const overdueAccounts = useMemo(
    () => girviSummaries.filter((g) => g.effectiveStatus === 'Overdue'),
    [girviSummaries]
  );

  const hasSearchResults =
    searchResults.matchedCustomers.length > 0 || searchResults.matchedGirvis.length > 0;

  return (
    <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
      {/* Left: Mobile Drawer Button + Contextual Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileDrawer}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#0F1D3A]"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-semibold text-[#0F1D3A] truncate">
            {ROUTE_TITLES[activeRoute]}
          </h1>
          <p className="hidden sm:block text-xs text-slate-500 truncate">
            {settings.shopName}
          </p>
        </div>
      </div>

      {/* Center: Global Search */}
      <div ref={searchRef} className="relative flex-1 max-w-md hidden md:block">
        <Search
          className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onFocus={() => setSearchFocused(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setSearchFocused(true);
          }}
          placeholder="Search customer, mobile, or pledge #..."
          aria-label="Global search"
          className="w-full h-9 pl-9 pr-3 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#0F1D3A]"
        />

        {searchFocused && query.trim().length > 0 && (
          <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-40">
            {!hasSearchResults ? (
              <div className="p-4 text-xs text-slate-500 text-center">
                No matching customers or Girvi accounts found.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                {searchResults.matchedCustomers.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setSearchFocused(false);
                      navigate('customer-detail', { customerId: c.id });
                    }}
                    className="w-full px-4 py-2.5 text-left hover:bg-slate-50 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{c.name}</p>
                      <p className="text-xs font-mono text-slate-500">{c.phone}</p>
                    </div>
                    <span className="text-xs text-[#9C7216] font-medium shrink-0">Customer</span>
                  </button>
                ))}
                {searchResults.matchedGirvis.map((g) => (
                  <button
                    key={g.girvi.id}
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setSearchFocused(false);
                      navigate('girvi-detail', { girviId: g.girvi.id });
                    }}
                    className="w-full px-4 py-2.5 text-left hover:bg-slate-50 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-mono font-medium text-slate-900 truncate">
                        {g.girvi.pledgeNumber} · {g.girvi.itemType}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        Pending {formatINR(g.pendingPrincipal)}
                      </p>
                    </div>
                    <span className="text-xs text-[#0F1D3A] font-medium shrink-0">Girvi</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: Notifications & Profile */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setShowNotifications((s) => !s)}
            aria-label={`Notifications (${overdueAccounts.length} overdue)`}
            className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#0F1D3A] transition-colors"
          >
            <Bell className="w-5 h-5" />
            {overdueAccounts.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                {overdueAccounts.length}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-40">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#0F1D3A]">
                  Overdue Alerts ({overdueAccounts.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowNotifications(false);
                    navigate('reports');
                  }}
                  className="text-xs text-[#9C7216] hover:underline"
                >
                  View Report
                </button>
              </div>
              {overdueAccounts.length === 0 ? (
                <div className="p-5 text-center text-xs text-slate-500">
                  All active Girvi accounts are within their due date.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                  {overdueAccounts.map((item) => {
                    const cust = customers.find((c) => c.id === item.girvi.customerId);
                    return (
                      <button
                        key={item.girvi.id}
                        type="button"
                        onClick={() => {
                          setShowNotifications(false);
                          navigate('girvi-detail', { girviId: item.girvi.id });
                        }}
                        className="w-full px-4 py-3 text-left hover:bg-slate-50 flex items-start gap-2.5"
                      >
                        <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {cust?.name || 'Customer'} · {item.girvi.pledgeNumber}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                            {item.overdueDays} days overdue · Due {formatINR(item.totalDue)}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* User Profile Menu */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setShowProfileMenu((s) => !s)}
            className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-white transition-colors whitespace-nowrap shrink-0"
          >
            <div className="w-7 h-7 rounded-md bg-[#0F1D3A] text-[#F6DA86] flex items-center justify-center text-xs font-semibold">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <span className="hidden sm:inline text-xs font-medium text-slate-800 max-w-[120px] truncate">
              {user.name}
            </span>
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-40">
              <div className="px-4 py-3 border-b border-slate-100">
                <p className="text-sm font-semibold text-slate-900 truncate">{user.name}</p>
                <p className="text-xs text-slate-500 truncate">{user.email}</p>
              </div>
              <div className="p-1.5 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileMenu(false);
                    navigate('settings');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
                >
                  <Settings className="w-3.5 h-3.5 text-slate-500" />
                  Shop Settings
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileMenu(false);
                    navigate('settings');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
                >
                  <User className="w-3.5 h-3.5 text-slate-500" />
                  Account &amp; Profile
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileMenu(false);
                    lockApp();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
                >
                  <Lock className="w-3.5 h-3.5 text-slate-500" />
                  Lock Screen
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileMenu(false);
                    void signOut();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
