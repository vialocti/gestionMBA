import { useState, useCallback } from 'react';

const pageCss = `
.cfg-btn-primary:hover { background: #5C1F1D !important; }
.cfg-btn-ghost:hover { background: #EDE6D8 !important; }
.cfg-toggle-track:focus-within { box-shadow: 0 0 0 2px rgba(122,42,40,0.25); }
@keyframes cfg-fade-in { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
`;

const s = {
  page: { padding: '32px 32px 64px', fontFamily: "'Archivo', system-ui, sans-serif", maxWidth: 680 },
  title: { fontSize: 22, fontWeight: 600, color: '#211C16', fontFamily: "'Fraunces', Georgia, serif", margin: '0 0 24px' },
  card: { background: '#FBF8F1', border: '1px solid #DCD3C3', borderRadius: 8, padding: '24px', marginBottom: 16 },
  cardTitle: { fontSize: 14, fontWeight: 700, color: '#211C16', fontFamily: "'Fraunces', Georgia, serif", marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 },
  label: { display: 'block', fontSize: 11.5, fontWeight: 600, color: '#6B6256', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: 5 },
  input: { width: '100%', padding: '9px 12px', border: '1px solid #DCD3C3', borderRadius: 4, background: '#F2EDE3', color: '#211C16', fontSize: 13, fontFamily: "'Archivo', system-ui, sans-serif", outline: 'none', boxSizing: 'border-box' },
  fieldGroup: { marginBottom: 16 },
  row: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 16 },
  rowLabel: { display: 'flex', flexDirection: 'column', gap: 2 },
  rowLabelMain: { fontSize: 13, fontWeight: 600, color: '#211C16' },
  rowLabelSub: { fontSize: 11.5, color: '#6B6256' },
  infoBox: { background: '#F2EDE3', border: '1px solid #DCD3C3', borderRadius: 4, padding: '10px 14px', fontSize: 12, color: '#6B6256', lineHeight: 1.55, marginBottom: 16 },
  footer: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  btnPrimary: { display: 'inline-flex', alignItems: 'center', gap: 6, background: '#7A2A28', color: '#FBF8F1', border: 'none', padding: '8px 18px', borderRadius: 4, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: "'Archivo', system-ui, sans-serif", transition: 'background 0.12s' },
  toast: { display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#3F6B4C', fontWeight: 600, background: '#ECF1EA', border: '1px solid #c4dcc9', borderRadius: 4, padding: '5px 12px', animation: 'cfg-fade-in 0.2s ease' },
  divider: { height: 1, background: '#DCD3C3', margin: '16px 0' },
  aboutGrid: { display: 'grid', gridTemplateColumns: '120px 1fr', gap: '8px 16px', fontSize: 13 },
  aboutKey: { color: '#6B6256', fontWeight: 500 },
  aboutVal: { color: '#211C16', fontWeight: 500 },
  noteText: { fontSize: 11.5, color: '#A89B86', marginTop: 4 },
};

function Toggle({ value, onChange }) {
  return (
    <button
      className="cfg-toggle-track"
      role="switch"
      aria-checked={value}
      onClick={() => onChange(!value)}
      style={{
        width: 40, height: 22, borderRadius: 11, border: 'none', cursor: 'pointer',
        background: value ? '#7A2A28' : '#DCD3C3',
        position: 'relative', transition: 'background 0.2s', flexShrink: 0,
        outline: 'none', padding: 0,
      }}
    >
      <span style={{
        position: 'absolute', top: 3, left: value ? 21 : 3,
        width: 16, height: 16, borderRadius: '50%', background: '#fff',
        transition: 'left 0.18s', boxShadow: '0 1px 3px rgba(0,0,0,0.18)',
      }} />
    </button>
  );
}

function SaveRow({ onSave, saved }) {
  return (
    <div style={s.footer}>
      <button className="cfg-btn-primary" style={s.btnPrimary} onClick={onSave}>Guardar</button>
      {saved && (
        <span style={s.toast}>
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><circle cx="6.5" cy="6.5" r="5.5" stroke="#3F6B4C" strokeWidth="1.2"/><path d="M4 6.5l2 2 3-3" stroke="#3F6B4C" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
          Guardado
        </span>
      )}
    </div>
  );
}

