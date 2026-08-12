import { useState, useRef, useEffect } from 'react';
import mammoth from 'mammoth';
import { actasService } from '../services/actas';

/* ── Datos de referencia ────────────────────────────────────────────────── */

const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

const GENEROS = [
  { value: 'm', label: 'Masculino' },
  { value: 'f', label: 'Femenino' },
  { value: 'x', label: 'Otro / no binario' },
];

// Precargado con los mismos datos de acta-service/test_comite.js para facilitar pruebas manuales.
const INITIAL_FORM = {
  fecha: { dia: 15, mes: 'abril', anio: 2026 },
  alumno: { nombre_completo: 'Pereira Garcia, Víctor Alfredo', dni: '23456785', genero: 'm' },
  tema: 'Impacto de las sales en el organismo humano',
  director: { nombre_completo: 'Dr. Juan Carlos López', dni: '3476523', titulo: 'Mgter' },
  titulares: [
    { nombre_completo: 'Ana Pérez',   dni: '20111222', titulo: 'Dr',    trabajo: 'Facultad de Ciencias Económicas UNCUYO' },
    { nombre_completo: 'Carlos Ruiz', dni: '21333444', titulo: 'Mgter', trabajo: 'Banco Nación' },
    { nombre_completo: 'Marta Gómez', dni: '22555666', titulo: 'Lic',   trabajo: 'Consultora XYZ' },
  ],
  suplentes: [
    { nombre_completo: 'Luis Fernández', dni: '23777888', titulo: 'Mgter', trabajo: 'Universidad Nacional de Cuyo' },
    { nombre_completo: 'Sofía Torres',   dni: '24999000', titulo: 'Dr',    trabajo: 'Estudio Contable Torres' },
  ],
  resolucion: { numero: '123', anio: 2026 },
};

/* ── Helpers ───────────────────────────────────────────────────────────── */

const getFilenameFromHeaders = (res, fallback) => {
  const cd = res.headers.get('content-disposition') || '';
  const m = cd.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/i);
  return m ? m[1].replace(/['"]/g, '') : fallback;
};

function buildPayload(form) {
  const persona = (p) => ({
    nombre_completo: p.nombre_completo.trim(),
    dni: p.dni.trim(),
    titulo: p.titulo.trim() || undefined,
    trabajo: p.trabajo.trim() || undefined,
  });

  return {
    fecha: {
      dia: Number(form.fecha.dia),
      mes: form.fecha.mes,
      anio: Number(form.fecha.anio),
    },
    alumno: {
      nombre_completo: form.alumno.nombre_completo.trim(),
      dni: form.alumno.dni.trim(),
      genero: form.alumno.genero,
    },
    tema: form.tema.trim(),
    director: {
      nombre_completo: form.director.nombre_completo.trim(),
      dni: form.director.dni.trim(),
      titulo: form.director.titulo.trim() || undefined,
    },
    titulares: form.titulares.map(persona),
    suplentes: form.suplentes.map(persona),
    resolucion: {
      numero: form.resolucion.numero.trim(),
      anio: Number(form.resolucion.anio),
    },
  };
}

/* ── Subcomponentes de formulario ─────────────────────────────────────── */

const Field = ({ label, span, children }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, ...(span ? { gridColumn: `span ${span}` } : {}) }}>
    <label style={fs.label}>{label}</label>
    {children}
  </div>
);

const FInput = ({ value, onChange, type = 'text', placeholder, required, ...rest }) => (
  <input
    type={type}
    value={value}
    onChange={(e) => onChange(e.target.value)}
    placeholder={placeholder}
    required={required}
    style={fs.input}
    {...rest}
  />
);

const FSelect = ({ value, onChange, options }) => (
  <select value={value} onChange={(e) => onChange(e.target.value)} style={fs.input}>
    {options.map((o) => (
      <option key={o.value} value={o.value}>{o.label}</option>
    ))}
  </select>
);

const PersonaCard = ({ label, value, onChange }) => (
  <div style={fs.personaCard}>
    <p style={fs.personaLabel}>{label}</p>
    <div style={{ ...fs.grid, gridTemplateColumns: '0.8fr 1.6fr 1fr' }}>
      <Field label="Título">
        <FInput value={value.titulo} onChange={(v) => onChange({ ...value, titulo: v })} placeholder="Mgter" />
      </Field>
      <Field label="Nombre completo">
        <FInput value={value.nombre_completo} onChange={(v) => onChange({ ...value, nombre_completo: v })} placeholder="Apellido, Nombre" required />
      </Field>
      <Field label="DNI">
        <FInput value={value.dni} onChange={(v) => onChange({ ...value, dni: v })} placeholder="23456785" required />
      </Field>
      <Field label="Lugar de trabajo" span={3}>
        <FInput value={value.trabajo} onChange={(v) => onChange({ ...value, trabajo: v })} placeholder="Opcional" />
      </Field>
    </div>
  </div>
);

