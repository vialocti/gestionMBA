/* Base URL — sobreescribir con VITE_API_URL=http://... en .env.local */
const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

async function request(method, path, { body, params } = {}) {
  // Normalizamos para que new URL() no descarte el path del BASE (ej: "/api")
  const base = BASE.endsWith('/') ? BASE : BASE + '/';
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  const url = new URL(cleanPath, base);

  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
    }
  }
  const opts = { method, headers: {} };
  if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }

  const res = await fetch(url, opts);
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    let detalles;
    try { const j = await res.json(); msg = j.error ?? j.message ?? msg; detalles = j.detalles; } catch {}
    throw Object.assign(new Error(msg), { status: res.status, detalles });
  }

  const ct = res.headers.get('content-type') ?? '';
  return ct.includes('application/json') ? res.json() : res;
}

export const api = {
  get:    (path, params) => request('GET',    path, { params }),
  post:   (path, body)   => request('POST',   path, { body }),
  put:    (path, body)   => request('PUT',    path, { body }),
  patch:  (path, body)   => request('PATCH',  path, { body }),
  delete: (path)         => request('DELETE', path),
};