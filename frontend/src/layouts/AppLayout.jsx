import { Routes, Route, Navigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import MobileBottomNav from "../components/MobileBottomNav";
import DashboardPage from "../pages/DashboardPage";
import SOSPage from "../pages/SOSPage";
import ContactsPage from "../pages/ContactsPage";
import SettingsPage from "../pages/SettingsPage";
import AIAssistantPage from "../pages/AIAssistantPage";
import LiveMapPage from "../pages/LiveMapPage";
import EmergencyServicesPage from "../pages/EmergencyServicesPage";
import EmergencyMeshPage from "../pages/EmergencyMeshPage";
import ProfilePage from "../pages/ProfilePage";
import AddGuardianPage from "../pages/AddGuardianPage";

export default function AppLayout() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[linear-gradient(135deg,#FFF7FB_0%,#FCE7F3_46%,#FFF1F7_100%)] px-6 py-6 text-[var(--text-primary)]">
      <div className="mx-auto grid w-full max-w-[1600px] gap-6 lg:grid-cols-[240px_1fr]">
        <Sidebar />
        <main className="space-y-6">
          <Topbar />
          <Routes>
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="sos" element={<SOSPage />} />
            <Route path="emergency" element={<EmergencyServicesPage />} />
            <Route path="mesh" element={<EmergencyMeshPage />} />
            <Route path="emergency-mesh" element={<EmergencyMeshPage />} />
            <Route path="contacts" element={<ContactsPage />} />
            <Route path="assistant" element={<AIAssistantPage />} />
            <Route path="map" element={<LiveMapPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="guardian" element={<AddGuardianPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="" element={<Navigate to="dashboard" replace />} />
          </Routes>
        </main>
      </div>
      <MobileBottomNav />
    </div>
  );
}
