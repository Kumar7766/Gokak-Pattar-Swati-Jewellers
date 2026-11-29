import type {
  AdvanceTransaction,
  Customer,
  CustomerComputedSummary,
  GirviAccount,
  GirviComputedSummary,
  GirviStatus,
  PaymentTransaction,
} from '@/src/types';

/**
 * Parses an ISO YYYY-MM-DD date string into local midnight Date without timezone shift.
 */
export function parseLocalDate(dateStr: string): Date {
  if (!dateStr) return new Date();
  const parts = dateStr.split('T')[0].split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return new Date(dateStr);
  }
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

/**
 * Calculates strictly COMPLETED calendar months between startDateStr and asOfDateStr.
 * Partial/incomplete months are never counted (per business rule: completed months only).
 */
export function calculateCompletedMonths(
  startDateStr: string,
  asOfDateStr: string = getTodayISO()
): number {
  const start = parseLocalDate(startDateStr);
  const end = parseLocalDate(asOfDateStr);

  if (end <= start) return 0;

  let months =
    (end.getFullYear() - start.getFullYear()) * 12 +
    (end.getMonth() - start.getMonth());

  // If end day of month hasn't reached start day of month, the current month is not completed yet.
  // Also handle month-end edge cases (e.g., Jan 31 -> Feb 28 counts as 1 completed month).
  const lastDayOfEndMonth = new Date(end.getFullYear(), end.getMonth() + 1, 0).getDate();
  const effectiveStartDay = Math.min(start.getDate(), lastDayOfEndMonth);

  if (end.getDate() < effectiveStartDay) {
    months -= 1;
  }

  return Math.max(0, months);
}

/**
 * Calculates simple interest without compounding for completed months only.
 */
