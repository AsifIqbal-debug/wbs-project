import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function CategorySection({
  team,
  categories,
  onCreateCategory,
  onCreateProject,
  isSubmittingCategory,
  isSubmittingProject,
}) {
  const [categoryName, setCategoryName] = useState('');
  const [categoryDescription, setCategoryDescription] = useState('');
  const [projectDrafts, setProjectDrafts] = useState({});

  const handleCategorySubmit = (event) => {
    event.preventDefault();
    if (!categoryName.trim()) {
      return;
    }
    onCreateCategory({
      name: categoryName.trim(),
      description: categoryDescription.trim() || undefined,
    });
    setCategoryName('');
    setCategoryDescription('');
  };

  const handleProjectChange = (categoryId, field, value) => {
    setProjectDrafts((prev) => ({
      ...prev,
      [categoryId]: {
        ...prev[categoryId],
        [field]: value,
      },
    }));
  };

  const handleProjectSubmit = (event, categoryId) => {
    event.preventDefault();
    const draft = projectDrafts[categoryId] || {};
    if (!draft.name?.trim()) {
      return;
    }
    onCreateProject(categoryId, {
      name: draft.name.trim(),
      description: draft.description?.trim() || undefined,
    });
    setProjectDrafts((prev) => ({
      ...prev,
      [categoryId]: { name: '', description: '' },
    }));
  };

  return (
    <section className="category-section">
      <header className="panel-header">
        <h2>{team.name}</h2>
        {team.description ? <p className="muted">{team.description}</p> : null}
      </header>

      <div className="form-card">
        <h3>Create Category</h3>
        <form onSubmit={handleCategorySubmit}>
          <label>
            Category Name
            <input
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
              placeholder="e.g. Research"
            />
          </label>
          <label>
            Description
            <textarea
              value={categoryDescription}
              onChange={(e) => setCategoryDescription(e.target.value)}
              placeholder="Optional details"
              rows="3"
            />
          </label>
          <button type="submit" className="primary" disabled={isSubmittingCategory}>
            {isSubmittingCategory ? 'Creating…' : 'Add Category'}
          </button>
        </form>
      </div>

      <div className="category-grid">
        {categories.length === 0 ? (
          <div className="empty-state">
            <p>No categories yet. Create one to start organizing projects.</p>
          </div>
        ) : (
          categories.map((category) => {
            const draft = projectDrafts[category.id] || { name: '', description: '' };
            return (
              <article className="category-card" key={category.id}>
                <header>
                  <h3>{category.name}</h3>
                  {category.description ? <p className="muted">{category.description}</p> : null}
                </header>

                <ul className="project-list">
                  {category.projects?.length ? (
                    category.projects.map((project) => (
                      <li key={project.id}>
                        <div className="project-card">
                          <div>
                            <div className="project-name">{project.name}</div>
                            <div className="project-meta">
                              {project.description ? (
                                <span>{project.description}</span>
                              ) : (
                                <span className="muted">No description</span>
                              )}
                            </div>
                          </div>
                          <Link className="link-btn" to={`/projects/${project.id}`}>
                            View Details
                          </Link>
                        </div>
                      </li>
                    ))
                  ) : (
                    <li className="muted">No projects in this category yet.</li>
                  )}
                </ul>

                <form className="project-form" onSubmit={(event) => handleProjectSubmit(event, category.id)}>
                  <h4>New Project</h4>
                  <label>
                    Project Name
                    <input
                      value={draft.name}
                      onChange={(e) => handleProjectChange(category.id, 'name', e.target.value)}
                      placeholder="Project title"
                    />
                  </label>
                  <label>
                    Description
                    <textarea
                      value={draft.description}
                      onChange={(e) => handleProjectChange(category.id, 'description', e.target.value)}
                      placeholder="Optional summary"
                      rows="2"
                    />
                  </label>
                  <button type="submit" className="secondary" disabled={isSubmittingProject}>
                    {isSubmittingProject ? 'Saving…' : 'Add Project'}
                  </button>
                </form>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
