import { useState, useCallback } from 'react';

const pageCss = `
.est-row:hover td { background: #F7F4EE !important; }
.est-btn-icon:hover { background: #EDE6D8 !important; }
.est-btn-primary:hover { background: #5C1F1D !important; }
.est-btn-ghost:hover { background: #EDE6D8 !important; }
`;

const COHORTES = ['2020', '2021', '2022', '2023', '2024', '2025'];
const ESTADOS = ['Activo', 'Inactivo', 'Egresado'];
const GENEROS = [{ value: 'M', label: 'Masculino' }, { value: 'F', label: 'Femenino' }, { value: 'X', label: 'No binario / Otro' }];

const emptyForm = { apellido: '', nombre: '', dni: '', email: '', telefono: '', cohorte: '2024', genero: 'M', estado: 'Activo' };

function genId() {
  return Math.random().toString(36).slice(2, 9);
}

const estadoBadge = (estado) => {
  const map = {
    Activo: { background: '#ECF1EA', color: '#3F6B4C' },
    Inactivo: { background: '#EDEBE7', color: '#6B6256' },
    Egresado: { background: '#F4ECE8', color: '#7A2A28' },
  };
  return {
    ...map[estado],
    fontSize: 11,
    fontWeight: 600,
    padding: '2px 8px',
    borderRadius: 3,
    fontFamily: "'Archivo', system-ui, sans-serif",
    letterSpacing: '0.02em',
    display: 'inline-block',
  };
};

const s = {
  page: {
    padding: '32px 32px 64px',
    fontFamily: "'Archivo', system-ui, sans-serif",
    maxWidth: 1100,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  titleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: 600,
    color: '#211C16',
    fontFamily: "'Fraunces', Georgia, serif",
    margin: 0,
  },
  countBadge: {
    fontSize: 11,
    fontWeight: 700,
    background: '#DCD3C3',
    color: '#6B6256',
    padding: '2px 8px',
    borderRadius: 10,
  },
  btnPrimary: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    background: '#7A2A28',
    color: '#FBF8F1',
    border: 'none',
    padding: '8px 16px',
    borderRadius: 4,
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    fontFamily: "'Archivo', system-ui, sans-serif",
    transition: 'background 0.12s',
  },
  searchRow: {
    marginBottom: 16,
  },
  searchInput: {
    width: '100%',
    maxWidth: 320,
    padding: '8px 12px',
    border: '1px solid #DCD3C3',
    borderRadius: 4,
    background: '#FBF8F1',
    color: '#211C16',
    fontSize: 13,
    fontFamily: "'Archivo', system-ui, sans-serif",
    outline: 'none',
    boxSizing: 'border-box',
  },
  tableWrapper: {
    overflowX: 'auto',
    border: '1px solid #DCD3C3',
    borderRadius: 6,
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: 13,
  },
  th: {
    padding: '10px 14px',
    background: '#F2EDE3',
    color: '#6B6256',
    fontWeight: 600,
    textAlign: 'left',
    fontSize: 11,
    letterSpacing: '0.05em',
    textTransform: 'uppercase',
    borderBottom: '1px solid #DCD3C3',
    whiteSpace: 'nowrap',
  },
  td: {
    padding: '10px 14px',
    color: '#211C16',
    borderBottom: '1px solid #EDE6D8',
    background: '#FBF8F1',
    verticalAlign: 'middle',
  },
  tdMuted: {
    padding: '10px 14px',
    color: '#6B6256',
    borderBottom: '1px solid #EDE6D8',
    background: '#FBF8F1',
    verticalAlign: 'middle',
  },
  actionRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
  },
  btnIcon: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'transparent',
    border: '1px solid #DCD3C3',
    borderRadius: 3,
    cursor: 'pointer',
    padding: '5px 7px',
    color: '#6B6256',
    transition: 'background 0.12s',
    fontFamily: "'Archivo', system-ui, sans-serif",
    fontSize: 12,
  },
  btnDanger: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'transparent',
    border: '1px solid #DCD3C3',
    borderRadius: 3,
    cursor: 'pointer',
    padding: '5px 7px',
    color: '#8A2D24',
    transition: 'background 0.12s',
    fontFamily: "'Archivo', system-ui, sans-serif",
    fontSize: 12,
  },
  confirmRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    fontSize: 12,
    color: '#6B6256',
  },
  confirmYes: {
    background: '#8A2D24',
    color: '#fff',
    border: 'none',
    borderRadius: 3,
    padding: '3px 8px',
    fontSize: 12,
    cursor: 'pointer',
    fontFamily: "'Archivo', system-ui, sans-serif",
    fontWeight: 600,
  },
  confirmNo: {
    background: 'transparent',
    color: '#6B6256',
    border: '1px solid #DCD3C3',
    borderRadius: 3,
    padding: '3px 8px',
    fontSize: 12,
    cursor: 'pointer',
    fontFamily: "'Archivo', system-ui, sans-serif",
  },
  emptyState: {
    padding: '64px 32px',
    textAlign: 'center',
    borderRadius: 6,
    border: '1px solid #DCD3C3',
    background: '#FBF8F1',
  },
  emptyIcon: {
    color: '#DCD3C3',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: 600,
    color: '#211C16',
    fontFamily: "'Fraunces', Georgia, serif",
    marginBottom: 6,
  },
  emptyText: {
    fontSize: 13,
    color: '#6B6256',
    marginBottom: 20,
  },
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(33,28,22,0.45)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
    padding: 16,
  },
  modal: {
    background: '#FBF8F1',
    border: '1px solid #DCD3C3',
    borderRadius: 8,
    width: '100%',
    maxWidth: 520,
    maxHeight: '90vh',
    overflowY: 'auto',
    padding: 28,
    boxSizing: 'border-box',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 600,
    color: '#211C16',
    fontFamily: "'Fraunces', Georgia, serif",
    marginBottom: 20,
  },
  fieldGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '14px 16px',
    marginBottom: 20,
  },
  fieldFull: {
    gridColumn: '1 / -1',
  },
  label: {
    display: 'block',
    fontSize: 11.5,
    fontWeight: 600,
    color: '#6B6256',
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
    marginBottom: 5,
  },
  input: {
    width: '100%',
    padding: '8px 10px',
    border: '1px solid #DCD3C3',
    borderRadius: 4,
    background: '#F2EDE3',
    color: '#211C16',
    fontSize: 13,
    fontFamily: "'Archivo', system-ui, sans-serif",
    outline: 'none',
    boxSizing: 'border-box',
  },
  inputError: {
    borderColor: '#8A2D24',
  },
  errorMsg: {
    fontSize: 11,
    color: '#8A2D24',
    marginTop: 3,
  },
  select: {
    width: '100%',
    padding: '8px 10px',
    border: '1px solid #DCD3C3',
    borderRadius: 4,
    background: '#F2EDE3',
    color: '#211C16',
    fontSize: 13,
    fontFamily: "'Archivo', system-ui, sans-serif",
    outline: 'none',
    boxSizing: 'border-box',
  },
  modalFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 4,
  },
  btnGhost: {
    background: 'transparent',
    border: '1px solid #DCD3C3',
    color: '#6B6256',
    padding: '8px 16px',
    borderRadius: 4,
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
    fontFamily: "'Archivo', system-ui, sans-serif",
    transition: 'background 0.12s',
  },
};

