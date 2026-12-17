import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { api } from './api';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ExecutivesPage } from './pages/ExecutivesPage';
import { ProgrammesPage } from './pages/ProgrammesPage';
import { MemosPage } from './pages/MemosPage';
import { MemoDetailPage } from './pages/MemoDetailPage';
import { EventsPage } from './pages/EventsPage';
import { EventDetailPage } from './pages/EventDetailPage';
import { ComplaintsPage } from './pages/ComplaintsPage';
import { ComplaintConfirmationPage } from './pages/ComplaintConfirmationPage';
import { MapPage } from './pages/MapPage';
import { AdminPage, type AdminView } from './pages/AdminPage';

export function App() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | undefined>(undefined);
  const [adminTab, setAdminTab] = useState<AdminView>('overview');

  useEffect(() => {
    api
      .me()
      .then((res) => {
        setIsAdmin(res.authenticated);
        setAdminEmail(res.email);
      })
      .catch(() => setIsAdmin(false));
  }, []);

  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col bg-[#F5F7FB]">
        <Navbar
          isAdmin={isAdmin}
          activeAdminTab={adminTab}
          onAdminTab={(tab) => setAdminTab(tab as AdminView)}
        />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/executives" element={<ExecutivesPage />} />
            <Route path="/programmes" element={<ProgrammesPage />} />
            <Route path="/memos" element={<MemosPage isAdmin={isAdmin} />} />
            <Route path="/memos/:id" element={<MemoDetailPage />} />
            <Route path="/events" element={<EventsPage isAdmin={isAdmin} />} />
            <Route path="/events/:id" element={<EventDetailPage />} />
            <Route path="/complaints" element={<ComplaintsPage />} />
            <Route path="/complaints/submitted/:code" element={<ComplaintConfirmationPage />} />
            <Route path="/map" element={<MapPage />} />
            <Route
              path="/admin"
              element={
                <AdminPage
                  isAdmin={isAdmin}
                  adminEmail={adminEmail}
                  activeTab={adminTab}
                  onTabChange={setAdminTab}
                  onAuthChange={(auth, email) => {
                    setIsAdmin(auth);
                    setAdminEmail(email);
                  }}
                  onAssociationUpdated={() => {}}
                />
              }
            />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
