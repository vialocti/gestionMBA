const QUICK_ACCESS = [
  {
    id: 'acta-proyecto',
    tag: 'Gestión Académica',
    title: 'Acta Proyecto',
    description: 'Cargá el pedido del alumno y el sistema extrae los datos, los valida y genera el acta.',
    cta: 'Generar acta',
    active: true,
  },
  {
    id: 'estudiantes',
    tag: 'Personas',
    title: 'Estudiantes',
    description: 'Alta, baja y modificación de estudiantes de la maestría.',
    cta: 'Ver estudiantes',
    active: true,
  },
  {
    id: 'docentes',
    tag: 'Personas',
    title: 'Docentes',
    description: 'Gestión de docentes y carga de currículum vitae.',
    cta: 'Ver docentes',
    active: true,
  },
  {
    id: 'acta-comite',
    tag: 'Gestión Académica',
    title: 'Acta Comité',
    description: 'Generación automatizada del acta de comité evaluador. Próximamente disponible.',
    cta: 'Próximamente',
    active: false,
  },
];

const css = `
@keyframes dash-rise {
  from { opacity: 0; transform: translateY(10px); }
  to   { opacity: 1; transform: none; }
}
.dash-rise { animation: dash-rise 0.5s cubic-bezier(0.16,1,0.3,1) both; }
.dash-card.active:hover {
  border-color: var(--accent) !important;
  transform: translateY(-2px);
  box-shadow: 0 8px 32px -12px rgba(122,42,40,0.2), 0 1px 0 #fff inset !important;
}
.dash-cta:hover:not(:disabled) { background: var(--accent-deep) !important; }
`;

const Seal = () => (
  <svg viewBox="0 0 120 120" width="56" height="56" aria-hidden="true" style={{ flexShrink: 0 }}>
    <defs><path id="dashSeal" d="M 20,60 A 40,40 0 0 1 100,60" /></defs>
    <circle cx="60" cy="60" r="57" fill="none" stroke="var(--accent)" strokeWidth="1.25" />
    <circle cx="60" cy="60" r="49" fill="none" stroke="var(--accent)" strokeWidth="0.6" />
    <text fill="var(--accent)" style={{ font: '600 8.5px Arial', letterSpacing: '2.2px' }}>
      <textPath href="#dashSeal" startOffset="50%" textAnchor="middle">COMISIÓN ACADÉMICA</textPath>
    </text>
    <text x="60" y="74" textAnchor="middle" fill="var(--accent)" style={{ font: '700 34px Georgia' }}>CA</text>
    <circle cx="60" cy="92" r="1.6" fill="var(--accent)" />
    <circle cx="52" cy="91" r="1" fill="var(--accent)" opacity="0.6" />
    <circle cx="68" cy="91" r="1" fill="var(--accent)" opacity="0.6" />
  </svg>
);

const Arrow = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const HomePage = ({ onNavigate }) => (
  <div style={styles.page}>
    <style>{css}</style>

    {/* Cabecera */}
    <div className="dash-rise" style={{ ...styles.header, animationDelay: '0ms' }}>
      <Seal />
      <div>
        <p style={styles.kicker}>Maestría en Administración de Negocios</p>
        <h1 style={styles.title}>Sistema Integrado<br />de Gestión MBA</h1>
        <p style={styles.subtitle}>
          Automatización de procesos académicos y documentación de la Comisión Académica.
        </p>
      </div>
    </div>

    <div style={styles.rule} className="dash-rise" />

    {/* Acceso rápido */}
    <div className="dash-rise" style={{ ...styles.sectionHead, animationDelay: '80ms' }}>
      <p style={styles.sectionLabel}>Acceso rápido</p>
    </div>

    <div style={styles.grid}>
      {QUICK_ACCESS.map((mod, i) => (
        <div
          key={mod.id}
          className={`dash-card dash-rise ${mod.active ? 'active' : ''}`}
          style={{
            ...styles.card,
            ...(mod.active ? {} : styles.cardOff),
            animationDelay: `${120 + i * 60}ms`,
            transition: 'border-color 0.2s, transform 0.2s, box-shadow 0.2s',
          }}
        >
          <p style={styles.cardTag}>{mod.tag}</p>
          <h2 style={{ ...styles.cardTitle, ...(mod.active ? {} : { color: '#A89B86' }) }}>
            {mod.title}
          </h2>
          <p style={{ ...styles.cardDesc, ...(mod.active ? {} : { color: '#C4B9A8' }) }}>
            {mod.description}
          </p>

          {mod.active ? (
            <button
              className="dash-cta"
              onClick={() => onNavigate(mod.id)}
              style={styles.cta}
            >
              {mod.cta} <Arrow />
            </button>
          ) : (
            <div style={styles.comingSoon}>
              <span style={styles.comingDot} />
              En evaluación
            </div>
          )}
        </div>
      ))}
    </div>

    <p style={styles.footnote} className="dash-rise">
      Comisión Académica · Documentos generados automáticamente y sujetos a revisión
    </p>
  </div>
);

