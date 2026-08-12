import { useState, useRef, useCallback, useEffect } from 'react';
import mammoth from 'mammoth';

const WEBHOOK_URL_DEFAULT = 'https://desarrolloautomatizacion.fce.uncu.edu.ar/webhook/inicio-generacion-acta';
const MAX_SIZE = 10 * 1024 * 1024;

const FORMAT_EXT = {
  PDF: ['pdf'],
  SCAN: ['jpg', 'jpeg', 'png'],
  DOCX: ['docx'],
};

const FORMAT_LABEL = {
  PDF: 'Documento PDF',
  SCAN: 'Escaneado / Imagen',
  DOCX: 'Microsoft Word (DOCX)',
};

const fmtSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const extOf = (name) => (name.split('.').pop() || '').toLowerCase();

const Seal = () => (
  <svg viewBox="0 0 120 120" width="68" height="68" aria-hidden="true">
    <defs>
      <path id="sealTop" d="M 20,60 A 40,40 0 0 1 100,60" />
    </defs>
    <circle cx="60" cy="60" r="57" fill="none" stroke="var(--accent)" strokeWidth="1.25" />
    <circle cx="60" cy="60" r="49" fill="none" stroke="var(--accent)" strokeWidth="0.6" />
    <text fill="var(--accent)" style={{ font: '600 8.5px var(--ui)', letterSpacing: '2.2px' }}>
      <textPath href="#sealTop" startOffset="50%" textAnchor="middle">COMISIÓN ACADÉMICA</textPath>
    </text>
    <text x="60" y="74" textAnchor="middle" fill="var(--accent)"
      style={{ font: '700 34px var(--display)' }}>CA</text>
    <circle cx="60" cy="92" r="1.6" fill="var(--accent)" />
    <circle cx="52" cy="91" r="1" fill="var(--accent)" opacity="0.6" />
    <circle cx="68" cy="91" r="1" fill="var(--accent)" opacity="0.6" />
  </svg>
);

const DocIcon = ({ dim = false }) => (
  <svg width="36" height="36" viewBox="0 0 24 24" fill="none" aria-hidden="true"
    style={{ opacity: dim ? 0.35 : 1 }}>
    <path d="M14 3v4a1 1 0 0 0 1 1h4" stroke="var(--accent)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" stroke="var(--accent)" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M12 11v5m0-5-2 2m2-2 2 2" stroke="var(--accent)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ActaIcon = () => (
  <svg width="36" height="36" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ opacity: 0.35 }}>
    <path d="M14 3v4a1 1 0 0 0 1 1h4" stroke="var(--accent)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" stroke="var(--accent)" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M9 13h6M9 17h4" stroke="var(--accent)" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

/* ── Visor del documento de pedido ─────────────────────────────────────── */

const DocumentViewer = ({ file, fileUrl, format }) => {
  if (!file || !fileUrl) {
    return (
      <div style={vStyles.placeholder}>
        <DocIcon dim />
        <p style={vStyles.phText}>Seleccioná un documento para ver la vista previa</p>
      </div>
    );
  }

  if (format === 'SCAN') {
    return (
      <img src={fileUrl} alt={file.name} style={vStyles.fill} />
    );
  }

  if (format === 'PDF') {
    return (
      <iframe src={fileUrl} style={vStyles.iframe} title="Vista previa del documento" />
    );
  }

  // DOCX — no preview
  return (
    <div style={vStyles.placeholder}>
      <div style={vStyles.badgeXL}>DOCX</div>
      <p style={{ ...vStyles.phText, fontWeight: 600, marginTop: 12 }}>{file.name}</p>
      <p style={vStyles.phHint}>Vista previa no disponible para documentos Word</p>
    </div>
  );
};

/* ── Visor del acta generada ───────────────────────────────────────────── */

