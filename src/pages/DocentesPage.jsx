import { useState, useRef, useCallback } from 'react';

const pageCss = `
.doc-row:hover td { background: #F7F4EE !important; }
.doc-btn-icon:hover { background: #EDE6D8 !important; }
.doc-btn-primary:hover { background: #5C1F1D !important; }
.doc-btn-ghost:hover { background: #EDE6D8 !important; }
.doc-dropzone:hover { border-color: #7A2A28 !important; background: #F4ECE8 !important; }
`;

const TITULOS = ['Dr.', 'Mgter.', 'Lic.', 'Prof.', 'Ing.', 'Otro'];
const ESTADOS = ['Activo', 'Inactivo'];

const emptyForm = {
  apellido: '', nombre: '', dni: '', email: '', telefono: '',
  titulo: 'Mgter.', tituloCustom: '', especialidad: '',
  curriculumFile: null, curriculumName: '', estado: 'Activo',
};

function genId() { return Math.random().toString(36).slice(2, 9); }

const estadoBadge = (estado) => ({
  background: estado === 'Activo' ? '#ECF1EA' : '#EDEBE7',
  color: estado === 'Activo' ? '#3F6B4C' : '#6B6256',
  fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 3,
  fontFamily: "'Archivo', system-ui, sans-serif", letterSpacing: '0.02em', display: 'inline-block',
});

const s = {
  page: { padding: '32px 32px 64px', fontFamily: "'Archivo', system-ui, sans-serif", maxWidth: 1100 },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  titleRow: { display: 'flex', alignItems: 'center', gap: 10 },
  title: { fontSize: 22, fontWeight: 600, color: '#211C16', fontFamily: "'Fraunces', Georgia, serif", margin: 0 },
  countBadge: { fontSize: 11, fontWeight: 700, background: '#DCD3C3', color: '#6B6256', padding: '2px 8px', borderRadius: 10 },
  btnPrimary: {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    background: '#7A2A28', color: '#FBF8F1', border: 'none',
    padding: '8px 16px', borderRadius: 4, fontSize: 13, fontWeight: 600,
    cursor: 'pointer', fontFamily: "'Archivo', system-ui, sans-serif", transition: 'background 0.12s',
  },
  searchRow: { marginBottom: 16 },
  searchInput: {
    width: '100%', maxWidth: 320, padding: '8px 12px',
    border: '1px solid #DCD3C3', borderRadius: 4, background: '#FBF8F1',
    color: '#211C16', fontSize: 13, fontFamily: "'Archivo', system-ui, sans-serif",
    outline: 'none', boxSizing: 'border-box',
  },
  tableWrapper: { overflowX: 'auto', border: '1px solid #DCD3C3', borderRadius: 6 },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
  th: {
    padding: '10px 14px', background: '#F2EDE3', color: '#6B6256',
    fontWeight: 600, textAlign: 'left', fontSize: 11,
    letterSpacing: '0.05em', textTransform: 'uppercase',
    borderBottom: '1px solid #DCD3C3', whiteSpace: 'nowrap',
  },
  td: { padding: '10px 14px', color: '#211C16', borderBottom: '1px solid #EDE6D8', background: '#FBF8F1', verticalAlign: 'middle' },
  tdMuted: { padding: '10px 14px', color: '#6B6256', borderBottom: '1px solid #EDE6D8', background: '#FBF8F1', verticalAlign: 'middle' },
  actionRow: { display: 'flex', alignItems: 'center', gap: 4 },
  btnIcon: {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    background: 'transparent', border: '1px solid #DCD3C3', borderRadius: 3,
    cursor: 'pointer', padding: '5px 7px', color: '#6B6256', transition: 'background 0.12s',
    fontFamily: "'Archivo', system-ui, sans-serif", fontSize: 12,
  },
  btnDanger: {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    background: 'transparent', border: '1px solid #DCD3C3', borderRadius: 3,
    cursor: 'pointer', padding: '5px 7px', color: '#8A2D24', transition: 'background 0.12s',
    fontFamily: "'Archivo', system-ui, sans-serif", fontSize: 12,
  },
  confirmRow: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#6B6256' },
  confirmYes: { background: '#8A2D24', color: '#fff', border: 'none', borderRadius: 3, padding: '3px 8px', fontSize: 12, cursor: 'pointer', fontFamily: "'Archivo', system-ui, sans-serif", fontWeight: 600 },
  confirmNo: { background: 'transparent', color: '#6B6256', border: '1px solid #DCD3C3', borderRadius: 3, padding: '3px 8px', fontSize: 12, cursor: 'pointer', fontFamily: "'Archivo', system-ui, sans-serif" },
  emptyState: { padding: '64px 32px', textAlign: 'center', borderRadius: 6, border: '1px solid #DCD3C3', background: '#FBF8F1' },
  emptyIcon: { color: '#DCD3C3', marginBottom: 16 },
  emptyTitle: { fontSize: 16, fontWeight: 600, color: '#211C16', fontFamily: "'Fraunces', Georgia, serif", marginBottom: 6 },
  emptyText: { fontSize: 13, color: '#6B6256', marginBottom: 20 },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(33,28,22,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999, padding: 16 },
  modal: { background: '#FBF8F1', border: '1px solid #DCD3C3', borderRadius: 8, width: '100%', maxWidth: 560, maxHeight: '90vh', overflowY: 'auto', padding: 28, boxSizing: 'border-box' },
  modalTitle: { fontSize: 18, fontWeight: 600, color: '#211C16', fontFamily: "'Fraunces', Georgia, serif", marginBottom: 20 },
  fieldGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px 16px', marginBottom: 20 },
  fieldFull: { gridColumn: '1 / -1' },
  label: { display: 'block', fontSize: 11.5, fontWeight: 600, color: '#6B6256', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: 5 },
  input: { width: '100%', padding: '8px 10px', border: '1px solid #DCD3C3', borderRadius: 4, background: '#F2EDE3', color: '#211C16', fontSize: 13, fontFamily: "'Archivo', system-ui, sans-serif", outline: 'none', boxSizing: 'border-box' },
  inputError: { borderColor: '#8A2D24' },
  errorMsg: { fontSize: 11, color: '#8A2D24', marginTop: 3 },
  select: { width: '100%', padding: '8px 10px', border: '1px solid #DCD3C3', borderRadius: 4, background: '#F2EDE3', color: '#211C16', fontSize: 13, fontFamily: "'Archivo', system-ui, sans-serif", outline: 'none', boxSizing: 'border-box' },
  sectionDivider: { borderTop: '1px solid #DCD3C3', margin: '4px 0 18px' },
  sectionLabel: { fontSize: 12, fontWeight: 700, color: '#6B6256', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 12 },
  dropzone: {
    border: '1.5px dashed #DCD3C3', borderRadius: 5, padding: '20px',
    textAlign: 'center', cursor: 'pointer', background: '#F2EDE3',
    transition: 'border-color 0.15s, background 0.15s', marginBottom: 4,
  },
  dropzoneText: { fontSize: 12.5, color: '#6B6256', marginTop: 6 },
  fileInfo: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    background: '#F2EDE3', border: '1px solid #DCD3C3', borderRadius: 4,
    padding: '8px 12px', marginBottom: 4,
  },
  fileName: { fontSize: 12.5, color: '#211C16', display: 'flex', alignItems: 'center', gap: 6 },
  fileRemove: { background: 'none', border: 'none', cursor: 'pointer', color: '#8A2D24', fontSize: 14, fontWeight: 600, padding: '0 4px', lineHeight: 1 },
  fileNote: { fontSize: 10.5, color: '#A89B86', marginTop: 2 },
  modalFooter: { display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 },
  btnGhost: { background: 'transparent', border: '1px solid #DCD3C3', color: '#6B6256', padding: '8px 16px', borderRadius: 4, fontSize: 13, fontWeight: 500, cursor: 'pointer', fontFamily: "'Archivo', system-ui, sans-serif", transition: 'background 0.12s' },
  cvIcon: { color: '#7A2A28' },
};

