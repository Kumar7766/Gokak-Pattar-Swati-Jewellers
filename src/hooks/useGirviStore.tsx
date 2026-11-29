import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  DEFAULT_SHOP_SETTINGS,
  DEFAULT_USER_ACCOUNT,
  INITIAL_ADVANCES,
  INITIAL_CUSTOMERS,
  INITIAL_GIRVI_ACCOUNTS,
  INITIAL_PAYMENTS,
} from '@/src/lib/mockData';
import {
  advanceService,
  authService,
  customerService,
  girviService,
  paymentService,
  settingsService,
} from '@/src/services';
import type {
  AdvanceTransaction,
  Customer,
  CustomerComputedSummary,
  GirviAccount,
  GirviBackupPayload,
  GirviComputedSummary,
  NavRoute,
  OnlineChannel,
  PaymentMode,
  PaymentTransaction,
  ShopSettings,
  UserAccount,
} from '@/src/types';
import {
  computeCustomerAdvanceBalance,
  computeCustomerSummary,
  computeGirviSummary,
  getTodayISO,
} from '@/src/utils/interest';
import { downloadJSON } from '@/src/utils/export';

const STORAGE_KEY = 'gpsj_girvi_manager_v1';

interface StoredState {
  customers: Customer[];
  girviAccounts: GirviAccount[];
  payments: PaymentTransaction[];
  advances: AdvanceTransaction[];
  settings: ShopSettings;
  user: UserAccount;
}

export interface PaymentPrefill {
  customerId?: string;
  girviId?: string;
  tab?: 'principal' | 'interest';
}

interface NavigateOptions {
  customerId?: string;
  girviId?: string;
  paymentPrefill?: PaymentPrefill;
}

interface RecordPrincipalAllocationInput {
  customerId: string;
  paymentDate: string;
  paymentMode: PaymentMode;
  cashAmount: number;
  onlineAmount: number;
  onlineChannel?: OnlineChannel;
  transactionId?: string;
  notes?: string;
  allocations: Array<{ girviId: string; amount: number }>;
  excessAsAdvanceAmount: number;
}

interface RecordInterestInput {
  customerId: string;
  girviId: string;
  amount: number;
  paymentDate: string;
  paymentMode: PaymentMode;
  cashAmount: number;
  onlineAmount: number;
  onlineChannel?: OnlineChannel;
  transactionId?: string;
  notes?: string;
}

interface RecordAdvanceInput {
  customerId: string;
  amount: number;
  date: string;
  paymentMode: PaymentMode;
  cashAmount: number;
  onlineAmount: number;
  onlineChannel?: OnlineChannel;
  transactionId?: string;
  notes?: string;
}

interface GirviStoreContextValue {
  customers: Customer[];
  girviAccounts: GirviAccount[];
  payments: PaymentTransaction[];
  advances: AdvanceTransaction[];
  settings: ShopSettings;
  user: UserAccount;
  isLocked: boolean;
  isHydrated: boolean;
  activeRoute: NavRoute;
  selectedCustomerId: string | null;
  selectedGirviId: string | null;
  paymentPrefill: PaymentPrefill | null;
  girviSummaries: GirviComputedSummary[];
  customerSummaries: CustomerComputedSummary[];
  navigate: (route: NavRoute, options?: NavigateOptions) => void;
  getNextPledgeNumber: () => string;
  getNextReceiptNumber: (prefix?: string) => string;
  getCustomerAdvanceBalance: (customerId: string) => number;
  addCustomer: (
    data: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<Customer>;
  updateCustomer: (id: string, data: Partial<Customer>) => Promise<void>;
  deleteCustomer: (id: string) => Promise<boolean>;
  addGirvi: (
    data: Omit<GirviAccount, 'id' | 'createdAt' | 'updatedAt' | 'status'>,
    adjustAdvanceAmount?: number
  ) => Promise<GirviAccount>;
  updateGirvi: (id: string, data: Partial<GirviAccount>) => Promise<void>;
  deleteGirvi: (id: string) => Promise<void>;
  recordPrincipalPayment: (
    input: RecordPrincipalAllocationInput
  ) => Promise<PaymentTransaction[]>;
  recordInterestPayment: (input: RecordInterestInput) => Promise<PaymentTransaction>;
  recordAdvanceDeposit: (input: RecordAdvanceInput) => Promise<AdvanceTransaction>;
  updateSettings: (next: Partial<ShopSettings>) => Promise<void>;
  lockApp: () => void;
  unlockWithPin: (pin: string) => boolean;
  signIn: (email: string, password: string) => Promise<void>;
  createAccount: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  exportBackup: (isAutomatic?: boolean) => void;
  restoreBackup: (payload: GirviBackupPayload) => void;
  resetDemoData: () => void;
}

const GirviStoreContext = createContext<GirviStoreContextValue | null>(null);

function loadInitialState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredState>;
      if (parsed.customers && parsed.girviAccounts && parsed.payments && parsed.advances) {
        return {
          customers: parsed.customers,
          girviAccounts: parsed.girviAccounts,
          payments: parsed.payments,
          advances: parsed.advances,
          settings: { ...DEFAULT_SHOP_SETTINGS, ...(parsed.settings || {}) },
          user: { ...DEFAULT_USER_ACCOUNT, ...(parsed.user || {}) },
        };
      }
    }
  } catch {
    // Ignore storage read error and fall back to sample data
  }

  return {
    customers: INITIAL_CUSTOMERS,
    girviAccounts: INITIAL_GIRVI_ACCOUNTS,
    payments: INITIAL_PAYMENTS,
    advances: INITIAL_ADVANCES,
    settings: DEFAULT_SHOP_SETTINGS,
    user: DEFAULT_USER_ACCOUNT,
  };
}

