import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { EngravingDefs } from './components/Instruments';
import { TensorBackground } from './components/TensorBackground';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ProofStrip } from './components/ProofStrip';
import { VideosSection } from './components/VideosSection';
import { VideoModal } from './components/VideoModal';
import { SituacionesSection } from './components/SituacionesSection';
import { RamasSection } from './components/RamasSection';
import { EquipoSection } from './components/EquipoSection';
import { CompromisosSection } from './components/CompromisosSection';
import { ContactoSection } from './components/ContactoSection';
import { Footer } from './components/Footer';
import { ScrollProgressRail, RAIL_CHAPTERS } from './components/ScrollProgressRail';
import { VIDEOS } from './data/videos';

const SECTION_IDS = RAIL_CHAPTERS.map((c) => c.id);
const FEATURED_VIDEO = VIDEOS.find((v) => v.destacado) || VIDEOS[0];

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('gt-theme');
      return saved === 'light' || saved === 'dark' ? saved : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [reducedMotion, setReducedMotion] = useState(() => {
    try {
      if (new URLSearchParams(window.location.search).get('calma') === '1') return true;
      return localStorage.getItem('gt-calma') === '1';
    } catch {
      return false;
    }
  });
  const [bgPaused, setBgPaused] = useState(() => {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  });
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [contactBranch, setContactBranch] = useState('consultoria');
  const [activeId, setActiveId] = useState('inicio');

  useEffect(() => {
    setBgPaused(reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('gt-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.classList.toggle('sin-movimiento', reducedMotion);
    try {
      localStorage.setItem('gt-calma', reducedMotion ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [reducedMotion]);

  // Revelado único de secciones, marcos e instrumentos al entrar en pantalla
  useEffect(() => {
    const els = document.querySelectorAll('[data-reveal]');
    if (!els.length) return undefined;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.06 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Seguimiento de sección activa para el riel de progreso
  useEffect(() => {
    const elements = SECTION_IDS.map((id) => document.getElementById(id)).filter(Boolean);
    if (!elements.length) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-22% 0px -56% 0px', threshold: 0 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Progreso continuo por capítulo (--cap-prog) en el riel lateral
  useEffect(() => {
    let raf = 0;

    const tick = () => {
      raf = 0;
      const vh = window.innerHeight;
      SECTION_IDS.forEach((id) => {
        const sec = document.getElementById(id);
        const link = document.querySelector(`[data-rail-id="${id}"]`);
        if (!sec || !link) return;
        const r = sec.getBoundingClientRect();
        const anchor = vh * 0.34;
        const raw = (anchor - r.top) / Math.max(1, r.height);
        const clamped = Math.min(1, Math.max(0, raw));
        link.style.setProperty('--cap-prog', clamped.toFixed(3));
      });
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    tick();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Cortina circular al alternar entre Oscuro y Claro (View Transitions API)
  const toggleTheme = (event) => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    if (
      reducedMotion ||
      mqReduce.matches ||
      typeof document.startViewTransition !== 'function'
    ) {
      setTheme(nextTheme);
      return;
    }

    let x = window.innerWidth / 2;
    let y = 32;
    if (event?.currentTarget) {
      const rect = event.currentTarget.getBoundingClientRect();
      x = event.clientX > 0 ? event.clientX : rect.left + rect.width / 2;
      y = event.clientY > 0 ? event.clientY : rect.top + rect.height / 2;
    }

    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const root = document.documentElement;
    root.style.setProperty('--vt-x', `${x.toFixed(1)}px`);
    root.style.setProperty('--vt-y', `${y.toFixed(1)}px`);
    root.style.setProperty('--vt-r', `${endRadius.toFixed(1)}px`);
    root.classList.add('en-transicion-tema');

    const transition = document.startViewTransition(() => {
      flushSync(() => {
        setTheme(nextTheme);
      });
      root.dataset.theme = nextTheme;
    });

    transition.finished.finally(() => {
      root.classList.remove('en-transicion-tema');
    });
  };

  const handleContactFromVideo = (branch) => {
    setContactBranch(branch);
    setSelectedVideo(null);
    requestAnimationFrame(() => {
      document.getElementById('contacto')?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    });
  };

  return (
    <div className="site-shell">
      <TensorBackground
        theme={theme}
        paused={bgPaused}
        reducedMotion={reducedMotion}
      />
      <EngravingDefs />
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>

      <Header theme={theme} onToggleTheme={toggleTheme} />
      <ScrollProgressRail activeId={activeId} />

      <main id="contenido">
        <HeroSection
          paused={bgPaused}
          onTogglePause={() => setBgPaused((prev) => !prev)}
          onPlayFeatured={() => setSelectedVideo(FEATURED_VIDEO)}
          featuredDuration={FEATURED_VIDEO?.duracion}
        />
        <ProofStrip />
        <VideosSection onOpenVideo={setSelectedVideo} />
        <SituacionesSection />
        <RamasSection />
        <EquipoSection />
        <CompromisosSection />
        <ContactoSection
          branchId={contactBranch}
          onBranchChange={setContactBranch}
        />
      </main>

      <Footer
        reducedMotion={reducedMotion}
        onToggleMotion={() => setReducedMotion((prev) => !prev)}
      />

      {selectedVideo && (
        <VideoModal
          video={selectedVideo}
          onClose={() => setSelectedVideo(null)}
          onContactFromVideo={handleContactFromVideo}
        />
      )}
    </div>
  );
}
