import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { EngravingDefs } from './components/Instruments';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { VideosSection } from './components/VideosSection';
import { VideoModal } from './components/VideoModal';
import { RamasSection } from './components/RamasSection';
import { EquipoSection } from './components/EquipoSection';
import { ContactoSection } from './components/ContactoSection';
import { Footer } from './components/Footer';
import { ScrollProgressRail, RAIL_CHAPTERS } from './components/ScrollProgressRail';

const SECTION_IDS = RAIL_CHAPTERS.map((c) => c.id);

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
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [activeId, setActiveId] = useState('inicio');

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

  // Controlador unificado de scroll: progreso por capítulo (--cap-prog) y paralaje del hero (--sy)
  useEffect(() => {
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const motionOff = reducedMotion || mqReduce.matches;
    let currentSy = window.scrollY;
    let raf = 0;

    const tick = () => {
      raf = 0;
      const vh = window.innerHeight;
      let needsNext = false;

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

      if (motionOff) return;

      const hero = document.getElementById('inicio');
      if (hero) {
        const targetSy = Math.min(window.scrollY, hero.offsetHeight);
        currentSy += (targetSy - currentSy) * 0.24;
        if (Math.abs(targetSy - currentSy) > 0.4) {
          needsNext = true;
        } else {
          currentSy = targetSy;
        }
        hero.style.setProperty('--sy', currentSy.toFixed(1));
      }

      if (needsNext) {
        raf = requestAnimationFrame(tick);
      }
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
  }, [reducedMotion]);

  // Profundidad sutil de puntero en el hero (solo pointer: fine y movimiento activo)
  useEffect(() => {
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mqFine = window.matchMedia('(pointer: fine)');
    if (reducedMotion || mqReduce.matches || !mqFine.matches) return undefined;

    const hero = document.getElementById('inicio');
    if (!hero) return undefined;

    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let raf = 0;

    const step = () => {
      raf = 0;
      cx += (tx - cx) * 0.1;
      cy += (ty - cy) * 0.1;
      hero.style.setProperty('--mx', cx.toFixed(4));
      hero.style.setProperty('--my', cy.toFixed(4));
      if (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002) {
        raf = requestAnimationFrame(step);
      }
    };

    const onMove = (e) => {
      if (window.scrollY > hero.offsetHeight) return;
      tx = (e.clientX / window.innerWidth - 0.5) * 2;
      ty = (e.clientY / window.innerHeight - 0.5) * 2;
      if (!raf) raf = requestAnimationFrame(step);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [reducedMotion]);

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

  return (
    <div className="site-shell">
      <EngravingDefs />
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>

      <Header theme={theme} onToggleTheme={toggleTheme} />
      <ScrollProgressRail activeId={activeId} />

      <main id="contenido">
        <HeroSection reducedMotion={reducedMotion} />
        <VideosSection onOpenVideo={setSelectedVideo} />
        <RamasSection />
        <EquipoSection />
        <ContactoSection />
      </main>

      <Footer
        reducedMotion={reducedMotion}
        onToggleMotion={() => setReducedMotion((prev) => !prev)}
      />

      {selectedVideo && (
        <VideoModal video={selectedVideo} onClose={() => setSelectedVideo(null)} />
      )}
    </div>
  );
}