function ModalForm({ editing, onSave, onClose }) {
  const init = editing
    ? { apellido: editing.apellido, nombre: editing.nombre, dni: editing.dni, email: editing.email || '', telefono: editing.telefono || '', titulo: TITULOS.includes(editing.titulo) ? editing.titulo : 'Otro', tituloCustom: TITULOS.includes(editing.titulo) ? '' : editing.titulo, especialidad: editing.especialidad || '', curriculumFile: editing.curriculumFile || null, curriculumName: editing.curriculumName || '', estado: editing.estado || 'Activo' }
    : { ...emptyForm };

  const [form, setForm] = useState(init);
  const [errors, setErrors] = useState({});
  const fileRef = useRef(null);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleFile = (file) => {
    if (!file) return;
    setForm((f) => ({ ...f, curriculumFile: file, curriculumName: file.name }));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const validate = () => {
    const e = {};
    if (!form.apellido.trim()) e.apellido = 'Requerido';
    if (!form.nombre.trim()) e.nombre = 'Requerido';
    if (!form.dni.trim()) e.dni = 'Requerido';
    return e;
  };

  const handleSave = () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    const titulo = form.titulo === 'Otro' ? form.tituloCustom || 'Otro' : form.titulo;
    onSave({ ...form, titulo });
  };

  const field = (key, label, placeholder, half) => (
    <div style={half ? {} : s.fieldFull}>
      <label style={s.label}>{label}{['apellido', 'nombre', 'dni'].includes(key) && ' *'}</label>
      <input
        style={{ ...s.input, ...(errors[key] ? s.inputError : {}) }}
        value={form[key]}
        onChange={set(key)}
        placeholder={placeholder}
      />
      {errors[key] && <div style={s.errorMsg}>{errors[key]}</div>}
    </div>
  );

  return (
    <div style={s.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={s.modal}>
        <div style={s.modalTitle}>{editing ? 'Editar docente' : 'Nuevo docente'}</div>
        <div style={s.fieldGrid}>
          {field('apellido', 'Apellido', 'Rodríguez', true)}
          {field('nombre', 'Nombre', 'Carlos', true)}
          <div>
            <label style={s.label}>Título</label>
            <select style={s.select} value={form.titulo} onChange={set('titulo')}>
              {TITULOS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          {form.titulo === 'Otro' ? (
            <div>
              <label style={s.label}>Título (especificar)</label>
              <input style={s.input} value={form.tituloCustom} onChange={set('tituloCustom')} placeholder="Ej: Esp." />
            </div>
          ) : (
            field('dni', 'DNI', '20123456', true)
          )}
          {form.titulo === 'Otro' && (
            <div>
              <label style={s.label}>DNI *</label>
              <input style={{ ...s.input, ...(errors.dni ? s.inputError : {}) }} value={form.dni} onChange={set('dni')} placeholder="20123456" />
              {errors.dni && <div style={s.errorMsg}>{errors.dni}</div>}
            </div>
          )}
          {field('especialidad', 'Especialidad', 'Ej: Finanzas Corporativas', true)}
          {field('email', 'Email', 'docente@fce.uncuyo.edu.ar', true)}
          {field('telefono', 'Teléfono', '+54 261 ...', true)}
          <div>
            <label style={s.label}>Estado</label>
            <select style={s.select} value={form.estado} onChange={set('estado')}>
              {ESTADOS.map((e) => <option key={e} value={e}>{e}</option>)}
            </select>
          </div>
        </div>

        <div style={s.sectionDivider} />
        <div style={s.sectionLabel}>Currículum Vitae</div>

        {form.curriculumName ? (
          <div style={s.fileInfo}>
            <span style={s.fileName}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="2" y="1" width="10" height="12" rx="1" stroke="#7A2A28" strokeWidth="1.2"/><line x1="4.5" y1="4.5" x2="9.5" y2="4.5" stroke="#7A2A28" strokeWidth="1" strokeLinecap="round"/><line x1="4.5" y1="6.5" x2="9.5" y2="6.5" stroke="#7A2A28" strokeWidth="1" strokeLinecap="round"/><line x1="4.5" y1="8.5" x2="7.5" y2="8.5" stroke="#7A2A28" strokeWidth="1" strokeLinecap="round"/></svg>
              {form.curriculumName}
            </span>
            <button style={s.fileRemove} title="Quitar archivo" onClick={() => setForm((f) => ({ ...f, curriculumFile: null, curriculumName: '' }))}>✕</button>
          </div>
        ) : (
          <div
            className="doc-dropzone"
            style={s.dropzone}
            onClick={() => fileRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M12 16V8M12 8l-3 3M12 8l3 3" stroke="#A89B86" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/><rect x="3" y="3" width="18" height="18" rx="3" stroke="#DCD3C3" strokeWidth="1.25"/></svg>
            <div style={s.dropzoneText}>Arrastrá un PDF o hacé clic para seleccionar</div>
            <input ref={fileRef} type="file" accept=".pdf" style={{ display: 'none' }} onChange={(e) => handleFile(e.target.files[0])} />
          </div>
        )}
        <div style={s.fileNote}>Archivo guardado localmente · no persistido aún</div>

        <div style={s.modalFooter}>
          <button className="doc-btn-ghost" style={s.btnGhost} onClick={onClose}>Cancelar</button>
          <button className="doc-btn-primary" style={s.btnPrimary} onClick={handleSave}>Guardar</button>
        </div>
      </div>
    </div>
  );
}

function DocentesPage() {
  const [docentes, setDocentes] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const filtered = docentes.filter((d) => {
    const q = search.toLowerCase();
    return d.apellido.toLowerCase().includes(q) || d.nombre.toLowerCase().includes(q) || d.dni.includes(q);
  });

  const openNew = () => { setEditing(null); setShowModal(true); };
  const openEdit = (d) => { setEditing(d); setShowModal(true); };
  const closeModal = () => { setShowModal(false); setEditing(null); };

  const handleSave = useCallback((form) => {
    if (editing) {
      setDocentes((ds) => ds.map((d) => d.id === editing.id ? { ...form, id: editing.id } : d));
    } else {
      setDocentes((ds) => [...ds, { ...form, id: genId() }]);
    }
    closeModal();
  }, [editing]);

  const handleDelete = (id) => {
    setDocentes((ds) => ds.filter((d) => d.id !== id));
    setDeleteConfirm(null);
  };

  return (
    <div style={s.page}>
      <style>{pageCss}</style>

      <div style={s.header}>
        <div style={s.titleRow}>
          <h1 style={s.title}>Docentes</h1>
          <span style={s.countBadge}>{docentes.length}</span>
        </div>
        <button className="doc-btn-primary" style={s.btnPrimary} onClick={openNew}>
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><line x1="6.5" y1="1" x2="6.5" y2="12" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/><line x1="1" y1="6.5" x2="12" y2="6.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/></svg>
          Nuevo docente
        </button>
      </div>

      <div style={s.searchRow}>
        <input
          style={s.searchInput}
          placeholder="Buscar por apellido, nombre o DNI..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {docentes.length === 0 ? (
        <div style={s.emptyState}>
          <div style={s.emptyIcon}>
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none"><rect x="4" y="12" width="28" height="22" rx="2" stroke="#DCD3C3" strokeWidth="2"/><line x1="10" y1="20" x2="26" y2="20" stroke="#DCD3C3" strokeWidth="2" strokeLinecap="round"/><line x1="10" y1="26" x2="20" y2="26" stroke="#DCD3C3" strokeWidth="2" strokeLinecap="round"/><circle cx="38" cy="16" r="6" stroke="#DCD3C3" strokeWidth="2"/><path d="M30 36c0-4.42 3.58-8 8-8s8 3.58 8 8" stroke="#DCD3C3" strokeWidth="2" strokeLinecap="round"/></svg>
          </div>
          <div style={s.emptyTitle}>Sin docentes registrados</div>
          <div style={s.emptyText}>Todavía no hay docentes en el sistema.</div>
          <button className="doc-btn-primary" style={s.btnPrimary} onClick={openNew}>Agregar el primer docente</button>
        </div>
      ) : (
        <div style={s.tableWrapper}>
          <table style={s.table}>
            <thead>
              <tr>
                <th style={s.th}>Apellido y Nombre</th>
                <th style={s.th}>Título</th>
                <th style={s.th}>Especialidad</th>
                <th style={s.th}>Email</th>
                <th style={s.th}>CV</th>
                <th style={s.th}>Estado</th>
                <th style={s.th}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((d) => (
                <tr key={d.id} className="doc-row">
                  <td style={s.td}>{d.apellido}, {d.nombre}</td>
                  <td style={s.tdMuted}>{d.titulo}</td>
                  <td style={s.tdMuted}>{d.especialidad || '—'}</td>
                  <td style={s.tdMuted}>{d.email || '—'}</td>
                  <td style={s.td}>
                    {d.curriculumName ? (
                      <span title={d.curriculumName} style={s.cvIcon}>
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="2" y="1" width="10" height="12" rx="1" stroke="#7A2A28" strokeWidth="1.2"/><line x1="4.5" y1="4.5" x2="9.5" y2="4.5" stroke="#7A2A28" strokeWidth="1" strokeLinecap="round"/><line x1="4.5" y1="6.5" x2="9.5" y2="6.5" stroke="#7A2A28" strokeWidth="1" strokeLinecap="round"/><line x1="4.5" y1="8.5" x2="7.5" y2="8.5" stroke="#7A2A28" strokeWidth="1" strokeLinecap="round"/></svg>
                      </span>
                    ) : (
                      <span style={{ color: '#DCD3C3' }}>—</span>
                    )}
                  </td>
                  <td style={s.td}><span style={estadoBadge(d.estado)}>{d.estado}</span></td>
                  <td style={s.td}>
                    {deleteConfirm === d.id ? (
                      <div style={s.confirmRow}>
                        <span>¿Eliminar?</span>
                        <button style={s.confirmYes} onClick={() => handleDelete(d.id)}>Sí</button>
                        <button style={s.confirmNo} onClick={() => setDeleteConfirm(null)}>No</button>
                      </div>
                    ) : (
                      <div style={s.actionRow}>
                        <button className="doc-btn-icon" style={s.btnIcon} title="Editar" onClick={() => openEdit(d)}>
                          <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M9.5 1.5l2 2-7 7H2.5v-2l7-7z" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round"/></svg>
                        </button>
                        <button className="doc-btn-icon" style={s.btnDanger} title="Eliminar" onClick={() => setDeleteConfirm(d.id)}>
                          <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M2 3.5h9M5 3.5V2h3v1.5M5.5 6v4M7.5 6v4M3 3.5l.5 7.5h6l.5-7.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round"/></svg>
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && search && (
                <tr>
                  <td colSpan={7} style={{ ...s.tdMuted, textAlign: 'center', padding: '24px' }}>
                    Sin resultados para "{search}"
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <ModalForm editing={editing} onSave={handleSave} onClose={closeModal} />
      )}
    </div>
  );
}

export default DocentesPage;