/* ── Panel de resultado ───────────────────────────────────────────────── */

const ResultPanel = ({ status, resultBlob, errorInfo, onRetry }) => {
  if (status === 'idle') {
    return (
      <div style={fs.placeholder}>
        <p style={fs.phText}>El acta generada aparecerá aquí</p>
        <p style={fs.phHint}>Completá el formulario y enviá los datos</p>
      </div>
    );
  }

  if (status === 'uploading') {
    return (
      <div style={fs.placeholder}>
        <span className="comite-spin" style={fs.bigSpinner} />
        <p style={{ ...fs.phText, marginTop: 20 }}>Generando acta…</p>
      </div>
    );
  }

  if (status === 'success' && resultBlob) {
    if (resultBlob.html) {
      const srcDoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
        body { font-family: 'Georgia', serif; padding: 32px 40px; line-height: 1.7;
               color: #211C16; font-size: 13.5px; max-width: 720px; margin: 0 auto; }
        p { margin: 0 0 10px; }
        table { width: 100%; border-collapse: collapse; margin: 12px 0; }
        td, th { border: 1px solid #DCD3C3; padding: 6px 10px; font-size: 13px; }
        strong, b { font-weight: 700; }
      </style></head><body>${resultBlob.html}</body></html>`;
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' }}>
          <div style={fs.blobBar}>
            <span style={{ ...fs.badge, ...fs.badgeOk }}>Acta generada</span>
            <a href={resultBlob.url} download={resultBlob.filename} style={fs.downloadLink}>↓ Descargar DOCX</a>
          </div>
          <iframe srcDoc={srcDoc} style={{ flex: 1, border: 'none', display: 'block' }} title="Acta de comité generada" sandbox="allow-same-origin" />
        </div>
      );
    }
    return (
      <div style={{ ...fs.placeholder, background: 'var(--success-bg)' }}>
        <span style={{ ...fs.badge, ...fs.badgeOk, marginBottom: 16 }}>Acta generada</span>
        <p style={{ ...fs.phText, fontWeight: 600 }}>{resultBlob.filename}</p>
        <p style={fs.phHint}>Vista previa no disponible. Descargá el archivo para abrirlo en Word.</p>
        <a href={resultBlob.url} download={resultBlob.filename} style={{ ...fs.downloadLink, marginTop: 12 }}>↓ Descargar DOCX</a>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div style={{ ...fs.placeholder, background: 'var(--error-bg)', alignItems: 'stretch', textAlign: 'left' }}>
        <span style={{ ...fs.badge, ...fs.badgeErr, alignSelf: 'flex-start' }}>
          {errorInfo?.type === 'validation' ? 'Faltan datos o son inválidos' : 'No se pudo generar el acta'}
        </span>
        {errorInfo?.detalles?.length > 0 ? (
          <ul style={fs.errList}>
            {errorInfo.detalles.map((e, i) => (
              <li key={i} style={fs.errItem}>
                <span style={fs.errDot} aria-hidden="true" />
                {e}
              </li>
            ))}
          </ul>
        ) : (
          <p style={{ ...fs.phText, marginTop: 12 }}>{errorInfo?.message}</p>
        )}
        <button onClick={onRetry} style={{ ...fs.ghostBtn, alignSelf: 'flex-start', marginTop: 8 }}>Volver a intentar</button>
      </div>
    );
  }

  return null;
};

/* ── Componente principal ─────────────────────────────────────────────── */

const ActaComite = () => {
  const [form, setForm] = useState(INITIAL_FORM);
  const [status, setStatus] = useState('idle');
  const [resultBlob, setResultBlob] = useState(null);
  const [errorInfo, setErrorInfo] = useState(null);
  const resultBlobUrlRef = useRef(null);

  useEffect(() => () => {
    if (resultBlobUrlRef.current) URL.revokeObjectURL(resultBlobUrlRef.current);
  }, []);

  const setTitular = (i, persona) => setForm((f) => {
    const titulares = [...f.titulares];
    titulares[i] = persona;
    return { ...f, titulares };
  });

  const setSuplente = (i, persona) => setForm((f) => {
    const suplentes = [...f.suplentes];
    suplentes[i] = persona;
    return { ...f, suplentes };
  });

  const send = async (e) => {
    e.preventDefault();
    setStatus('uploading');
    setErrorInfo(null);
    if (resultBlobUrlRef.current) { URL.revokeObjectURL(resultBlobUrlRef.current); resultBlobUrlRef.current = null; }
    setResultBlob(null);

    try {
      const res = await actasService.generateComite(buildPayload(form));
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      resultBlobUrlRef.current = url;
      const filename = getFilenameFromHeaders(res, 'Acta_Comite.docx');
      let html = null;
      try {
        const arrayBuffer = await blob.arrayBuffer();
        const converted = await mammoth.convertToHtml({ arrayBuffer });
        html = converted.value;
      } catch { /* si falla la conversión, igual mostramos el botón de descarga */ }
      setResultBlob({ url, filename, html });
      setStatus('success');
    } catch (err) {
      if (err.status === 422) {
        setErrorInfo({ type: 'validation', detalles: err.detalles || [err.message] });
      } else if (err.status) {
        const detalles = Array.isArray(err.detalles)
          ? err.detalles.map((d) => (typeof d === 'string' ? d : d.explanation || d.tag).toString())
          : null;
        setErrorInfo({ type: 'server', message: err.message, detalles });
      } else {
        setErrorInfo({ type: 'network', message: 'No se pudo conectar con el servicio de generación de actas.' });
      }
      setStatus('error');
    }
  };

  const uploading = status === 'uploading';

  return (
    <div style={fs.page} className="acta-card">
      <style>{css}</style>

      <form style={fs.topCard} onSubmit={send}>
        <div style={fs.header}>
          <p style={fs.kicker}>Comisión Académica · Maestría en Administración de Negocios</p>
          <h1 style={fs.title}>Acta de Comité</h1>
          <p style={fs.subtitle}>Completá los datos de la defensa para generar el acta.</p>
        </div>

        <div style={fs.rule} />

        <p style={fs.sectionTitle}>Fecha del acto</p>
        <div style={{ ...fs.grid, gridTemplateColumns: '1fr 1.5fr 1fr' }}>
          <Field label="Día">
            <FInput type="number" min={1} max={31} value={form.fecha.dia}
              onChange={(v) => setForm((f) => ({ ...f, fecha: { ...f.fecha, dia: v } }))} required />
          </Field>
          <Field label="Mes">
            <FSelect value={form.fecha.mes} options={MESES.map((m) => ({ value: m, label: m[0].toUpperCase() + m.slice(1) }))}
              onChange={(v) => setForm((f) => ({ ...f, fecha: { ...f.fecha, mes: v } }))} />
          </Field>
          <Field label="Año">
            <FInput type="number" min={2024} max={2035} value={form.fecha.anio}
              onChange={(v) => setForm((f) => ({ ...f, fecha: { ...f.fecha, anio: v } }))} required />
          </Field>
        </div>

        <p style={fs.sectionTitle}>Alumno</p>
        <div style={{ ...fs.grid, gridTemplateColumns: '2fr 1fr 1fr' }}>
          <Field label="Nombre completo">
            <FInput value={form.alumno.nombre_completo} placeholder="Apellido, Nombre"
              onChange={(v) => setForm((f) => ({ ...f, alumno: { ...f.alumno, nombre_completo: v } }))} required />
          </Field>
          <Field label="DNI">
            <FInput value={form.alumno.dni} placeholder="23456785"
              onChange={(v) => setForm((f) => ({ ...f, alumno: { ...f.alumno, dni: v } }))} required />
          </Field>
          <Field label="Género">
            <FSelect value={form.alumno.genero} options={GENEROS}
              onChange={(v) => setForm((f) => ({ ...f, alumno: { ...f.alumno, genero: v } }))} />
          </Field>
        </div>

        <p style={fs.sectionTitle}>Tema del trabajo final</p>
        <Field label="Tema">
          <textarea value={form.tema} onChange={(e) => setForm((f) => ({ ...f, tema: e.target.value }))}
            placeholder="Título del trabajo final" required rows={2} style={{ ...fs.input, resize: 'vertical' }} />
        </Field>

        <p style={fs.sectionTitle}>Director</p>
        <div style={{ ...fs.grid, gridTemplateColumns: '0.8fr 1.6fr 1fr' }}>
          <Field label="Título">
            <FInput value={form.director.titulo} placeholder="Mgter"
              onChange={(v) => setForm((f) => ({ ...f, director: { ...f.director, titulo: v } }))} />
          </Field>
          <Field label="Nombre completo">
            <FInput value={form.director.nombre_completo} placeholder="Apellido, Nombre"
              onChange={(v) => setForm((f) => ({ ...f, director: { ...f.director, nombre_completo: v } }))} required />
          </Field>
          <Field label="DNI">
            <FInput value={form.director.dni} placeholder="3476523"
              onChange={(v) => setForm((f) => ({ ...f, director: { ...f.director, dni: v } }))} required />
          </Field>
        </div>

        <p style={fs.sectionTitle}>Jurado titular</p>
        <div style={fs.personaStack}>
          {form.titulares.map((t, i) => (
            <PersonaCard key={i} label={`Titular ${i + 1}`} value={t}
              onChange={(v) => setTitular(i, v)} />
          ))}
        </div>

        <p style={fs.sectionTitle}>Jurado suplente</p>
        <div style={fs.personaStack}>
          {form.suplentes.map((s, i) => (
            <PersonaCard key={i} label={`Suplente ${i + 1}`} value={s}
              onChange={(v) => setSuplente(i, v)} />
          ))}
        </div>

        <p style={fs.sectionTitle}>Resolución</p>
        <div style={{ ...fs.grid, gridTemplateColumns: '1fr 1fr' }}>
          <Field label="Número">
            <FInput value={form.resolucion.numero} placeholder="123"
              onChange={(v) => setForm((f) => ({ ...f, resolucion: { ...f.resolucion, numero: v } }))} required />
          </Field>
          <Field label="Año">
            <FInput type="number" min={2024} max={2035} value={form.resolucion.anio}
              onChange={(v) => setForm((f) => ({ ...f, resolucion: { ...f.resolucion, anio: v } }))} required />
          </Field>
        </div>

        <button type="submit" disabled={uploading} className="comite-submit"
          style={{ ...fs.submit, ...(uploading ? fs.submitOff : {}) }}>
          {uploading ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
              <span className="comite-spin" style={fs.spinner} />
              Generando…
            </span>
          ) : 'Generar acta de comité'}
        </button>
      </form>

      <div style={fs.viewerCol}>
        <p style={fs.colLabel}>Acta generada</p>
        <div style={fs.viewerBox}>
          <ResultPanel status={status} resultBlob={resultBlob} errorInfo={errorInfo} onRetry={() => setStatus('idle')} />
        </div>
      </div>

      <p style={fs.footnote}>Comisión Académica · Documento generado automáticamente y sujeto a revisión</p>
    </div>
  );
};

/* ─── Estilos ─────────────────────────────────────────────────────────── */

const fs = {
  page: {
    minHeight: '100%',
    fontFamily: "'Archivo', system-ui, sans-serif",
    background:
      'radial-gradient(120% 90% at 15% -10%, #FAF6EE 0%, transparent 55%),' +
      'radial-gradient(120% 90% at 100% 110%, #ECE4D5 0%, transparent 50%),' +
      '#F2EDE3',
    padding: '48px 24px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 20,
    boxSizing: 'border-box',
  },
  topCard: {
    width: '100%',
    maxWidth: 900,
    background: 'var(--paper-2)',
    border: '1px solid var(--line)',
    borderRadius: 4,
    padding: '28px 32px 32px',
    boxShadow: '0 1px 0 #fff inset, 0 18px 50px -28px rgba(40,30,18,0.45)',
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    gap: 14,
  },
  header: { display: 'flex', flexDirection: 'column', gap: 4 },
  kicker: {
    margin: 0, fontSize: 10.5, letterSpacing: '1.6px', textTransform: 'uppercase',
    color: 'var(--accent)', fontWeight: 600,
  },
  title: {
    margin: 0, fontFamily: "'Fraunces', Georgia, serif", fontSize: 28, lineHeight: 1.05,
    fontWeight: 600, color: 'var(--ink)', letterSpacing: '-0.4px',
  },
  subtitle: { margin: 0, fontSize: 13, lineHeight: 1.5, color: 'var(--ink-soft)' },
  rule: { height: 1, background: 'var(--line)' },
  sectionTitle: {
    margin: '6px 0 -2px', fontSize: 11, fontWeight: 700, letterSpacing: '0.8px',
    textTransform: 'uppercase', color: 'var(--accent)',
  },
  grid: { display: 'grid', gap: '12px 14px' },
  label: {
    fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase',
    color: 'var(--ink-soft)',
  },
  input: {
    border: '1px solid var(--line)', borderRadius: 3, padding: '8px 10px',
    fontSize: 13, fontFamily: "'Archivo', system-ui, sans-serif",
    background: '#FAF6EE', color: 'var(--ink)',
    outline: 'none', width: '100%', boxSizing: 'border-box',
  },
  personaStack: { display: 'flex', flexDirection: 'column', gap: 10 },
  personaCard: {
    background: '#F5F0E8', border: '1px solid var(--line)', borderRadius: 4, padding: '12px 14px',
    display: 'flex', flexDirection: 'column', gap: 8,
  },
  personaLabel: {
    margin: 0, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.8px', textTransform: 'uppercase',
    color: 'var(--ink-soft)',
  },
  submit: {
    border: 'none', background: 'var(--accent)', color: '#FBF8F1',
    fontFamily: "'Archivo', system-ui, sans-serif", fontSize: 14, fontWeight: 600,
    letterSpacing: '0.3px', padding: '13px 28px', borderRadius: 3, cursor: 'pointer',
    transition: 'all 0.18s ease', boxShadow: '0 8px 20px -10px rgba(122,42,40,0.7)',
    alignSelf: 'flex-start', marginTop: 4,
  },
  submitOff: { background: '#D8CFC0', color: '#9A8F7E', cursor: 'not-allowed', boxShadow: 'none' },
  spinner: {
    width: 14, height: 14, borderRadius: '50%',
    border: '2px solid rgba(251,248,241,0.4)', borderTopColor: '#FBF8F1', display: 'inline-block',
  },
  viewerCol: {
    width: '100%', maxWidth: 900, display: 'flex', flexDirection: 'column', gap: 10,
  },
  colLabel: {
    margin: 0, fontSize: 10.5, fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase',
    color: 'var(--ink-soft)',
  },
  viewerBox: {
    minHeight: 420, borderRadius: 4, border: '1px solid var(--line)', background: '#FAF6EE',
    overflow: 'hidden', position: 'relative',
    boxShadow: '0 1px 0 #fff inset, 0 18px 50px -28px rgba(40,30,18,0.3)',
  },
  placeholder: {
    position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center', gap: 8, padding: 32,
    boxSizing: 'border-box', textAlign: 'center',
  },
  phText: { margin: 0, fontSize: 13.5, color: 'var(--ink-soft)', fontWeight: 500 },
  phHint: { margin: 0, fontSize: 12, color: '#B8AC9C' },
  bigSpinner: {
    width: 30, height: 30, borderRadius: '50%',
    border: '3px solid rgba(122,42,40,0.15)', borderTopColor: 'var(--accent)', display: 'inline-block',
  },
  blobBar: {
    flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '8px 14px', background: 'var(--paper-2)', borderBottom: '1px solid var(--line)',
  },
  downloadLink: {
    fontSize: 12, fontWeight: 600, color: 'var(--accent)', textDecoration: 'none',
    padding: '4px 10px', borderRadius: 3, border: '1px solid var(--line)',
  },
  badge: {
    fontSize: 10.5, fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase',
    padding: '4px 10px', borderRadius: 2, display: 'inline-block',
  },
  badgeOk: { background: '#3F6B4C', color: '#fff' },
  badgeErr: { background: '#8A2D24', color: '#fff' },
  errList: { margin: '10px 0 0', padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 6 },
  errItem: { fontSize: 13, color: 'var(--ink)', lineHeight: 1.45, display: 'flex', alignItems: 'flex-start', gap: 9 },
  errDot: { flexShrink: 0, width: 5, height: 5, borderRadius: '50%', background: '#8A2D24', marginTop: 7 },
  ghostBtn: {
    border: '1px solid var(--line)', background: 'transparent', color: 'var(--ink-soft)',
    fontFamily: "'Archivo', system-ui, sans-serif", fontSize: 12.5, fontWeight: 600, padding: '9px 16px',
    borderRadius: 3, cursor: 'pointer',
  },
  footnote: { margin: 0, fontSize: 11, color: '#A89B86', letterSpacing: '0.3px', textAlign: 'center' },
};

const css = `
@keyframes comite-spin { to { transform: rotate(360deg); } }
.comite-spin { animation: comite-spin 0.7s linear infinite; }
.comite-submit:not(:disabled):hover { background: #5C1F1D; }
`;

export default ActaComite;