function ModalForm({ editing, onSave, onClose }) {
  const [form, setForm] = useState(
    editing
      ? { apellido: editing.apellido, nombre: editing.nombre, dni: editing.dni, email: editing.email || '', telefono: editing.telefono || '', cohorte: editing.cohorte || '2024', genero: editing.genero || 'M', estado: editing.estado || 'Activo' }
      : { ...emptyForm }
  );
  const [errors, setErrors] = useState({});

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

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
    onSave(form);
  };

  const field = (key, label, placeholder, half) => (
    <div style={half ? {} : s.fieldFull}>
      <label style={s.label}>{label}{['apellido','nombre','dni'].includes(key) && ' *'}</label>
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
        <div style={s.modalTitle}>{editing ? 'Editar estudiante' : 'Nuevo estudiante'}</div>
        <div style={s.fieldGrid}>
          {field('apellido', 'Apellido', 'García', true)}
          {field('nombre', 'Nombre', 'María', true)}
          {field('dni', 'DNI', '20123456', true)}
          {field('email', 'Email', 'maria@email.com', true)}
          {field('telefono', 'Teléfono', '+54 261 ...', true)}
          <div>
            <label style={s.label}>Cohorte</label>
            <select style={s.select} value={form.cohorte} onChange={set('cohorte')}>
              {COHORTES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label style={s.label}>Género</label>
            <select style={s.select} value={form.genero} onChange={set('genero')}>
              {GENEROS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
            </select>
          </div>
          <div>
            <label style={s.label}>Estado</label>
            <select style={s.select} value={form.estado} onChange={set('estado')}>
              {ESTADOS.map((e) => <option key={e} value={e}>{e}</option>)}
            </select>
          </div>
        </div>
        <div style={s.modalFooter}>
          <button className="est-btn-ghost" style={s.btnGhost} onClick={onClose}>Cancelar</button>
          <button className="est-btn-primary" style={s.btnPrimary} onClick={handleSave}>Guardar</button>
        </div>
      </div>
    </div>
  );
}

function EstudiantesPage() {
  const [students, setStudents] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const filtered = students.filter((st) => {
    const q = search.toLowerCase();
    return (
      st.apellido.toLowerCase().includes(q) ||
      st.nombre.toLowerCase().includes(q) ||
      st.dni.includes(q)
    );
  });

  const openNew = () => { setEditing(null); setShowModal(true); };
  const openEdit = (st) => { setEditing(st); setShowModal(true); };
  const closeModal = () => { setShowModal(false); setEditing(null); };

  const handleSave = useCallback((form) => {
    if (editing) {
      setStudents((ss) => ss.map((s) => s.id === editing.id ? { ...form, id: editing.id } : s));
    } else {
      setStudents((ss) => [...ss, { ...form, id: genId() }]);
    }
    closeModal();
  }, [editing]);

  const handleDelete = (id) => {
    setStudents((ss) => ss.filter((s) => s.id !== id));
    setDeleteConfirm(null);
  };

  return (
    <div style={s.page}>
      <style>{pageCss}</style>

      <div style={s.header}>
        <div style={s.titleRow}>
          <h1 style={s.title}>Estudiantes</h1>
          <span style={s.countBadge}>{students.length}</span>
        </div>
        <button className="est-btn-primary" style={s.btnPrimary} onClick={openNew}>
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><line x1="6.5" y1="1" x2="6.5" y2="12" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/><line x1="1" y1="6.5" x2="12" y2="6.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/></svg>
          Nuevo estudiante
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

      {students.length === 0 ? (
        <div style={s.emptyState}>
          <div style={s.emptyIcon}>
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none"><circle cx="24" cy="18" r="9" stroke="#DCD3C3" strokeWidth="2"/><path d="M8 42c0-8.84 7.16-16 16-16s16 7.16 16 16" stroke="#DCD3C3" strokeWidth="2" strokeLinecap="round"/></svg>
          </div>
          <div style={s.emptyTitle}>Sin estudiantes registrados</div>
          <div style={s.emptyText}>Todavía no hay estudiantes en el sistema.</div>
          <button className="est-btn-primary" style={s.btnPrimary} onClick={openNew}>Agregar el primer estudiante</button>
        </div>
      ) : (
        <div style={s.tableWrapper}>
          <table style={s.table}>
            <thead>
              <tr>
                <th style={s.th}>Apellido y Nombre</th>
                <th style={s.th}>DNI</th>
                <th style={s.th}>Cohorte</th>
                <th style={s.th}>Email</th>
                <th style={s.th}>Estado</th>
                <th style={s.th}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((st) => (
                <tr key={st.id} className="est-row">
                  <td style={s.td}>{st.apellido}, {st.nombre}</td>
                  <td style={s.tdMuted}>{st.dni}</td>
                  <td style={s.tdMuted}>{st.cohorte}</td>
                  <td style={s.tdMuted}>{st.email || '—'}</td>
                  <td style={s.td}><span style={estadoBadge(st.estado)}>{st.estado}</span></td>
                  <td style={s.td}>
                    {deleteConfirm === st.id ? (
                      <div style={s.confirmRow}>
                        <span>¿Eliminar?</span>
                        <button style={s.confirmYes} onClick={() => handleDelete(st.id)}>Sí</button>
                        <button style={s.confirmNo} onClick={() => setDeleteConfirm(null)}>No</button>
                      </div>
                    ) : (
                      <div style={s.actionRow}>
                        <button className="est-btn-icon" style={s.btnIcon} title="Editar" onClick={() => openEdit(st)}>
                          <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M9.5 1.5l2 2-7 7H2.5v-2l7-7z" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round"/></svg>
                        </button>
                        <button className="est-btn-icon" style={s.btnDanger} title="Eliminar" onClick={() => setDeleteConfirm(st.id)}>
                          <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M2 3.5h9M5 3.5V2h3v1.5M5.5 6v4M7.5 6v4M3 3.5l.5 7.5h6l.5-7.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round"/></svg>
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && search && (
                <tr>
                  <td colSpan={6} style={{ ...s.tdMuted, textAlign: 'center', padding: '24px' }}>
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

export default EstudiantesPage;
