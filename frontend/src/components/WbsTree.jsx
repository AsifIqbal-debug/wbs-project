import { format } from '../utils/date.js';

const statusLabels = {
  PLANNED: 'Planned',
  IN_PROGRESS: 'In Progress',
  BLOCKED: 'Blocked',
  COMPLETED: 'Completed',
};

const buildTree = (tasks) => {
  const nodes = tasks.map((task) => ({ ...task, children: [] }));
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const roots = [];

  nodes.forEach((node) => {
    if (node.parentId && byId.has(node.parentId)) {
      byId.get(node.parentId).children.push(node);
    } else {
      roots.push(node);
    }
  });

  const sortNodes = (entries) => {
    entries.sort(
      (a, b) =>
        a.orderIndex - b.orderIndex ||
        new Date(a.plannedStart) - new Date(b.plannedStart)
    );
    entries.forEach((entry) => sortNodes(entry.children));
  };

  sortNodes(roots);
  return roots;
};

const TaskNode = ({ task, depth = 0 }) => {
  return (
    <li className="wbs-node">
      <div className="wbs-node-content" style={{ marginLeft: depth * 16 }}>
        <div className="wbs-node-title">{task.name}</div>
        <div className="wbs-node-meta">
          <span className={`status-badge status-${(task.status || 'PLANNED').toLowerCase()}`}>
            {statusLabels[task.status] || task.status || 'Planned'}
          </span>
          <span>
            {format(task.plannedStart)} → {format(task.plannedEnd)}
            {task.actualEnd ? ` (Actual: ${format(task.actualStart)} → ${format(task.actualEnd)})` : ''}
          </span>
          {task.progress !== undefined ? <span>{task.progress}%</span> : null}
        </div>
        {task.description ? <p className="muted">{task.description}</p> : null}
      </div>
      {task.children.length ? (
        <ul>
          {task.children.map((child) => (
            <TaskNode key={child.id} task={child} depth={depth + 1} />
          ))}
        </ul>
      ) : null}
    </li>
  );
};

export default function WbsTree({ tasks }) {
  if (!tasks.length) {
    return (
      <div className="empty-state">
        <p>No tasks yet to build a WBS.</p>
      </div>
    );
  }

  const tree = buildTree(tasks);

  return (
    <div className="wbs-tree">
      <ul>
        {tree.map((node) => (
          <TaskNode key={node.id} task={node} />
        ))}
      </ul>
    </div>
  );
}
