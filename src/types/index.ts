export type NavRoute =
  | 'dashboard'
  | 'customers'
  | 'customer-detail'
  | 'girvi'
  | 'girvi-detail'
  | 'payments'
  | 'advances'
  | 'reports'
  | 'analytics'
  | 'settings';

export type MetalType = 'Gold' | 'Silver' | 'Other';

export type PurityType =
  | '24K'
  | '22K'
  | '20K'
  | '18K'
  | '925 Silver'
  | '999 Silver'
  | 'Other';

export type GirviStatus = 'Active' | 'Overdue' | 'Closed';

export type PaymentType = 'Principal' | 'Interest';

export type PaymentMode = 'Cash' | 'Online' | 'Split';

export type OnlineChannel =
  | 'UPI'
  | 'PhonePe'
  | 'Google Pay'
  | 'QR'
  | 'Bank Transfer'
  | 'Card'
  | 'Other';

export type AdvanceTransactionType = 'Deposit' | 'Adjustment' | 'Refund';

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  photoUrl?: string;
  idProofType?: string;
  idProofUrl?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GirviAccount {
  id: string;
  pledgeNumber: string;
  customerId: string;
  pledgeDate: string;
  dueDate: string;
  metalType: MetalType;
  purity: PurityType;
  grossWeight: number;
  netWeight: number;
  ratePerGram: number;
  estimatedValue: number;
  itemType: string;
  itemDescription: string;
  identifyingMarks: string;
  itemPhotoUrl?: string;
  loanAmount: number;
  monthlyInterestRate: number;
  interestStartDate: string;
  notes?: string;
  status: GirviStatus;
  advanceAdjustedAmount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentTransaction {
  id: string;
  receiptNumber: string;
  customerId: string;
  girviId: string;
  type: PaymentType;
  amount: number;
  paymentDate: string;
  paymentMode: PaymentMode;
  cashAmount: number;
  onlineAmount: number;
  onlineChannel?: OnlineChannel;
  transactionId?: string;
  notes?: string;
  createdAt: string;
}

export interface AdvanceTransaction {
  id: string;
  receiptNumber: string;
  customerId: string;
  type: AdvanceTransactionType;
  amount: number;
  date: string;
  paymentMode: PaymentMode;
  cashAmount: number;
  onlineAmount: number;
  onlineChannel?: OnlineChannel;
  transactionId?: string;
  girviId?: string;
  notes?: string;
  createdAt: string;
}

export interface ShopSettings {
  shopName: string;
  shopPhone: string;
  shopAddress: string;
  shopLogoUrl: string;
  shopCoverUrl: string;
  pinEnabled: boolean;
  pinCode: string;
  autoBackupEnabled: boolean;
  lastBackupAt?: string;
  defaultGoldInterestRate: number;
  defaultSilverInterestRate: number;
  currentGoldRate22K: number;
  currentSilverRate: number;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: 'Owner' | 'Manager' | 'Staff';
  isAuthenticated: boolean;
}

export interface GirviComputedSummary {
  girvi: GirviAccount;
  principalPaid: number;
  pendingPrincipal: number;
  completedMonths: number;
  monthlyInterestAmount: number;
  accruedInterest: number;
  interestPaid: number;
  outstandingInterest: number;
  totalDue: number;
  isOverdue: boolean;
  overdueDays: number;
  effectiveStatus: GirviStatus;
}

export interface CustomerComputedSummary {
  customer: Customer;
  girviCount: number;
  activeGirviCount: number;
  overdueGirviCount: number;
  totalLoanAmount: number;
  totalPrincipalReceived: number;
  totalInterestReceived: number;
  totalAmountReceived: number;
  totalPendingPrincipal: number;
  totalOutstandingInterest: number;
  remainingAdvance: number;
}

export interface DateRangeValue {
  preset: 'all' | 'this_month' | 'last_3_months' | 'last_6_months' | 'custom';
  from: string;
  to: string;
}

export interface GirviBackupPayload {
  version: string;
  exportedAt: string;
  settings: ShopSettings;
  customers: Customer[];
  girviAccounts: GirviAccount[];
  payments: PaymentTransaction[];
  advances: AdvanceTransaction[];
}