const styles = {
  page: {
    minHeight: '100%',
    fontFamily: "'Archivo', system-ui, sans-serif",
    background:
      'radial-gradient(120% 90% at 15% -10%, #FAF6EE 0%, transparent 55%),' +
      'radial-gradient(120% 90% at 100% 110%, #ECE4D5 0%, transparent 50%),' +
      '#F2EDE3',
    padding: '48px 40px',
    display: 'flex',
    flexDirection: 'column',
    gap: 28,
    boxSizing: 'border-box',
  },
  header: {
    display: 'flex',
    gap: 20,
    alignItems: 'flex-start',
    maxWidth: 680,
  },
  kicker: {
    margin: 0,
    fontSize: 10.5,
    letterSpacing: '1.8px',
    textTransform: 'uppercase',
    color: 'var(--accent)',
    fontWeight: 600,
  },
  title: {
    margin: '8px 0 0',
    fontFamily: "'Fraunces', Georgia, serif",
    fontSize: 34,
    lineHeight: 1.08,
    fontWeight: 600,
    color: 'var(--ink)',
    letterSpacing: '-0.5px',
  },
  subtitle: {
    margin: '10px 0 0',
    fontSize: 13.5,
    lineHeight: 1.55,
    color: 'var(--ink-soft)',
    maxWidth: 440,
  },
  rule: {
    height: 1,
    background: 'var(--line)',
    maxWidth: 680,
  },
  sectionHead: { maxWidth: 680 },
  sectionLabel: {
    margin: 0,
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: '1.2px',
    textTransform: 'uppercase',
    color: 'var(--ink-soft)',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
    gap: 14,
    maxWidth: 960,
  },
  card: {
    background: 'var(--paper-2)',
    border: '1px solid var(--line)',
    borderRadius: 4,
    padding: '22px 20px 18px',
    boxShadow: '0 1px 0 #fff inset, 0 12px 36px -20px rgba(40,30,18,0.3)',
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  cardOff: {
    background: '#F5F0E8',
    boxShadow: 'none',
  },
  cardTag: {
    margin: 0,
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: '1.2px',
    textTransform: 'uppercase',
    color: 'var(--ink-soft)',
  },
  cardTitle: {
    margin: 0,
    fontFamily: "'Fraunces', Georgia, serif",
    fontSize: 20,
    fontWeight: 600,
    color: 'var(--ink)',
    lineHeight: 1.15,
  },
  cardDesc: {
    margin: 0,
    fontSize: 13,
    lineHeight: 1.55,
    color: 'var(--ink-soft)',
    flexGrow: 1,
  },
  cta: {
    marginTop: 6,
    alignSelf: 'flex-start',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 7,
    border: 'none',
    background: 'var(--accent)',
    color: '#FBF8F1',
    fontFamily: "'Archivo', system-ui, sans-serif",
    fontSize: 13,
    fontWeight: 600,
    padding: '9px 14px',
    borderRadius: 3,
    cursor: 'pointer',
    transition: 'background 0.15s ease',
    boxShadow: '0 5px 14px -6px rgba(122,42,40,0.6)',
  },
  comingSoon: {
    marginTop: 6,
    alignSelf: 'flex-start',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 7,
    fontSize: 11.5,
    fontWeight: 600,
    color: '#A89B86',
    background: '#EDE6D8',
    padding: '7px 12px',
    borderRadius: 3,
  },
  comingDot: {
    width: 6, height: 6,
    borderRadius: '50%',
    background: '#C4A882',
    display: 'inline-block',
  },
  footnote: {
    margin: 0,
    fontSize: 11,
    color: '#A89B86',
    letterSpacing: '0.3px',
  },
};

export default HomePage;
