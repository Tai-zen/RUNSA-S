import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { api } from './api';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { RunsaCrest3D } from './components/RunsaCrest3D';
import type { RunsaLightingMode } from './lib/runsa3dShowcase';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ExecutivesPage } from './pages/ExecutivesPage';
import { ProgrammesPage } from './pages/ProgrammesPage';
import { MemosPage } from './pages/MemosPage';
import { MemoDetailPage } from './pages/MemoDetailPage';
import { EventsPage } from './pages/EventsPage';
import { EventDetailPage } from './pages/EventDetailPage';
import { GalleryPage } from './pages/GalleryPage';
import { ComplaintsPage } from './pages/ComplaintsPage';
import { ComplaintConfirmationPage } from './pages/ComplaintConfirmationPage';
import { MapPage } from './pages/MapPage';
import { AdminPage, type AdminView } from './pages/AdminPage';

const ROUTE_SCENE_MAP: Record<string, number> = {
  '/': 3,
  '/executives': 1,
  '/programmes': 2,
  '/memos': 2,
  '/events': 3,
  '/gallery': 2,
  '/map': 1,
  '/complaints': 2,
  '/about': 0,
  '/admin': 3,
};

function AppShell() {
  const location = useLocation();
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | undefined>(undefined);
  const [adminTab, setAdminTab] = useState<AdminView>('overview');

  const [sceneIndex, setSceneIndex] = useState<number>(3);
  const [isOrbitMode, setIsOrbitMode] = useState(false);
  const [lighting, setLighting] = useState<RunsaLightingMode>('studio');

  useEffect(() => {
    api
      .me()
      .then((res) => {
        setIsAdmin(res.authenticated);
        setAdminEmail(res.email);
      })
      .catch(() => setIsAdmin(false));
  }, []);

  // Scroll to top & update 3D emblem pose on route navigation
  useEffect(() => {
    window.scrollTo({ top: 0 });
    const baseRoute = `/${location.pathname.split('/')[1] || ''}`;
    if (baseRoute in ROUTE_SCENE_MAP) {
      setSceneIndex(ROUTE_SCENE_MAP[baseRoute]);
    }
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-[#05070c] text-white relative">
      {/* Actual Full-Viewport App Background 3D Crest */}
      <RunsaCrest3D
        scene={sceneIndex}
        lighting={lighting}
        orbit={isOrbitMode}
        onOrbitChange={setIsOrbitMode}
        onLightingChange={setLighting}
        className={
          isOrbitMode
            ? 'fixed inset-0 z-50 bg-[#05070c]'
            : 'fixed inset-0 z-0 bg-[#05070c]'
        }
      />

      <div
        className={`relative z-10 min-h-screen flex flex-col transition-opacity duration-300 ${
          isOrbitMode ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <Navbar
          isAdmin={isAdmin}
          activeAdminTab={adminTab}
          onAdminTab={(tab) => setAdminTab(tab as AdminView)}
        />

        <main className="flex-1 pt-20">
          <Routes>
            <Route
              path="/"
              element={
                <HomePage
                  onSceneChange={setSceneIndex}
                  isOrbitMode={isOrbitMode}
                  onOrbitChange={setIsOrbitMode}
                  lighting={lighting}
                  onLightingChange={setLighting}
                />
              }
            />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/executives" element={<ExecutivesPage />} />
            <Route path="/programmes" element={<ProgrammesPage />} />
            <Route path="/memos" element={<MemosPage isAdmin={isAdmin} />} />
            <Route path="/memos/:id" element={<MemoDetailPage />} />
            <Route path="/events" element={<EventsPage isAdmin={isAdmin} />} />
            <Route path="/events/:id" element={<EventDetailPage />} />
            <Route path="/gallery" element={<GalleryPage isAdmin={isAdmin} />} />
            <Route path="/complaints" element={<ComplaintsPage />} />
            <Route path="/complaints/submitted/:code" element={<ComplaintConfirmationPage />} />
            <Route path="/map" element={<MapPage />} />
            <Route
              path="/admin"
              element={
                <div className="bg-[#05070c]/92 min-h-[calc(100vh-80px)]">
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
                </div>
              }
            />
          </Routes>
        </main>

        <Footer />
      </div>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}

export default App;
