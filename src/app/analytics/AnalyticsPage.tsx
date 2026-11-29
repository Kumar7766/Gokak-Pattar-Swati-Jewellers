import { useMemo } from 'react';
import { Coins, IndianRupee, Percent, Users } from 'lucide-react';
import {
  Area,
  AreaChart,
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
import { DashboardCard } from '@/src/components/shared/DashboardCard';
import { useGirviStore } from '@/src/hooks/useGirviStore';
import { formatINR } from '@/src/utils/formatters';

const STATUS_COLORS = ['#0F1D3A', '#DC2626', '#16A34A'];

export function AnalyticsPage() {
  const { customers, girviSummaries, payments, navigate } = useGirviStore();

  const kpis = useMemo(() => {
    const activeAccounts = girviSummaries.filter(
      (g) => g.effectiveStatus !== 'Closed'
    ).length;
    const totalPendingPrincipal = girviSummaries.reduce(
      (s, g) => s + g.pendingPrincipal,
      0
    );
    const totalOutstandingInterest = girviSummaries.reduce(
      (s, g) => s + g.outstandingInterest,
      0
    );

    return {
      totalCustomers: customers.length,
      activeAccounts,
      totalPendingPrincipal,
      totalOutstandingInterest,
    };
  }, [customers.length, girviSummaries]);

  const collectionTrends = useMemo(() => {
    const map = new Map<
      string,
      { monthKey: string; label: string; total: number; principal: number; interest: number }
    >();
    for (const p of payments) {
      const monthKey = p.paymentDate.slice(0, 7);
      if (!map.has(monthKey)) {
        const [y, m] = monthKey.split('-').map(Number);
        const label = new Date(y, (m || 1) - 1, 1).toLocaleDateString('en-IN', {
          month: 'short',
          year: '2-digit',
        });
        map.set(monthKey, { monthKey, label, total: 0, principal: 0, interest: 0 });
      }
      const b = map.get(monthKey)!;
      b.total += p.amount;
      if (p.type === 'Principal') b.principal += p.amount;
      else b.interest += p.amount;
    }
    return Array.from(map.values()).sort((a, b) =>
      a.monthKey.localeCompare(b.monthKey)
    );
  }, [payments]);

  const customerGrowth = useMemo(() => {
    const map = new Map<
      string,
      { monthKey: string; label: string; newCustomers: number }
    >();
    for (const c of customers) {
      const monthKey = c.createdAt.slice(0, 7);
      if (!map.has(monthKey)) {
        const [y, m] = monthKey.split('-').map(Number);
        const label = new Date(y, (m || 1) - 1, 1).toLocaleDateString('en-IN', {
          month: 'short',
          year: '2-digit',
        });
        map.set(monthKey, { monthKey, label, newCustomers: 0 });
      }
      map.get(monthKey)!.newCustomers += 1;
    }
    return Array.from(map.values()).sort((a, b) =>
      a.monthKey.localeCompare(b.monthKey)
    );
  }, [customers]);

  const overdueStats = useMemo(() => {
    let activeCount = 0;
    let overdueCount = 0;
    let closedCount = 0;

    let bucket1to30 = 0;
    let bucket31to60 = 0;
    let bucket60Plus = 0;

    for (const g of girviSummaries) {
      if (g.effectiveStatus === 'Active') activeCount += 1;
      else if (g.effectiveStatus === 'Overdue') {
        overdueCount += 1;
        if (g.overdueDays <= 30) bucket1to30 += 1;
        else if (g.overdueDays <= 60) bucket31to60 += 1;
        else bucket60Plus += 1;
      } else {
        closedCount += 1;
      }
    }

    return {
      statusDistribution: [
        { name: 'Active', value: activeCount },
        { name: 'Overdue', value: overdueCount },
        { name: 'Closed', value: closedCount },
      ],
      ageingBuckets: [
        { range: '1–30 Days', count: bucket1to30 },
        { range: '31–60 Days', count: bucket31to60 },
        { range: '60+ Days', count: bucket60Plus },
      ],
    };
  }, [girviSummaries]);

  const collectionPerformance = useMemo(() => {
    let totalLoan = 0;
    let totalPrincipalCollected = 0;
    let cashTotal = 0;
    let onlineTotal = 0;

    for (const g of girviSummaries) totalLoan += g.girvi.loanAmount;
    for (const p of payments) {
      if (p.type === 'Principal') totalPrincipalCollected += p.amount;
      cashTotal += p.cashAmount;
      onlineTotal += p.onlineAmount;
    }

    const recoveryPct =
      totalLoan > 0 ? Math.round((totalPrincipalCollected / totalLoan) * 100) : 0;
    const totalPayments = cashTotal + onlineTotal;
    const onlinePct =
      totalPayments > 0 ? Math.round((onlineTotal / totalPayments) * 100) : 0;

    return {
      recoveryPct,
      cashTotal,
      onlineTotal,
      onlinePct,
    };
  }, [girviSummaries, payments]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[#0F1D3A]">Business Analytics</h2>
        <p className="text-sm text-slate-500">
          Portfolio growth, collection velocity, overdue ageing, and repayment performance
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardCard
          title="Total Customers"
          value={kpis.totalCustomers}
          icon={Users}
          onClick={() => navigate('customers')}
        />
        <DashboardCard
          title="Active Girvi Accounts"
          value={kpis.activeAccounts}
          icon={Coins}
          tone="gold"
          onClick={() => navigate('girvi')}
        />
        <DashboardCard
          title="Total Outstanding Principal"
          value={formatINR(kpis.totalPendingPrincipal)}
          icon={IndianRupee}
        />
        <DashboardCard
          title="Total Outstanding Interest"
          value={formatINR(kpis.totalOutstandingInterest)}
          icon={Percent}
          tone={kpis.totalOutstandingInterest > 0 ? 'warning' : 'default'}
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-[#0F1D3A] mb-1">
            Monthly Collection Trends
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Principal vs. Interest recovery curve
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={collectionTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip formatter={(val) => formatINR(Number(val ?? 0))} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="principal"
                  name="Principal"
                  stroke="#0F1D3A"
                  fill="#0F1D3A"
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="interest"
                  name="Interest"
                  stroke="#C99A2E"
                  fill="#C99A2E"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-[#0F1D3A] mb-1">
            New Customer Growth
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Monthly customer onboarding volume
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={customerGrowth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Bar
                  dataKey="newCustomers"
                  name="New Customers"
                  fill="#0F1D3A"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2: Overdue Stats + Payment Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-[#0F1D3A] mb-4">
            Girvi Status Distribution
          </h3>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={overdueStats.statusDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={45}
                  outerRadius={72}
                  paddingAngle={2}
                >
                  {overdueStats.statusDistribution.map((_, idx) => (
                    <Cell
                      key={idx}
                      fill={STATUS_COLORS[idx % STATUS_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-[#0F1D3A] mb-4">
            Overdue Ageing Buckets
          </h3>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overdueStats.ageingBuckets} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis
                  dataKey="range"
                  type="category"
                  width={80}
                  tick={{ fontSize: 12, fill: '#475569' }}
                />
                <Tooltip />
                <Bar
                  dataKey="count"
                  name="Accounts"
                  fill="#DC2626"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-[#0F1D3A]">
              Payment Collection Performance
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Recovery rate and mode distribution
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-600">Principal Recovery Rate</span>
                <span className="font-semibold text-[#0F1D3A] tabular-nums">
                  {collectionPerformance.recoveryPct}%
                </span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0F1D3A] rounded-full"
                  style={{ width: `${collectionPerformance.recoveryPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-600">Digital / UPI Share</span>
                <span className="font-semibold text-[#9C7216] tabular-nums">
                  {collectionPerformance.onlinePct}%
                </span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#C99A2E] rounded-full"
                  style={{ width: `${collectionPerformance.onlinePct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-slate-500">Cash Collected</p>
              <p className="text-sm font-semibold text-slate-900 tabular-nums mt-0.5">
                {formatINR(collectionPerformance.cashTotal)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-slate-500">Online / UPI</p>
              <p className="text-sm font-semibold text-emerald-700 tabular-nums mt-0.5">
                {formatINR(collectionPerformance.onlineTotal)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
