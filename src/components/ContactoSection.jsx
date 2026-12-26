import { useEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsapSetup';
import { WEB3FORMS_ACCESS_KEY } from '../config';
import { OPCIONES_CONTACTO } from '../data/contenido';
import { useTouchHighlight } from '../hooks/useTouchHighlight';

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function ContactoSection({ branchId, onBranchChange }) {
  const sectionRef = useRef(null);
  const canvasHostRef = useRef(null);
  const controllerRef = useRef(null);
  const progressRef = useRef(0);

  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [organizacion, setOrganizacion] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [botcheck, setBotcheck] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [phase, setPhase] = useState('approach');

  const [staticMode, setStaticMode] = useState(() => {
    if (typeof window === 'undefined') return true;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return reduced || !supportsWebGL();
  });

  const { getTouchProps, isTouched } = useTouchHighlight();

  const activeOption =
    OPCIONES_CONTACTO.find((opt) => opt.id === branchId) || OPCIONES_CONTACTO[0];

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPreference = () => {
      if (mq.matches || !supportsWebGL()) {
        setStaticMode(true);
        setSceneReady(false);
        setPhase('form');
      } else {
        setStaticMode(false);
      }
    };
    syncPreference();
    mq.addEventListener('change', syncPreference);
    return () => mq.removeEventListener('change', syncPreference);
  }, []);

  // Carga diferida de la escena 3D a pantalla completa reutilizando el renderizador WebGL
  useEffect(() => {
    if (staticMode) return undefined;

    let cancelled = false;
    let started = false;
    let resizeObserver = null;
    let intersectionObserver = null;

    const mountDroneScene = async () => {
      if (started || cancelled) return;
      started = true;
      try {
        const [{ createContactoDroneScene }, { loadTlaquepaqueAssets }] = await Promise.all([
          import('../scene/ContactoDroneScene.js'),
          import('../scene/sharedRenderer.js'),
        ]);

        const { buffer, meta } = await loadTlaquepaqueAssets();
        if (cancelled || !canvasHostRef.current) return;

        const instance = createContactoDroneScene({
          container: canvasHostRef.current,
          buffer,
          meta,
          isMobile: window.innerWidth < 768,
          onReady: () => {
            if (!cancelled) setSceneReady(true);
          },
          onContextLost: () => {
            if (!cancelled) {
              setStaticMode(true);
              setSceneReady(false);
              setPhase('form');
            }
          },
          onPhaseChange: (nextPhase) => {
            if (!cancelled) setPhase(nextPhase);
          },
        });

        controllerRef.current = instance;
        instance.activate();
        instance.setProgress(progressRef.current);
        window.addEventListener('resize', instance.resize);

        if (typeof ResizeObserver !== 'undefined' && canvasHostRef.current) {
          resizeObserver = new ResizeObserver(() => controllerRef.current?.resize());
          resizeObserver.observe(canvasHostRef.current);
        }
      } catch {
        if (!cancelled) {
          setStaticMode(true);
          setSceneReady(false);
          setPhase('form');
        }
      }
    };

    if (typeof IntersectionObserver !== 'undefined' && sectionRef.current) {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            if (!started) {
              mountDroneScene();
            } else {
              controllerRef.current?.activate();
            }
          }
        },
        { rootMargin: '320px 0px' }
      );
      intersectionObserver.observe(sectionRef.current);
    } else {
      mountDroneScene();
    }

    return () => {
      cancelled = true;
      if (controllerRef.current) {
        window.removeEventListener('resize', controllerRef.current.resize);
        controllerRef.current.dispose();
        controllerRef.current = null;
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (intersectionObserver) {
        intersectionObserver.disconnect();
      }
    };
  }, [staticMode]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          desktop: '(prefers-reduced-motion: no-preference) and (min-width: 768px)',
          mobile: '(prefers-reduced-motion: no-preference) and (max-width: 767px)',
        },
        (context) => {
          const { desktop } = context.conditions;

          // Secuencia a pantalla completa controlada por scroll (~2.5 pantallas escritorio, ~1.5 movil)
          if (!staticMode) {
            const scrollSpan = () =>
              Math.max(
                desktop ? 460 : 320,
                Math.round(window.innerHeight * (desktop ? 1.55 : 0.95))
              );

            ScrollTrigger.create({
              trigger: sectionRef.current,
              start: 'top top',
              end: () => `+=${scrollSpan()}`,
              scrub: true,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                progressRef.current = self.progress;
                controllerRef.current?.setProgress(self.progress);
              },
            });

            // Oscurece el velo del fondo conforme se disuelve la nube para asegurar contraste del formulario
            gsap.fromTo(
              '.contact-backdrop-scrim',
              { opacity: 0.08 },
              {
                opacity: 0.78,
                ease: 'none',
                scrollTrigger: {
                  trigger: sectionRef.current,
                  start: 'top top',
                  end: () => `+=${scrollSpan()}`,
                  scrub: true,
                  invalidateOnRefresh: true,
                },
              }
            );
          }

          // Titulo siguiendo el scroll (120 px horizontal escritorio / -44 px desde arriba movil)
          gsap.fromTo(
            '.band-title',
            desktop ? { x: 120, y: 0 } : { x: 0, y: -44 },
            {
              x: 0,
              y: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: '.contact-foreground',
                start: 'top 92%',
                end: 'top 35%',
                scrub: 0.5,
              },
            }
          );

          // Opciones y formulario entrando desde los lados (160 px escritorio / 80 px vertical movil)
          const cards = gsap.utils.toArray('.contact-option-wrap, .contact-form-surface');
          gsap.fromTo(
            cards,
            {
              x: (i) => (desktop ? (i % 2 === 0 ? -160 : 160) : 0),
              y: desktop ? 0 : 80,
              scale: 0.85,
              opacity: 0,
            },
            {
              x: 0,
              y: 0,
              scale: 1,
              opacity: 1,
              duration: 0.7,
              stagger: 0.15,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: '.contact-columns',
                start: 'top 86%',
                toggleActions: 'play none none reverse',
              },
            }
          );
        }
      );

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [staticMode] }
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (botcheck) return;

    if (!nombre.trim() || !correo.trim() || !mensaje.trim()) {
      setError('Completa tu nombre, correo electrónico y una breve descripción.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) {
      setError('Ingresa un correo electrónico válido para poder responderte.');
      return;
    }

    setError('');
    setSending(true);

    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          subject: `Nueva solicitud (${activeOption.titulo}) - ${nombre.trim()}`,
          from_name: 'Grupo TensorIA',
          replyto: correo.trim(),
          tipo: activeOption.titulo,
          nombre: nombre.trim(),
          correo: correo.trim(),
          organizacion: organizacion.trim() || 'No especificada',
          mensaje: mensaje.trim(),
          botcheck: false,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setError(
          'No se pudo enviar el mensaje en este momento. Tus datos siguen en el formulario; intenta de nuevo en unos segundos.'
        );
        return;
      }

      setSubmitted({
        nombre: nombre.trim(),
        correo: correo.trim(),
        tipo: activeOption.titulo,
      });
      setMensaje('');
    } catch {
      setError(
        'No hubo conexión con el servicio de envío. Conservamos lo que escribiste; revisa tu red e intenta de nuevo.'
      );
    } finally {
      setSending(false);
    }
  };

  const showFloatingSafeCue = !staticMode && phase === 'safe';
  const showSkipAnim = !staticMode && (phase === 'approach' || phase === 'wave');

  return (
    <section
      ref={sectionRef}
      data-band="dark"
      data-nav-id="contacto"
      className={`contact-band${staticMode ? ' is-static' : ''}`}
      aria-labelledby="contacto-title"
    >
      <div className="contact-backdrop">
        <img
          className={`contact-fallback-img${sceneReady && !staticMode ? ' is-hidden' : ''}`}
          src="./media/tlaquepaque-estatica.jpg"
          alt=""
          aria-hidden="true"
          width="1440"
          height="810"
          loading="lazy"
          decoding="async"
        />
        {!staticMode && (
          <div
            ref={canvasHostRef}
            className="contact-canvas-host"
            aria-hidden="true"
          />
        )}
        <div className="contact-backdrop-scrim" aria-hidden="true" />

        {!staticMode && (
          <div
            className={`contact-safe-cue${showFloatingSafeCue ? ' is-visible' : ''}`}
            aria-hidden={!showFloatingSafeCue}
          >
            <p className="contact-safe-cue-text">Zona segura para hablar</p>
          </div>
        )}

        {showSkipAnim && (
          <a className="contact-skip-btn" href="#contacto">
            Saltar animación
          </a>
        )}
      </div>

      <div className="contact-scroll-content">
        {!staticMode && <div className="contact-runway-spacer" aria-hidden="true" />}

        <div id="contacto" className="contact-foreground">
          <div className="frame">
            <div className="contact-columns">
              <div className="contact-left">
                <p className="contact-safe-eyebrow">Zona segura para hablar</p>
                <h2 id="contacto-title" className="band-title">
                  Contacto
                </h2>
                <p className="band-lead">
                  Aquí termina el descenso. Elige el tipo de conversación y cuéntanos qué problema
                  técnico buscas resolver.
                </p>

                <fieldset className="contact-options">
                  <legend className="contact-legend">Tipo de solicitud</legend>
                  <div className="contact-option-group">
                    {OPCIONES_CONTACTO.map((opt) => {
                      const checked = activeOption.id === opt.id;
                      const touchKey = `contact-${opt.id}`;
                      return (
                        <div key={opt.id} className="contact-option-wrap">
                          <label
                            className={`contact-option lift-card is-dark-lift${
                              checked ? ' is-selected' : ''
                            }${isTouched(touchKey) ? ' is-touched' : ''}`}
                            {...getTouchProps(touchKey)}
                          >
                            <input
                              type="radio"
                              name="tipo-solicitud"
                              value={opt.id}
                              checked={checked}
                              onChange={() => onBranchChange(opt.id)}
                            />
                            <span className="contact-option-title">{opt.titulo}</span>
                            <span className="contact-option-desc">{opt.descripcion}</span>
                          </label>
                        </div>
                      );
                    })}
                  </div>
                </fieldset>
              </div>

              <div className="contact-right">
                <div className="contact-form-surface">
                  {submitted ? (
                    <div className="contact-confirmation" role="status" aria-live="polite">
                      <h3>Aterrizaje confirmado: recibimos tu mensaje</h3>
                      <p>
                        Gracias, {submitted.nombre}. Registramos tu solicitud de{' '}
                        {submitted.tipo.toLowerCase()} y responderemos a {submitted.correo}.
                      </p>
                      <button
                        type="button"
                        className="btn-secondary-dark"
                        onClick={() => setSubmitted(null)}
                      >
                        Enviar otro mensaje
                      </button>
                    </div>
                  ) : (
                    <form className="contact-form" onSubmit={handleSubmit} noValidate>
                      <input
                        type="checkbox"
                        name="botcheck"
                        checked={botcheck}
                        onChange={(e) => setBotcheck(e.target.checked)}
                        tabIndex={-1}
                        autoComplete="off"
                        aria-hidden="true"
                        className="sr-only"
                      />

                      <div className="form-field">
                        <label htmlFor="gt-nombre">Nombre</label>
                        <input
                          id="gt-nombre"
                          type="text"
                          autoComplete="name"
                          placeholder="Nombre y apellido"
                          value={nombre}
                          onChange={(e) => setNombre(e.target.value)}
                          required
                        />
                      </div>

                      <div className="form-field">
                        <label htmlFor="gt-correo">Correo electrónico</label>
                        <input
                          id="gt-correo"
                          type="email"
                          autoComplete="email"
                          placeholder="nombre@organizacion.com"
                          value={correo}
                          onChange={(e) => setCorreo(e.target.value)}
                          required
                        />
                      </div>

                      <div className="form-field">
                        <label htmlFor="gt-organizacion">
                          Organización o institución (opcional)
                        </label>
                        <input
                          id="gt-organizacion"
                          type="text"
                          autoComplete="organization"
                          placeholder="Empresa, universidad o laboratorio"
                          value={organizacion}
                          onChange={(e) => setOrganizacion(e.target.value)}
                        />
                      </div>

                      <div className="form-field">
                        <label htmlFor="gt-mensaje">Contexto técnico</label>
                        <textarea
                          id="gt-mensaje"
                          rows={5}
                          placeholder={activeOption.placeholder}
                          value={mensaje}
                          onChange={(e) => setMensaje(e.target.value)}
                          required
                        />
                      </div>

                      {error && (
                        <p className="form-error" role="alert">
                          {error}
                        </p>
                      )}

                      <button type="submit" className="btn-submit" disabled={sending}>
                        {sending ? 'Enviando mensaje...' : 'Enviar mensaje'}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