export function calculateSimpleInterest(
  principal: number,
  monthlyRatePercent: number,
  completedMonths: number
): number {
  if (principal <= 0 || monthlyRatePercent <= 0 || completedMonths <= 0) {
    return 0;
  }
  const raw = ((principal * monthlyRatePercent) / 100) * completedMonths;
  return Math.round(raw);
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function daysBetween(fromDateStr: string, toDateStr: string): number {
  const from = parseLocalDate(fromDateStr);
  const to = parseLocalDate(toDateStr);
  const diffMs = to.getTime() - from.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Computes full financial state for a single Girvi account,
 * keeping Principal and Interest ledgers completely separate.
 */
export function computeGirviSummary(
  girvi: GirviAccount,
  payments: PaymentTransaction[],
  asOfDateStr: string = getTodayISO()
): GirviComputedSummary {
  const accountPayments = payments.filter((p) => p.girviId === girvi.id);

  const principalPaid = accountPayments
    .filter((p) => p.type === 'Principal')
    .reduce((sum, p) => sum + p.amount, 0);

  const interestPaid = accountPayments
    .filter((p) => p.type === 'Interest')
    .reduce((sum, p) => sum + p.amount, 0);

  const pendingPrincipal = Math.max(0, girvi.loanAmount - principalPaid);

  // If principal is fully settled, stop interest accrual at the last principal payment date
  let accrualEndDate = asOfDateStr;
  if (pendingPrincipal === 0) {
    const principalDates = accountPayments
      .filter((p) => p.type === 'Principal')
      .map((p) => p.paymentDate)
      .sort();
    if (principalDates.length > 0) {
      accrualEndDate = principalDates[principalDates.length - 1];
    }
  }

  const completedMonths = calculateCompletedMonths(girvi.interestStartDate, accrualEndDate);

  // Simple interest calculated on original loan principal (or current pending principal if active).
  // Using original loanAmount for closed accounts so historic accrued interest remains accurate,
  // and pendingPrincipal for active accounts so partial principal reductions lower future interest.
  const interestPrincipalBase = pendingPrincipal > 0 ? pendingPrincipal : girvi.loanAmount;
  const monthlyInterestAmount = Math.round(
    (interestPrincipalBase * girvi.monthlyInterestRate) / 100
  );
  const accruedInterest = calculateSimpleInterest(
    interestPrincipalBase,
    girvi.monthlyInterestRate,
    completedMonths
  );
  const outstandingInterest = Math.max(0, accruedInterest - interestPaid);
  const totalDue = pendingPrincipal + outstandingInterest;

  const isClosed = pendingPrincipal === 0 && outstandingInterest === 0;
  const overdueDays =
    pendingPrincipal > 0 ? Math.max(0, daysBetween(girvi.dueDate, asOfDateStr)) : 0;
  const isOverdue = !isClosed && pendingPrincipal > 0 && overdueDays > 0;

  let effectiveStatus: GirviStatus = 'Active';
  if (isClosed || (pendingPrincipal === 0 && girvi.status === 'Closed')) {
    effectiveStatus = 'Closed';
  } else if (isOverdue) {
    effectiveStatus = 'Overdue';
  } else if (pendingPrincipal === 0 && outstandingInterest > 0) {
    effectiveStatus = 'Active';
  }

  return {
    girvi,
    principalPaid,
    pendingPrincipal,
    completedMonths,
    monthlyInterestAmount,
    accruedInterest,
    interestPaid,
    outstandingInterest,
    totalDue,
    isOverdue,
    overdueDays,
    effectiveStatus,
  };
}

export function computeCustomerAdvanceBalance(
  customerId: string,
  advances: AdvanceTransaction[]
): number {
  const customerAdvances = advances.filter((a) => a.customerId === customerId);
  const totalDeposits = customerAdvances
    .filter((a) => a.type === 'Deposit')
    .reduce((sum, a) => sum + a.amount, 0);
  const totalUsed = customerAdvances
    .filter((a) => a.type === 'Adjustment' || a.type === 'Refund')
    .reduce((sum, a) => sum + a.amount, 0);
  return Math.max(0, totalDeposits - totalUsed);
}

export function computeCustomerSummary(
  customer: Customer,
  girviAccounts: GirviAccount[],
  payments: PaymentTransaction[],
  advances: AdvanceTransaction[],
  asOfDateStr: string = getTodayISO()
): CustomerComputedSummary {
  const custGirvis = girviAccounts.filter((g) => g.customerId === customer.id);
  const summaries = custGirvis.map((g) => computeGirviSummary(g, payments, asOfDateStr));

  const totalLoanAmount = summaries.reduce((s, item) => s + item.girvi.loanAmount, 0);
  const totalPrincipalReceived = summaries.reduce((s, item) => s + item.principalPaid, 0);
  const totalInterestReceived = summaries.reduce((s, item) => s + item.interestPaid, 0);
  const totalPendingPrincipal = summaries.reduce((s, item) => s + item.pendingPrincipal, 0);
  const totalOutstandingInterest = summaries.reduce((s, item) => s + item.outstandingInterest, 0);

  return {
    customer,
    girviCount: custGirvis.length,
    activeGirviCount: summaries.filter((s) => s.effectiveStatus !== 'Closed').length,
    overdueGirviCount: summaries.filter((s) => s.effectiveStatus === 'Overdue').length,
    totalLoanAmount,
    totalPrincipalReceived,
    totalInterestReceived,
    totalAmountReceived: totalPrincipalReceived + totalInterestReceived,
    totalPendingPrincipal,
    totalOutstandingInterest,
    remainingAdvance: computeCustomerAdvanceBalance(customer.id, advances),
  };
}

/**
 * Allocates a principal payment across pending Girvi accounts (oldest pledge date first).
 */
export function previewOldestFirstAllocation(
  pendingGirvis: GirviComputedSummary[],
  paymentAmount: number
): {
  allocations: Array<{
    girviId: string;
    pledgeNumber: string;
    pledgeDate: string;
    pendingBefore: number;
    allocatedAmount: number;
    pendingAfter: number;
  }>;
  excessAmount: number;
} {
  const sorted = [...pendingGirvis]
    .filter((g) => g.pendingPrincipal > 0)
    .sort((a, b) => a.girvi.pledgeDate.localeCompare(b.girvi.pledgeDate));

  let remaining = Math.max(0, paymentAmount);
  const allocations = sorted.map((item) => {
    const allocated = Math.min(remaining, item.pendingPrincipal);
    remaining -= allocated;
    return {
      girviId: item.girvi.id,
      pledgeNumber: item.girvi.pledgeNumber,
      pledgeDate: item.girvi.pledgeDate,
      pendingBefore: item.pendingPrincipal,
      allocatedAmount: allocated,
      pendingAfter: item.pendingPrincipal - allocated,
    };
  });

  return {
    allocations,
    excessAmount: remaining,
  };
}
