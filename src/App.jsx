import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { VideosSection } from './components/VideosSection';
import { VideoModal } from './components/VideoModal';
import { RamasSection } from './components/RamasSection';
import { EquipoSection } from './components/EquipoSection';
import { ContactoSection } from './components/ContactoSection';
import { Footer } from './components/Footer';

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('gt-theme');
      return saved === 'light' || saved === 'dark' ? saved : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [selectedVideo, setSelectedVideo] = useState(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('gt-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div className="site-shell">
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>

      <Header theme={theme} onToggleTheme={toggleTheme} />

      <main id="contenido">
        <HeroSection />
        <VideosSection onOpenVideo={setSelectedVideo} />
        <RamasSection />
        <EquipoSection />
        <ContactoSection />
      </main>

      <Footer />

      {selectedVideo && (
        <VideoModal video={selectedVideo} onClose={() => setSelectedVideo(null)} />
      )}
    </div>
  );
}