export function GirviStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<StoredState>(() => loadInitialState());
  const [isLocked, setIsLocked] = useState<boolean>(() => {
    const initial = loadInitialState();
    return initial.settings.pinEnabled || !initial.user.isAuthenticated;
  });
  const [isHydrated] = useState(true);
  const [activeRoute, setActiveRoute] = useState<NavRoute>('dashboard');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [selectedGirviId, setSelectedGirviId] = useState<string | null>(null);
  const [paymentPrefill, setPaymentPrefill] = useState<PaymentPrefill | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const navigate = useCallback((route: NavRoute, options?: NavigateOptions) => {
    setActiveRoute(route);
    if (options?.customerId !== undefined) {
      setSelectedCustomerId(options.customerId);
    }
    if (options?.girviId !== undefined) {
      setSelectedGirviId(options.girviId);
    }
    if (options?.paymentPrefill !== undefined) {
      setPaymentPrefill(options.paymentPrefill);
    } else if (route !== 'payments') {
      setPaymentPrefill(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const girviSummaries = useMemo(() => {
    const today = getTodayISO();
    return state.girviAccounts.map((g) => computeGirviSummary(g, state.payments, today));
  }, [state.girviAccounts, state.payments]);

  const customerSummaries = useMemo(() => {
    const today = getTodayISO();
    return state.customers.map((c) =>
      computeCustomerSummary(c, state.girviAccounts, state.payments, state.advances, today)
    );
  }, [state.customers, state.girviAccounts, state.payments, state.advances]);

  const getNextPledgeNumber = useCallback(() => {
    const year = new Date().getFullYear();
    const prefix = `GPSJ-${year}-`;
    let maxNum = 0;
    for (const g of state.girviAccounts) {
      if (g.pledgeNumber.startsWith(prefix)) {
        const num = parseInt(g.pledgeNumber.slice(prefix.length), 10);
        if (!Number.isNaN(num) && num > maxNum) maxNum = num;
      }
    }
    return `${prefix}${String(maxNum + 1).padStart(3, '0')}`;
  }, [state.girviAccounts]);

  const getNextReceiptNumber = useCallback(
    (prefix = 'RCP') => {
      const year = new Date().getFullYear();
      const fullPrefix = `${prefix}-${year}-`;
      const allNumbers = [
        ...state.payments.map((p) => p.receiptNumber),
        ...state.advances.map((a) => a.receiptNumber),
      ];
      let maxNum = prefix === 'RCP' ? 100 : 0;
      for (const r of allNumbers) {
        if (r.startsWith(fullPrefix)) {
          const num = parseInt(r.slice(fullPrefix.length), 10);
          if (!Number.isNaN(num) && num > maxNum) maxNum = num;
        }
      }
      return `${fullPrefix}${String(maxNum + 1).padStart(3, '0')}`;
    },
    [state.payments, state.advances]
  );

  const getCustomerAdvanceBalance = useCallback(
    (customerId: string) => computeCustomerAdvanceBalance(customerId, state.advances),
    [state.advances]
  );

  const addCustomer = useCallback(
    async (data: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>) => {
      const created = await customerService.create(data);
      setState((prev) => ({
        ...prev,
        customers: [created, ...prev.customers],
      }));
      toast.success(`Customer "${created.name}" added`);
      return created;
    },
    []
  );

  const updateCustomer = useCallback(async (id: string, data: Partial<Customer>) => {
    await customerService.update(id, data);
    setState((prev) => ({
      ...prev,
      customers: prev.customers.map((c) =>
        c.id === id ? { ...c, ...data, updatedAt: new Date().toISOString() } : c
      ),
    }));
    toast.success('Customer details updated');
  }, []);

  const deleteCustomer = useCallback(
    async (id: string) => {
      const hasAccounts = state.girviAccounts.some((g) => g.customerId === id);
      if (hasAccounts) {
        toast.error(
          'Cannot delete customer with existing Girvi records. Delete or settle their Girvi accounts first.'
        );
        return false;
      }
      await customerService.remove(id);
      setState((prev) => ({
        ...prev,
        customers: prev.customers.filter((c) => c.id !== id),
        advances: prev.advances.filter((a) => a.customerId !== id),
      }));
      toast.success('Customer deleted');
      return true;
    },
    [state.girviAccounts]
  );

  const addGirvi = useCallback(
    async (
      data: Omit<GirviAccount, 'id' | 'createdAt' | 'updatedAt' | 'status'>,
      adjustAdvanceAmount: number = 0
    ) => {
      const today = getTodayISO();
      const status = data.dueDate < today ? 'Overdue' : 'Active';
      const created = await girviService.create({
        ...data,
        status,
        advanceAdjustedAmount: adjustAdvanceAmount,
      });

      const createdAdjustments: AdvanceTransaction[] = [];
      if (adjustAdvanceAmount > 0) {
        const adj = await advanceService.record({
          receiptNumber: getNextReceiptNumber('ADV'),
          customerId: data.customerId,
          type: 'Adjustment',
          amount: adjustAdvanceAmount,
          date: data.pledgeDate,
          paymentMode: 'Cash',
          cashAmount: 0,
          onlineAmount: 0,
          girviId: created.id,
          notes: `Auto-adjusted against new Girvi ${created.pledgeNumber}`,
        });
        createdAdjustments.push(adj);
      }

      setState((prev) => ({
        ...prev,
        girviAccounts: [created, ...prev.girviAccounts],
        advances: [...createdAdjustments, ...prev.advances],
      }));
      toast.success(`Girvi ${created.pledgeNumber} created`);
      return created;
    },
    [getNextReceiptNumber]
  );

  const updateGirvi = useCallback(async (id: string, data: Partial<GirviAccount>) => {
    await girviService.update(id, data);
    setState((prev) => ({
      ...prev,
      girviAccounts: prev.girviAccounts.map((g) =>
        g.id === id ? { ...g, ...data, updatedAt: new Date().toISOString() } : g
      ),
    }));
    toast.success('Girvi record updated');
  }, []);

  const deleteGirvi = useCallback(async (id: string) => {
    await girviService.remove(id);
    setState((prev) => ({
      ...prev,
      girviAccounts: prev.girviAccounts.filter((g) => g.id !== id),
      payments: prev.payments.filter((p) => p.girviId !== id),
    }));
    toast.success('Girvi record deleted');
  }, []);

  const recordPrincipalPayment = useCallback(
    async (input: RecordPrincipalAllocationInput) => {
      const activeAllocations = input.allocations.filter((a) => a.amount > 0);
      const totalAllocated = activeAllocations.reduce((s, a) => s + a.amount, 0);
      const totalPayment = totalAllocated + input.excessAsAdvanceAmount;

      const createdPayments: PaymentTransaction[] = [];
      let baseSeq = parseInt(getNextReceiptNumber('RCP').split('-').pop() || '101', 10);
      const year = new Date().getFullYear();

      for (const alloc of activeAllocations) {
        const ratio = totalPayment > 0 ? alloc.amount / totalPayment : 1;
        const cashPart = Math.round(input.cashAmount * ratio);
        const onlinePart = alloc.amount - cashPart;
        const receiptNumber = `RCP-${year}-${String(baseSeq++).padStart(3, '0')}`;

        const tx = await paymentService.record({
          receiptNumber,
          customerId: input.customerId,
          girviId: alloc.girviId,
          type: 'Principal',
          amount: alloc.amount,
          paymentDate: input.paymentDate,
          paymentMode: input.paymentMode,
          cashAmount: Math.max(0, cashPart),
          onlineAmount: Math.max(0, onlinePart),
          onlineChannel: input.onlineChannel,
          transactionId: input.transactionId,
          notes: input.notes,
        });
        createdPayments.push(tx);
      }

      const createdAdvances: AdvanceTransaction[] = [];
      if (input.excessAsAdvanceAmount > 0) {
        const advTx = await advanceService.record({
          receiptNumber: getNextReceiptNumber('ADV'),
          customerId: input.customerId,
          type: 'Deposit',
          amount: input.excessAsAdvanceAmount,
          date: input.paymentDate,
          paymentMode: input.paymentMode,
          cashAmount:
            input.paymentMode === 'Cash'
              ? input.excessAsAdvanceAmount
              : input.paymentMode === 'Online'
              ? 0
              : Math.min(input.cashAmount, input.excessAsAdvanceAmount),
          onlineAmount:
            input.paymentMode === 'Online'
              ? input.excessAsAdvanceAmount
              : input.paymentMode === 'Cash'
              ? 0
              : Math.max(
                  0,
                  input.excessAsAdvanceAmount -
                    Math.min(input.cashAmount, input.excessAsAdvanceAmount)
                ),
          onlineChannel: input.onlineChannel,
          transactionId: input.transactionId,
          notes: 'Excess payment recorded as customer advance',
        });
        createdAdvances.push(advTx);
      }

      setState((prev) => ({
        ...prev,
        payments: [...createdPayments, ...prev.payments],
        advances: [...createdAdvances, ...prev.advances],
      }));

      if (input.excessAsAdvanceAmount > 0) {
        toast.success(
          `Payment recorded and excess amount credited as customer advance`
        );
      } else {
        toast.success(`Principal payment recorded`);
      }

      return createdPayments;
    },
    [getNextReceiptNumber]
  );

  const recordInterestPayment = useCallback(
    async (input: RecordInterestInput) => {
      const tx = await paymentService.record({
        receiptNumber: getNextReceiptNumber('INT'),
        customerId: input.customerId,
        girviId: input.girviId,
        type: 'Interest',
        amount: input.amount,
        paymentDate: input.paymentDate,
        paymentMode: input.paymentMode,
        cashAmount: input.cashAmount,
        onlineAmount: input.onlineAmount,
        onlineChannel: input.onlineChannel,
        transactionId: input.transactionId,
        notes: input.notes,
      });

      setState((prev) => ({
        ...prev,
        payments: [tx, ...prev.payments],
      }));
      toast.success(`Interest payment (${tx.receiptNumber}) recorded`);
      return tx;
    },
    [getNextReceiptNumber]
  );

  const recordAdvanceDeposit = useCallback(
    async (input: RecordAdvanceInput) => {
      const adv = await advanceService.record({
        receiptNumber: getNextReceiptNumber('ADV'),
        customerId: input.customerId,
        type: 'Deposit',
        amount: input.amount,
        date: input.date,
        paymentMode: input.paymentMode,
        cashAmount: input.cashAmount,
        onlineAmount: input.onlineAmount,
        onlineChannel: input.onlineChannel,
        transactionId: input.transactionId,
        notes: input.notes,
      });
      setState((prev) => ({
        ...prev,
        advances: [adv, ...prev.advances],
      }));
      toast.success(`Advance deposit (${adv.receiptNumber}) recorded`);
      return adv;
    },
    [getNextReceiptNumber]
  );

  const updateSettings = useCallback(async (next: Partial<ShopSettings>) => {
    setState((prev) => {
      const updated = { ...prev.settings, ...next };
      void settingsService.updateSettings(updated);
      return { ...prev, settings: updated };
    });
    toast.success('Settings saved');
  }, []);

  const lockApp = useCallback(() => {
    setIsLocked(true);
  }, []);

  const unlockWithPin = useCallback(
    (pin: string) => {
      if (pin === state.settings.pinCode) {
        setIsLocked(false);
        toast.success('Unlocked');
        return true;
      }
      toast.error('Incorrect PIN');
      return false;
    },
    [state.settings.pinCode]
  );

  const signIn = useCallback(async (email: string, password: string) => {
    const user = await authService.signIn(email, password);
    setState((prev) => ({ ...prev, user }));
    setIsLocked(false);
    toast.success(`Signed in as ${user.name}`);
  }, []);

  const createAccount = useCallback(
    async (name: string, email: string, password: string) => {
      const user = await authService.createAccount(name, email, password);
      setState((prev) => ({ ...prev, user }));
      setIsLocked(false);
      toast.success(`Account created for ${user.name}`);
    },
    []
  );

  const signOut = useCallback(async () => {
    await authService.signOut();
    setState((prev) => ({
      ...prev,
      user: { ...prev.user, isAuthenticated: false },
    }));
    setIsLocked(true);
    toast.info('Signed out');
  }, []);

  const exportBackup = useCallback(
    (isAutomatic = false) => {
      const now = new Date().toISOString();
      const payload: GirviBackupPayload = {
        version: '1.0.0',
        exportedAt: now,
        settings: state.settings,
        customers: state.customers,
        girviAccounts: state.girviAccounts,
        payments: state.payments,
        advances: state.advances,
      };
      const dateStamp = getTodayISO();
      const filename = isAutomatic
        ? `gpsj-auto-backup-${dateStamp}.json`
        : `gpsj-manual-backup-${dateStamp}.json`;
      downloadJSON(filename, payload);
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, lastBackupAt: now },
      }));
      toast.success(isAutomatic ? 'Automatic backup downloaded' : 'Backup downloaded');
    },
    [state]
  );

  const restoreBackup = useCallback((payload: GirviBackupPayload) => {
    if (
      !Array.isArray(payload.customers) ||
      !Array.isArray(payload.girviAccounts) ||
      !Array.isArray(payload.payments) ||
      !Array.isArray(payload.advances)
    ) {
      toast.error('Invalid backup file structure');
      return;
    }
    setState((prev) => ({
      ...prev,
      customers: payload.customers,
      girviAccounts: payload.girviAccounts,
      payments: payload.payments,
      advances: payload.advances,
      settings: payload.settings ? { ...prev.settings, ...payload.settings } : prev.settings,
    }));
    toast.success('Backup restored successfully');
  }, []);

  const resetDemoData = useCallback(() => {
    setState({
      customers: INITIAL_CUSTOMERS,
      girviAccounts: INITIAL_GIRVI_ACCOUNTS,
      payments: INITIAL_PAYMENTS,
      advances: INITIAL_ADVANCES,
      settings: DEFAULT_SHOP_SETTINGS,
      user: DEFAULT_USER_ACCOUNT,
    });
    setIsLocked(false);
    toast.success('Sample jewellery data restored');
  }, []);

  const value: GirviStoreContextValue = {
    customers: state.customers,
    girviAccounts: state.girviAccounts,
    payments: state.payments,
    advances: state.advances,
    settings: state.settings,
    user: state.user,
    isLocked,
    isHydrated,
    activeRoute,
    selectedCustomerId,
    selectedGirviId,
    paymentPrefill,
    girviSummaries,
    customerSummaries,
    navigate,
    getNextPledgeNumber,
    getNextReceiptNumber,
    getCustomerAdvanceBalance,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    addGirvi,
    updateGirvi,
    deleteGirvi,
    recordPrincipalPayment,
    recordInterestPayment,
    recordAdvanceDeposit,
    updateSettings,
    lockApp,
    unlockWithPin,
    signIn,
    createAccount,
    signOut,
    exportBackup,
    restoreBackup,
    resetDemoData,
  };

  return <GirviStoreContext.Provider value={value}>{children}</GirviStoreContext.Provider>;
}

export function useGirviStore(): GirviStoreContextValue {
  const ctx = useContext(GirviStoreContext);
  if (!ctx) {
    throw new Error('useGirviStore must be used inside GirviStoreProvider');
  }
  return ctx;
}