const ResultViewer = ({ status, result, resultBlob, errorInfo, onReset, onRetry }) => {
  if (status === 'idle') {
    return (
      <div style={vStyles.placeholder}>
        <ActaIcon />
        <p style={vStyles.phText}>El acta generada aparecerá aquí</p>
        <p style={vStyles.phHint}>Subí un documento y envialo para procesar</p>
      </div>
    );
  }

  if (status === 'uploading') {
    return (
      <div style={vStyles.placeholder}>
        <span className="acta-spin" style={vStyles.bigSpinner} />
        <p style={{ ...vStyles.phText, marginTop: 20 }}>Procesando documento…</p>
        <p style={vStyles.phHint}>El flujo n8n está analizando el pedido</p>
      </div>
    );
  }

  if (status === 'success') {
    // Respuesta binaria PDF — mostrar en visor
    if (resultBlob?.type === 'pdf') {
      return (
        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
          <div style={vStyles.blobBar}>
            <span style={{ ...st.badge, ...st.badgeOk }}>Acta generada</span>
            <a href={resultBlob.url} download={resultBlob.filename} style={vStyles.downloadLink}>
              ↓ Descargar PDF
            </a>
          </div>
          <iframe src={resultBlob.url} style={{ flex: 1, border: 'none', display: 'block' }} title="Acta generada" />
        </div>
      );
    }

    // Respuesta binaria DOCX
    if (resultBlob?.type === 'docx') {
      // Si la conversión HTML funcionó, mostrar en visor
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
          <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
            <div style={vStyles.blobBar}>
              <span style={{ ...st.badge, ...st.badgeOk }}>Acta generada</span>
              <a href={resultBlob.url} download={resultBlob.filename} style={vStyles.downloadLink}>
                ↓ Descargar DOCX
              </a>
            </div>
            <iframe srcDoc={srcDoc} style={{ flex: 1, border: 'none', display: 'block' }}
              title="Acta generada" sandbox="allow-same-origin" />
          </div>
        );
      }
      // Fallback si mammoth falla: panel de descarga
      return (
        <div style={{ ...vStyles.resultPanel, background: 'var(--success-bg)', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ ...st.badge, ...st.badgeOk, marginBottom: 16 }}>Acta generada</span>
          <div style={vStyles.badgeXL}>DOCX</div>
          <p style={{ ...vStyles.phText, fontWeight: 600, marginTop: 12 }}>{resultBlob.filename}</p>
          <p style={vStyles.phHint}>Vista previa no disponible. Descargá el archivo para abrirlo en Word.</p>
          <a href={resultBlob.url} download={resultBlob.filename} style={{ ...vStyles.downloadLink, marginTop: 12, fontSize: 13 }}>
            ↓ Descargar DOCX
          </a>
        </div>
      );
    }

    // Respuesta JSON con URL de documento
    const docUrl = result?.url || result?.acta_url || result?.pdf_url || result?.document_url;
    if (docUrl) {
      return <iframe src={docUrl} style={vStyles.iframe} title="Acta generada" />;
    }

    // Respuesta JSON sin URL (ej: workflow envía por email y devuelve metadata)
    return (
      <div style={{ ...vStyles.resultPanel, background: 'var(--success-bg)' }}>
        <span style={{ ...st.badge, ...st.badgeOk }}>Acta generada</span>
        <p style={{ ...st.panelLead, marginTop: 14 }}>
          El acta fue creada y enviada
          {result?.enviado_a ? <> a <strong>{result.enviado_a}</strong></> : ''} para control.
        </p>
        {result?.alumno && (
          <dl style={st.dl}>
            <div style={st.dlRow}>
              <dt style={st.dt}>Alumno</dt>
              <dd style={st.dd}>{result.alumno}</dd>
            </div>
            {result?.timestamp && (
              <div style={st.dlRow}>
                <dt style={st.dt}>Procesado</dt>
                <dd style={st.dd}>{new Date(result.timestamp).toLocaleString('es-AR')}</dd>
              </div>
            )}
          </dl>
        )}
        <button onClick={onReset} style={{ ...st.ghostBtn, marginTop: 'auto' }} className="acta-ghost">
          Cargar otro documento
        </button>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div style={{ ...vStyles.resultPanel, background: 'var(--error-bg)' }}>
        <span style={{ ...st.badge, ...st.badgeErr }}>
          {errorInfo?.type === 'validation' ? 'Faltan datos en el documento' : 'No se pudo procesar'}
        </span>
        {errorInfo?.type === 'validation' ? (
          <>
            <p style={{ ...st.panelLead, marginTop: 14 }}>
              Revisá el documento de pedido: estos campos no se pudieron leer o son inválidos.
            </p>
            <ul style={st.errList}>
              {errorInfo.errores.map((e, i) => (
                <li key={i} style={st.errItem}>
                  <span style={st.errDot} aria-hidden="true" />
                  {e}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p style={{ ...st.panelLead, marginTop: 14 }}>{errorInfo?.message}</p>
        )}
        <button onClick={onRetry} style={{ ...st.ghostBtn, marginTop: 'auto' }} className="acta-ghost">
          Volver a intentar
        </button>
      </div>
    );
  }

  return null;
};

/* ── Helpers ───────────────────────────────────────────────────────────── */

const getFilenameFromHeaders = (res, fallback) => {
  const cd = res.headers.get('content-disposition') || '';
  const m = cd.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/i);
  return m ? m[1].replace(/['"]/g, '') : fallback;
};

/* ── Componente principal ──────────────────────────────────────────────── */

const FileUpload = ({ webhookUrl = WEBHOOK_URL_DEFAULT }) => {
  const [file, setFile] = useState(null);
  const [fileUrl, setFileUrl] = useState(null);
  const [format, setFormat] = useState('PDF');
  const [status, setStatus] = useState('idle');
  const [result, setResult] = useState(null);
  const [resultBlob, setResultBlob] = useState(null); // { url, type, filename }
  const [errorInfo, setErrorInfo] = useState(null);
  const [notice, setNotice] = useState(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);
  // Refs to track object URLs so we can revoke them without stale closures
  const fileUrlRef = useRef(null);
  const resultBlobUrlRef = useRef(null);

  // Revoke all object URLs on unmount — no setState, just cleanup
  useEffect(() => {
    return () => {
      if (fileUrlRef.current) URL.revokeObjectURL(fileUrlRef.current);
      if (resultBlobUrlRef.current) URL.revokeObjectURL(resultBlobUrlRef.current);
    };
  }, []);

  const setFileWithUrl = useCallback((f) => {
    if (fileUrlRef.current) URL.revokeObjectURL(fileUrlRef.current);
    if (f) {
      const url = URL.createObjectURL(f);
      fileUrlRef.current = url;
      setFileUrl(url);
    } else {
      fileUrlRef.current = null;
      setFileUrl(null);
    }
  }, []);

  const clearResultBlob = () => {
    if (resultBlobUrlRef.current) URL.revokeObjectURL(resultBlobUrlRef.current);
    resultBlobUrlRef.current = null;
    setResultBlob(null);
  };

  const acceptFile = useCallback((f) => {
    if (!f) return;
    setNotice(null);
    if (f.size > MAX_SIZE) {
      setNotice(`El archivo supera el máximo de ${fmtSize(MAX_SIZE)}.`);
      return;
    }
    const ext = extOf(f.name);
    const detected = Object.keys(FORMAT_EXT).find((k) => FORMAT_EXT[k].includes(ext));
    if (detected) {
      setFormat(detected);
    } else {
      setNotice('Extensión no reconocida. Usá PDF, DOCX, JPG o PNG.');
      return;
    }
    setFileWithUrl(f);
    setFile(f);
    setStatus('idle');
    setResult(null);
    clearResultBlob();
    setErrorInfo(null);
  }, [setFileWithUrl]);

  const handleInput = (e) => {
    if (e.target.files.length > 0) acceptFile(e.target.files[0]);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length > 0) acceptFile(e.dataTransfer.files[0]);
  };

  const removeFile = () => {
    setFileWithUrl(null);
    setFile(null);
    setResult(null);
    clearResultBlob();
    setErrorInfo(null);
    setNotice(null);
    setStatus('idle');
    if (inputRef.current) inputRef.current.value = '';
  };

  const reset = () => {
    setFileWithUrl(null);
    setFile(null);
    setResult(null);
    clearResultBlob();
    setErrorInfo(null);
    setNotice(null);
    setStatus('idle');
    if (inputRef.current) inputRef.current.value = '';
  };

  const send = async () => {
    if (!file) return;
    setStatus('uploading');
    setErrorInfo(null);
    setResult(null);
    clearResultBlob();
    setNotice(null);

    const formData = new FormData();
    formData.append('data', file);
    formData.append('format', format);

    try {
      const res = await fetch(webhookUrl, { method: 'POST', body: formData });
      const ct = res.headers.get('content-type') || '';

      if (res.ok) {
        if (ct.startsWith('application/pdf')) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          resultBlobUrlRef.current = url;
          setResultBlob({ url, type: 'pdf', filename: getFilenameFromHeaders(res, 'acta_generada.pdf') });
          setStatus('success');
        } else if (ct.includes('openxmlformats') || ct.includes('msword')) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          resultBlobUrlRef.current = url;
          const filename = getFilenameFromHeaders(res, 'acta_generada.docx');
          let html = null;
          try {
            const arrayBuffer = await blob.arrayBuffer();
            const converted = await mammoth.convertToHtml({ arrayBuffer });
            html = converted.value;
          } catch { /* si falla la conversión, igual mostramos el botón de descarga */ }
          setResultBlob({ url, type: 'docx', filename, html });
          setStatus('success');
        } else {
          let payload = null;
          try { payload = await res.json(); } catch { /* non-JSON / empty */ }
          setResult(payload || { status: 'ok' });
          setStatus('success');
        }
      } else if (res.status === 422) {
        let payload = null;
        try { payload = await res.json(); } catch { /* empty */ }
        setErrorInfo({ type: 'validation', errores: payload?.errores || ['Datos incompletos en el documento.'] });
        setStatus('error');
      } else {
        let payload = null;
        try { payload = await res.json(); } catch { /* empty */ }
        setErrorInfo({ type: 'server', message: payload?.message || payload?.error || `El servidor respondió ${res.status}.` });
        setStatus('error');
      }
    } catch {
      setErrorInfo({ type: 'network', message: 'No se pudo conectar con el servidor de procesamiento.' });
      setStatus('error');
    }
  };

  const uploading = status === 'uploading';

  return (
    <div style={st.page} className="acta-card">
      <style>{css}</style>

      {/* ── Fila superior: cabecera + formulario ── */}
      <div style={st.topCard}>
        <div style={st.header}>
          <div className="acta-rise" style={{ animationDelay: '40ms' }}>
            <Seal />
          </div>
          <div className="acta-rise" style={{ animationDelay: '120ms' }}>
            <p style={st.kicker}>Mesa de entradas · Maestría en Administración de Negocios</p>
            <h1 style={st.title}>Generación de Acta</h1>
            <p style={st.subtitle}>
              Subí el pedido y el sistema extrae los datos, los valida y prepara el acta para revisión.
            </p>
          </div>
        </div>

        <div style={st.rule} />

        {/* Formulario en fila */}
        <div style={st.formRow} className="acta-form-row">

          {/* Selector de formato */}
          <div style={{ flexShrink: 0, animationDelay: '180ms' }} className="acta-rise">
            <label style={st.label}>Tipo de documento</label>
            <div style={st.segment}>
              {Object.keys(FORMAT_LABEL).map((k) => {
                const active = format === k;
                return (
                  <button
                    key={k}
                    onClick={() => setFormat(k)}
                    disabled={uploading}
                    className="acta-seg"
                    style={{ ...st.segBtn, ...(active ? st.segBtnOn : {}) }}
                  >
                    {FORMAT_LABEL[k]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dropzone */}
          <div style={{ flex: 1, minWidth: 0, animationDelay: '240ms' }} className="acta-rise">
            <label style={st.label}>Archivo del pedido</label>
            <div
              role="button"
              tabIndex={uploading ? -1 : 0}
              aria-label={file ? `Archivo seleccionado: ${file.name}` : 'Seleccionar archivo'}
              onClick={() => !uploading && !file && inputRef.current?.click()}
              onKeyDown={(e) => { if (!uploading && !file && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); inputRef.current?.click(); } }}
              onDragOver={(e) => { e.preventDefault(); if (!uploading) setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              style={{
                ...st.drop,
                ...(dragging ? st.dropActive : {}),
                ...(file ? st.dropFilled : {}),
                ...(uploading ? st.dropDisabled : {}),
              }}
              className="acta-drop"
            >
              {!file ? (
                <>
                  <DocIcon />
                  <p style={st.dropText}>
                    Arrastrá el archivo acá o <span style={st.dropLink}>buscalo</span>
                  </p>
                  <p style={st.dropHint}>PDF, DOCX, JPG o PNG · hasta {fmtSize(MAX_SIZE)}</p>
                </>
              ) : (
                <div style={st.fileRow}>
                  <div style={st.fileBadge}>{extOf(file.name).toUpperCase()}</div>
                  <div style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
                    <p style={st.fileName}>{file.name}</p>
                    <p style={st.fileMeta}>{fmtSize(file.size)} · {FORMAT_LABEL[format]}</p>
                  </div>
                  {!uploading && (
                    <button
                      onClick={(e) => { e.stopPropagation(); removeFile(); }}
                      style={st.removeBtn}
                      className="acta-remove"
                      aria-label="Quitar archivo"
                    >
                      ✕
                    </button>
                  )}
                </div>
              )}
            </div>
            <input
              ref={inputRef}
              type="file"
              onChange={handleInput}
              accept=".pdf,.docx,.jpg,.jpeg,.png"
              style={{ display: 'none' }}
            />
          </div>

          {/* Botón enviar */}
          <button
            onClick={send}
            disabled={uploading || !file}
            className="acta-submit"
            style={{
              ...st.submit,
              ...(uploading || !file ? st.submitOff : {}),
              alignSelf: 'flex-end',
              width: 'auto',
              flexShrink: 0,
            }}
          >
            {uploading ? (
              <span style={st.submitLoading}>
                <span className="acta-spin" style={st.spinner} />
                Procesando…
              </span>
            ) : 'Enviar a procesar'}
          </button>
        </div>

        {notice && <p style={{ ...st.notice, marginTop: 14 }}>{notice}</p>}
      </div>

      {/* ── Fila inferior: dos visores ── */}
      <div style={st.viewersRow} className="acta-viewers-row">

        {/* Izquierda: documento de pedido */}
        <div style={st.viewerCol}>
          <p style={st.colLabel}>Documento del pedido</p>
          <div style={st.viewerBox}>
            <DocumentViewer file={file} fileUrl={fileUrl} format={format} />
          </div>
        </div>

        {/* Derecha: acta generada */}
        <div style={st.viewerCol}>
          <p style={st.colLabel}>Acta generada</p>
          <div style={st.viewerBox}>
            <ResultViewer
              status={status}
              result={result}
              resultBlob={resultBlob}
              errorInfo={errorInfo}
              onReset={reset}
              onRetry={() => setStatus('idle')}
            />
          </div>
        </div>

      </div>

      <p style={st.footnote}>Comisión Académica · Documento generado automáticamente y sujeto a revisión</p>
    </div>
  );
};

/* ─── Estilos de visores ──────────────────────────────────────────────────── */

const vStyles = {
  placeholder: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 32,
    boxSizing: 'border-box',
    textAlign: 'center',
  },
  phText: {
    margin: 0,
    fontSize: 13.5,
    color: 'var(--ink-soft)',
    fontWeight: 500,
  },
  phHint: {
    margin: 0,
    fontSize: 12,
    color: '#B8AC9C',
  },
  iframe: {
    position: 'absolute',
    top: 0, left: 0,
    width: '100%',
    height: '100%',
    border: 'none',
    display: 'block',
  },
  fill: {
    position: 'absolute',
    top: 0, left: 0,
    width: '100%',
    height: '100%',
    objectFit: 'contain',
    display: 'block',
  },
  badgeXL: {
    width: 64, height: 64,
    borderRadius: 4,
    background: 'var(--accent)',
    color: '#fff',
    fontSize: 13,
    fontWeight: 700,
    letterSpacing: '0.5px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigSpinner: {
    width: 30, height: 30,
    borderRadius: '50%',
    border: '3px solid rgba(122,42,40,0.15)',
    borderTopColor: 'var(--accent)',
    display: 'inline-block',
  },
  resultPanel: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    padding: '28px 24px',
    boxSizing: 'border-box',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
  },
  blobBar: {
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 14px',
    background: 'var(--paper-2)',
    borderBottom: '1px solid var(--line)',
  },
  downloadLink: {
    fontSize: 12,
    fontWeight: 600,
    color: 'var(--accent)',
    textDecoration: 'none',
    padding: '4px 10px',
    borderRadius: 3,
    border: '1px solid var(--line)',
    transition: 'all 0.15s ease',
  },
  docxDownload: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    justifyContent: 'center',
  },
  downloadBtn: {
    marginTop: 8,
    display: 'inline-block',
    border: 'none',
    background: 'var(--accent)',
    color: '#FBF8F1',
    fontFamily: 'var(--ui)',
    fontSize: 13,
    fontWeight: 600,
    padding: '10px 20px',
    borderRadius: 3,
    textDecoration: 'none',
    cursor: 'pointer',
  },
};

/* ─── Estilos principales ─────────────────────────────────────────────────── */

const st = {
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
    maxWidth: 1280,
    background: 'var(--paper-2)',
    border: '1px solid var(--line)',
    borderRadius: 4,
    padding: '28px 32px 24px',
    boxShadow: '0 1px 0 #fff inset, 0 18px 50px -28px rgba(40,30,18,0.45)',
    boxSizing: 'border-box',
  },
  header: { display: 'flex', gap: 16, alignItems: 'flex-start', marginBottom: 0 },
  kicker: {
    margin: 0,
    fontSize: 10.5,
    letterSpacing: '1.6px',
    textTransform: 'uppercase',
    color: 'var(--accent)',
    fontWeight: 600,
  },
  title: {
    margin: '6px 0 0',
    fontFamily: "'Fraunces', Georgia, serif",
    fontSize: 28,
    lineHeight: 1.05,
    fontWeight: 600,
    color: 'var(--ink)',
    letterSpacing: '-0.4px',
  },
  subtitle: { margin: '6px 0 0', fontSize: 13, lineHeight: 1.5, color: 'var(--ink-soft)' },
  rule: { height: 1, background: 'var(--line)', margin: '20px 0 18px' },
  formRow: {
    display: 'flex',
    gap: 16,
    alignItems: 'flex-end',
  },
  label: {
    display: 'block',
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: '0.8px',
    textTransform: 'uppercase',
    color: 'var(--ink-soft)',
    marginBottom: 9,
  },
  segment: { display: 'flex', gap: 6, background: '#EDE6D8', padding: 4, borderRadius: 3 },
  segBtn: {
    flex: 1,
    border: 'none',
    background: 'transparent',
    color: 'var(--ink-soft)',
    fontFamily: 'var(--ui)',
    fontSize: 12,
    fontWeight: 600,
    padding: '8px 12px',
    borderRadius: 2,
    cursor: 'pointer',
    transition: 'all 0.18s ease',
    lineHeight: 1.2,
    whiteSpace: 'nowrap',
  },
  segBtnOn: { background: 'var(--paper-2)', color: 'var(--accent)', boxShadow: '0 1px 3px rgba(40,30,18,0.12)' },
  drop: {
    border: '1.5px dashed var(--line)',
    borderRadius: 4,
    padding: '18px',
    textAlign: 'center',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    background: '#FAF6EE',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 4,
  },
  dropActive: { borderColor: 'var(--accent)', background: 'var(--paper-2)', transform: 'scale(1.005)' },
  dropFilled: { padding: 12, cursor: 'default', borderStyle: 'solid', textAlign: 'left' },
  dropDisabled: { opacity: 0.6, pointerEvents: 'none' },
  dropText: { margin: 0, fontSize: 13, color: 'var(--ink)', fontWeight: 500 },
  dropLink: { color: 'var(--accent)', textDecoration: 'underline', textUnderlineOffset: 2 },
  dropHint: { margin: 0, fontSize: 11.5, color: 'var(--ink-soft)' },
  fileRow: { display: 'flex', alignItems: 'center', gap: 12, width: '100%' },
  fileBadge: {
    flexShrink: 0,
    width: 38, height: 38,
    borderRadius: 3,
    background: 'var(--accent)',
    color: '#fff',
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: '0.5px',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  fileName: {
    margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--ink)',
    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
  },
  fileMeta: { margin: '2px 0 0', fontSize: 11.5, color: 'var(--ink-soft)' },
  removeBtn: {
    flexShrink: 0, border: 'none', background: 'transparent', color: 'var(--ink-soft)',
    width: 28, height: 28, borderRadius: 3, cursor: 'pointer', fontSize: 13,
    transition: 'all 0.15s ease',
  },
  notice: {
    margin: 0, fontSize: 12.5, color: 'var(--error)', background: 'var(--error-bg)',
    padding: '8px 12px', borderRadius: 3, borderLeft: '2px solid var(--error)',
  },
  submit: {
    border: 'none',
    background: 'var(--accent)',
    color: '#FBF8F1',
    fontFamily: 'var(--ui)',
    fontSize: 14,
    fontWeight: 600,
    letterSpacing: '0.3px',
    padding: '13px 28px',
    borderRadius: 3,
    cursor: 'pointer',
    transition: 'all 0.18s ease',
    boxShadow: '0 8px 20px -10px rgba(122,42,40,0.7)',
    whiteSpace: 'nowrap',
  },
  submitOff: { background: '#D8CFC0', color: '#9A8F7E', cursor: 'not-allowed', boxShadow: 'none' },
  submitLoading: { display: 'inline-flex', alignItems: 'center', gap: 9 },
  spinner: {
    width: 14, height: 14, borderRadius: '50%',
    border: '2px solid rgba(251,248,241,0.4)', borderTopColor: '#FBF8F1',
    display: 'inline-block',
  },
  // Viewers row
  viewersRow: {
    width: '100%',
    maxWidth: 1280,
    display: 'flex',
    gap: 16,
    alignItems: 'stretch',
  },
  viewerCol: {
    flex: 1,
    minWidth: 0,
    background: 'var(--paper-2)',
    border: '1px solid var(--line)',
    borderRadius: 4,
    padding: '18px 18px 16px',
    boxShadow: '0 1px 0 #fff inset, 0 18px 50px -28px rgba(40,30,18,0.3)',
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  colLabel: {
    margin: 0,
    fontSize: 10.5,
    fontWeight: 700,
    letterSpacing: '1px',
    textTransform: 'uppercase',
    color: 'var(--ink-soft)',
    flexShrink: 0,
  },
  viewerBox: {
    flex: 1,
    minHeight: 620,
    borderRadius: 3,
    border: '1px solid var(--line)',
    background: '#FAF6EE',
    overflow: 'hidden',
    position: 'relative',
  },
  // Shared result panel tokens
  badge: {
    fontSize: 10.5, fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase',
    padding: '4px 10px', borderRadius: 2, display: 'inline-block',
  },
  badgeOk: { background: '#3F6B4C', color: '#fff' },
  badgeErr: { background: '#8A2D24', color: '#fff' },
  panelLead: { margin: '0 0 12px', fontSize: 13.5, lineHeight: 1.5, color: 'var(--ink)' },
  dl: { margin: '0 0 14px' },
  dlRow: { display: 'flex', gap: 12, padding: '6px 0', borderTop: '1px solid rgba(63,107,76,0.18)' },
  dt: { flexShrink: 0, width: 88, fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--ink-soft)', paddingTop: 1 },
  dd: { margin: 0, fontSize: 13.5, color: 'var(--ink)', fontWeight: 500 },
  errList: { margin: '0 0 14px', padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 6 },
  errItem: {
    fontSize: 13, color: 'var(--ink)', lineHeight: 1.45,
    display: 'flex', alignItems: 'flex-start', gap: 9,
  },
  errDot: {
    flexShrink: 0, width: 5, height: 5, borderRadius: '50%',
    background: '#8A2D24', marginTop: 7,
  },
  ghostBtn: {
    marginTop: 4,
    border: '1px solid var(--line)', background: 'transparent', color: 'var(--ink-soft)',
    fontFamily: 'var(--ui)', fontSize: 12.5, fontWeight: 600, padding: '9px 16px',
    borderRadius: 3, cursor: 'pointer', transition: 'all 0.15s ease',
  },
  footnote: { margin: 0, fontSize: 11, color: '#A89B86', letterSpacing: '0.3px', textAlign: 'center' },
};

/* ─── CSS (animaciones + responsive) ─────────────────────────────────────── */

const css = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Archivo:wght@400;500;600;700&display=swap');

.acta-card {
  --paper: #F2EDE3;
  --paper-2: #FBF8F1;
  --ink: #211C16;
  --ink-soft: #6B6256;
  --line: #DCD3C3;
  --accent: #7A2A28;
  --accent-deep: #5C1F1D;
  --success: #3F6B4C;
  --success-bg: #ECF1EA;
  --error: #8A2D24;
  --error-bg: #F7EAE6;
  --display: 'Fraunces', Georgia, serif;
  --ui: 'Archivo', system-ui, sans-serif;
}
@keyframes acta-rise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes acta-pop  { from { opacity: 0; transform: scale(0.98) translateY(6px); } to { opacity: 1; transform: none; } }
@keyframes acta-spin { to { transform: rotate(360deg); } }
.acta-rise { animation: acta-rise 0.55s cubic-bezier(0.16,1,0.3,1) both; }
.acta-pop  { animation: acta-pop  0.4s  cubic-bezier(0.16,1,0.3,1) both; }
.acta-spin { animation: acta-spin 0.7s linear infinite; }
.acta-drop:hover { border-color: var(--accent); background: var(--paper-2); }
.acta-submit:not(:disabled):hover { background: var(--accent-deep); transform: translateY(-1px); }
.acta-submit:not(:disabled):active { transform: translateY(0); }
.acta-seg:hover:not(:disabled) { color: var(--ink); }
.acta-ghost:hover { border-color: var(--ink); color: var(--ink); }
.acta-remove:hover { background: var(--error-bg); color: var(--error); }

@media (max-width: 860px) {
  .acta-form-row  { flex-direction: column !important; align-items: stretch !important; }
  .acta-viewers-row { flex-direction: column !important; }
}
`;

export default FileUpload;
