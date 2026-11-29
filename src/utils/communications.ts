import type { CustomerComputedSummary, GirviComputedSummary, ShopSettings } from '@/src/types';
import { formatDate, formatINR, formatWeight } from '@/src/utils/formatters';

function buildWaUrl(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, '').slice(-10);
  const intl = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
}

function buildSmsUrl(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, '').slice(-10);
  return `sms:+91${digits}?body=${encodeURIComponent(text)}`;
}

export function buildTelUrl(phone: string): string {
  const digits = phone.replace(/\D/g, '').slice(-10);
  return `tel:+91${digits}`;
}

export function buildCustomerStatementMessage(
  summary: CustomerComputedSummary,
  shop: ShopSettings
): string {
  const { customer } = summary;
  return [
    `*${shop.shopName}*`,
    `Customer Account Statement`,
    `Name: ${customer.name}`,
    `Mobile: ${customer.phone}`,
    `Active Girvi Accounts: ${summary.activeGirviCount}`,
    `Total Loan Amount: ${formatINR(summary.totalLoanAmount)}`,
    `Total Amount Received: ${formatINR(summary.totalAmountReceived)}`,
    `Pending Principal: ${formatINR(summary.totalPendingPrincipal)}`,
    `Outstanding Interest: ${formatINR(summary.totalOutstandingInterest)}`,
    summary.remainingAdvance > 0
      ? `Advance Balance: ${formatINR(summary.remainingAdvance)}`
      : null,
    `Total Net Payable: ${formatINR(
      summary.totalPendingPrincipal + summary.totalOutstandingInterest
    )}`,
    `Contact: ${shop.shopPhone}`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildPaymentReminderMessage(
  summary: CustomerComputedSummary,
  shop: ShopSettings
): string {
  const { customer } = summary;
  const totalDue = summary.totalPendingPrincipal + summary.totalOutstandingInterest;
  return [
    `Namaste ${customer.name},`,
    `Gentle reminder from *${shop.shopName}* regarding your Girvi account.`,
    `Pending Principal: ${formatINR(summary.totalPendingPrincipal)}`,
    `Outstanding Interest: ${formatINR(summary.totalOutstandingInterest)}`,
    `Total Due: ${formatINR(totalDue)}`,
    `Please visit the shop or pay via UPI/Bank transfer. Call ${shop.shopPhone} for assistance.`,
  ].join('\n');
}

export function buildGirviShareMessage(
  girviSummary: GirviComputedSummary,
  customerName: string,
  shop: ShopSettings
): string {
  const { girvi } = girviSummary;
  return [
    `*${shop.shopName}*`,
    `Girvi Pledge Summary: *${girvi.pledgeNumber}*`,
    `Customer: ${customerName}`,
    `Item: ${girvi.itemType} (${girvi.metalType} ${girvi.purity})`,
    `Net Weight: ${formatWeight(girvi.netWeight)}`,
    `Pledge Date: ${formatDate(girvi.pledgeDate)} | Due: ${formatDate(girvi.dueDate)}`,
    `Loan Amount: ${formatINR(girvi.loanAmount)}`,
    `Pending Principal: ${formatINR(girviSummary.pendingPrincipal)}`,
    `Outstanding Interest (${girviSummary.completedMonths} mo @ ${girvi.monthlyInterestRate}%/mo): ${formatINR(
      girviSummary.outstandingInterest
    )}`,
    `Contact: ${shop.shopPhone}`,
  ].join('\n');
}

export function getWhatsAppStatementUrl(
  summary: CustomerComputedSummary,
  shop: ShopSettings
): string {
  return buildWaUrl(summary.customer.phone, buildCustomerStatementMessage(summary, shop));
}

export function getWhatsAppReminderUrl(
  summary: CustomerComputedSummary,
  shop: ShopSettings
): string {
  return buildWaUrl(summary.customer.phone, buildPaymentReminderMessage(summary, shop));
}

export function getWhatsAppGirviUrl(
  girviSummary: GirviComputedSummary,
  customerName: string,
  customerPhone: string,
  shop: ShopSettings
): string {
  return buildWaUrl(customerPhone, buildGirviShareMessage(girviSummary, customerName, shop));
}

export function getSmsReminderUrl(
  summary: CustomerComputedSummary,
  shop: ShopSettings
): string {
  return buildSmsUrl(summary.customer.phone, buildPaymentReminderMessage(summary, shop));
}
