import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { PaymentTransaction } from '@/src/types';
import { formatINR } from '@/src/utils/formatters';

interface ReportChartProps {
  payments: PaymentTransaction[];
}

const PIE_COLORS = ['#0F1D3A', '#C99A2E', '#16A34A', '#2563EB', '#D97706'];

export function ReportChart({ payments }: ReportChartProps) {
  const monthlySplitData = useMemo(() => {
    const map = new Map<
      string,
      { monthKey: string; label: string; principal: number; interest: number }
    >();
    for (const p of payments) {
      const monthKey = p.paymentDate.slice(0, 7);
      if (!map.has(monthKey)) {
        const [y, m] = monthKey.split('-').map(Number);
        const label = new Date(y, (m || 1) - 1, 1).toLocaleDateString('en-IN', {
          month: 'short',
          year: '2-digit',
        });
        map.set(monthKey, { monthKey, label, principal: 0, interest: 0 });
      }
      const bucket = map.get(monthKey)!;
      if (p.type === 'Principal') bucket.principal += p.amount;
      else bucket.interest += p.amount;
    }
    return Array.from(map.values()).sort((a, b) =>
      a.monthKey.localeCompare(b.monthKey)
    );
  }, [payments]);

  const paymentMethodSummary = useMemo(() => {
    let cashTotal = 0;
    const channelTotals = new Map<string, number>();

    for (const p of payments) {
      cashTotal += p.cashAmount;
      if (p.onlineAmount > 0) {
        const ch = p.onlineChannel || 'UPI';
        channelTotals.set(ch, (channelTotals.get(ch) || 0) + p.onlineAmount);
      }
    }

    const rows: Array<{ name: string; value: number }> = [];
    if (cashTotal > 0) rows.push({ name: 'Cash', value: cashTotal });
    for (const [name, value] of channelTotals.entries()) {
      rows.push({ name, value });
    }
    return rows;
  }, [payments]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-[#0F1D3A] mb-4">
          Monthly Transaction Breakdown (Principal vs. Interest)
        </h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlySplitData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748B' }}
                tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
              />
              <Tooltip formatter={(val) => formatINR(Number(val ?? 0))} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar
                dataKey="principal"
                name="Principal Collected"
                fill="#0F1D3A"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="interest"
                name="Interest Collected"
                fill="#C99A2E"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-[#0F1D3A] mb-4">
          Payment Method Summary
        </h3>
        {paymentMethodSummary.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-xs text-slate-500">
            No payment data in selected filters.
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={paymentMethodSummary}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={46}
                  outerRadius={76}
                  paddingAngle={2}
                >
                  {paymentMethodSummary.map((_, idx) => (
                    <Cell
                      key={idx}
                      fill={PIE_COLORS[idx % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => formatINR(Number(val ?? 0))} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
