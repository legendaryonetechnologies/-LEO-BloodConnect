import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { DonorDirectoryPage } from './pages/DonorDirectoryPage';
import { DonorDetailPage } from './pages/DonorDetailPage';
import { DonationEventsPage } from './pages/DonationEventsPage';
import { DonationDetailPage } from './pages/DonationDetailPage';
import { UnitInventoryPage } from './pages/UnitInventoryPage';
import { UnitDetailPage } from './pages/UnitDetailPage';
import { ReviewHoldPage } from './pages/ReviewHoldPage';
import { ReviewDetailPage } from './pages/ReviewDetailPage';
import { RequestsAllocationPage } from './pages/RequestsAllocationPage';
import { RequestDetailPage } from './pages/RequestDetailPage';
import { DistributionAuditPage } from './pages/DistributionAuditPage';
import { DistributionDetailPage } from './pages/DistributionDetailPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/donors" element={<DonorDirectoryPage />} />
          <Route path="/donors/:id" element={<DonorDetailPage />} />
          <Route path="/donations" element={<DonationEventsPage />} />
          <Route path="/donations/:id" element={<DonationDetailPage />} />
          <Route path="/units" element={<UnitInventoryPage />} />
          <Route path="/units/:id" element={<UnitDetailPage />} />
          <Route path="/reviews" element={<ReviewHoldPage />} />
          <Route path="/reviews/:id" element={<ReviewDetailPage />} />
          <Route path="/requests" element={<RequestsAllocationPage />} />
          <Route path="/requests/:id" element={<RequestDetailPage />} />
          <Route path="/distributions" element={<DistributionAuditPage />} />
          <Route path="/distributions/:id" element={<DistributionDetailPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}

export default App;
