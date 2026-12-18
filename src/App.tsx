import React, { useState } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { EmergencyProvider } from './context/EmergencyContext';
import { Sidebar } from './components/layout/Sidebar';
import { TopNav } from './components/layout/TopNav';
import { ToastContainer } from './components/layout/ToastContainer';
import { ReportEmergencyModal } from './components/modals/ReportEmergencyModal';
import { SimulationModal } from './components/modals/SimulationModal';
import { DashboardPage } from './pages/DashboardPage';
import { IncidentsPage } from './pages/IncidentsPage';
import { PriorityEnginePage } from './pages/PriorityEnginePage';
import { TeamsPage } from './pages/TeamsPage';
import { DispatchPage } from './pages/DispatchPage';
import { LiveMapPage } from './pages/LiveMapPage';
import { TrackingPage } from './pages/TrackingPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AuditLogPage } from './pages/AuditLogPage';
import { SettingsPage } from './pages/SettingsPage';

const AppShell: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#080B14] text-[#F4F7FC] flex">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopNav onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="flex-1 p-4 lg:p-6 ops-grid-bg">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/incidents" element={<IncidentsPage />} />
            <Route path="/priority-engine" element={<PriorityEnginePage />} />
            <Route path="/teams" element={<TeamsPage />} />
            <Route path="/dispatch" element={<DispatchPage />} />
            <Route path="/map" element={<LiveMapPage />} />
            <Route path="/tracking" element={<TrackingPage />} />
            <Route path="/tracking/:id" element={<TrackingPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/audit-log" element={<AuditLogPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>

      <ReportEmergencyModal />
      <SimulationModal />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <EmergencyProvider>
      <HashRouter>
        <AppShell />
      </HashRouter>
    </EmergencyProvider>
  );
}
