import { differenceInDays, formatDetailed } from '../utils/date.js';

const statusLabels = {
  PLANNED: 'Planned',
  IN_PROGRESS: 'In Progress',
  BLOCKED: 'Blocked',
  COMPLETED: 'Completed',
};

const computeSlipDays = (task) => {
  if (typeof task.slipDays === 'number') {
    return task.slipDays;
  }
  return differenceInDays(task.plannedEnd, task.actualEnd);
};

const buildJiraHref = (jiraId) => {
  if (!jiraId) {
    return null;
  }
  if (/^https?:\/\//i.test(jiraId)) {
    return jiraId;
  }
  return null;
};

export default function TaskTable({ tasks, onDeleteTask, deletingTaskId }) {
  if (!tasks.length) {
    return (
      <div className="empty-state">
        <p>No tasks yet. Add one to start planning this project.</p>
      </div>
    );
  }

  return (
    <div className="task-table-wrapper">
      <table className="task-table">
        <thead>
          <tr>
            <th>Task</th>
            <th>Focal Name</th>
            <th>Status</th>
            <th>Progress</th>
            <th>Planned Start</th>
            <th>Planned End</th>
            <th>Actual Start</th>
            <th>Actual End</th>
            <th>Jira Id</th>
            <th>UAT Date</th>
            <th>Slip Days</th>
            <th>Remarks</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr key={task.id}>
              <td>
                <div className="task-name-cell">
                  <span>{task.name}</span>
                  {task.description ? <small>{task.description}</small> : null}
                </div>
              </td>
              <td>{task.focalName || '—'}</td>
              <td>
                <span className={`status-badge status-${(task.status || 'PLANNED').toLowerCase()}`}>
                  {statusLabels[task.status] || task.status || 'Planned'}
                </span>
              </td>
              <td>
                <div className="progress-indicator">
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${task.progress}%` }} />
                  </div>
                  <span>{task.progress}%</span>
                </div>
              </td>
              <td>{formatDetailed(task.plannedStart)}</td>
              <td>{formatDetailed(task.plannedEnd)}</td>
              <td>{formatDetailed(task.actualStart)}</td>
              <td>{formatDetailed(task.actualEnd)}</td>
              <td>
                {(() => {
                  if (!task.jiraId) {
                    return '—';
                  }
                  const jiraHref = buildJiraHref(task.jiraId);
                  if (!jiraHref) {
                    return task.jiraId;
                  }
                  return (
                    <a href={jiraHref} target="_blank" rel="noreferrer">
                      {task.jiraId}
                    </a>
                  );
                })()}
              </td>
              <td>{formatDetailed(task.uatDate)}</td>
              <td>{(() => {
                const slipDays = computeSlipDays(task);
                if (slipDays === null || Number.isNaN(slipDays)) {
                  return '—';
                }
                if (slipDays === 0) {
                  return 'On time';
                }
                return `${slipDays > 0 ? '+' : ''}${slipDays} day${Math.abs(slipDays) === 1 ? '' : 's'}`;
              })()}</td>
              <td>{task.remarks || '—'}</td>
              <td className="actions-cell">
                <button
                  type="button"
                  className="link-btn danger"
                  onClick={() => onDeleteTask?.(task)}
                  disabled={deletingTaskId === task.id}
                >
                  {deletingTaskId === task.id ? 'Deleting…' : 'Delete'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
