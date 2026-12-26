import { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap, ScrollTrigger } from '../lib/gsapSetup';

export function useLenisScroll() {
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let lenis = null;
    let tick = null;

    const handleAnchorClick = (event) => {
      if (!lenis) return;
      const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
      if (!link) return;
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (!target) return;

      event.preventDefault();
      let targetY = 0;
      if (href === '#inicio') {
        targetY = 0;
      } else if (href === '#contacto') {
        const pinTrigger = ScrollTrigger.getById('contacto-pin');
        targetY = pinTrigger
          ? Math.round(pinTrigger.end)
          : Math.max(0, Math.round(target.getBoundingClientRect().top + window.scrollY - 72));
      } else {
        targetY = Math.max(0, Math.round(target.getBoundingClientRect().top + window.scrollY - 72));
      }
      lenis.scrollTo(targetY);
      if (window.history && typeof window.history.pushState === 'function') {
        window.history.pushState(null, '', href);
      }
    };

    const destroyLenis = () => {
      if (tick) {
        gsap.ticker.remove(tick);
        tick = null;
      }
      if (lenis) {
        lenis.destroy();
        lenis = null;
      }
      document.removeEventListener('click', handleAnchorClick);
    };

    const initLenis = () => {
      if (mq.matches || lenis) return;

      lenis = new Lenis({
        lerp: 0.1,
        smoothWheel: true,
      });

      lenis.on('scroll', ScrollTrigger.update);

      tick = (time) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);

      document.addEventListener('click', handleAnchorClick);
      ScrollTrigger.refresh();
    };

    const onPreferenceChange = () => {
      if (mq.matches) {
        destroyLenis();
        ScrollTrigger.refresh();
      } else {
        initLenis();
      }
    };

    initLenis();
    mq.addEventListener('change', onPreferenceChange);

    return () => {
      mq.removeEventListener('change', onPreferenceChange);
      destroyLenis();
    };
  }, []);
}
