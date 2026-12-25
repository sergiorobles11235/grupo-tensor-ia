import { useState } from 'react';
import { WEB3FORMS_ACCESS_KEY } from '../config';
import { CONTACT_BRANCHES } from '../data/contenido';

export function ContactoSection({ branchId: controlledBranch, onBranchChange }) {
  const [localBranch, setLocalBranch] = useState('consultoria');
  const branchId = controlledBranch ?? localBranch;
  const setBranchId = onBranchChange ?? setLocalBranch;
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [organizacion, setOrganizacion] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [botcheck, setBotcheck] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(null);

  const activeBranch = CONTACT_BRANCHES.find((b) => b.id === branchId) || CONTACT_BRANCHES[0];
  const activeBranchIdx = Math.max(0, CONTACT_BRANCHES.findIndex((b) => b.id === branchId));

  const handleSubmit = async (e) => {
    e.preventDefault();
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
          subject: `Nueva solicitud (${activeBranch.titulo}) — ${nombre.trim()}`,
          from_name: 'Grupo Tensor IA · Sitio Web',
          replyto: correo.trim(),
          rama: activeBranch.titulo,
          nombre: nombre.trim(),
          correo: correo.trim(),
          organizacion: organizacion.trim() || 'No especificada',
          mensaje: mensaje.trim(),
          botcheck: false,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setError('No se pudo enviar la solicitud. Intenta de nuevo en unos segundos.');
        return;
      }

      setSubmitted({
        nombre: nombre.trim(),
        correo: correo.trim(),
        rama: activeBranch.titulo,
      });
      setMensaje('');
    } catch {
      setError('No hay conexión con el servicio de envío. Revisa tu red e intenta de nuevo.');
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="section section-alt" id="contacto" aria-labelledby="contacto-title">
      <div className="container">
        <div className="section-head" data-reveal>
          <div>
            <h2 id="contacto-title">Contacto</h2>
            <p className="section-desc">
              Cuéntanos qué problema técnico buscas resolver y te respondemos con una propuesta de
              primer paso.
            </p>
          </div>
        </div>

        <div className="contact-split" data-reveal>
          <div
            className="branch-list"
            role="group"
            aria-label="Rama de interés"
            style={{ '--branch-idx': activeBranchIdx }}
          >
            <span className="branch-fiel" aria-hidden="true" />
            {CONTACT_BRANCHES.map((opt, i) => (
              <button
                key={opt.id}
                type="button"
                className={`branch-btn${branchId === opt.id ? ' is-active' : ''}`}
                style={{ '--i': i }}
                aria-pressed={branchId === opt.id}
                onClick={() => setBranchId(opt.id)}
              >
                <span className="branch-btn-in">
                  <strong>{opt.titulo}</strong>
                  <span>{opt.desc}</span>
                </span>
              </button>
            ))}
          </div>

          <div className="form-panel">
            {submitted ? (
              <div className="form-success" role="status" aria-live="polite">
                <div className="success-indicator">
                  <span className="status-dot" aria-hidden="true" />
                  <span>Consulta enviada</span>
                </div>
                <h3>Gracias, {submitted.nombre}</h3>
                <p>
                  Recibimos tu mensaje para <strong>{submitted.rama}</strong>. Responderemos a{' '}
                  <strong>{submitted.correo}</strong> con los siguientes pasos.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setSubmitted(null)}
                >
                  Enviar otra consulta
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

                <p className="form-note">
                  <span className="status-dot" aria-hidden="true" />
                  <span>{activeBranch.aviso}</span>
                </p>

                <div className="field">
                  <label htmlFor="gt-nombre">Nombre completo</label>
                  <input
                    id="gt-nombre"
                    type="text"
                    placeholder="Nombre y apellido"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="gt-correo">Correo electrónico</label>
                  <input
                    id="gt-correo"
                    type="email"
                    placeholder="nombre@organizacion.com"
                    value={correo}
                    onChange={(e) => setCorreo(e.target.value)}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="gt-org">Organización o proyecto (opcional)</label>
                  <input
                    id="gt-org"
                    type="text"
                    placeholder="Empresa, institución o laboratorio"
                    value={organizacion}
                    onChange={(e) => setOrganizacion(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="gt-mensaje">Objetivo o reto técnico</label>
                  <textarea
                    id="gt-mensaje"
                    rows={4}
                    placeholder={activeBranch.placeholder}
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

                <button type="submit" className="btn btn-primary" disabled={sending}>
                  {sending ? 'Enviando consulta…' : 'Enviar consulta'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
