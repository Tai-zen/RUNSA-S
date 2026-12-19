import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { api } from './api';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { IntroSplash } from './components/IntroSplash';
import { RunsaCrest3D } from './components/RunsaCrest3D';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ExecutivesPage } from './pages/ExecutivesPage';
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
  const { theme } = useTheme();
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | undefined>(undefined);
  const [adminTab, setAdminTab] = useState<AdminView>('overview');

  const [sceneIndex, setSceneIndex] = useState<number>(3);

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
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text-primary)] relative transition-colors duration-300">
      <IntroSplash />
      {/* Actual Full-Viewport App Background 3D Crest (starts after h-20 navbar) */}
      <RunsaCrest3D
        scene={sceneIndex}
        theme={theme}
        className="fixed top-20 inset-x-0 bottom-0 z-0 bg-[var(--bg)]"
      />

      <div className="relative z-10 min-h-screen flex flex-col">
        <Navbar
          isAdmin={isAdmin}
          activeAdminTab={adminTab}
          onAdminTab={(tab) => setAdminTab(tab as AdminView)}
        />

        <main key={location.pathname} className="flex-1 pt-20 animate-page-enter">
          <Routes>
            <Route
              path="/"
              element={<HomePage onSceneChange={setSceneIndex} />}
            />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/executives" element={<ExecutivesPage />} />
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
                <div className="bg-[var(--bg)]/92 min-h-[calc(100vh-80px)] transition-colors duration-300">
                  <AdminPage
                    isAdmin={isAdmin}
                    adminEmail={adminEmail}
                    activeTab={adminTab}
                    onTabChange={setAdminTab}
                    onAuthChange={(auth, email) => {
                      setIsAdmin(auth);
                      setAdminEmail(email);
                    }}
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
    <ThemeProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
