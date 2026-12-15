import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { OfflineIndicator, PWAInstallBanner } from './components/PWAInstallBanner';
import { MinaKartaProvider } from './context/MinaKartaContext';
import { AdminPage } from './pages/AdminPage';
import { DashboardPage } from './pages/DashboardPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { PetaPage } from './pages/PetaPage';
import { PokdakanDetailPage } from './pages/PokdakanDetailPage';
import { PokdakanDirectoryPage } from './pages/PokdakanDirectoryPage';

export default function App() {
  return (
    <BrowserRouter>
      <MinaKartaProvider>
        <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-slate-900">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/pokdakan" element={<PokdakanDirectoryPage />} />
              <Route path="/pokdakan/:id" element={<PokdakanDetailPage />} />
              <Route path="/peta" element={<PetaPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/admin" element={<AdminPage />} />
            </Routes>
          </main>
          <Footer />
          <PWAInstallBanner variant="floating" />
          <OfflineIndicator />
        </div>
      </MinaKartaProvider>
    </BrowserRouter>
  );
}
