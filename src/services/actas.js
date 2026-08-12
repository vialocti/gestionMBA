import { api } from './api';

export const actasService = {
  /**
   * Genera el acta en .docx a partir de los datos del alumno.
   * Devuelve la Response cruda (binario) para que el caller maneje la descarga.
   */
  generate: (body) => api.post('/generate-acta', body),

  /**
   * Genera el acta de comité en .docx a partir de los datos del alumno,
   * director, jurado titular/suplente y resolución.
   * Devuelve la Response cruda (binario) para que el caller maneje la descarga.
   */
  generateComite: (body) => api.post('/generate-acta-comite', body),
};
