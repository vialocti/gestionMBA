import { api } from './api';

function normalizeList(res) {
  const rows = res?.docentes ?? res?.data ?? res;
  return Array.isArray(rows) ? rows : [];
}

function toDate(v) {
  if (!v) return '';
  return String(v).split('T')[0];
}

function normGenero(v) {
  return { F: 'Femenino', M: 'Masculino' }[v] ?? v ?? '';
}

export function apiToForm(r) {
  return {
    id:                 r.id ?? r.persona_id,
    apellido_nombre:    r.apellido_nombre    ?? '',
    dni_pasaporte:      r.dni_pasaporte      ?? '',
    cuil:               r.cuil               ?? '',
    genero:             normGenero(r.genero  ?? ''),
    estado_civil:       r.estado_civil       ?? '',
    fecha_nacimiento:   toDate(r.fecha_nacimiento),
    lugar_nacimiento:   r.lugar_nacimiento   ?? '',
    nacionalidad:       r.nacionalidad       ?? 'Argentina',
    correo_electronico: r.correo_electronico ?? '',
    domicilio:          r.domicilio          ?? '',
    localidad:          r.localidad          ?? '',
    provincia:          r.provincia          ?? 'Mendoza',
    codigo_postal:      r.codigo_postal      ?? '',
    lugar_trabajo:      r.lugar_trabajo      ?? '',
    estado:             r.estado             ?? 'activo',
    titulos_grado:    [],
    titulos_posgrado: [],
  };
}

function createBody(f) {
  const body = {
    apellido_nombre: f.apellido_nombre,
    dni_pasaporte:   f.dni_pasaporte,
    rol:             'docente',
  };
  const optional = [
    'cuil', 'genero', 'estado_civil', 'fecha_nacimiento', 'lugar_nacimiento',
    'nacionalidad', 'correo_electronico', 'domicilio', 'localidad', 'provincia',
    'codigo_postal', 'lugar_trabajo',
  ];
  optional.forEach(k => { if (f[k]) body[k] = f[k]; });
  return body;
}

export const docentesService = {
  /** Lista docentes. Params: nombre, dni, limit, offset */
  list:     (params) => api.get('/docentes', { rol: 'docente', ...params }).then(normalizeList),

  /** Busca por DNI */
  getByDni: (dni)    => api.get(`/docentes/dni/${encodeURIComponent(dni)}`),

  /** Detalle completo por persona_id */
  getById:  (id)     => api.get(`/docentes/${id}`),

  /** Crea persona + asigna rol docente */
  create:   (form)   => api.post('/docentes', createBody(form)),

  /** Actualiza datos personales */
  update:   (id, body) => api.put(`/docentes/${id}`, body),

  /** Lista materias asignadas al docente (activas y baja) */
  getMaterias:  (id)        => api.get(`/docentes/${id}/materias`),

  /** Vincula el docente a una materia. Body: { materia_id, carrera_id } */
  addMateria:   (id, body)  => api.post(`/docentes/${id}/materias`, body),

  /** Da de baja el vínculo docente-materia */
  bajaMateria:  (id, dmId)  => api.put(`/docentes/${id}/materias/${dmId}/baja`),
};
