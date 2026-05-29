import { useState } from 'react';

const sidebarCss = `
.sb-item:hover:not([data-disabled="true"]) { background: #EDE6D8 !important; }
`;

const NAV_STRUCTURE = [
  {
    group: null,
    items: [{ id: 'dashboard', label: 'Inicio' }],
  },
  {
    group: 'Gestión Académica',
    items: [
      { id: 'acta-proyecto', label: 'Acta Proyecto' },
      { id: 'acta-comite', label: 'Acta Comité', disabled: true },
    ],
  },
  {
    group: 'Personas',
    items: [
      { id: 'estudiantes', label: 'Estudiantes' },
      { id: 'docentes', label: 'Docentes' },
    ],
  },
  {
    group: 'Sistema',
    items: [{ id: 'configuracion', label: 'Configuración' }],
  },
];

const IconDashboard = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M2 6.5L8 2l6 4.5V14a.5.5 0 01-.5.5h-3.75v-3.25h-3.5V14.5H2.5A.5.5 0 012 14V6.5z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round"/>
  </svg>
);

const IconActaProyecto = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <rect x="3" y="1.5" width="10" height="13" rx="1" stroke="currentColor" strokeWidth="1.25"/>
    <line x1="5.5" y1="5.5" x2="10.5" y2="5.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
    <line x1="5.5" y1="8" x2="10.5" y2="8" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
    <line x1="5.5" y1="10.5" x2="8.5" y2="10.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
  </svg>
);

const IconActaComite = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <circle cx="5" cy="5" r="2" stroke="currentColor" strokeWidth="1.25"/>
    <circle cx="11" cy="5" r="2" stroke="currentColor" strokeWidth="1.25"/>
    <path d="M1 13.5c0-2.21 1.79-4 4-4s4 1.79 4 4" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
    <path d="M10 11c.6-.32 1.28-.5 2-.5 2.21 0 4 1.79 4 4" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
  </svg>
);

const IconEstudiantes = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <circle cx="8" cy="6" r="2.5" stroke="currentColor" strokeWidth="1.25"/>
    <path d="M3 14c0-2.76 2.24-5 5-5s5 2.24 5 5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
    <path d="M5 3.5L8 2l3 1.5-3 1.5-3-1.5z" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round"/>
  </svg>
);

const IconDocentes = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <rect x="1.5" y="4" width="9" height="7" rx="0.75" stroke="currentColor" strokeWidth="1.25"/>
    <line x1="3.5" y1="6.5" x2="8.5" y2="6.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round"/>
    <line x1="3.5" y1="8.5" x2="6.5" y2="8.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round"/>
    <circle cx="13" cy="5" r="2" stroke="currentColor" strokeWidth="1.25"/>
    <path d="M10.5 11.5c0-1.38 1.12-2.5 2.5-2.5s2.5 1.12 2.5 2.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
  </svg>
);

const IconConfiguracion = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.25"/>
    <path d="M8 1.5v1.25M8 13.25V14.5M1.5 8h1.25M13.25 8H14.5M3.4 3.4l.88.88M11.72 11.72l.88.88M3.4 12.6l.88-.88M11.72 4.28l.88-.88" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
  </svg>
);

const ICONS = {
  dashboard: IconDashboard,
  'acta-proyecto': IconActaProyecto,
  'acta-comite': IconActaComite,
  estudiantes: IconEstudiantes,
  docentes: IconDocentes,
  configuracion: IconConfiguracion,
};

const SealSVG = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <circle cx="16" cy="16" r="15" stroke="#7A2A28" strokeWidth="1.5"/>
    <circle cx="16" cy="16" r="11" stroke="#7A2A28" strokeWidth="0.75" strokeDasharray="2 2"/>
    <text x="16" y="20" textAnchor="middle" fontFamily="'Fraunces', Georgia, serif" fontSize="10" fontWeight="600" fill="#7A2A28">CA</text>
  </svg>
);

