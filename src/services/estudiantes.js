import { api } from './api';

function normalizeList(res) {
  const rows = res?.estudiantes ?? res?.data ?? res;
  return Array.isArray(rows) ? rows : [];
}

/* Recorta "1989-10-13T03:00:00.000Z" → "1989-10-13" para <input type="date"> */
function toDate(v) {
  if (!v) return '';
  return String(v).split('T')[0];
}

/* DB devuelve "F"/"M"; el form usa "Femenino"/"Masculino" */
function normGenero(v) {
  return { F: 'Femenino', M: 'Masculino' }[v] ?? v ?? '';
}

/* Pasa el valor tal cual — el form ya usa formas genereadas ("Soltero", "Soltera", "Solterx") */
function normEstadoCivil(v) {
  return v ?? '';
}

/*
 * Adapta un registro de la API al shape del formulario.
 * El endpoint /estudiantes devuelve campos planos (no anidados).
 * Los títulos se cargan aparte vía /personas/:id/titulos-*.
 */
export function apiToForm(r) {
  /* La inscripción puede venir plana o anidada (por si cambia el API) */
  const ins = r.inscripcion ?? r;
  return {
    id:                 r.id ?? r.persona_id,
    inscripcion_id:     r.inscripcion_id ?? ins.id ?? null,
    apellido_nombre:    r.apellido_nombre    ?? '',
    dni_pasaporte:      r.dni_pasaporte      ?? '',
    cuil:               r.cuil               ?? '',
    genero:             normGenero(r.genero  ?? ''),
    estado_civil:       normEstadoCivil(r.estado_civil ?? ''),
    fecha_nacimiento:   toDate(r.fecha_nacimiento),
    lugar_nacimiento:   r.lugar_nacimiento   ?? '',
    nacionalidad:       r.nacionalidad       ?? 'Argentina',
    correo_electronico: r.correo_electronico ?? '',
    domicilio:          r.domicilio          ?? '',
    localidad:          r.localidad          ?? '',
    provincia:          r.provincia          ?? 'Mendoza',
    codigo_postal:      r.codigo_postal      ?? '',
    lugar_trabajo:      r.lugar_trabajo      ?? '',
    fecha_ingreso:      toDate(r.fecha_ingreso),
    /* Inscripción */
    carrera_id:         r.carrera_id         ?? ins.carrera_id        ?? 1,
    cohorte:            String(r.cohorte     ?? ins.cohorte           ?? ''),
    estado_inscripcion: r.estado_inscripcion ?? ins.estado_inscripcion ?? ins.estado ?? 'activo',
    fecha_inscripcion:  toDate(r.fecha_inscripcion ?? ins.fecha_inscripcion),
    /* Carrera — campos que el API incluye vía JOIN */
    modalidad:      r.modalidad      ?? ins.modalidad      ?? '',
    propuesta:      r.propuesta      ?? r.codigo_carrera   ?? ins.propuesta ?? '',
    nombre_carrera: r.carrera        ?? r.nombre_carrera   ?? ins.carrera   ?? '',
    /* Títulos — se cargan por separado con personasService */
    titulos_grado:    [],
    titulos_posgrado: [],
  };
}

/* Body para POST /estudiantes — envía todos los campos; el server toma lo que necesita */
function createBody(f) {
  const body = {
    apellido_nombre:    f.apellido_nombre,
    dni_pasaporte:      f.dni_pasaporte,
    cohorte:            String(f.cohorte),
    carrera_id:         f.carrera_id,
    estado:             f.estado_inscripcion || 'activo',
  };
  /* Campos opcionales — solo incluir si tienen valor */
  const optional = ['cuil','genero','estado_civil','fecha_nacimiento','lugar_nacimiento',
    'nacionalidad','correo_electronico','domicilio','localidad','provincia',
    'codigo_postal','lugar_trabajo','fecha_ingreso','fecha_inscripcion','modalidad'];
  optional.forEach(k => { if (f[k]) body[k] = f[k]; });
  return body;
}

export const estudiantesService = {
  /** Lista/busca estudiantes. Query: nombre, modalidad, dni, cohorte, carrera_id, estado, limit, offset */
  list:     (params) => api.get('/estudiantes', params).then(normalizeList),

  /** Busca por DNI */
  getByDni: (dni)    => api.get(`/estudiantes/dni/${encodeURIComponent(dni)}`),

  /** Detalle con inscripción (sin títulos — cargar aparte via personasService) */
  getById:  (id)     => api.get(`/estudiantes/${id}`),

  /** Crea persona + rol estudiante + inscripción */
  create:   (form)   => api.post('/estudiantes', createBody(form)),

  /** Cambia el estado de la inscripción. estado: 'activo' | 'pasivo' */
  cambiarEstadoInscripcion: (estudianteId, inscripcionId, estado) =>
    api.patch(`/estudiantes/${estudianteId}/inscripciones/${inscripcionId}/estado`, { estado }),

  /** Registra la operación de baja o alta en el historial de la persona */
  registrarEstado: (personaId, { estado, motivo, fecha }) =>
    api.post(`/personas/${personaId}/registros-estado`, {
      estado,
      ...(motivo ? { motivo } : {}),
      ...(fecha  ? { fecha  } : {}),
    }),
};
