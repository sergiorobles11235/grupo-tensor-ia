const PROOF_ITEMS = [
  {
    titulo: 'Dos ramas integradas',
    desc: 'Laboratorio I+D y consultoría en producción.',
  },
  {
    titulo: 'Demostraciones verificables',
    desc: 'Sistemas reales en visión 3D y agentes.',
  },
  {
    titulo: 'Trato técnico directo',
    desc: 'Los 3 cofundadores diseñan y construyen.',
  },
];

export function ProofStrip() {
  return (
    <section className="proof-strip" aria-label="Principios clave de Grupo Tensor IA">
      <div className="container proof-grid">
        {PROOF_ITEMS.map((item) => (
          <div key={item.titulo} className="proof-item">
            <span className="status-dot" aria-hidden="true" />
            <div>
              <strong>{item.titulo}</strong>
              <p>{item.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
