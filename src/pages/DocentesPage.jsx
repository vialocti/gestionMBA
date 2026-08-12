import { useState, useEffect, useRef } from 'react';
import { docentesService, apiToForm } from '../services/docentes';
import { personasService, apiTituloGrado, apiTituloPosgrado } from '../services/personas';
import { api } from '../services/api';

/* ── Constantes ─────────────────────────────────────────────────────────── */

const GENEROS = ['Masculino', 'Femenino', 'No binario', 'Otro', 'Prefiero no especificar'];

function getEstadosCiviles(genero) {
  if (genero === 'Masculino') return ['Soltero', 'Casado', 'Divorciado', 'Viudo', 'Conviviente'];
  if (genero === 'Femenino')  return ['Soltera', 'Casada', 'Divorciada', 'Viuda', 'Conviviente'];
  return ['Solterx', 'Casadx', 'Divorciadx', 'Viudx', 'Conviviente'];
}

const ESTADO_COLORS = {
  activo:   { bg: '#ECF1EA', color: '#3F6B4C' },
  inactivo: { bg: '#EDEAE4', color: '#6B6256' },
};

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
  lugar_trabajo: '',
  titulos_grado: [], titulos_posgrado: [],
};

const TABS_BASE = [
  { id: 'personal', label: 'Datos personales' },
  { id: 'titulos',  label: 'Título de grado' },
  { id: 'posgrado', label: 'Títulos de posgrado' },
];
const TABS_EDIT = [
  ...TABS_BASE,
  { id: 'materias',   label: 'Materias' },
  { id: 'curriculum', label: 'Currículum' },
];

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

/* ── Tabla ──────────────────────────────────────────────────────────────── */

