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
  const foregroundRef = useRef(null);
  const scrimRef = useRef(null);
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
  const [formInteractive, setFormInteractive] = useState(false);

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
        setFormInteractive(true);
      } else {
        setStaticMode(false);
      }
    };
    syncPreference();
    mq.addEventListener('change', syncPreference);
    return () => mq.removeEventListener('change', syncPreference);
  }, []);

  // Revela Contacto conforme el dron cruza la pantalla hacia la camara (0.72 -> 0.94)
  const applyVisualProgress = (p) => {
    const reveal = Math.max(0, Math.min(1, (p - 0.72) / 0.22));
    const eased = reveal * reveal * (3 - 2 * reveal);

    if (foregroundRef.current) {
      foregroundRef.current.style.opacity = String(eased);
      foregroundRef.current.style.transform = `translate3d(0, ${((1 - eased) * 24).toFixed(1)}px, 0)`;
    }
    if (scrimRef.current) {
      scrimRef.current.style.opacity = String(0.1 + eased * 0.72);
    }

    setFormInteractive(p >= 0.88);
  };

  // Carga diferida de la escena 3D reutilizando el renderizador WebGL compartido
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

        const mobileViewport = window.innerWidth < 768;
        const { buffer, meta, isHd } = await loadTlaquepaqueAssets(mobileViewport);
        if (cancelled || !canvasHostRef.current) return;

        const instance = createContactoDroneScene({
          container: canvasHostRef.current,
          buffer,
          meta,
          isHd,
          isMobile: mobileViewport,
          onReady: () => {
            if (!cancelled) setSceneReady(true);
          },
          onContextLost: () => {
            if (!cancelled) {
              setStaticMode(true);
              setSceneReady(false);
              setFormInteractive(true);
            }
          },
          onProgressVisual: applyVisualProgress,
        });

        controllerRef.current = instance;
        instance.activate();
        instance.setProgress(progressRef.current);
        applyVisualProgress(progressRef.current);
        window.addEventListener('resize', instance.resize);

        if (typeof ResizeObserver !== 'undefined' && canvasHostRef.current) {
          resizeObserver = new ResizeObserver(() => controllerRef.current?.resize());
          resizeObserver.observe(canvasHostRef.current);
        }
      } catch {
        if (!cancelled) {
          setStaticMode(true);
          setSceneReady(false);
          setFormInteractive(true);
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
        { rootMargin: '360px 0px' }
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

  // Pin real con GSAP ScrollTrigger (pin: true, pinSpacing: true): 250 % escritorio, 150 % movil
  useGSAP(
    () => {
      if (staticMode) {
        if (foregroundRef.current) {
          foregroundRef.current.style.opacity = '1';
          foregroundRef.current.style.transform = 'none';
        }
        return undefined;
      }

      const mm = gsap.matchMedia();

      mm.add(
        {
          desktop: '(prefers-reduced-motion: no-preference) and (min-width: 768px)',
          mobile: '(prefers-reduced-motion: no-preference) and (max-width: 767px)',
        },
        (context) => {
          const { desktop } = context.conditions;

          ScrollTrigger.create({
            id: 'contacto-pin',
            trigger: sectionRef.current,
            start: 'top top',
            end: () => `+=${Math.round(window.innerHeight * (desktop ? 2.5 : 1.5))}`,
            pin: true,
            pinSpacing: true,
            scrub: true,
            invalidateOnRefresh: true,
            onEnter: () => controllerRef.current?.activate(),
            onEnterBack: () => controllerRef.current?.activate(),
            onUpdate: (self) => {
              progressRef.current = self.progress;
              controllerRef.current?.setProgress(self.progress);
              applyVisualProgress(self.progress);
            },
          });
        }
      );

      ScrollTrigger.refresh();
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

  return (
    <section
      id="contacto"
      ref={sectionRef}
      data-band="dark"
      data-nav-id="contacto"
      className={`contact-band${staticMode ? ' is-static' : ''}`}
      aria-labelledby="contacto-title"
    >
      <div className="contact-stage-bg">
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
        <div ref={scrimRef} className="contact-backdrop-scrim" aria-hidden="true" />
      </div>

      {!staticMode && !formInteractive && (
        <a className="contact-skip-btn" href="#contacto">
          Saltar animación
        </a>
      )}

      <div
        ref={foregroundRef}
        className={`contact-foreground${formInteractive || staticMode ? ' is-interactive' : ''}`}
      >
        <div className="frame">
          <div className="contact-columns">
            <div className="contact-left">
              <p className="contact-safe-eyebrow">Zona segura para hablar</p>
              <h2 id="contacto-title" className="band-title">
                Contacto
              </h2>
              <p className="band-lead">
                Elige el tipo de conversación y cuéntanos qué problema técnico buscas resolver.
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
    </section>
  );
}
