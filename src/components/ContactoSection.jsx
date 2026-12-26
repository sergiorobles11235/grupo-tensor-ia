import { useRef, useState } from 'react';
import { gsap, useGSAP } from '../lib/gsapSetup';
import { WEB3FORMS_ACCESS_KEY } from '../config';
import { OPCIONES_CONTACTO } from '../data/contenido';

const RING_RADIUS = 296;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function ContactoSection({ branchId, onBranchChange }) {
  const sectionRef = useRef(null);
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [organizacion, setOrganizacion] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [botcheck, setBotcheck] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(null);

  const activeOption =
    OPCIONES_CONTACTO.find((opt) => opt.id === branchId) || OPCIONES_CONTACTO[0];

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      // Círculo que se cierra y se contrae alrededor del formulario al llegar al cierre
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.contact-ring-progress',
          { strokeDashoffset: RING_CIRCUMFERENCE },
          {
            strokeDashoffset: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 92%',
              end: 'bottom bottom',
              scrub: 0.6,
            },
          }
        );

        gsap.fromTo(
          '.contact-ring-svg',
          { scale: 1.24, rotation: -30 },
          {
            scale: 1,
            rotation: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 92%',
              end: 'bottom bottom',
              scrub: 0.6,
            },
          }
        );
      });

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
        setError('No se pudo enviar el mensaje. Intenta de nuevo en unos segundos.');
        return;
      }

      setSubmitted({
        nombre: nombre.trim(),
        correo: correo.trim(),
        tipo: activeOption.titulo,
      });
      setMensaje('');
    } catch {
      setError('No hubo conexión con el servicio de envío. Revisa tu red e intenta de nuevo.');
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
                  return (
                    <label
                      key={opt.id}
                      className={`contact-option${checked ? ' is-selected' : ''}`}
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
                  );
                })}
              </div>
            </fieldset>
          </div>

          <div className="contact-right">
            <div className="contact-ring-stage">
              <svg
                className="contact-ring-svg"
                viewBox="0 0 640 640"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  className="contact-ring-guide"
                  cx="320"
                  cy="320"
                  r={RING_RADIUS}
                />
                <circle
                  className="contact-ring-progress"
                  cx="320"
                  cy="320"
                  r={RING_RADIUS}
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset="0"
                />
              </svg>

              <div className="contact-form-surface">
                {submitted ? (
                  <div className="contact-confirmation" role="status" aria-live="polite">
                    <h3>Mensaje enviado</h3>
                    <p>
                      Recibimos tu solicitud de {submitted.tipo.toLowerCase()}, {submitted.nombre}.
                      Responderemos a {submitted.correo}.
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
      </div>
    </section>
  );
}