function TablaDocentes({ rows, onEdit }) {
  if (rows.length === 0) {
    return (
      <div style={{ padding: '32px', textAlign: 'center', color: '#A89B86', fontSize: 13 }}>
        Sin docentes que coincidan con la búsqueda.
      </div>
    );
  }

  return (
    <div style={pg.tableWrap}>
      <table style={pg.table}>
        <thead>
          <tr>
            {['N°', 'Apellido y Nombre', 'DNI / Pasaporte', 'Email', 'Estado', ''].map(h => (
              <th key={h} style={{ ...pg.th, ...(h === 'N°' ? { width: 44, textAlign: 'center' } : {}) }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((d, idx) => {
            const sc = ESTADO_COLORS[d.estado] ?? ESTADO_COLORS.activo;
            return (
              <tr key={d.id} className="dp-row">
                <td style={{ ...pg.td, textAlign: 'center', color: '#B8AC9C', fontSize: 11.5 }}>
                  {idx + 1}
                </td>
                <td style={pg.td}>
                  <span style={pg.tdMain}>{d.apellido_nombre}</span>
                </td>
                <td style={pg.td}>{d.dni_pasaporte}</td>
                <td style={pg.td}>
                  {d.correo_electronico || <span style={{ color: '#C4B9A8' }}>—</span>}
                </td>
                <td style={pg.td}>
                  <span style={{ ...pg.badge, background: sc.bg, color: sc.color }}>
                    {d.estado === 'activo' ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td style={{ ...pg.td, ...pg.tdActions }}>
                  <button onClick={() => onEdit(d)} className="dp-icon" style={pg.btnIcon} title="Editar">✎</button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ── Página principal ───────────────────────────────────────────────────── */

export default function DocentesPage() {
  const [docentes,       setDocentes]       = useState(null);
  const [fetchErr,       setFetchErr]       = useState(null);
  const [search,         setSearch]         = useState('');
  const [showModal,      setShowModal]      = useState(false);
  const [editing,        setEditing]        = useState(null);
  const [form,           setForm]           = useState(EMPTY_FORM);
  const [tab,            setTab]            = useState('personal');
  const [errors,         setErrors]         = useState({});
  const [saving,         setSaving]         = useState(false);
  const [deletedGrado,   setDeletedGrado]   = useState([]);
  const [deletedPosgrado,setDeletedPosgrado]= useState([]);
  const [materias,       setMaterias]       = useState([]);
  const [allMaterias,    setAllMaterias]    = useState([]);
  const [nuevaMateriaId, setNuevaMateriaId] = useState('');
  const [materiasBajaId, setMateriasBajaId] = useState(null);
  const [materiasSaving, setMateriasSaving] = useState(false);
  const [materiasErr,    setMateriasErr]    = useState(null);
  const [cvFile,         setCvFile]         = useState(null);
  const cvRef = useRef(null);

  useEffect(() => {
    docentesService.list()
      .then(rows => setDocentes(rows.map(apiToForm)))
      .catch(err  => setFetchErr(err.message));
  }, []);

  const recargar = () =>
    docentesService.list()
      .then(rows => setDocentes(rows.map(apiToForm)))
      .catch(err  => setFetchErr(err.message));

  const sf = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const openNew = () => {
    setForm({ ...EMPTY_FORM, titulos_grado: [], titulos_posgrado: [] });
    setDeletedGrado([]); setDeletedPosgrado([]);
    setMaterias([]); setNuevaMateriaId(''); setMateriasBajaId(null); setMateriasErr(null);
    setCvFile(null);
    setEditing(null); setTab('personal'); setErrors({});
    setShowModal(true);
  };

  const openEdit = d => {
    const id = d.id ?? d.persona_id;
    setForm({ ...apiToForm(d), titulos_grado: [], titulos_posgrado: [] });
    setDeletedGrado([]); setDeletedPosgrado([]);
    setMaterias([]); setNuevaMateriaId(''); setMateriasBajaId(null); setMateriasErr(null);
    setCvFile(null);
    setEditing(id); setTab('personal'); setErrors({});
    setShowModal(true);
    const toArr = r => Array.isArray(r) ? r : Array.isArray(r?.data) ? r.data : Array.isArray(r?.titulos) ? r.titulos : [];
    Promise.all([
      docentesService.getById(id),
      personasService.getTitulosGrado(id),
      personasService.getTitulosPosgrado(id),
      docentesService.getMaterias(id),
      api.get('/materias', { carrera_id: 1 }),
    ]).then(([full, grado, posgrado, mats, allMats]) => {
      setForm({
        ...apiToForm(full),
        titulos_grado:    toArr(grado).map(apiTituloGrado),
        titulos_posgrado: toArr(posgrado).map(apiTituloPosgrado),
      });
      setMaterias(toArr(mats));
      setAllMaterias(toArr(allMats));
    }).catch(() => {});
  };

  const recargarMaterias = id =>
    docentesService.getMaterias(id)
      .then(r => setMaterias(Array.isArray(r?.data) ? r.data : Array.isArray(r) ? r : []))
      .catch(() => {});

  const handleAddMateria = async () => {
    if (!nuevaMateriaId) return;
    setMateriasSaving(true); setMateriasErr(null);
    try {
      await docentesService.addMateria(editing, { materia_id: Number(nuevaMateriaId), carrera_id: 1 });
      setNuevaMateriaId('');
      await recargarMaterias(editing);
    } catch (err) {
      setMateriasErr(err.message);
    } finally {
      setMateriasSaving(false);
    }
  };

  const handleBajaMateria = async dmId => {
    setMateriasSaving(true); setMateriasErr(null);
    try {
      await docentesService.bajaMateria(editing, dmId);
      setMateriasBajaId(null);
      await recargarMaterias(editing);
    } catch (err) {
      setMateriasErr(err.message);
    } finally {
      setMateriasSaving(false);
    }
  };

  const validate = () => {
    const e = {};
    if (!form.apellido_nombre.trim()) e.apellido_nombre = 'requerido';
    if (!form.dni_pasaporte.trim())   e.dni_pasaporte   = 'requerido';
    return e;
  };

  const save = async () => {
    const e = validate();
    if (Object.keys(e).length) {
      setErrors(e); setTab('personal'); return;
    }
    setSaving(true); setErrors({});
    try {
      let personaId = editing;

      if (editing === null) {
        const res = await docentesService.create(form);
        personaId = res.id ?? res.persona_id;
      } else {
        await personasService.update(personaId, {
          apellido_nombre:    form.apellido_nombre,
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
        });
      }

      for (const t of form.titulos_grado) {
        if (!t.titulo) continue;
        const body = { titulo: t.titulo, universidad: t.universidad, anio_egreso: t.anio_egreso };
        if (t.tId) await personasService.updateTituloGrado(personaId, t.tId, body);
        else       await personasService.addTituloGrado(personaId, body);
      }
      for (const tId of deletedGrado) await personasService.deleteTituloGrado(personaId, tId);

      for (const t of form.titulos_posgrado) {
        if (!t.titulo) continue;
        const body = { titulo: t.titulo, universidad: t.universidad, anio_egreso: t.anio_egreso, estado: t.estado, en_unc: t.en_unc, en_fce_unc: t.en_fce_unc };
        if (t.tId) await personasService.updateTituloPosgrado(personaId, t.tId, body);
        else       await personasService.addTituloPosgrado(personaId, body);
      }
      for (const tId of deletedPosgrado) await personasService.deleteTituloPosgrado(personaId, tId);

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

  const TABS     = editing !== null ? TABS_EDIT : TABS_BASE;
  const TAB_ORDER = TABS.map(t => t.id);
  const tabIdx = TAB_ORDER.indexOf(tab);
  const goPrev = () => setTab(TAB_ORDER[tabIdx - 1]);
  const goNext = () => setTab(TAB_ORDER[tabIdx + 1]);

  const rows = docentes ?? [];
  const filtered = rows.filter(d =>
    !search ||
    d.apellido_nombre.toLowerCase().includes(search.toLowerCase()) ||
    d.dni_pasaporte.includes(search)
  );

  const hasPersonalErr = !!(errors.apellido_nombre || errors.dni_pasaporte);

  return (
    <div style={pg.page}>
      <style>{css}</style>

      <div style={pg.header}>
        <div>
          <h1 style={pg.title}>Docentes</h1>
          <p style={pg.subtitle}>Gestión de docentes del programa</p>
        </div>
        <button onClick={openNew} className="dp-primary" style={pg.btnPrimary}>
          + Nuevo docente
        </button>
      </div>

      {fetchErr && (
        <div style={pg.fetchErrBar}>
          Error al conectar con el servidor: {fetchErr}
          <button onClick={recargar} style={pg.btnGhost} className="dp-ghost">Reintentar</button>
        </div>
      )}

      {docentes === null && !fetchErr && (
        <div style={pg.empty}>
          <span style={pg.spinner} />
          <p style={{ margin: 0, fontSize: 13, color: '#A89B86' }}>Cargando docentes…</p>
        </div>
      )}

      {docentes !== null && rows.length === 0 && (
        <div style={pg.empty}>
          <p style={pg.emptyTitle}>Todavía no hay docentes cargados</p>
          <p style={pg.emptySub}>Agregá el primer docente para comenzar.</p>
          <button onClick={openNew} className="dp-primary" style={pg.btnPrimary}>Agregar primer docente</button>
        </div>
      )}

      {docentes !== null && rows.length > 0 && (
        <>
          <div style={pg.toolbar}>
            <input
              type="search"
              placeholder="Buscar por apellido, nombre o DNI…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={pg.searchInput}
            />
            <span style={pg.count}>
              {filtered.length} de {rows.length} docente{rows.length !== 1 ? 's' : ''}
            </span>
          </div>
          <TablaDocentes rows={filtered} onEdit={openEdit} />
        </>
      )}

      {/* ── Modal ── */}
      {showModal && (
        <div style={pg.backdrop} onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div style={pg.modal}>

            <div style={pg.modalHeader}>
              <h2 style={pg.modalTitle}>{editing !== null ? 'Editar docente' : 'Nuevo docente'}</h2>
              <button onClick={() => setShowModal(false)} className="dp-ghost" style={pg.closeBtn}>✕</button>
            </div>

            <div style={pg.tabBar}>
              {TABS.map(t => (
                <button key={t.id} onClick={() => setTab(t.id)} className="dp-tab"
                  style={{ ...pg.tabBtn, ...(tab === t.id ? pg.tabBtnActive : {}) }}>
                  {t.label}
                  {t.id === 'personal' && hasPersonalErr && <span style={pg.errDot} />}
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
                    <FSel value={form.genero}
                      onChange={v => setForm(f => ({ ...f, genero: v, estado_civil: '' }))}
                      options={GENEROS} />
                  </Field>
                  <Field label="Estado civil">
                    <FSel value={form.estado_civil} onChange={v => sf('estado_civil', v)}
                      options={getEstadosCiviles(form.genero)} />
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
                      placeholder="docente@email.com" />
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
                        <button onClick={() => removeTitulo(i)} className="dp-icon" style={{ ...pg.btnIcon, color: '#8A2D24' }}>✕</button>
                      </div>
                      <div style={fs.grid}>
                        <Field label="Título obtenido" span2>
                          <FInput value={t.titulo} onChange={v => setTitulo(i,'titulo',v)} placeholder="Ej: Licenciado en Administración" />
                        </Field>
                        <Field label="Universidad">
                          <FInput value={t.universidad} onChange={v => setTitulo(i,'universidad',v)} placeholder="Ej: UNCUYO" />
                        </Field>
                        <Field label="Año de egreso">
                          <FInput type="number" value={t.anio_egreso} onChange={v => setTitulo(i,'anio_egreso',v)} placeholder="Ej: 2010" />
                        </Field>
                      </div>
                    </div>
                  ))}
                  <button onClick={addTitulo} className="dp-outline" style={pg.btnOutline}>+ Agregar título de grado</button>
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
                        <button onClick={() => removePosgrado(i)} className="dp-icon" style={{ ...pg.btnIcon, color: '#8A2D24' }}>✕</button>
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
                  <button onClick={addPosgrado} className="dp-outline" style={pg.btnOutline}>+ Agregar título de posgrado</button>
                </div>
              )}

              {tab === 'materias' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {/* Activas */}
                  {materias.filter(m => m.estado === 'Activo').length === 0 && (
                    <p style={{ fontSize: 13, color: '#A89B86', textAlign: 'center', padding: '16px 0', margin: 0 }}>
                      Sin materias asignadas actualmente.
                    </p>
                  )}
                  {materias.filter(m => m.estado === 'Activo').map(m => (
                    <div key={m.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#F5F0E8', border: '1px solid #DCD3C3', borderRadius: 4, padding: '10px 14px' }}>
                      <div>
                        <span style={{ fontWeight: 600, fontSize: 13, color: '#211C16' }}>{m.materia}</span>
                        {m.materia_codigo && <span style={{ fontSize: 11.5, color: '#A89B86', marginLeft: 8 }}>{m.materia_codigo}</span>}
                        {m.carrera && <span style={{ fontSize: 11.5, color: '#6B6256', marginLeft: 8 }}>· {m.carrera}</span>}
                      </div>
                      {materiasBajaId === m.id ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 12, color: '#8A2D24' }}>¿Dar de baja?</span>
                          <button className="dp-primary" style={{ ...pg.btnPrimary, padding: '5px 12px', fontSize: 12, background: '#8A2D24' }}
                            onClick={() => handleBajaMateria(m.id)} disabled={materiasSaving}>Sí</button>
                          <button className="dp-ghost" style={{ ...pg.btnGhost, padding: '4px 10px', fontSize: 12 }}
                            onClick={() => setMateriasBajaId(null)}>No</button>
                        </span>
                      ) : (
                        <button className="dp-icon" style={{ ...pg.btnIcon, color: '#8A2D24' }}
                          onClick={() => setMateriasBajaId(m.id)} title="Dar de baja">✕</button>
                      )}
                    </div>
                  ))}

                  {/* Agregar */}
                  <div style={{ borderTop: '1px solid #DCD3C3', paddingTop: 14 }}>
                    <p style={fs.label}>Agregar materia</p>
                    <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                      <select
                        value={nuevaMateriaId}
                        onChange={e => setNuevaMateriaId(e.target.value)}
                        style={{ ...fs.input, flex: 1 }}>
                        <option value="">— seleccionar materia —</option>
                        {allMaterias
                          .filter(m => !materias.some(dm => dm.materia_id === m.id && dm.estado === 'Activo'))
                          .map(m => (
                            <option key={m.id} value={m.id}>
                              {m.nombre}{m.periodo ? ` · ${m.periodo}` : ''}
                            </option>
                          ))
                        }
                      </select>
                      <button onClick={handleAddMateria} className="dp-primary" style={{ ...pg.btnPrimary, whiteSpace: 'nowrap' }}
                        disabled={!nuevaMateriaId || materiasSaving}>
                        {materiasSaving ? '…' : '+ Agregar'}
                      </button>
                    </div>
                    {materiasErr && <p style={{ fontSize: 11.5, color: '#8A2D24', margin: '6px 0 0' }}>Error: {materiasErr}</p>}
                  </div>

                  {/* Historial de bajas */}
                  {materias.filter(m => m.estado === 'Baja').length > 0 && (
                    <div style={{ borderTop: '1px solid #DCD3C3', paddingTop: 14 }}>
                      <p style={{ ...fs.label, marginBottom: 8 }}>Historial de bajas</p>
                      {materias.filter(m => m.estado === 'Baja').map(m => (
                        <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '6px 0', opacity: 0.55 }}>
                          <span style={{ fontSize: 12.5, color: '#6B6256', textDecoration: 'line-through' }}>{m.materia}</span>
                          {m.fecha_baja && <span style={{ fontSize: 11, color: '#A89B86' }}>baja: {m.fecha_baja?.split('T')[0]}</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'curriculum' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {cvFile ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#F5F0E8', border: '1px solid #DCD3C3', borderRadius: 4, padding: '12px 16px' }}>
                      <span style={{ fontSize: 13, color: '#211C16', display: 'flex', alignItems: 'center', gap: 8 }}>
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="2" y="1" width="10" height="12" rx="1" stroke="#7A2A28" strokeWidth="1.2"/><line x1="4.5" y1="4.5" x2="9.5" y2="4.5" stroke="#7A2A28" strokeWidth="1" strokeLinecap="round"/><line x1="4.5" y1="6.5" x2="9.5" y2="6.5" stroke="#7A2A28" strokeWidth="1" strokeLinecap="round"/><line x1="4.5" y1="8.5" x2="7.5" y2="8.5" stroke="#7A2A28" strokeWidth="1" strokeLinecap="round"/></svg>
                        {cvFile.name}
                      </span>
                      <button onClick={() => setCvFile(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8A2D24', fontSize: 16, padding: '0 4px' }}>✕</button>
                    </div>
                  ) : (
                    <div
                      onClick={() => cvRef.current?.click()}
                      onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) setCvFile(f); }}
                      onDragOver={e => e.preventDefault()}
                      className="dp-dropzone"
                      style={pg.dropzone}>
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="none"><path d="M12 16V8M12 8l-3 3M12 8l3 3" stroke="#A89B86" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/><rect x="3" y="3" width="18" height="18" rx="3" stroke="#DCD3C3" strokeWidth="1.25"/></svg>
                      <p style={{ margin: '8px 0 0', fontSize: 12.5, color: '#6B6256' }}>Arrastrá un PDF o hacé clic para seleccionar</p>
                      <input ref={cvRef} type="file" accept=".pdf" style={{ display: 'none' }} onChange={e => { if (e.target.files[0]) setCvFile(e.target.files[0]); }} />
                    </div>
                  )}
                  <p style={{ margin: 0, fontSize: 11.5, color: '#A89B86' }}>
                    El archivo se guarda localmente. La subida al servidor estará disponible próximamente.
                  </p>
                </div>
              )}

            </div>

            <div style={pg.modalFooter}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <button onClick={() => setShowModal(false)} className="dp-ghost" style={pg.btnGhost}>Cancelar</button>
                {errors._api && <span style={{ fontSize: 11.5, color: '#8A2D24' }}>Error: {errors._api}</span>}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {tabIdx > 0 && (
                  <button onClick={goPrev} className="dp-outline" style={pg.btnOutline}>← Anterior</button>
                )}
                {tabIdx < TAB_ORDER.length - 1 ? (
                  <button onClick={goNext} className="dp-primary" style={pg.btnPrimary}>Siguiente →</button>
                ) : (
                  <button onClick={save} className="dp-primary" style={pg.btnPrimary} disabled={saving}>
                    {saving ? 'Guardando…' : editing !== null ? 'Guardar cambios' : 'Registrar docente'}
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

/* ── CSS ────────────────────────────────────────────────────────────────── */

const css = `
@keyframes dp-spin { to { transform: rotate(360deg); } }
.dp-primary:hover   { background: #5C1F1D !important; transform: translateY(-1px); }
.dp-primary:active  { transform: translateY(0); }
.dp-ghost:hover     { border-color: #211C16 !important; color: #211C16 !important; }
.dp-outline:hover   { background: #EDE6D8 !important; }
.dp-icon:hover      { background: #EDE6D8 !important; }
.dp-tab:hover       { color: #211C16 !important; }
.dp-row:hover td    { background: #FAF6EE !important; }
.dp-dropzone:hover  { border-color: #7A2A28 !important; background: #F4ECE8 !important; }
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

  toolbar:     { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 },
  searchInput: {
    flex: 1, maxWidth: 360,
    border: '1px solid #DCD3C3', borderRadius: 3, padding: '8px 12px',
    fontSize: 13, fontFamily: "'Archivo', system-ui, sans-serif",
    background: '#FBF8F1', color: '#211C16', outline: 'none',
  },
  count: { fontSize: 12, color: '#A89B86', fontWeight: 500 },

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
  tdActions: { whiteSpace: 'nowrap', textAlign: 'right' },
  badge: {
    display: 'inline-block', padding: '3px 9px', borderRadius: 3,
    fontSize: 11, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase',
  },

  fetchErrBar: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
    background: '#F7EAE6', border: '1px solid #E7C9C0', borderRadius: 3,
    padding: '10px 14px', marginBottom: 16, fontSize: 13, color: '#8A2D24',
  },
  spinner: {
    display: 'block', width: 28, height: 28, borderRadius: '50%',
    border: '3px solid #DCD3C3', borderTopColor: '#7A2A28',
    animation: 'dp-spin 0.7s linear infinite',
  },
  empty:      { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '80px 24px', textAlign: 'center' },
  emptyTitle: { margin: 0, fontSize: 16, fontWeight: 600, color: '#6B6256' },
  emptySub:   { margin: 0, fontSize: 13, color: '#B8AC9C', maxWidth: 360 },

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
  btnIcon: {
    border: 'none', background: 'transparent', color: '#6B6256',
    width: 30, height: 30, borderRadius: 3, fontSize: 14,
    cursor: 'pointer', transition: 'background 0.12s ease',
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  },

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
  dropzone: {
    border: '1.5px dashed #DCD3C3', borderRadius: 5, padding: '32px 24px',
    textAlign: 'center', cursor: 'pointer', background: '#F5F0E8',
    transition: 'border-color 0.15s, background 0.15s',
    display: 'flex', flexDirection: 'column', alignItems: 'center',
  },
  modalFooter:  {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '14px 24px', borderTop: '1px solid #DCD3C3',
    background: '#F5F0E8', borderRadius: '0 0 6px 6px',
  },
};

const fs = {
  grid:      { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px 16px' },
  label:     { fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#6B6256' },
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
