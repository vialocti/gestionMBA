import { useState } from 'react';
import Sidebar from './components/Sidebar';
import HomePage from './pages/HomePage';
import FileUpload from './components/FileUpload';
import ActaComite from './components/ActaComite';
import EstudiantesPage from './pages/EstudiantesPage';
import DocentesPage from './pages/DocentesPage';
import ConfiguracionPage from './pages/ConfiguracionPage';

const css = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Archivo:wght@400;500;600;700&display=swap');

.acta-card {
  --paper:       #F2EDE3;
  --paper-2:     #FBF8F1;
  --ink:         #211C16;
  --ink-soft:    #6B6256;
  --line:        #DCD3C3;
  --accent:      #7A2A28;
  --accent-deep: #5C1F1D;
  --success:     #3F6B4C;
  --success-bg:  #ECF1EA;
  --error:       #8A2D24;
  --error-bg:    #F7EAE6;
  --display:     'Fraunces', Georgia, serif;
  --ui:          'Archivo', system-ui, sans-serif;
}

@media (max-width: 768px) {
  .app-layout { flex-direction: column !important; }
  .app-sidebar { width: 100% !important; height: auto !important; position: relative !important; }
}
`;

function App() {
  const [page, setPage] = useState('dashboard');

  return (
    <div className="acta-card" style={styles.root}>
      <style>{css}</style>
      <div className="app-layout" style={styles.layout}>
        <Sidebar page={page} onNavigate={setPage} />
        <main style={styles.main}>
          {page === 'dashboard'      && <HomePage onNavigate={setPage} />}
          {page === 'acta-proyecto'  && <FileUpload />}
          {page === 'acta-comite'    && <ActaComite />}
          {page === 'estudiantes'    && <EstudiantesPage />}
          {page === 'docentes'       && <DocentesPage />}
          {page === 'configuracion'  && <ConfiguracionPage />}
        </main>
      </div>
    </div>
  );
}

const styles = {
  root: {
    height: '100vh',
    overflow: 'hidden',
    fontFamily: "'Archivo', system-ui, sans-serif",
    background: 'var(--paper)',
  },
  layout: {
    display: 'flex',
    height: '100%',
  },
  main: {
    flex: 1,
    overflowY: 'auto',
    minWidth: 0,
  },
};

export default App;