const s = {
  sidebar: {
    width: 240,
    minWidth: 240,
    flexShrink: 0,
    height: '100vh',
    position: 'sticky',
    top: 0,
    background: '#FBF8F1',
    borderRight: '1px solid #DCD3C3',
    display: 'flex',
    flexDirection: 'column',
    overflowY: 'auto',
    fontFamily: "'Archivo', system-ui, sans-serif",
  },
  header: {
    padding: '20px 16px 16px',
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  headerText: {
    display: 'flex',
    flexDirection: 'column',
    gap: 1,
  },
  headerTitle: {
    fontSize: 13,
    fontWeight: 700,
    color: '#211C16',
    fontFamily: "'Fraunces', Georgia, serif",
    lineHeight: 1.2,
  },
  headerSub: {
    fontSize: 10.5,
    color: '#6B6256',
    fontWeight: 500,
    letterSpacing: '0.01em',
  },
  divider: {
    height: 1,
    background: '#DCD3C3',
    margin: '0 12px',
    flexShrink: 0,
  },
  nav: {
    flex: 1,
    overflowY: 'auto',
    padding: '8px 8px',
  },
  groupSection: {
    marginTop: 12,
  },
  groupLabel: {
    fontSize: 9.5,
    fontWeight: 700,
    color: '#A89B86',
    letterSpacing: '0.09em',
    textTransform: 'uppercase',
    padding: '0 8px',
    marginBottom: 3,
  },
  item: (active, disabled) => ({
    display: 'flex',
    alignItems: 'center',
    gap: 9,
    width: '100%',
    padding: '7px 10px',
    border: 'none',
    borderRadius: 4,
    cursor: disabled ? 'default' : 'pointer',
    textAlign: 'left',
    fontSize: 13,
    fontWeight: active ? 600 : 500,
    fontFamily: "'Archivo', system-ui, sans-serif",
    background: active ? 'rgba(122,42,40,0.08)' : 'transparent',
    color: active ? '#7A2A28' : disabled ? '#6B6256' : '#211C16',
    opacity: disabled ? 0.45 : 1,
    transition: 'background 0.12s ease, color 0.12s ease',
    boxShadow: active ? 'inset 2px 0 0 #7A2A28' : 'none',
    position: 'relative',
  }),
  badge: {
    marginLeft: 'auto',
    fontSize: 9,
    fontWeight: 700,
    background: '#DCD3C3',
    color: '#6B6256',
    padding: '1px 5px',
    borderRadius: 3,
    letterSpacing: '0.03em',
    textTransform: 'uppercase',
  },
  footer: {
    padding: '12px 16px',
    borderTop: '1px solid #DCD3C3',
    fontSize: 10.5,
    color: '#A89B86',
    fontWeight: 500,
    letterSpacing: '0.02em',
  },
};

function Sidebar({ page, onNavigate }) {
  return (
    <aside style={s.sidebar}>
      <style>{sidebarCss}</style>

      <div style={s.header}>
        <SealSVG />
        <div style={s.headerText}>
          <span style={s.headerTitle}>Sistema MBA</span>
          <span style={s.headerSub}>Comisión Académica</span>
        </div>
      </div>

      <div style={s.divider} />

      <nav style={s.nav}>
        {NAV_STRUCTURE.map((section, si) => (
          <div key={si} style={section.group ? s.groupSection : { marginTop: 4 }}>
            {section.group && (
              <div style={s.groupLabel}>{section.group}</div>
            )}
            {section.items.map((item) => {
              const Icon = ICONS[item.id];
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  className="sb-item"
                  data-disabled={item.disabled ? 'true' : 'false'}
                  style={s.item(active, item.disabled)}
                  onClick={() => !item.disabled && onNavigate(item.id)}
                  tabIndex={item.disabled ? -1 : 0}
                >
                  {Icon && <Icon />}
                  <span>{item.label}</span>
                  {item.disabled && <span style={s.badge}>próx.</span>}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div style={s.footer}>v0.1.0 · FCE UNCUYO</div>
    </aside>
  );
}

export default Sidebar;
