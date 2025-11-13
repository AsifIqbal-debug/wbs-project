import { useEffect, useState } from 'react';

export default function TeamList({
  teams,
  selectedTeamId,
  onSelectTeam,
  onCreateTeam,
  onUpdateTeam,
  onDeleteTeam,
  isSubmitting,
  updatingTeamId,
  deletingTeamId,
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [editingTeamId, setEditingTeamId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');

  useEffect(() => {
    if (editingTeamId && !teams.some((team) => team.id === editingTeamId)) {
      setEditingTeamId(null);
      setEditName('');
      setEditDescription('');
    }
  }, [teams, editingTeamId]);

  const startEditing = (team) => {
    setEditingTeamId(team.id);
    setEditName(team.name);
    setEditDescription(team.description || '');
  };

  const cancelEditing = () => {
    setEditingTeamId(null);
    setEditName('');
    setEditDescription('');
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!name.trim()) {
      return;
    }
    onCreateTeam({ name: name.trim(), description: description.trim() || undefined });
    setName('');
    setDescription('');
  };

  const handleEditSubmit = async (event) => {
    event.preventDefault();
    if (!editName.trim() || !editingTeamId) {
      return;
    }
    try {
      await onUpdateTeam(editingTeamId, {
        name: editName.trim(),
        description: editDescription.trim() || undefined,
      });
      cancelEditing();
    } catch (error) {
      alert(error.message || 'Failed to update team');
    }
  };

  const handleDeleteRequest = async (team) => {
    const confirmed = window.confirm(`Delete team "${team.name}"? This will remove its categories and projects.`);
    if (!confirmed) {
      return;
    }
    try {
      await onDeleteTeam(team.id);
      if (editingTeamId === team.id) {
        cancelEditing();
      }
    } catch (error) {
      alert(error.message || 'Failed to delete team');
    }
  };

  return (
    <aside className="team-panel">
      <div className="panel-header">
        <h2>Teams</h2>
      </div>
      <ul className="team-list">
        {teams.map((team) => (
          <li key={team.id} className="team-item">
            {editingTeamId === team.id ? (
              <form className="inline-form" onSubmit={handleEditSubmit}>
                <label>
                  Team Name
                  <input value={editName} onChange={(event) => setEditName(event.target.value)} />
                </label>
                <label>
                  Description
                  <textarea
                    value={editDescription}
                    onChange={(event) => setEditDescription(event.target.value)}
                    rows="3"
                  />
                </label>
                <div className="inline-actions">
                  <button type="submit" className="primary" disabled={updatingTeamId === team.id}>
                    {updatingTeamId === team.id ? 'Saving…' : 'Save Changes'}
                  </button>
                  <button type="button" className="secondary" onClick={cancelEditing}>
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="team-row">
                <button
                  type="button"
                  className={team.id === selectedTeamId ? 'team-btn active' : 'team-btn'}
                  onClick={() => onSelectTeam(team.id)}
                >
                  <span className="team-name">{team.name}</span>
                  {team.categories?.length ? (
                    <span className="team-meta">{team.categories.length} categories</span>
                  ) : (
                    <span className="team-meta muted">No categories yet</span>
                  )}
                </button>
                <div className="team-actions">
                  <button type="button" className="link-btn" onClick={() => startEditing(team)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className="link-btn danger"
                    onClick={() => handleDeleteRequest(team)}
                    disabled={deletingTeamId === team.id}
                  >
                    {deletingTeamId === team.id ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>

      <div className="form-card">
        <h3>Create Team</h3>
        <form onSubmit={handleSubmit}>
          <label>
            Team Name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Engineering" />
          </label>
          <label>
            Description
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional summary"
              rows="3"
            />
          </label>
          <button type="submit" className="primary" disabled={isSubmitting}>
            {isSubmitting ? 'Creating…' : 'Add Team'}
          </button>
        </form>
      </div>
    </aside>
  );
}