function ConfiguracionPage() {
  const [webhookUrl, setWebhookUrl] = useState('http://localhost:5678/webhook-test/inicio-generacion-acta');
  const [testMode, setTestMode] = useState(true);
  const [savedWebhook, setSavedWebhook] = useState(false);

  const [institucion, setInstitucion] = useState('FCE · UNCUYO');
  const [programa, setPrograma] = useState('Maestría en Administración de Negocios');
  const [savedInstitucion, setSavedInstitucion] = useState(false);

  const saveWebhook = useCallback(() => {
    setSavedWebhook(true);
    setTimeout(() => setSavedWebhook(false), 2500);
  }, []);

  const saveInstitucion = useCallback(() => {
    setSavedInstitucion(true);
    setTimeout(() => setSavedInstitucion(false), 2500);
  }, []);

  const activeUrl = testMode
    ? webhookUrl.replace('/webhook/', '/webhook-test/')
    : webhookUrl.replace('/webhook-test/', '/webhook/');

  return (
    <div style={s.page}>
      <style>{pageCss}</style>
      <h1 style={s.title}>Configuración</h1>
      <div style={s.noteText}>Los cambios se guardan en memoria · se pierden al recargar la página</div>
      <div style={{ marginBottom: 24 }} />

      <div style={s.card}>
        <div style={s.cardTitle}>
          <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><path d="M2 3.5h11M2 7.5h11M2 11.5h6" stroke="#7A2A28" strokeWidth="1.3" strokeLinecap="round"/></svg>
          Webhooks
        </div>

        <div style={s.fieldGroup}>
          <label style={s.label}>URL del webhook de generación de actas</label>
          <input
            style={s.input}
            value={webhookUrl}
            onChange={(e) => setWebhookUrl(e.target.value)}
            placeholder="http://localhost:5678/webhook-test/..."
          />
        </div>

        <div style={s.row}>
          <div style={s.rowLabel}>
            <span style={s.rowLabelMain}>Modo de prueba</span>
            <span style={s.rowLabelSub}>Activo: usa <code style={{ fontFamily: 'monospace', fontSize: 11 }}>/webhook-test/</code></span>
          </div>
          <Toggle value={testMode} onChange={setTestMode} />
        </div>

        <div style={s.infoBox}>
          <strong>URL activa:</strong>{' '}
          <span style={{ fontFamily: 'monospace', fontSize: 11.5, wordBreak: 'break-all' }}>{activeUrl}</span>
          <div style={{ marginTop: 6 }}>
            En <strong>modo prueba</strong> el webhook debe estar escuchando en n8n (botón "Test workflow").
            En <strong>modo producción</strong> el workflow debe estar activo y publicado.
          </div>
        </div>

        <SaveRow onSave={saveWebhook} saved={savedWebhook} />
      </div>

      <div style={s.card}>
        <div style={s.cardTitle}>
          <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><rect x="1.5" y="2" width="12" height="11" rx="1.5" stroke="#7A2A28" strokeWidth="1.3"/><line x1="1.5" y1="5.5" x2="13.5" y2="5.5" stroke="#7A2A28" strokeWidth="1.3"/></svg>
          Institución
        </div>

        <div style={s.fieldGroup}>
          <label style={s.label}>Nombre de la institución</label>
          <input
            style={s.input}
            value={institucion}
            onChange={(e) => setInstitucion(e.target.value)}
            placeholder="FCE · UNCUYO"
          />
        </div>

        <div style={s.fieldGroup}>
          <label style={s.label}>Nombre del programa</label>
          <input
            style={s.input}
            value={programa}
            onChange={(e) => setPrograma(e.target.value)}
            placeholder="Maestría en Administración de Negocios"
          />
        </div>

        <SaveRow onSave={saveInstitucion} saved={savedInstitucion} />
      </div>

      <div style={s.card}>
        <div style={s.cardTitle}>
          <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><circle cx="7.5" cy="7.5" r="6" stroke="#7A2A28" strokeWidth="1.3"/><line x1="7.5" y1="6" x2="7.5" y2="11" stroke="#7A2A28" strokeWidth="1.3" strokeLinecap="round"/><circle cx="7.5" cy="4" r="0.75" fill="#7A2A28"/></svg>
          Acerca del sistema
        </div>

        <div style={s.divider} />

        <div style={s.aboutGrid}>
          <span style={s.aboutKey}>Versión</span>
          <span style={s.aboutVal}>v0.1.0</span>
          <span style={s.aboutKey}>Aplicación</span>
          <span style={s.aboutVal}>Generador de Actas MBA — Comisión Académica FCE UNCUYO</span>
          <span style={s.aboutKey}>Descripción</span>
          <span style={s.aboutVal}>Sistema para la generación automatizada de actas de trabajo final de la Maestría en Administración de Negocios.</span>
          <span style={s.aboutKey}>Stack</span>
          <span style={s.aboutVal}>React · Vite · n8n</span>
          <span style={s.aboutKey}>Institución</span>
          <span style={s.aboutVal}>Facultad de Ciencias Económicas · UNCUYO</span>
        </div>
      </div>
    </div>
  );
}

export default ConfiguracionPage;
