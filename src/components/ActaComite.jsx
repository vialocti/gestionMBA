const css = `
.comite-card {
  --paper:    #F2EDE3;
  --paper-2:  #FBF8F1;
  --ink:      #211C16;
  --ink-soft: #6B6256;
  --line:     #DCD3C3;
  --accent:   #7A2A28;
}
@keyframes comite-rise {
  from { opacity: 0; transform: translateY(10px); }
  to   { opacity: 1; transform: none; }
}
.comite-rise { animation: comite-rise 0.55s cubic-bezier(0.16,1,0.3,1) both; }
`;

const ActaComite = () => (
  <div style={styles.page}>
    <style>{css}</style>
    <div style={styles.card} className="comite-card comite-rise">
      <div style={styles.iconWrap}>
        <ClockIcon />
      </div>
      <span style={styles.badge}>En evaluación</span>
      <h2 style={styles.title}>Acta Comité</h2>
      <p style={styles.desc}>
        Este módulo se encuentra en etapa de evaluación y diseño.<br />
        Estará disponible próximamente en el sistema.
      </p>
    </div>
  </div>
);

const ClockIcon = () => (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9" stroke="#C4A882" strokeWidth="1.4"/>
    <path d="M12 7v5l3 3" stroke="#C4A882" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const styles = {
  page: {
    minHeight: '100%',
    fontFamily: "'Archivo', system-ui, sans-serif",
    background:
      'radial-gradient(120% 90% at 15% -10%, #FAF6EE 0%, transparent 55%),' +
      'radial-gradient(120% 90% at 100% 110%, #ECE4D5 0%, transparent 50%),' +
      '#F2EDE3',
    padding: '48px 20px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    boxSizing: 'border-box',
  },
  card: {
    width: '100%',
    maxWidth: 400,
    background: 'var(--paper-2)',
    border: '1px solid var(--line)',
    borderRadius: 4,
    padding: '40px 32px 36px',
    boxShadow: '0 1px 0 #fff inset, 0 18px 50px -28px rgba(40,30,18,0.3)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 14,
    textAlign: 'center',
  },
  iconWrap: {
    marginBottom: 4,
  },
  badge: {
    fontSize: 10.5,
    fontWeight: 700,
    letterSpacing: '1.2px',
    textTransform: 'uppercase',
    color: '#A89B86',
    background: '#EDE6D8',
    padding: '5px 12px',
    borderRadius: 2,
  },
  title: {
    margin: 0,
    fontFamily: "'Fraunces', Georgia, serif",
    fontSize: 28,
    fontWeight: 600,
    color: '#211C16',
    letterSpacing: '-0.3px',
    lineHeight: 1.1,
  },
  desc: {
    margin: 0,
    fontSize: 13.5,
    lineHeight: 1.6,
    color: '#6B6256',
  },
};

export default ActaComite;
