import { useState, useEffect, Fragment } from 'react';
import { estudiantesService, apiToForm } from '../services/estudiantes';
import { personasService, apiTituloGrado, apiTituloPosgrado } from '../services/personas';

/* ── Datos de referencia ────────────────────────────────────────────────── */

const CARRERAS_MOCK = [
  { id: 1, propuesta: 'MBA', plan: '2019', nombre: 'Maestría en Administración de Negocios' },
];

const GENEROS         = ['Masculino', 'Femenino', 'No binario', 'Otro', 'Prefiero no especificar'];
function getEstadosCiviles(genero) {
  if (genero === 'Masculino') return ['Soltero', 'Casado', 'Divorciado', 'Viudo', 'Conviviente'];
  if (genero === 'Femenino')  return ['Soltera', 'Casada', 'Divorciada', 'Viuda', 'Conviviente'];
  return ['Solterx', 'Casadx', 'Divorciadx', 'Viudx', 'Conviviente'];
}
const ESTADOS_INSC    = [
  { value: 'activo',     label: 'Activo' },
  { value: 'pasivo',     label: 'Baja' },
  { value: 'egresado',   label: 'Egresado' },
  { value: 'suspendido', label: 'Suspendido' },
];
const MODALIDADES = [
  { value: 'ejecutiva',   label: 'Ejecutiva' },
  { value: 'tradicional', label: 'Tradicional' },
];
const ESTADO_COLORS = {
  activo:     { bg: '#ECF1EA', color: '#3F6B4C' },
  pasivo:     { bg: '#F7EAE6', color: '#8A2D24' },
  egresado:   { bg: '#EDE0D8', color: '#7A2A28' },
  baja:       { bg: '#F7EAE6', color: '#8A2D24' },
  suspendido: { bg: '#EDEAE4', color: '#6B6256' },
};
const MOTIVOS_BAJA = [
  { value: 'abandono', label: 'Abandono' },
  { value: 'egreso',   label: 'Egreso' },
];
const MOTIVOS_ALTA = [
  { value: 'readmision', label: 'Readmisión' },
];

const EMPTY_TITULO   = { titulo: '', universidad: '', anio_egreso: '' };
const EMPTY_POSGRADO = { titulo: '', universidad: '', anio_egreso: '', estado: 'en_curso', en_unc: false, en_fce_unc: false };
const ESTADOS_POSGRADO = [
  { value: 'en_curso',   label: 'En curso' },
  { value: 'finalizado', label: 'Finalizado' },
];

const EMPTY_FORM = {
  apellido_nombre: '', dni_pasaporte: '', cuil: '',
  genero: '', estado_civil: '',
  fecha_nacimiento: '', lugar_nacimiento: '',
  nacionalidad: 'Argentina', correo_electronico: '',
  domicilio: '', localidad: '', provincia: 'Mendoza', codigo_postal: '',
  lugar_trabajo: '', fecha_ingreso: '',
  carrera_id: 1, cohorte: '', modalidad: '', estado_inscripcion: 'activo', fecha_inscripcion: '',
  titulos_grado: [], titulos_posgrado: [],
};

const TAB_ORDER = ['personal', 'inscripcion', 'titulos', 'posgrado'];
const TABS = [
  { id: 'personal',    label: 'Datos personales' },
  { id: 'inscripcion', label: 'Inscripción' },
  { id: 'titulos',     label: 'Título de grado' },
  { id: 'posgrado',    label: 'Títulos de posgrado' },
];

/* ── Agrupación por cohorte × modalidad ─────────────────────────────────── */

/* Etiqueta de modalidad para tabs y agrupación (capitaliza primera letra) */
function alumnoLabel(a) {
  const raw = a.modalidad || a.propuesta ||
    CARRERAS_MOCK.find(c => c.id === Number(a.carrera_id))?.propuesta ||
    `Carrera ${a.carrera_id || '?'}`;
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function buildGroups(rows) {
  const map = new Map();
  rows.forEach(a => {
    const propuesta = alumnoLabel(a);
    /* La clave incluye modalidad para separar "2025 · Tradicional" de "2025 · Ejecutiva" */
    const key = `${a.cohorte}||${propuesta}`;
    if (!map.has(key)) {
      map.set(key, { key, cohorte: a.cohorte, carrera_id: a.carrera_id, propuesta, count: 0 });
    }
    map.get(key).count++;
  });
  /* Más reciente primero; mismo año → orden alfabético de propuesta */
  return [...map.values()].sort((a, b) =>
    b.cohorte > a.cohorte ?  1 :
    b.cohorte < a.cohorte ? -1 :
    a.propuesta.localeCompare(b.propuesta)
  );
}

/* ── Helpers de formulario ──────────────────────────────────────────────── */

const Field = ({ label, error, span2 = false, children }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 4,
    ...(span2 ? { gridColumn: 'span 2' } : {}) }}>
    <label style={fs.label}>
      {label}
      {error && <span style={{ color: '#8A2D24', marginLeft: 4 }}>· {error}</span>}
    </label>
    {children}
  </div>
);

const FInput = ({ value, onChange, type = 'text', placeholder, error, ...rest }) => (
  <input type={type} value={value}
    onChange={e => onChange(e.target.value)}
    placeholder={placeholder}
    style={{ ...fs.input, ...(error ? fs.inputErr : {}) }}
    {...rest} />
);

