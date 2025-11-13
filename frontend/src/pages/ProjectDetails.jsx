import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../lib/api.js';
import TaskTable from '../components/TaskTable.jsx';
import WbsTree from '../components/WbsTree.jsx';
import TaskGantt from '../components/TaskGantt.jsx';
import { format } from '../utils/date.js';

const statusOptions = [
  { value: 'PLANNED', label: 'Planned' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'BLOCKED', label: 'Blocked' },
  { value: 'COMPLETED', label: 'Completed' },
];

const initialTaskForm = {
  name: '',
  description: '',
  plannedStart: '',
  plannedEnd: '',
  actualStart: '',
  actualEnd: '',
  status: 'PLANNED',
  progress: 0,
  focalName: '',
  parentId: '',
  remarks: '',
  jiraId: '',
  uatDate: '',
};

export default function ProjectDetailsPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSavingTask, setIsSavingTask] = useState(false);
  const [isDeletingTaskId, setIsDeletingTaskId] = useState(null);
  const [taskForm, setTaskForm] = useState(initialTaskForm);
  const [activeView, setActiveView] = useState('WBS');

  const loadProject = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await api.get(`/projects/${projectId}`);
      setProject(response.data);
      setTasks(response.data.tasks || []);
      setError(null);
    } catch (fetchError) {
      console.error('Failed to load project', fetchError);
      setError(fetchError.response?.data?.message || 'Failed to load project');
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  const sortedTasks = useMemo(() => {
    return [...tasks].sort(
      (a, b) =>
        (a.orderIndex ?? 0) - (b.orderIndex ?? 0) || new Date(a.plannedStart) - new Date(b.plannedStart)
    );
  }, [tasks]);

  const parentOptions = useMemo(() => {
    if (!sortedTasks.length) {
      return [];
    }
    return sortedTasks.map((task) => ({ value: String(task.id), label: task.name }));
  }, [sortedTasks]);

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setTaskForm((prev) => ({ ...prev, [name]: value }));
  };

  const resetForm = () => {
    setTaskForm(initialTaskForm);
  };

  const handleCreateTask = async (event) => {
    event.preventDefault();
    if (!taskForm.name.trim()) {
      setError('Task name is required');
      return;
    }
    if (!taskForm.plannedStart || !taskForm.plannedEnd) {
      setError('Planned start and end dates are required');
      return;
    }
    if (new Date(taskForm.plannedStart) > new Date(taskForm.plannedEnd)) {
      setError('Planned start date must be before the planned end date');
      return;
    }

    if (taskForm.actualStart && taskForm.actualEnd && new Date(taskForm.actualStart) > new Date(taskForm.actualEnd)) {
      setError('Actual start date must be before the actual end date');
      return;
    }

    try {
      setIsSavingTask(true);
      setError(null);
      await api.post(`/projects/${projectId}/tasks`, {
        name: taskForm.name.trim(),
        description: taskForm.description.trim() || undefined,
        plannedStart: taskForm.plannedStart,
        plannedEnd: taskForm.plannedEnd,
        actualStart: taskForm.actualStart || undefined,
        actualEnd: taskForm.actualEnd || undefined,
        status: taskForm.status,
        progress: Number(taskForm.progress) || 0,
        focalName: taskForm.focalName.trim() || undefined,
        remarks: taskForm.remarks.trim() || undefined,
        jiraId: taskForm.jiraId.trim() || undefined,
        uatDate: taskForm.uatDate || undefined,
        parentId: taskForm.parentId ? Number(taskForm.parentId) : undefined,
      });
      resetForm();
      await loadProject();
    } catch (createError) {
      console.error('Failed to create task', createError);
      setError(createError.response?.data?.message || 'Failed to create task');
    } finally {
      setIsSavingTask(false);
    }
  };

  const handleDeleteTask = async (task) => {
    if (!window.confirm(`Delete task "${task.name}"? Child tasks will also be removed.`)) {
      return;
    }
    try {
      setIsDeletingTaskId(task.id);
      setError(null);
      await api.delete(`/projects/${projectId}/tasks/${task.id}`);
      await loadProject();
    } catch (deleteError) {
      console.error('Failed to delete task', deleteError);
      setError(deleteError.response?.data?.message || 'Failed to delete task');
    } finally {
      setIsDeletingTaskId(null);
    }
  };

  const handleUpdateTask = async (taskId, payload) => {
    try {
      setError(null);
      const response = await api.put(`/projects/${projectId}/tasks/${taskId}`, payload);
      setTasks((prev) => prev.map((task) => (task.id === taskId ? response.data : task)));
    } catch (updateError) {
      console.error('Failed to update task', updateError);
      const message = updateError.response?.data?.message || 'Failed to update task';
      setError(message);
      throw updateError;
    }
  };

  const handleBack = () => {
    navigate('/');
  };

  if (isLoading) {
    return (
      <div className="loading">
        <div className="spinner" aria-hidden="true" />
        <p>Loading project…</p>
      </div>
    );
  }

  if (error && !project) {
    return (
      <div className="loading">
        <div className="spinner" aria-hidden="true" />
        <p>{error}</p>
        <button type="button" className="primary" onClick={handleBack}>
          Go back
        </button>
      </div>
    );
  }

  if (!project) {
    return null;
  }

  const team = project.category?.team;

  return (
    <div className="project-details">
      <header className="project-header">
        <div className="breadcrumb">
          <button type="button" className="link-btn" onClick={handleBack}>
            ← Back to workspace
          </button>
          <span>•</span>
          {team ? (
            <span>
              {team.name} → {project.category?.name}
            </span>
          ) : null}
        </div>
        <h1>{project.name}</h1>
        {project.description ? <p className="muted">{project.description}</p> : null}
        <div className="project-meta">
          <span>Created {format(project.createdAt)}</span>
          <span>Last updated {format(project.updatedAt)}</span>
          <Link to="/" className="link-btn">
            Manage teams & categories
          </Link>
        </div>
      </header>

      {error ? <div className="error-banner">{error}</div> : null}

      <section className="task-entry">
        <h2>Create Task</h2>
        <form className="task-form" onSubmit={handleCreateTask}>
          <div className="form-grid">
            <label>
              Task Name
              <input name="name" value={taskForm.name} onChange={handleFormChange} placeholder="Task title" />
            </label>
            <label>
              Focal Name
              <input
                name="focalName"
                value={taskForm.focalName}
                onChange={handleFormChange}
                placeholder="Who owns this task?"
              />
            </label>
            <label>
              Status
              <select name="status" value={taskForm.status} onChange={handleFormChange}>
                {statusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Progress
              <input
                name="progress"
                type="number"
                min="0"
                max="100"
                value={taskForm.progress}
                onChange={handleFormChange}
              />
            </label>
            <label>
              Planned Start Date
              <input type="date" name="plannedStart" value={taskForm.plannedStart} onChange={handleFormChange} />
            </label>
            <label>
              Planned End Date
              <input type="date" name="plannedEnd" value={taskForm.plannedEnd} onChange={handleFormChange} />
            </label>
            <label>
              Actual Start Date
              <input type="date" name="actualStart" value={taskForm.actualStart} onChange={handleFormChange} />
            </label>
            <label>
              Actual End Date
              <input type="date" name="actualEnd" value={taskForm.actualEnd} onChange={handleFormChange} />
            </label>
            <label>
              Jira Id / Link
              <input
                name="jiraId"
                value={taskForm.jiraId}
                onChange={handleFormChange}
                placeholder="e.g. CI-1201 or https://..."
              />
            </label>
            <label>
              UAT Date
              <input type="date" name="uatDate" value={taskForm.uatDate} onChange={handleFormChange} />
            </label>
            <label>
              Parent Task
              <select name="parentId" value={taskForm.parentId} onChange={handleFormChange}>
                <option value="">None</option>
                {parentOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Description
            <textarea
              name="description"
              value={taskForm.description}
              onChange={handleFormChange}
              placeholder="Optional task summary"
              rows="3"
            />
          </label>
          <label>
            Remarks
            <textarea
              name="remarks"
              value={taskForm.remarks}
              onChange={handleFormChange}
              placeholder="Key risks, impediments, or reminders"
              rows="3"
            />
          </label>
          <div className="task-form-actions">
            <button type="submit" className="primary" disabled={isSavingTask}>
              {isSavingTask ? 'Saving…' : 'Add Task'}
            </button>
            <button type="button" className="secondary" onClick={resetForm}>
              Clear
            </button>
          </div>
        </form>
      </section>

      <section className="project-panels">
        <div className="panel">
          <div className="panel-header">
            <h2>Task List</h2>
            {isDeletingTaskId ? <span className="muted">Deleting task…</span> : null}
          </div>
          <TaskTable tasks={sortedTasks} onDeleteTask={handleDeleteTask} deletingTaskId={isDeletingTaskId} />
        </div>
        <div className="panel">
          <div className="panel-header">
            <nav className="view-toggle" aria-label="Project views">
              <button
                type="button"
                className={activeView === 'WBS' ? 'active' : ''}
                onClick={() => setActiveView('WBS')}
              >
                WBS Tree
              </button>
              <button
                type="button"
                className={activeView === 'GANTT' ? 'active' : ''}
                onClick={() => setActiveView('GANTT')}
              >
                Gantt Chart
              </button>
            </nav>
          </div>
          {activeView === 'WBS' ? (
            <WbsTree tasks={sortedTasks} />
          ) : (
            <TaskGantt tasks={sortedTasks} onShiftTask={handleUpdateTask} />
          )}
        </div>
      </section>
    </div>
  );
}
