import { useCallback, useEffect, useMemo, useState } from 'react';
import TeamList from '../components/TeamList.jsx';
import CategorySection from '../components/CategorySection.jsx';
import api from '../lib/api.js';

export default function WorkspaceView() {
  const [teams, setTeams] = useState([]);
  const [selectedTeamId, setSelectedTeamId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSubmittingTeam, setIsSubmittingTeam] = useState(false);
  const [isSubmittingCategory, setIsSubmittingCategory] = useState(false);
  const [isSubmittingProject, setIsSubmittingProject] = useState(false);
  const [updatingTeamId, setUpdatingTeamId] = useState(null);
  const [deletingTeamId, setDeletingTeamId] = useState(null);

  const fetchTeams = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await api.get('/teams');
      setTeams(response.data);
      if (response.data.length) {
        setSelectedTeamId((prev) => {
          if (prev && response.data.some((team) => team.id === prev)) {
            return prev;
          }
          return response.data[0].id;
        });
      }
      setError(null);
    } catch (fetchError) {
      console.error('Failed to load teams', fetchError);
      setError('Unable to load data from the server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTeams();
  }, [fetchTeams]);

  const selectedTeam = useMemo(
    () => teams.find((team) => team.id === selectedTeamId) || teams[0] || null,
    [teams, selectedTeamId]
  );

  useEffect(() => {
    if (teams.length && !selectedTeamId) {
      setSelectedTeamId(teams[0].id);
    }
  }, [teams, selectedTeamId]);

  const refreshTeam = async (teamId) => {
    try {
      const response = await api.get(`/teams/${teamId}`);
      setTeams((prev) => prev.map((team) => (team.id === teamId ? response.data : team)));
    } catch (refreshError) {
      console.error('Failed to refresh team', refreshError);
    }
  };

  const handleCreateTeam = async (payload) => {
    try {
      setIsSubmittingTeam(true);
      setError(null);
      const response = await api.post('/teams', payload);
      setTeams((prev) => [response.data, ...prev]);
      setSelectedTeamId(response.data.id);
    } catch (createError) {
      console.error('Failed to create team', createError);
      setError(createError.response?.data?.message || 'Failed to create team');
    } finally {
      setIsSubmittingTeam(false);
    }
  };

  const handleUpdateTeam = async (teamId, payload) => {
    try {
      setUpdatingTeamId(teamId);
      setError(null);
      const response = await api.put(`/teams/${teamId}`, payload);
      setTeams((prev) => prev.map((team) => (team.id === teamId ? response.data : team)));
      if (selectedTeamId === teamId) {
        setSelectedTeamId(response.data.id);
      }
      return response.data;
    } catch (updateError) {
      console.error('Failed to update team', updateError);
      const message = updateError.response?.data?.message || 'Failed to update team';
      setError(message);
      throw new Error(message);
    } finally {
      setUpdatingTeamId(null);
    }
  };

  const handleDeleteTeam = async (teamId) => {
    try {
      setDeletingTeamId(teamId);
      setError(null);
      await api.delete(`/teams/${teamId}`);
      let nextTeams = [];
      setTeams((prev) => {
        nextTeams = prev.filter((team) => team.id !== teamId);
        return nextTeams;
      });
      setSelectedTeamId((current) => {
        if (current === teamId) {
          return nextTeams[0]?.id ?? null;
        }
        return current;
      });
    } catch (deleteError) {
      console.error('Failed to delete team', deleteError);
      const message = deleteError.response?.data?.message || 'Failed to delete team';
      setError(message);
      throw new Error(message);
    } finally {
      setDeletingTeamId(null);
    }
  };

  const handleCreateCategory = async (payload) => {
    if (!selectedTeam) {
      return;
    }
    try {
      setIsSubmittingCategory(true);
      setError(null);
      const response = await api.post(`/teams/${selectedTeam.id}/categories`, payload);
      setTeams((prev) =>
        prev.map((team) =>
          team.id === selectedTeam.id
            ? { ...team, categories: [response.data, ...(team.categories || [])] }
            : team
        )
      );
      await refreshTeam(selectedTeam.id);
    } catch (createError) {
      console.error('Failed to create category', createError);
      setError(createError.response?.data?.message || 'Failed to create category');
    } finally {
      setIsSubmittingCategory(false);
    }
  };

  const handleCreateProject = async (categoryId, payload) => {
    if (!selectedTeam) {
      return;
    }
    try {
      setIsSubmittingProject(true);
      setError(null);
      await api.post(`/teams/${selectedTeam.id}/categories/${categoryId}/projects`, payload);
      await refreshTeam(selectedTeam.id);
    } catch (createError) {
      console.error('Failed to create project', createError);
      setError(createError.response?.data?.message || 'Failed to create project');
    } finally {
      setIsSubmittingProject(false);
    }
  };

  if (isLoading) {
    return (
      <div className="loading">
        <div className="spinner" aria-hidden="true" />
        <p>Loading workspace…</p>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <TeamList
        teams={teams}
        selectedTeamId={selectedTeam?.id || null}
        onSelectTeam={setSelectedTeamId}
        onCreateTeam={handleCreateTeam}
        onUpdateTeam={handleUpdateTeam}
        onDeleteTeam={handleDeleteTeam}
        isSubmitting={isSubmittingTeam}
        updatingTeamId={updatingTeamId}
        deletingTeamId={deletingTeamId}
      />

      <main className="content-area">
        {error ? <div className="error-banner">{error}</div> : null}
        {selectedTeam ? (
          <CategorySection
            team={selectedTeam}
            categories={selectedTeam.categories || []}
            onCreateCategory={handleCreateCategory}
            onCreateProject={handleCreateProject}
            isSubmittingCategory={isSubmittingCategory}
            isSubmittingProject={isSubmittingProject}
          />
        ) : (
          <div className="empty-state">
            <p>Create a team to start organizing your work breakdown structure.</p>
          </div>
        )}
      </main>
    </div>
  );
}