const FSel = ({ value, onChange, options, error }) => (
  <select value={value} onChange={e => onChange(e.target.value)}
    style={{ ...fs.input, ...(error ? fs.inputErr : {}) }}>
    <option value="">— seleccionar —</option>
    {options.map(o =>
      typeof o === 'string'
        ? <option key={o} value={o}>{o}</option>
        : <option key={o.value} value={o.value}>{o.label}</option>
    )}
  </select>
);

/* ── Componente de tabla ─────────────────────────────────────────────────── */

function TablaEstudiantes({ rows, onEdit, cambioEstadoId, cambioForm, onAbrirCambio, onSetCambioForm, onConfirmar, onCancelar, cambioErr }) {
  if (rows.length === 0) {
    return (
      <div style={{ padding: '32px', textAlign: 'center', color: '#A89B86', fontSize: 13 }}>
        Sin estudiantes que coincidan con la búsqueda.
      </div>
    );
  }

  const carreraLabel = a => {
    const raw = a.nombre_carrera || a.propuesta ||
      CARRERAS_MOCK.find(c => c.id === Number(a.carrera_id))?.nombre || '—';
    return raw === raw.toUpperCase()
      ? raw.charAt(0) + raw.slice(1).toLowerCase()
      : raw;
  };

  const motivosOpts = cambioForm?.tipo === 'readmision' ? MOTIVOS_ALTA : MOTIVOS_BAJA;

  return (
    <div style={pg.tableWrap}>
      <table style={pg.table}>
        <thead>
          <tr>
            {['N°', 'Apellido y Nombre', 'DNI / Pasaporte', 'Carrera · Cohorte', 'Email', 'Estado', ''].map(h => (
              <th key={h} style={{ ...pg.th, ...(h === 'N°' ? { width: 44, textAlign: 'center' } : {}) }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((a, idx) => {
            const enCambio = cambioEstadoId === a.id;
            const sc = ESTADO_COLORS[a.estado_inscripcion] ?? ESTADO_COLORS.activo;
            const estadoLabel = ESTADOS_INSC.find(e => e.value === a.estado_inscripcion)?.label ?? a.estado_inscripcion;
            return (
              <Fragment key={a.id}>
                <tr className="ep-row">
                  <td style={{ ...pg.td, textAlign: 'center', color: '#B8AC9C', fontSize: 11.5 }}>
                    {idx + 1}
                  </td>
                  <td style={pg.td}>
                    <span style={pg.tdMain}>{a.apellido_nombre}</span>
                  </td>
                  <td style={pg.td}>{a.dni_pasaporte}</td>
                  <td style={pg.td}>
                    <span style={pg.tdMain}>{carreraLabel(a)}</span>
                    <span style={pg.tdSub}>Cohorte {a.cohorte}</span>
                  </td>
                  <td style={pg.td}>
                    {a.correo_electronico || <span style={{ color: '#C4B9A8' }}>—</span>}
                  </td>
                  <td style={pg.td}>
                    <span style={{ ...pg.badge, background: sc.bg, color: sc.color }}>
                      {estadoLabel}
                    </span>
                  </td>
                  <td style={{ ...pg.td, ...pg.tdActions }}>
                    <button onClick={() => onEdit(a)} className="ep-icon" style={pg.btnIcon} title="Editar">✎</button>
                    <button
                      onClick={() => enCambio ? onCancelar() : onAbrirCambio(a)}
                      className="ep-icon"
                      style={{ ...pg.btnIcon, color: enCambio ? '#7A2A28' : '#6B6256', background: enCambio ? '#EDE6D8' : undefined }}
                      title="Cambiar estado">
                      ⇄
                    </button>
                  </td>
                </tr>

                {enCambio && (
                  <tr>
                    <td colSpan={7} style={pg.cambioRow}>
                      <div style={pg.cambioInner}>
                        <span style={pg.cambioLabel}>
                          Cambio de estado · <strong>{a.apellido_nombre}</strong>
                        </span>
                        <div style={pg.cambioFields}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                            <label style={fs.label}>Operación</label>
                            <select
                              value={cambioForm.tipo}
                              onChange={e => onSetCambioForm('tipo', e.target.value)}
                              style={pg.cambioSel}>
                              {a.estado_inscripcion !== 'pasivo'    && <option value="baja">Dar de baja</option>}
                              {a.estado_inscripcion !== 'activo'    && <option value="readmision">Readmisión</option>}
                            </select>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                            <label style={fs.label}>Motivo</label>
                            <select
                              value={cambioForm.motivo}
                              onChange={e => onSetCambioForm('motivo', e.target.value)}
                              style={pg.cambioSel}>
                              {motivosOpts.map(m => (
                                <option key={m.value} value={m.value}>{m.label}</option>
                              ))}
                            </select>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                            <label style={fs.label}>Fecha del pedido</label>
                            <input
                              type="date"
                              value={cambioForm.fecha}
                              onChange={e => onSetCambioForm('fecha', e.target.value)}
                              style={pg.cambioSel} />
                          </div>
                          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                            <button onClick={onConfirmar} className="ep-primary" style={{ ...pg.btnPrimary, padding: '7px 16px', fontSize: 12.5 }}>
                              Confirmar
                            </button>
                            <button onClick={onCancelar} className="ep-ghost" style={{ ...pg.btnGhost, padding: '6px 14px', fontSize: 12.5 }}>
                              Cancelar
                            </button>
                          </div>
                        </div>
                        {cambioErr && (
                          <span style={{ fontSize: 11.5, color: '#8A2D24', marginTop: 4 }}>Error: {cambioErr}</span>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ── Página principal ───────────────────────────────────────────────────── */

export default function EstudiantesPage() {
  const [alumnos,        setAlumnos]        = useState(null);
  const [fetchErr,       setFetchErr]       = useState(null);
  const [activeGroup,    setActiveGroup]    = useState('todos');
  const [search,         setSearch]         = useState('');
  const [showModal,      setShowModal]      = useState(false);
  const [editing,        setEditing]        = useState(null);
  const [form,           setForm]           = useState(EMPTY_FORM);
  const [tab,            setTab]            = useState('personal');
  const [errors,         setErrors]         = useState({});
  const [saving,         setSaving]         = useState(false);
  const [deletedGrado,   setDeletedGrado]   = useState([]);
  const [deletedPosgrado,setDeletedPosgrado]= useState([]);
  const [cambioEstadoId, setCambioEstadoId] = useState(null);
  const [cambioForm,     setCambioForm]     = useState({ tipo: 'baja', motivo: 'abandono', fecha: '' });
  const [cambioErr,      setCambioErr]      = useState(null);

  useEffect(() => {
    estudiantesService.list()
      .then(rows => setAlumnos(rows.map(apiToForm)))
      .catch(err  => setFetchErr(err.message));
  }, []);

  const recargar = () =>
    estudiantesService.list()
      .then(rows => setAlumnos(rows.map(apiToForm)))
      .catch(err  => setFetchErr(err.message));

  const sf = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const openNew = () => {
    const today = new Date().toISOString().split('T')[0];
    setForm({ ...EMPTY_FORM, titulos_grado: [], titulos_posgrado: [], fecha_inscripcion: today });
    setDeletedGrado([]); setDeletedPosgrado([]);
    setEditing(null); setTab('personal'); setErrors({});
    setShowModal(true);
  };

  const openEdit = a => {
    const id = a.id ?? a.persona_id;
    /* Abre el modal de inmediato con los datos del listado (parciales) */
    setForm({ ...apiToForm(a), titulos_grado: [], titulos_posgrado: [] });
    setDeletedGrado([]); setDeletedPosgrado([]);
    setEditing(id); setTab('personal'); setErrors({});
    setShowModal(true);
    /* Carga datos completos + títulos en paralelo (el listado no devuelve todos los campos) */
    const toArr = r => Array.isArray(r) ? r : Array.isArray(r?.data) ? r.data : Array.isArray(r?.titulos) ? r.titulos : [];
    Promise.all([
      estudiantesService.getById(id),
      personasService.getTitulosGrado(id),
      personasService.getTitulosPosgrado(id),
    ]).then(([full, grado, posgrado]) => {
      setForm({
        ...apiToForm(full),
        titulos_grado:    toArr(grado).map(apiTituloGrado),
        titulos_posgrado: toArr(posgrado).map(apiTituloPosgrado),
      });
    }).catch(() => {}); // falla silenciosa
  };

  const abrirCambioEstado = a => {
    const today = new Date().toISOString().split('T')[0];
    const esActivo = a.estado_inscripcion === 'activo';
    setCambioErr(null);
    setCambioForm({
      tipo:   esActivo ? 'baja'      : 'readmision',
      motivo: esActivo ? 'abandono'  : 'readmision',
      fecha:  today,
    });
    setCambioEstadoId(a.id);
  };

  const handleCambioForm = (k, v) => {
    if (k === 'tipo') {
      setCambioForm(f => ({
        ...f,
        tipo:   v,
        motivo: v === 'readmision' ? 'readmision' : 'abandono',
      }));
    } else {
      setCambioForm(f => ({ ...f, [k]: v }));
    }
  };

  const confirmarCambioEstado = async () => {
    const alumno = (alumnos ?? []).find(r => r.id === cambioEstadoId);
    if (!alumno) return;
    const nuevoEstado = cambioForm.tipo === 'readmision' ? 'activo' : 'pasivo';
    setCambioErr(null);
    try {
      await estudiantesService.cambiarEstadoInscripcion(
        alumno.id, alumno.inscripcion_id, nuevoEstado
      );
      await estudiantesService.registrarEstado(alumno.id, {
        estado: nuevoEstado,
        motivo: cambioForm.motivo,
        fecha:  cambioForm.fecha || undefined,
      });
      setCambioEstadoId(null);
      recargar();
    } catch (err) {
      setCambioErr(err.message);
    }
  };

  const validate = () => {
    const e = {};
    if (!form.apellido_nombre.trim()) e.apellido_nombre = 'requerido';
    if (!form.dni_pasaporte.trim())   e.dni_pasaporte   = 'requerido';
    if (!form.carrera_id)             e.carrera_id      = 'requerido';
    if (!form.cohorte.trim())         e.cohorte         = 'requerido';
    return e;
  };

  const save = async () => {
    const e = validate();
    if (Object.keys(e).length) {
      setErrors(e);
      if (e.apellido_nombre || e.dni_pasaporte) setTab('personal');
      else setTab('inscripcion');
      return;
    }
    setSaving(true);
    setErrors({});
    try {
      let personaId = editing;

      if (editing === null) {
        /* 1 — Crear persona + rol + inscripción */
        const res = await estudiantesService.create(form);
        personaId = res.id ?? res.persona_id;
      } else {
        /* 1 — Actualizar datos personales vía /personas/:id */
        await personasService.update(personaId, {
          apellido_nombre: form.apellido_nombre,
          dni_pasaporte:      form.dni_pasaporte,
          cuil:               form.cuil,
          genero:             form.genero,
          estado_civil:       form.estado_civil,
          fecha_nacimiento:   form.fecha_nacimiento,
          lugar_nacimiento:   form.lugar_nacimiento,
          nacionalidad:       form.nacionalidad,
          correo_electronico: form.correo_electronico,
          domicilio:          form.domicilio,
          localidad:          form.localidad,
          provincia:          form.provincia,
          codigo_postal:      form.codigo_postal,
          lugar_trabajo:      form.lugar_trabajo,
          fecha_ingreso:      form.fecha_ingreso,
        });
      }

      /* 2 — Sincronizar títulos de grado */
      for (const t of form.titulos_grado) {
        if (!t.titulo) continue;
        const body = { titulo: t.titulo, universidad: t.universidad, anio_egreso: t.anio_egreso };
        if (t.tId) await personasService.updateTituloGrado(personaId, t.tId, body);
        else       await personasService.addTituloGrado(personaId, body);
      }
      for (const tId of deletedGrado) {
        await personasService.deleteTituloGrado(personaId, tId);
      }

      /* 3 — Sincronizar títulos de posgrado */
      for (const t of form.titulos_posgrado) {
        if (!t.titulo) continue;
        const body = { titulo: t.titulo, universidad: t.universidad, anio_egreso: t.anio_egreso, estado: t.estado, en_unc: t.en_unc, en_fce_unc: t.en_fce_unc };
        if (t.tId) await personasService.updateTituloPosgrado(personaId, t.tId, body);
        else       await personasService.addTituloPosgrado(personaId, body);
      }
      for (const tId of deletedPosgrado) {
        await personasService.deleteTituloPosgrado(personaId, tId);
      }

      setShowModal(false);
      recargar();
    } catch (err) {
      setErrors({ _api: err.message });
    } finally {
      setSaving(false);
    }
  };

  const addTitulo    = () => setForm(f => ({ ...f, titulos_grado: [...f.titulos_grado, { ...EMPTY_TITULO }] }));
  const setTitulo    = (i, k, v) => setForm(f => { const t=[...f.titulos_grado]; t[i]={...t[i],[k]:v}; return {...f,titulos_grado:t}; });
  const removeTitulo = i => {
    const tId = form.titulos_grado[i]?.tId;
    if (tId) setDeletedGrado(d => [...d, tId]);
    setForm(f => ({ ...f, titulos_grado: f.titulos_grado.filter((_,j) => j !== i) }));
  };

  const addPosgrado    = () => setForm(f => ({ ...f, titulos_posgrado: [...f.titulos_posgrado, { ...EMPTY_POSGRADO }] }));
  const setPosgrado    = (i, k, v) => setForm(f => { const t=[...f.titulos_posgrado]; t[i]={...t[i],[k]:v}; return {...f,titulos_posgrado:t}; });
  const removePosgrado = i => {
    const tId = form.titulos_posgrado[i]?.tId;
    if (tId) setDeletedPosgrado(d => [...d, tId]);
    setForm(f => ({ ...f, titulos_posgrado: f.titulos_posgrado.filter((_,j) => j !== i) }));
  };

  const tabIdx = TAB_ORDER.indexOf(tab);
  const goPrev = () => setTab(TAB_ORDER[tabIdx - 1]);
  const goNext = () => setTab(TAB_ORDER[tabIdx + 1]);

  /* Grupos y filtrado */
  const rows   = alumnos ?? [];
  const groups = buildGroups(rows);

  const inGroup = activeGroup === 'todos'
    ? rows
    : rows.filter(a => `${a.cohorte}||${alumnoLabel(a)}` === activeGroup);

  const filtered = inGroup.filter(a =>
    !search ||
    a.apellido_nombre.toLowerCase().includes(search.toLowerCase()) ||
    a.dni_pasaporte.includes(search)
  );

  const hasPersonalErr    = !!(errors.apellido_nombre || errors.dni_pasaporte);
  const hasInscripcionErr = !!(errors.carrera_id || errors.cohorte);

  /* ── Render ── */
  return (
    <div style={pg.page}>
      <style>{css}</style>

      {/* Cabecera */}
      <div style={pg.header}>
        <div>
          <h1 style={pg.title}>Estudiantes</h1>
          <p style={pg.subtitle}>Gestión de alumnos inscriptos en la Maestría</p>
        </div>
        <button onClick={openNew} className="ep-primary" style={pg.btnPrimary}>
          + Nuevo alumno
        </button>
      </div>

      {/* Error de conexión */}
      {fetchErr && (
        <div style={pg.fetchErrBar}>
          Error al conectar con el servidor: {fetchErr}
          <button onClick={recargar} style={pg.btnGhost} className="ep-ghost">Reintentar</button>
        </div>
      )}

      {/* Spinner de carga inicial */}
      {alumnos === null && !fetchErr && (
        <div style={pg.empty}>
          <span style={pg.spinner} />
          <p style={{ margin: 0, fontSize: 13, color: '#A89B86' }}>Cargando estudiantes…</p>
        </div>
      )}

      {/* Empty state */}
      {alumnos !== null && rows.length === 0 && (
        <div style={pg.empty}>
          <PersonIcon />
          <p style={pg.emptyTitle}>Todavía no hay alumnos cargados</p>
          <p style={pg.emptySub}>Agregá el primer alumno para comenzar a gestionar las inscripciones.</p>
          <button onClick={openNew} className="ep-primary" style={pg.btnPrimary}>Agregar primer alumno</button>
        </div>
      )}

      {/* Tabs de cohorte × modalidad */}
      {alumnos !== null && rows.length > 0 && (
        <>
          <div style={pg.groupBar}>
            {/* Pill "Todos" */}
            <button
              className={activeGroup === 'todos' ? 'ep-gpill-active' : 'ep-gpill'}
              onClick={() => setActiveGroup('todos')}
              style={{ ...pg.groupPill, ...(activeGroup === 'todos' ? pg.groupPillActive : {}) }}>
              Todos
              <span style={{
                ...pg.groupBadge,
                background: activeGroup === 'todos' ? 'rgba(255,255,255,0.25)' : '#EDE6D8',
                color:      activeGroup === 'todos' ? '#FBF8F1'                : '#6B6256',
              }}>
                {rows.length}
              </span>
            </button>

            {/* Pill por grupo */}
            {groups.map(g => {
              const active = activeGroup === g.key;
              return (
                <button key={g.key}
                  className={active ? 'ep-gpill-active' : 'ep-gpill'}
                  onClick={() => setActiveGroup(g.key)}
                  style={{ ...pg.groupPill, ...(active ? pg.groupPillActive : {}) }}>
                  {g.cohorte} · {g.propuesta}
                  <span style={{
                    ...pg.groupBadge,
                    background: active ? 'rgba(255,255,255,0.25)' : '#EDE6D8',
                    color:      active ? '#FBF8F1'                : '#6B6256',
                  }}>
                    {g.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Barra de búsqueda */}
          <div style={pg.toolbar}>
            <input
              type="search"
              placeholder="Buscar por apellido, nombre o DNI…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={pg.searchInput}
            />
            <span style={pg.count}>
              {filtered.length} de {inGroup.length} alumno{inGroup.length !== 1 ? 's' : ''}
            </span>
          </div>

          {/* Tabla */}
          <TablaEstudiantes
            rows={filtered}
            onEdit={openEdit}
            cambioEstadoId={cambioEstadoId}
            cambioForm={cambioForm}
            onAbrirCambio={abrirCambioEstado}
            onSetCambioForm={handleCambioForm}
            onConfirmar={confirmarCambioEstado}
            onCancelar={() => { setCambioEstadoId(null); setCambioErr(null); }}
            cambioErr={cambioErr}
          />
        </>
      )}

      {/* ──────── Modal ──────── */}
      {showModal && (
        <div style={pg.backdrop} onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div style={pg.modal}>

            <div style={pg.modalHeader}>
              <h2 style={pg.modalTitle}>{editing !== null ? 'Editar alumno' : 'Nuevo alumno'}</h2>
              <button onClick={() => setShowModal(false)} className="ep-ghost" style={pg.closeBtn}>✕</button>
            </div>

            <div style={pg.tabBar}>
              {TABS.map(t => (
                <button key={t.id} onClick={() => setTab(t.id)} className="ep-tab"
                  style={{ ...pg.tabBtn, ...(tab === t.id ? pg.tabBtnActive : {}) }}>
                  {t.label}
                  {t.id === 'personal'    && hasPersonalErr    && <span style={pg.errDot} />}
                  {t.id === 'inscripcion' && hasInscripcionErr && <span style={pg.errDot} />}
                </button>
              ))}
            </div>

            <div style={pg.modalBody}>

              {tab === 'personal' && (
                <div style={fs.grid}>
                  <Field label="Apellido y Nombre *" error={errors.apellido_nombre} span2>
                    <FInput value={form.apellido_nombre} onChange={v => sf('apellido_nombre', v)}
                      placeholder="Ej: García López, Juan Carlos" error={errors.apellido_nombre} />
                  </Field>
                  <Field label="DNI / Pasaporte *" error={errors.dni_pasaporte}>
                    <FInput value={form.dni_pasaporte} onChange={v => sf('dni_pasaporte', v)}
                      placeholder="Ej: 28456789" error={errors.dni_pasaporte} />
                  </Field>
                  <Field label="CUIL">
                    <FInput value={form.cuil} onChange={v => sf('cuil', v)} placeholder="Ej: 20-28456789-3" />
                  </Field>
                  <Field label="Género">
                    <FSel value={form.genero} onChange={v => setForm(f => ({ ...f, genero: v, estado_civil: '' }))} options={GENEROS} />
                  </Field>
                  <Field label="Estado civil">
                    <FSel value={form.estado_civil} onChange={v => sf('estado_civil', v)} options={getEstadosCiviles(form.genero)} />
                  </Field>
                  <Field label="Fecha de nacimiento">
                    <FInput type="date" value={form.fecha_nacimiento} onChange={v => sf('fecha_nacimiento', v)} />
                  </Field>
                  <Field label="Lugar de nacimiento">
                    <FInput value={form.lugar_nacimiento} onChange={v => sf('lugar_nacimiento', v)} placeholder="Ciudad, País" />
                  </Field>
                  <Field label="Nacionalidad">
                    <FInput value={form.nacionalidad} onChange={v => sf('nacionalidad', v)} />
                  </Field>
                  <Field label="Correo electrónico">
                    <FInput type="email" value={form.correo_electronico} onChange={v => sf('correo_electronico', v)}
                      placeholder="alumno@email.com" />
                  </Field>
                  <Field label="Domicilio" span2>
                    <FInput value={form.domicilio} onChange={v => sf('domicilio', v)} placeholder="Calle, número, piso/dpto." />
                  </Field>
                  <Field label="Localidad">
                    <FInput value={form.localidad} onChange={v => sf('localidad', v)} />
                  </Field>
                  <Field label="Provincia">
                    <FInput value={form.provincia} onChange={v => sf('provincia', v)} />
                  </Field>
                  <Field label="Código postal">
                    <FInput value={form.codigo_postal} onChange={v => sf('codigo_postal', v)} placeholder="Ej: 5500" />
                  </Field>
                  <Field label="Lugar de trabajo">
                    <FInput value={form.lugar_trabajo} onChange={v => sf('lugar_trabajo', v)} />
                  </Field>
                </div>
              )}

              {tab === 'inscripcion' && (
                <div style={fs.grid}>
                  <Field label="Carrera *" error={errors.carrera_id} span2>
                    <select value={form.carrera_id}
                      onChange={e => sf('carrera_id', Number(e.target.value))}
                      style={{ ...fs.input, ...(errors.carrera_id ? fs.inputErr : {}) }}>
                      {CARRERAS_MOCK.map(c => (
                        <option key={c.id} value={c.id}>{c.nombre} · Plan {c.plan}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Cohorte *" error={errors.cohorte}>
                    <FInput value={form.cohorte} onChange={v => sf('cohorte', v)}
                      placeholder="Ej: 2023" error={errors.cohorte} />
                  </Field>
                  <Field label="Modalidad">
                    <FSel value={form.modalidad} onChange={v => sf('modalidad', v)} options={MODALIDADES} />
                  </Field>
                  <Field label="Fecha de inscripción">
                    <FInput type="date" value={form.fecha_inscripcion} onChange={v => sf('fecha_inscripcion', v)} />
                  </Field>
                </div>
              )}

              {tab === 'titulos' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {form.titulos_grado.length === 0 && (
                    <p style={{ fontSize: 13, color: '#A89B86', textAlign: 'center', padding: '24px 0', margin: 0 }}>
                      Sin títulos de grado. Podés agregar uno o más a continuación.
                    </p>
                  )}
                  {form.titulos_grado.map((t, i) => (
                    <div key={i} style={fs.tituloCard}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                        <span style={fs.tituloNum}>Título {i + 1}</span>
                        <button onClick={() => removeTitulo(i)} className="ep-icon" style={{ ...pg.btnIcon, color: '#8A2D24' }}>✕</button>
                      </div>
                      <div style={fs.grid}>
                        <Field label="Título obtenido" span2>
                          <FInput value={t.titulo} onChange={v => setTitulo(i,'titulo',v)} placeholder="Ej: Licenciado en Administración" />
                        </Field>
                        <Field label="Universidad">
                          <FInput value={t.universidad} onChange={v => setTitulo(i,'universidad',v)} placeholder="Ej: UNCUYO" />
                        </Field>
                        <Field label="Año de egreso">
                          <FInput type="number" value={t.anio_egreso} onChange={v => setTitulo(i,'anio_egreso',v)} placeholder="Ej: 2015" />
                        </Field>
                      </div>
                    </div>
                  ))}
                  <button onClick={addTitulo} className="ep-outline" style={pg.btnOutline}>+ Agregar título de grado</button>
                </div>
              )}

              {tab === 'posgrado' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {form.titulos_posgrado.length === 0 && (
                    <p style={{ fontSize: 13, color: '#A89B86', textAlign: 'center', padding: '24px 0', margin: 0 }}>
                      Sin títulos de posgrado. Podés agregar estudios en curso o finalizados.
                    </p>
                  )}
                  {form.titulos_posgrado.map((t, i) => (
                    <div key={i} style={fs.tituloCard}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                        <span style={fs.tituloNum}>Posgrado {i + 1}</span>
                        <button onClick={() => removePosgrado(i)} className="ep-icon" style={{ ...pg.btnIcon, color: '#8A2D24' }}>✕</button>
                      </div>
                      <div style={fs.grid}>
                        <Field label="Título" span2>
                          <FInput value={t.titulo} onChange={v => setPosgrado(i,'titulo',v)} placeholder="Ej: Especialización en Finanzas Corporativas" />
                        </Field>
                        <Field label="Universidad">
                          <FInput value={t.universidad} onChange={v => setPosgrado(i,'universidad',v)} placeholder="Ej: UBA" />
                        </Field>
                        <Field label="Año de egreso">
                          <FInput type="number" value={t.anio_egreso} onChange={v => setPosgrado(i,'anio_egreso',v)} placeholder="vacío si en curso" />
                        </Field>
                        <Field label="Estado">
                          <FSel value={t.estado} onChange={v => setPosgrado(i,'estado',v)} options={ESTADOS_POSGRADO} />
                        </Field>
                        <Field label="Instituciones" span2>
                          <div style={{ display: 'flex', gap: 20, paddingTop: 6 }}>
                            <label style={fs.checkLabel}>
                              <input type="checkbox" checked={t.en_unc}
                                onChange={e => setPosgrado(i,'en_unc',e.target.checked)}
                                style={{ accentColor: '#7A2A28' }} />
                              En UNCUYO
                            </label>
                            <label style={fs.checkLabel}>
                              <input type="checkbox" checked={t.en_fce_unc}
                                onChange={e => setPosgrado(i,'en_fce_unc',e.target.checked)}
                                style={{ accentColor: '#7A2A28' }} />
                              En FCE – UNCUYO
                            </label>
                          </div>
                        </Field>
                      </div>
                    </div>
                  ))}
                  <button onClick={addPosgrado} className="ep-outline" style={pg.btnOutline}>+ Agregar título de posgrado</button>
                </div>
              )}
            </div>

            <div style={pg.modalFooter}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <button onClick={() => setShowModal(false)} className="ep-ghost" style={pg.btnGhost}>Cancelar</button>
                {errors._api && <span style={{ fontSize: 11.5, color: '#8A2D24' }}>Error: {errors._api}</span>}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {tabIdx > 0 && (
                  <button onClick={goPrev} className="ep-outline" style={pg.btnOutline}>← Anterior</button>
                )}
                {tabIdx < TAB_ORDER.length - 1 ? (
                  <button onClick={goNext} className="ep-primary" style={pg.btnPrimary}>Siguiente →</button>
                ) : (
                  <button onClick={save} className="ep-primary" style={pg.btnPrimary} disabled={saving}>
                    {saving ? 'Guardando…' : editing !== null ? 'Guardar cambios' : 'Registrar alumno'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Ícono ──────────────────────────────────────────────────────────────── */

const PersonIcon = () => (
  <svg width="52" height="52" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ opacity: 0.25 }}>
    <circle cx="12" cy="8" r="4" stroke="#7A2A28" strokeWidth="1.4" />
    <path d="M4 20c0-3.314 3.582-6 8-6s8 2.686 8 6" stroke="#7A2A28" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M8.5 6L12 4l3.5 2L12 8 8.5 6z" stroke="#7A2A28" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);

/* ── CSS ────────────────────────────────────────────────────────────────── */

const css = `
@keyframes ep-spin { to { transform: rotate(360deg); } }
.ep-primary:hover   { background: #5C1F1D !important; transform: translateY(-1px); }
.ep-primary:active  { transform: translateY(0); }
.ep-ghost:hover     { border-color: #211C16 !important; color: #211C16 !important; }
.ep-outline:hover   { background: #EDE6D8 !important; }
.ep-danger:hover    { background: #8A2D24 !important; color: #fff !important; }
.ep-icon:hover      { background: #EDE6D8 !important; }
.ep-tab:hover       { color: #211C16 !important; }
.ep-row:hover td    { background: #FAF6EE !important; }
.ep-gpill:hover     { background: #EDE6D8 !important; border-color: #C4B9A8 !important; }
`;

/* ── Estilos ────────────────────────────────────────────────────────────── */

const pg = {
  page: {
    minHeight: '100%',
    fontFamily: "'Archivo', system-ui, sans-serif",
    background: '#F2EDE3',
    padding: '40px',
    boxSizing: 'border-box',
  },
  header:   { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28 },
  title:    { margin: 0, fontFamily: "'Fraunces', Georgia, serif", fontSize: 28, fontWeight: 600, color: '#211C16', letterSpacing: '-0.3px' },
  subtitle: { margin: '4px 0 0', fontSize: 13, color: '#6B6256' },

  /* Grupo pills */
  groupBar: {
    display: 'flex', gap: 6, overflowX: 'auto',
    padding: '0 0 14px', scrollbarWidth: 'none',
  },
  groupPill: {
    display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0,
    border: '1px solid #DCD3C3', background: '#FBF8F1', color: '#6B6256',
    fontFamily: "'Archivo', system-ui, sans-serif",
    fontSize: 12.5, fontWeight: 600, padding: '6px 12px 6px 14px', borderRadius: 20,
    cursor: 'pointer', transition: 'all 0.12s ease', whiteSpace: 'nowrap',
  },
  groupPillActive: {
    background: '#7A2A28', color: '#FBF8F1', borderColor: '#7A2A28',
    boxShadow: '0 3px 10px -5px rgba(122,42,40,0.55)',
  },
  groupBadge: {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    minWidth: 18, height: 18, borderRadius: 9,
    fontSize: 10.5, fontWeight: 700, padding: '0 5px',
  },

  /* Toolbar búsqueda */
  toolbar:     { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 },
  searchInput: {
    flex: 1, maxWidth: 360,
    border: '1px solid #DCD3C3', borderRadius: 3, padding: '8px 12px',
    fontSize: 13, fontFamily: "'Archivo', system-ui, sans-serif",
    background: '#FBF8F1', color: '#211C16', outline: 'none',
  },
  count: { fontSize: 12, color: '#A89B86', fontWeight: 500 },

  /* Tabla */
  tableWrap: {
    background: '#FBF8F1', border: '1px solid #DCD3C3', borderRadius: 4,
    overflow: 'auto', boxShadow: '0 1px 0 #fff inset, 0 4px 16px -8px rgba(40,30,18,0.2)',
  },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
  th: {
    padding: '10px 14px', textAlign: 'left',
    fontSize: 10.5, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase',
    color: '#6B6256', borderBottom: '1px solid #DCD3C3',
    background: '#F5F0E8', whiteSpace: 'nowrap',
  },
  td: {
    padding: '11px 14px', borderBottom: '1px solid #EDE6D8',
    verticalAlign: 'middle', color: '#211C16', transition: 'background 0.1s ease',
  },
  tdMain:    { display: 'block', fontWeight: 500 },
  tdSub:     { display: 'block', fontSize: 11.5, color: '#A89B86', marginTop: 1 },
  tdActions: { whiteSpace: 'nowrap', textAlign: 'right' },
  badge: {
    display: 'inline-block', padding: '3px 9px', borderRadius: 3,
    fontSize: 11, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase',
  },

  /* Utilidades */
  fetchErrBar: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
    background: '#F7EAE6', border: '1px solid #E7C9C0', borderRadius: 3,
    padding: '10px 14px', marginBottom: 16, fontSize: 13, color: '#8A2D24',
  },
  spinner: {
    display: 'block', width: 28, height: 28, borderRadius: '50%',
    border: '3px solid #DCD3C3', borderTopColor: '#7A2A28',
    animation: 'ep-spin 0.7s linear infinite',
  },
  empty:      { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '80px 24px', textAlign: 'center' },
  emptyTitle: { margin: 0, fontSize: 16, fontWeight: 600, color: '#6B6256' },
  emptySub:   { margin: 0, fontSize: 13, color: '#B8AC9C', maxWidth: 360 },

  /* Botones */
  btnPrimary: {
    border: 'none', background: '#7A2A28', color: '#FBF8F1',
    fontFamily: "'Archivo', system-ui, sans-serif",
    fontSize: 13, fontWeight: 600, padding: '9px 18px', borderRadius: 3,
    cursor: 'pointer', transition: 'all 0.15s ease',
    boxShadow: '0 4px 12px -6px rgba(122,42,40,0.6)',
  },
  btnGhost: {
    border: '1px solid #DCD3C3', background: 'transparent', color: '#6B6256',
    fontFamily: "'Archivo', system-ui, sans-serif",
    fontSize: 13, fontWeight: 600, padding: '8px 16px', borderRadius: 3,
    cursor: 'pointer', transition: 'all 0.15s ease',
  },
  btnOutline: {
    border: '1px solid #DCD3C3', background: 'transparent', color: '#6B6256',
    fontFamily: "'Archivo', system-ui, sans-serif",
    fontSize: 12.5, fontWeight: 600, padding: '7px 14px', borderRadius: 3,
    cursor: 'pointer', transition: 'background 0.12s ease',
  },
  btnDanger: {
    border: '1px solid #E7C9C0', background: '#F7EAE6', color: '#8A2D24',
    fontFamily: "'Archivo', system-ui, sans-serif",
    fontSize: 12, fontWeight: 700, padding: '4px 10px', borderRadius: 3,
    cursor: 'pointer', transition: 'all 0.12s ease',
  },
  btnIcon: {
    border: 'none', background: 'transparent', color: '#6B6256',
    width: 30, height: 30, borderRadius: 3, fontSize: 14,
    cursor: 'pointer', transition: 'background 0.12s ease',
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  },

  /* Fila cambio de estado */
  cambioRow: {
    padding: 0, background: '#F5F0E8', borderBottom: '2px solid #C4B9A8',
  },
  cambioInner: {
    padding: '14px 20px', display: 'flex', flexDirection: 'column', gap: 10,
  },
  cambioLabel: {
    fontSize: 12, color: '#6B6256',
    fontFamily: "'Archivo', system-ui, sans-serif",
  },
  cambioFields: {
    display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap',
  },
  cambioSel: {
    border: '1px solid #DCD3C3', borderRadius: 3, padding: '6px 10px',
    fontSize: 12.5, fontFamily: "'Archivo', system-ui, sans-serif",
    background: '#FBF8F1', color: '#211C16', outline: 'none',
  },

  /* Modal */
  backdrop: {
    position: 'fixed', inset: 0, background: 'rgba(33,28,22,0.45)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    zIndex: 200, padding: 24, boxSizing: 'border-box',
  },
  modal: {
    background: '#FBF8F1', borderRadius: 6, width: '100%', maxWidth: 760,
    maxHeight: '90vh', display: 'flex', flexDirection: 'column',
    boxShadow: '0 24px 64px -16px rgba(33,28,22,0.5)',
    border: '1px solid #DCD3C3',
  },
  modalHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 24px 0' },
  modalTitle:  { margin: 0, fontFamily: "'Fraunces', Georgia, serif", fontSize: 20, fontWeight: 600, color: '#211C16' },
  closeBtn:    { border: 'none', background: 'transparent', color: '#6B6256', fontSize: 16, cursor: 'pointer', padding: '4px 8px', borderRadius: 3 },
  tabBar:      { display: 'flex', padding: '14px 24px 0', borderBottom: '1px solid #DCD3C3' },
  tabBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    border: 'none', background: 'transparent', color: '#6B6256',
    fontFamily: "'Archivo', system-ui, sans-serif",
    fontSize: 13, fontWeight: 600, padding: '8px 14px',
    cursor: 'pointer', borderBottom: '2px solid transparent',
    marginBottom: -1, transition: 'color 0.12s ease',
  },
  tabBtnActive: { color: '#7A2A28', borderBottomColor: '#7A2A28' },
  errDot:       { width: 6, height: 6, borderRadius: '50%', background: '#8A2D24', display: 'inline-block' },
  modalBody:    { flex: 1, overflowY: 'auto', padding: '20px 24px' },
  modalFooter:  {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '14px 24px', borderTop: '1px solid #DCD3C3',
    background: '#F5F0E8', borderRadius: '0 0 6px 6px',
  },
};

const fs = {
  grid:  { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px 16px' },
  label: { fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#6B6256' },
  input: {
    border: '1px solid #DCD3C3', borderRadius: 3, padding: '8px 10px',
    fontSize: 13, fontFamily: "'Archivo', system-ui, sans-serif",
    background: '#FBF8F1', color: '#211C16',
    outline: 'none', width: '100%', boxSizing: 'border-box',
  },
  inputErr:   { borderColor: '#E7C9C0', background: '#FEF7F5' },
  tituloCard: { background: '#F5F0E8', border: '1px solid #DCD3C3', borderRadius: 4, padding: '14px 16px' },
  tituloNum:  { fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#6B6256' },
  checkLabel: { display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 13, color: '#211C16', cursor: 'pointer', fontFamily: "'Archivo', system-ui, sans-serif" },
};
