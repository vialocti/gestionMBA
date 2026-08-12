import { api } from './api';

/*
 * Datos personales compartidos por estudiantes y docentes.
 * Los títulos siempre se gestionan aquí, independientemente del rol.
 */

/* Filtra undefined para usar el COALESCE del servidor */
function clean(obj) {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== '')
  );
}

export const personasService = {
  /* Datos personales */
  create: (body)         => api.post('/personas', body),
  update: (id, body)     => api.put(`/personas/${id}`, clean(body)),

  /* Títulos de grado */
  getTitulosGrado:      (id)             => api.get(`/personas/${id}/titulos-grado`),
  addTituloGrado:       (id, body)       => api.post(`/personas/${id}/titulos-grado`, clean(body)),
  updateTituloGrado:    (id, tId, body)  => api.put(`/personas/${id}/titulos-grado/${tId}`, clean(body)),
  deleteTituloGrado:    (id, tId)        => api.delete(`/personas/${id}/titulos-grado/${tId}`),

  /* Títulos de posgrado */
  getTitulosPosgrado:   (id)             => api.get(`/personas/${id}/titulos-posgrado`),
  addTituloPosgrado:    (id, body)       => api.post(`/personas/${id}/titulos-posgrado`, clean(body)),
  updateTituloPosgrado: (id, tId, body)  => api.put(`/personas/${id}/titulos-posgrado/${tId}`, clean(body)),
  deleteTituloPosgrado: (id, tId)        => api.delete(`/personas/${id}/titulos-posgrado/${tId}`),
};

/* Helpers de mapeo título API → form */
export function apiTituloGrado(t) {
  return { tId: t.id, titulo: t.titulo ?? '', universidad: t.universidad ?? '', anio_egreso: t.anio_egreso ?? '' };
}
export function apiTituloPosgrado(t) {
  return { tId: t.id, titulo: t.titulo ?? '', universidad: t.universidad ?? '', anio_egreso: t.anio_egreso ?? '', estado: t.estado ?? 'en_curso', en_unc: t.en_unc ?? false, en_fce_unc: t.en_fce_unc ?? false };
}
