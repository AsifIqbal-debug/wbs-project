import { BrowserRouter, Routes, Route } from 'react-router-dom';
import WorkspaceView from './pages/WorkspaceView.jsx';
import ProjectDetailsPage from './pages/ProjectDetails.jsx';
import './App.css';

function NotFound() {
  return (
    <div className="loading">
      <div className="spinner" aria-hidden="true" />
      <p>We could not find that page.</p>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<WorkspaceView />} />
        <Route path="/projects/:projectId" element={<ProjectDetailsPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
