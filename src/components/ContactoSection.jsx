import { useRef, useState } from 'react';
import { gsap, useGSAP } from '../lib/gsapSetup';
import { WEB3FORMS_ACCESS_KEY } from '../config';
import { OPCIONES_CONTACTO } from '../data/contenido';
import { useTouchHighlight } from '../hooks/useTouchHighlight';

export function ContactoSection({ branchId, onBranchChange }) {
  const sectionRef = useRef(null);
  const hasLandedRef = useRef(false);
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [organizacion, setOrganizacion] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [botcheck, setBotcheck] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(null);
  const { getTouchProps, isTouched } = useTouchHighlight();

  const activeOption =
    OPCIONES_CONTACTO.find((opt) => opt.id === branchId) || OPCIONES_CONTACTO[0];

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      // Con prefers-reduced-motion: el dron aparece ya aterrizado y con el texto visible
      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set('.contact-drone', { x: 0, y: 0, scale: 1, opacity: 1 });
        gsap.set('.contact-drone-shadow', { scale: 1, opacity: 0.45 });
        gsap.set('.contact-pad-ring', { opacity: 0.95 });
        gsap.set('.contact-pad-fill', { opacity: 0.16 });
        gsap.set('.contact-safe-status', { opacity: 1, y: 0 });
      });

      mm.add(
        {
          desktop: '(prefers-reduced-motion: no-preference) and (min-width: 768px)',
          mobile: '(prefers-reduced-motion: no-preference) and (max-width: 767px)',
        },
        (context) => {
          const { desktop } = context.conditions;

          // Titulo siguiendo el scroll (120 px horizontal escritorio / 60 px vertical movil)
          gsap.fromTo(
            '.band-title',
            desktop ? { x: 120, y: 0 } : { x: 0, y: 60 },
            {
              x: 0,
              y: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: sectionRef.current,
                start: 'top 92%',
                end: 'top 35%',
                scrub: 0.5,
              },
            }
          );

          // Opciones y caja de formulario entrando desde los lados (160 px escritorio / 80 px vertical movil)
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

          // Aterrizaje organico del dron visto desde arriba (una vez por visita, < 2 s)
          if (hasLandedRef.current) {
            gsap.set('.contact-drone', { x: 0, y: 0, scale: 1, opacity: 1 });
            gsap.set('.contact-drone-shadow', { scale: 1, opacity: 0.45 });
            gsap.set('.contact-pad-ring', { opacity: 0.95 });
            gsap.set('.contact-pad-fill', { opacity: 0.16 });
            gsap.set('.contact-safe-status', { opacity: 1, y: 0 });
            return;
          }

          gsap.set('.contact-drone', {
            x: 16,
            y: -26,
            scale: 1.5,
            opacity: 0,
            transformOrigin: '50% 50%',
          });
          gsap.set('.contact-drone-shadow', {
            scale: 0.45,
            opacity: 0.08,
            transformOrigin: '50% 50%',
          });
          gsap.set('.contact-pad-ring', { opacity: 0.4 });
          gsap.set('.contact-pad-fill', { opacity: 0 });
          gsap.set('.contact-safe-status', { opacity: 0, y: 6 });

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 80%',
              once: true,
              onEnter: () => {
                hasLandedRef.current = true;
              },
            },
          });

          // Descenso suave de 1.45 s mientras las 4 helices giran y se detienen al tocar
          tl.to(
            '.contact-drone',
            {
              x: 0,
              y: 0,
              scale: 1,
              opacity: 1,
              duration: 1.45,
              ease: 'power3.out',
            },
            0
          )
            .to(
              '.contact-drone-shadow',
              {
                scale: 1,
                opacity: 0.45,
                duration: 1.45,
                ease: 'power3.out',
              },
              0
            )
            .to(
              '.drone-rotor-cw',
              {
                rotation: 1260,
                transformOrigin: '50% 50%',
                duration: 1.45,
                ease: 'power2.out',
              },
              0
            )
            .to(
              '.drone-rotor-ccw',
              {
                rotation: -1260,
                transformOrigin: '50% 50%',
                duration: 1.45,
                ease: 'power2.out',
              },
              0
            )
            // Al tocar: el circulo se ilumina en verde y aparece "Zona segura para hablar"
            .to(
              '.contact-pad-ring',
              {
                opacity: 0.96,
                duration: 0.25,
                ease: 'power2.out',
              },
              1.42
            )
            .to(
              '.contact-pad-fill',
              {
                opacity: 0.16,
                duration: 0.28,
                ease: 'power2.out',
              },
              1.42
            )
            .to(
              '.contact-safe-status',
              {
                opacity: 1,
                y: 0,
                duration: 0.32,
                ease: 'power2.out',
              },
              1.46
            );
        }
      );

      return () => mm.revert();
    },
    { scope: sectionRef }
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
      className="band band-dark contact-band"
      aria-labelledby="contacto-title"
    >
      <div className="frame">
        <div className="contact-columns">
          <div className="contact-left">
            <div className="contact-title-row">
              <h2 id="contacto-title" className="band-title">
                Contacto
              </h2>

              <div className="contact-landing-pad" aria-hidden="true">
                <svg
                  className="contact-drone-svg"
                  viewBox="0 0 120 120"
                  fill="none"
                >
                  {/* Circulo de aterrizaje */}
                  <circle
                    className="contact-pad-fill"
                    cx="60"
                    cy="60"
                    r="42"
                    fill="#2EE59D"
                  />
                  <circle
                    className="contact-pad-ring"
                    cx="60"
                    cy="60"
                    r="42"
                    stroke="#2EE59D"
                    strokeWidth="2"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="24"
                    stroke="#E9ECEA"
                    strokeOpacity="0.28"
                    strokeWidth="1"
                    strokeDasharray="3 4"
                  />

                  {/* Sombra suave sobre la huella */}
                  <ellipse
                    className="contact-drone-shadow"
                    cx="60"
                    cy="64"
                    rx="18"
                    ry="14"
                    fill="#07090B"
                  />

                  {/* Dron pequeño visto desde arriba */}
                  <g className="contact-drone">
                    {/* Brazos diagonales */}
                    <line x1="38" y1="38" x2="82" y2="82" stroke="#9EA9A6" strokeWidth="2.5" strokeLinecap="round" />
                    <line x1="82" y1="38" x2="38" y2="82" stroke="#9EA9A6" strokeWidth="2.5" strokeLinecap="round" />

                    {/* Cuerpo central */}
                    <rect
                      x="51"
                      y="49"
                      width="18"
                      height="22"
                      rx="5"
                      fill="#E9ECEA"
                    />
                    {/* Indicador frontal naranja */}
                    <rect x="57" y="47" width="6" height="3.5" rx="1.5" fill="#F97316" />

                    {/* 4 rotores con helices sencillas */}
                    <g className="drone-rotor-cw">
                      <circle cx="38" cy="38" r="10" stroke="#38BDF8" strokeOpacity="0.32" strokeWidth="1" />
                      <line x1="30" y1="38" x2="46" y2="38" stroke="#E9ECEA" strokeWidth="2" strokeLinecap="round" />
                      <circle cx="38" cy="38" r="2.2" fill="#2EE59D" />
                    </g>

                    <g className="drone-rotor-ccw">
                      <circle cx="82" cy="38" r="10" stroke="#38BDF8" strokeOpacity="0.32" strokeWidth="1" />
                      <line x1="82" y1="30" x2="82" y2="46" stroke="#E9ECEA" strokeWidth="2" strokeLinecap="round" />
                      <circle cx="82" cy="38" r="2.2" fill="#2EE59D" />
                    </g>

                    <g className="drone-rotor-ccw">
                      <circle cx="38" cy="82" r="10" stroke="#38BDF8" strokeOpacity="0.32" strokeWidth="1" />
                      <line x1="38" y1="74" x2="38" y2="90" stroke="#E9ECEA" strokeWidth="2" strokeLinecap="round" />
                      <circle cx="38" cy="82" r="2.2" fill="#2EE59D" />
                    </g>

                    <g className="drone-rotor-cw">
                      <circle cx="82" cy="82" r="10" stroke="#38BDF8" strokeOpacity="0.32" strokeWidth="1" />
                      <line x1="74" y1="82" x2="90" y2="82" stroke="#E9ECEA" strokeWidth="2" strokeLinecap="round" />
                      <circle cx="82" cy="82" r="2.2" fill="#2EE59D" />
                    </g>
                  </g>
                </svg>

                <span className="contact-safe-status">Zona segura para hablar</span>
              </div>
            </div>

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
                    <label htmlFor="gt-organizacion">Organización o institución (opcional)</label>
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
    </section>
  );
}
