import { AnimatePresence, motion } from 'motion/react';
import { Toaster } from 'sonner';
import { AdvancesPage } from '@/src/app/advances/AdvancesPage';
import { AnalyticsPage } from '@/src/app/analytics/AnalyticsPage';
import { CustomerDetailPage } from '@/src/app/customers/CustomerDetailPage';
import { CustomersPage } from '@/src/app/customers/CustomersPage';
import { DashboardPage } from '@/src/app/dashboard/DashboardPage';
import { GirviDetailPage } from '@/src/app/girvi/GirviDetailPage';
import { GirviListPage } from '@/src/app/girvi/GirviListPage';
import { LockAuthScreen } from '@/src/app/login/LockAuthScreen';
import { PaymentsPage } from '@/src/app/payments/PaymentsPage';
import { ReportsPage } from '@/src/app/reports/ReportsPage';
import { SettingsPage } from '@/src/app/settings/SettingsPage';
import { AppShell } from '@/src/components/layout/AppShell';
import { GirviStoreProvider, useGirviStore } from '@/src/hooks/useGirviStore';

function MainRouter() {
  const { activeRoute, isLocked } = useGirviStore();

  if (isLocked) {
    return <LockAuthScreen />;
  }

  const renderPage = () => {
    switch (activeRoute) {
      case 'dashboard':
        return <DashboardPage />;
      case 'customers':
        return <CustomersPage />;
      case 'customer-detail':
        return <CustomerDetailPage />;
      case 'girvi':
        return <GirviListPage />;
      case 'girvi-detail':
        return <GirviDetailPage />;
      case 'payments':
        return <PaymentsPage />;
      case 'advances':
        return <AdvancesPage />;
      case 'reports':
        return <ReportsPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'settings':
        return <SettingsPage />;
    }
  };

  return (
    <AppShell>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeRoute}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        >
          {renderPage()}
        </motion.div>
      </AnimatePresence>
    </AppShell>
  );
}

export default function App() {
  return (
    <GirviStoreProvider>
      <MainRouter />
      <Toaster position="top-right" richColors closeButton />
    </GirviStoreProvider>
  );
}
