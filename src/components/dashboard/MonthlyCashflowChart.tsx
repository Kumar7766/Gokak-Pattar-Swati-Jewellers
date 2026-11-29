import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { GirviAccount, PaymentTransaction } from '@/src/types';
import { formatINR } from '@/src/utils/formatters';

interface MonthlyCashflowChartProps {
  girviAccounts: GirviAccount[];
  payments: PaymentTransaction[];
}

export function MonthlyCashflowChart({
  girviAccounts,
  payments,
}: MonthlyCashflowChartProps) {
  const chartData = useMemo(() => {
    const monthBuckets = new Map<
      string,
      { monthKey: string; label: string; loansIssued: number; repayments: number }
    >();

    const ensureBucket = (isoDate: string) => {
      const monthKey = isoDate.slice(0, 7);
      if (!monthBuckets.has(monthKey)) {
        const [y, m] = monthKey.split('-').map(Number);
        const dt = new Date(y, (m || 1) - 1, 1);
        const label = dt.toLocaleDateString('en-IN', {
          month: 'short',
          year: '2-digit',
        });
        monthBuckets.set(monthKey, {
          monthKey,
          label,
          loansIssued: 0,
          repayments: 0,
        });
      }
      return monthBuckets.get(monthKey)!;
    };

    for (const g of girviAccounts) {
      ensureBucket(g.pledgeDate).loansIssued += g.loanAmount;
    }
    for (const p of payments) {
      ensureBucket(p.paymentDate).repayments += p.amount;
    }

    return Array.from(monthBuckets.values()).sort((a, b) =>
      a.monthKey.localeCompare(b.monthKey)
    );
  }, [girviAccounts, payments]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex items-center justify-between gap-2 pb-4">
        <div>
          <h3 className="text-sm font-semibold text-[#0F1D3A]">
            Monthly Loan &amp; Repayment Flow
          </h3>
          <p className="text-xs text-slate-500">
            Loans disbursed vs. total principal &amp; interest collected
          </p>
        </div>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 12, fill: '#64748B' }}
              axisLine={{ stroke: '#E2E8F0' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#64748B' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
            />
            <Tooltip
              formatter={(value) => formatINR(Number(value ?? 0))}
              contentStyle={{
                borderRadius: '8px',
                borderColor: '#E2E8F0',
                fontSize: '12px',
              }}
            />
            <Legend wrapperStyle={{ fontSize: '12px' }} />
            <Bar
              dataKey="loansIssued"
              name="Loans Disbursed"
              fill="#0F1D3A"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="repayments"
              name="Repayments Collected"
              fill="#C99A2E"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
