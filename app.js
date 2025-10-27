// WBS Gantt Chart Application with SQLite
class WBSGanttApp {
    constructor() {
        this.db = null;
        this.currentProjectId = null;
        this.currentUser = null;
        this.tasks = [];
        this.zoomLevel = 40;
        this.dragState = {
            isDragging: false,
            isResizing: false,
            resizeDirection: null,
            taskId: null,
            startX: 0,
            startDate: null,
            originalWidth: 0
        };
        this.checkAuthentication();
    }

    checkAuthentication() {
        // Check if user is logged in
        const userSession = sessionStorage.getItem('currentUser');
        if (!userSession) {
            window.location.href = 'login.html';
            return;
        }
        
        this.currentUser = JSON.parse(userSession);
        this.initDatabase();
    }

    async initDatabase() {
        try {
            const SQL = await initSqlJs({
                locateFile: file => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/${file}`
            });
            
            // Try to load existing database from localStorage
            const savedDb = localStorage.getItem('wbs_database');
            if (savedDb) {
                const uint8Array = new Uint8Array(JSON.parse(savedDb));
                this.db = new SQL.Database(uint8Array);
            } else {
                this.db = new SQL.Database();
                this.createTables();
            }
            
            this.init();
        } catch (error) {
            console.error('Database initialization error:', error);
            alert('Failed to initialize database. Please refresh the page.');
        }
    }

    createTables() {
        // Create projects table
        this.db.run(`
            CREATE TABLE IF NOT EXISTS projects (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                description TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Create tasks table
        this.db.run(`
            CREATE TABLE IF NOT EXISTS tasks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                project_id INTEGER NOT NULL,
                wbs_id TEXT NOT NULL,
                name TEXT NOT NULL,
                start_date DATE NOT NULL,
                end_date DATE NOT NULL,
                progress INTEGER DEFAULT 0,
                assignee TEXT,
                parent_id INTEGER,
                FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
                FOREIGN KEY (parent_id) REFERENCES tasks(id) ON DELETE CASCADE
            )
        `);

        this.saveDatabase();
    }

    saveDatabase() {
        const data = this.db.export();
        const buffer = Array.from(data);
        localStorage.setItem('wbs_database', JSON.stringify(buffer));
    }

    init() {
        this.displayUserInfo();
        this.setupEventListeners();
        this.loadProjects();
    }

    displayUserInfo() {
        document.getElementById('userGreeting').textContent = `👤 ${this.currentUser.fullName}`;
        document.getElementById('userRole').textContent = this.currentUser.role;
        
        // Hide delete project button for General users
        if (this.currentUser.role !== 'Admin') {
            document.getElementById('deleteProjectBtn').style.display = 'none';
        }
    }

    setupEventListeners() {
        // Logout Button
        document.getElementById('logoutBtn').addEventListener('click', () => {
            if (confirm('Are you sure you want to logout?')) {
                sessionStorage.removeItem('currentUser');
                window.location.href = 'login.html';
            }
        });

        // Add Task Button
        document.getElementById('addTaskBtn').addEventListener('click', () => {
            if (!this.currentProjectId) {
                alert('Please select or create a project first!');
                return;
            }
            this.openTaskModal();
        });

        // Export Excel Button
        document.getElementById('exportExcelBtn').addEventListener('click', () => {
            this.exportToExcel();
        });

        // New Project Button
        document.getElementById('newProjectBtn').addEventListener('click', () => {
            this.openProjectModal();
        });

        // Delete Project Button
        document.getElementById('deleteProjectBtn').addEventListener('click', () => {
            this.deleteCurrentProject();
        });

        // Project Select
        document.getElementById('projectSelect').addEventListener('change', (e) => {
            this.currentProjectId = e.target.value ? parseInt(e.target.value) : null;
            this.loadTasks();
        });

        // Task Modal Close
        document.querySelector('.close').addEventListener('click', () => {
            this.closeTaskModal();
        });

        document.getElementById('cancelBtn').addEventListener('click', () => {
            this.closeTaskModal();
        });

        // Project Modal Close
        document.querySelector('.close-project').addEventListener('click', () => {
            this.closeProjectModal();
        });

        document.getElementById('cancelProjectBtn').addEventListener('click', () => {
            this.closeProjectModal();
        });

        // Modal Click Outside
        window.addEventListener('click', (e) => {
            const taskModal = document.getElementById('taskModal');
            const projectModal = document.getElementById('projectModal');
            if (e.target === taskModal) this.closeTaskModal();
            if (e.target === projectModal) this.closeProjectModal();
        });

        // Project Form Submit
        document.getElementById('projectForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveProject();
        });

        // Task Form Submit
        document.getElementById('taskForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveTask();
        });

        // Date Change Listeners
        document.getElementById('startDate').addEventListener('change', () => {
            this.calculateDuration();
        });
        document.getElementById('endDate').addEventListener('change', () => {
            this.calculateDuration();
        });

        // Zoom Controls
        document.getElementById('zoomInBtn').addEventListener('click', () => {
            this.zoomLevel = Math.min(this.zoomLevel + 10, 100);
            this.renderGanttChart();
        });

        document.getElementById('zoomOutBtn').addEventListener('click', () => {
            this.zoomLevel = Math.max(this.zoomLevel - 10, 20);
            this.renderGanttChart();
        });

        // Mouse events for dragging
        document.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        document.addEventListener('mouseup', () => this.handleMouseUp());
    }

    // PROJECT MANAGEMENT
    loadProjects() {
        const stmt = this.db.prepare('SELECT * FROM projects ORDER BY created_at DESC');
        const projects = [];
        
        while (stmt.step()) {
            projects.push(stmt.getAsObject());
        }
        stmt.free();

        const select = document.getElementById('projectSelect');
        select.innerHTML = '<option value="">Select Project...</option>';
        
        projects.forEach(project => {
            const option = document.createElement('option');
            option.value = project.id;
            option.textContent = project.name;
            select.appendChild(option);
        });

        // Auto-select first project if available
        if (projects.length > 0 && !this.currentProjectId) {
            this.currentProjectId = projects[0].id;
            select.value = this.currentProjectId;
            this.loadTasks();
        } else if (this.currentProjectId) {
            select.value = this.currentProjectId;
            this.loadTasks();
        }
    }

    openProjectModal() {
        document.getElementById('projectModal').style.display = 'block';
        document.getElementById('projectForm').reset();
    }

    closeProjectModal() {
        document.getElementById('projectModal').style.display = 'none';
    }

    saveProject() {
        const name = document.getElementById('projectName').value;
        const description = document.getElementById('projectDescription').value;

        this.db.run(
            'INSERT INTO projects (name, description) VALUES (?, ?)',
            [name, description]
        );

        this.saveDatabase();
        this.closeProjectModal();
        this.loadProjects();
        
        // Select the newly created project
        const stmt = this.db.prepare('SELECT MAX(id) as id FROM projects');
        stmt.step();
        const result = stmt.getAsObject();
        stmt.free();
        
        if (result.id) {
            this.currentProjectId = result.id;
            document.getElementById('projectSelect').value = this.currentProjectId;
            this.loadTasks();
        }
    }

    deleteCurrentProject() {
        if (!this.currentProjectId) {
            alert('Please select a project to delete!');
            return;
        }

        const stmt = this.db.prepare('SELECT name FROM projects WHERE id = ?', [this.currentProjectId]);
        stmt.step();
        const project = stmt.getAsObject();
        stmt.free();

        if (confirm(`Are you sure you want to delete project "${project.name}" and all its tasks?`)) {
            this.db.run('DELETE FROM tasks WHERE project_id = ?', [this.currentProjectId]);
            this.db.run('DELETE FROM projects WHERE id = ?', [this.currentProjectId]);
            this.saveDatabase();
            
            this.currentProjectId = null;
            this.tasks = [];
            this.loadProjects();
            this.render();
        }
    }

    // TASK MANAGEMENT
    loadTasks() {
        if (!this.currentProjectId) {
            this.tasks = [];
            this.render();
            return;
        }

        const stmt = this.db.prepare(
            'SELECT * FROM tasks WHERE project_id = ? ORDER BY wbs_id',
            [this.currentProjectId]
        );
        
        this.tasks = [];
        while (stmt.step()) {
            this.tasks.push(stmt.getAsObject());
        }
        stmt.free();

        this.render();
    }

    openTaskModal(task = null) {
        const modal = document.getElementById('taskModal');
        const modalTitle = document.getElementById('modalTitle');
        const form = document.getElementById('taskForm');
        
        if (task) {
            modalTitle.textContent = 'Edit Task';
            this.currentEditingTask = task;
            document.getElementById('taskName').value = task.name;
            document.getElementById('taskId').value = task.wbs_id;
            document.getElementById('startDate').value = task.start_date;
            document.getElementById('endDate').value = task.end_date;
            document.getElementById('progress').value = task.progress;
            document.getElementById('assignee').value = task.assignee || '';
            document.getElementById('parentTask').value = task.parent_id || '';
        } else {
            modalTitle.textContent = 'Add New Task';
            this.currentEditingTask = null;
            form.reset();
            const today = new Date().toISOString().split('T')[0];
            document.getElementById('startDate').value = today;
            document.getElementById('endDate').value = today;
        }

        this.populateParentTaskDropdown();
        this.calculateDuration();
        modal.style.display = 'block';
    }

    closeTaskModal() {
        document.getElementById('taskModal').style.display = 'none';
        this.currentEditingTask = null;
    }

    populateParentTaskDropdown() {
        const select = document.getElementById('parentTask');
        select.innerHTML = '<option value="">None (Root Level)</option>';
        
        this.tasks.forEach(task => {
            if (!this.currentEditingTask || task.id !== this.currentEditingTask.id) {
                const option = document.createElement('option');
                option.value = task.id;
                option.textContent = `${task.wbs_id} - ${task.name}`;
                select.appendChild(option);
            }
        });
    }

    calculateDuration() {
        const startDate = new Date(document.getElementById('startDate').value);
        const endDate = new Date(document.getElementById('endDate').value);
        
        if (startDate && endDate && endDate >= startDate) {
            const duration = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;
            document.getElementById('duration').value = duration;
        }
    }

    saveTask() {
        const taskData = {
            wbs_id: document.getElementById('taskId').value,
            name: document.getElementById('taskName').value,
            start_date: document.getElementById('startDate').value,
            end_date: document.getElementById('endDate').value,
            progress: parseInt(document.getElementById('progress').value),
            assignee: document.getElementById('assignee').value,
            parent_id: document.getElementById('parentTask').value || null
        };

        if (this.currentEditingTask) {
            // Update existing task
            this.db.run(
                `UPDATE tasks SET wbs_id = ?, name = ?, start_date = ?, end_date = ?, 
                 progress = ?, assignee = ?, parent_id = ? WHERE id = ?`,
                [taskData.wbs_id, taskData.name, taskData.start_date, taskData.end_date,
                 taskData.progress, taskData.assignee, taskData.parent_id, this.currentEditingTask.id]
            );
        } else {
            // Insert new task
            this.db.run(
                `INSERT INTO tasks (project_id, wbs_id, name, start_date, end_date, progress, assignee, parent_id)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [this.currentProjectId, taskData.wbs_id, taskData.name, taskData.start_date,
                 taskData.end_date, taskData.progress, taskData.assignee, taskData.parent_id]
            );
        }

        this.saveDatabase();
        this.closeTaskModal();
        this.loadTasks();
    }

    deleteTask(taskId) {
        if (confirm('Are you sure you want to delete this task and all its subtasks?')) {
            // Get all child tasks recursively
            const deleteRecursive = (id) => {
                const stmt = this.db.prepare('SELECT id FROM tasks WHERE parent_id = ?', [id]);
                const children = [];
                while (stmt.step()) {
                    children.push(stmt.getAsObject().id);
                }
                stmt.free();
                
                children.forEach(childId => deleteRecursive(childId));
                this.db.run('DELETE FROM tasks WHERE id = ?', [id]);
            };
            
            deleteRecursive(taskId);
            this.saveDatabase();
            this.loadTasks();
        }
    }

    updateTaskDates(taskId, startDate, endDate) {
        this.db.run(
            'UPDATE tasks SET start_date = ?, end_date = ? WHERE id = ?',
            [startDate, endDate, taskId]
        );
        this.saveDatabase();
        this.loadTasks();
    }

    // RENDERING
    render() {
        this.renderWBSTree();
        this.renderGanttChart();
    }

    renderWBSTree() {
        const container = document.getElementById('wbsTree');
        container.innerHTML = '';

        if (!this.currentProjectId) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📁</div>
                    <div class="empty-state-text">No project selected</div>
                    <div class="empty-state-subtext">Create or select a project to get started</div>
                </div>
            `;
            return;
        }

        if (this.tasks.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📋</div>
                    <div class="empty-state-text">No tasks yet</div>
                    <div class="empty-state-subtext">Click "Add Task" to get started</div>
                </div>
            `;
            return;
        }

        const renderTaskTree = (parentId = null, level = 1) => {
            const tasks = this.tasks.filter(t => t.parent_id === parentId);
            tasks.sort((a, b) => a.wbs_id.localeCompare(b.wbs_id));

            tasks.forEach(task => {
                const taskElement = document.createElement('div');
                taskElement.className = `wbs-item level-${Math.min(level, 3)}`;
                
                const duration = this.calculateTaskDuration(task);
                
                taskElement.innerHTML = `
                    <div class="wbs-item-header">
                        <div>
                            <span class="wbs-id">${task.wbs_id}</span>
                            <span class="wbs-name">${task.name}</span>
                        </div>
                        <div class="wbs-actions">
                            <button class="action-btn edit-btn" data-id="${task.id}" title="Edit">✏️</button>
                            <button class="action-btn delete-btn" data-id="${task.id}" title="Delete">🗑️</button>
                        </div>
                    </div>
                    <div class="wbs-details">
                        <div>📅 ${this.formatDate(task.start_date)} - ${this.formatDate(task.end_date)} (${duration} days)</div>
                        <div>👤 ${task.assignee || 'Unassigned'}</div>
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${task.progress}%"></div>
                        </div>
                    </div>
                `;
                
                container.appendChild(taskElement);

                taskElement.querySelector('.edit-btn').addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.openTaskModal(task);
                });

                taskElement.querySelector('.delete-btn').addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.deleteTask(task.id);
                });

                renderTaskTree(task.id, level + 1);
            });
        };

        renderTaskTree();
    }

    renderGanttChart() {
        if (!this.currentProjectId) {
            document.getElementById('ganttHeader').innerHTML = '';
            document.getElementById('ganttChart').innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📊</div>
                    <div class="empty-state-text">No project selected</div>
                    <div class="empty-state-subtext">Create or select a project to view Gantt chart</div>
                </div>
            `;
            return;
        }

        if (this.tasks.length === 0) {
            document.getElementById('ganttHeader').innerHTML = '';
            document.getElementById('ganttChart').innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📊</div>
                    <div class="empty-state-text">No chart to display</div>
                    <div class="empty-state-subtext">Add tasks to see the Gantt chart</div>
                </div>
            `;
            return;
        }

        const { startDate, endDate } = this.getProjectDateRange();
        const days = this.generateDateRange(startDate, endDate);
        
        this.renderGanttHeader(days);
        this.renderGanttBars(days, startDate);
    }

    renderGanttHeader(days) {
        const header = document.getElementById('ganttHeader');
        header.innerHTML = '';
        
        days.forEach(day => {
            const cell = document.createElement('div');
            cell.className = 'gantt-header-cell';
            cell.style.minWidth = `${this.zoomLevel}px`;
            
            const date = new Date(day);
            // Friday (5) and Saturday (6) are weekends
            const isWeekend = date.getDay() === 5 || date.getDay() === 6;
            
            if (isWeekend) {
                cell.classList.add('weekend');
            }
            
            cell.innerHTML = `
                <div>${date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</div>
                <div style="font-size: 10px; color: #999;">${date.toLocaleDateString('en-US', { weekday: 'short' })}</div>
            `;
            
            header.appendChild(cell);
        });
    }

    renderGanttBars(days, projectStartDate) {
        const chart = document.getElementById('ganttChart');
        chart.innerHTML = '';
        
        const today = new Date().toISOString().split('T')[0];
        
        this.tasks.forEach(task => {
            const row = document.createElement('div');
            row.className = 'gantt-row';
            
            days.forEach(day => {
                const cell = document.createElement('div');
                cell.className = 'gantt-cell';
                cell.style.minWidth = `${this.zoomLevel}px`;
                cell.dataset.date = day;
                
                const date = new Date(day);
                // Friday (5) and Saturday (6) are weekends
                const isWeekend = date.getDay() === 5 || date.getDay() === 6;
                
                if (isWeekend) {
                    cell.classList.add('weekend');
                }
                
                if (day === today) {
                    cell.classList.add('today');
                }
                
                row.appendChild(cell);
            });
            
            // Create task bar with drag and resize functionality
            const taskStartDate = new Date(task.start_date);
            const taskEndDate = new Date(task.end_date);
            const startOffset = Math.floor((taskStartDate - new Date(projectStartDate)) / (1000 * 60 * 60 * 24));
            const duration = Math.ceil((taskEndDate - taskStartDate) / (1000 * 60 * 60 * 24)) + 1;
            
            const bar = document.createElement('div');
            bar.className = 'gantt-bar';
            bar.dataset.taskId = task.id;
            bar.dataset.startDate = task.start_date;
            bar.dataset.endDate = task.end_date;
            
            if (task.progress === 100) {
                bar.classList.add('completed');
            } else if (task.progress > 0) {
                bar.classList.add('in-progress');
            }
            
            bar.style.left = `${startOffset * this.zoomLevel}px`;
            bar.style.width = `${duration * this.zoomLevel}px`;
            
            bar.innerHTML = `
                <div class="gantt-bar-resize-handle left"></div>
                <div class="gantt-bar-progress" style="width: ${task.progress}%"></div>
                <div class="gantt-bar-label">${task.wbs_id} - ${task.name} (${task.progress}%)</div>
                <div class="gantt-bar-resize-handle right"></div>
            `;
            
            // Add drag and resize event listeners
            this.addDragListeners(bar, task);
            
            row.appendChild(bar);
            chart.appendChild(row);
        });
    }

    // DRAG AND DROP FUNCTIONALITY
    addDragListeners(bar, task) {
        const leftHandle = bar.querySelector('.gantt-bar-resize-handle.left');
        const rightHandle = bar.querySelector('.gantt-bar-resize-handle.right');
        const label = bar.querySelector('.gantt-bar-label');

        // Resize from left
        leftHandle.addEventListener('mousedown', (e) => {
            e.stopPropagation();
            this.startResize(e, task, 'left', bar);
        });

        // Resize from right
        rightHandle.addEventListener('mousedown', (e) => {
            e.stopPropagation();
            this.startResize(e, task, 'right', bar);
        });

        // Drag to move
        label.addEventListener('mousedown', (e) => {
            this.startDrag(e, task, bar);
        });

        // Double-click to edit
        bar.addEventListener('dblclick', () => {
            this.openTaskModal(task);
        });
    }

    startDrag(e, task, bar) {
        this.dragState = {
            isDragging: true,
            isResizing: false,
            taskId: task.id,
            startX: e.clientX,
            startDate: new Date(task.start_date),
            endDate: new Date(task.end_date),
            originalLeft: bar.offsetLeft
        };
        bar.classList.add('dragging');
    }

    startResize(e, task, direction, bar) {
        this.dragState = {
            isDragging: false,
            isResizing: true,
            resizeDirection: direction,
            taskId: task.id,
            startX: e.clientX,
            startDate: new Date(task.start_date),
            endDate: new Date(task.end_date),
            originalWidth: bar.offsetWidth,
            originalLeft: bar.offsetLeft
        };
        bar.classList.add('dragging');
    }

    handleMouseMove(e) {
        if (!this.dragState.isDragging && !this.dragState.isResizing) return;

        const deltaX = e.clientX - this.dragState.startX;

        if (this.dragState.isDragging) {
            // Move task
            const bar = document.querySelector(`[data-task-id="${this.dragState.taskId}"]`);
            if (bar) {
                bar.style.left = `${this.dragState.originalLeft + deltaX}px`;
            }
        } else if (this.dragState.isResizing) {
            // Resize task
            const bar = document.querySelector(`[data-task-id="${this.dragState.taskId}"]`);
            if (!bar) return;

            if (this.dragState.resizeDirection === 'right') {
                const newWidth = Math.max(this.zoomLevel, this.dragState.originalWidth + deltaX);
                bar.style.width = `${newWidth}px`;
            } else if (this.dragState.resizeDirection === 'left') {
                const newWidth = Math.max(this.zoomLevel, this.dragState.originalWidth - deltaX);
                const newLeft = this.dragState.originalLeft + deltaX;
                bar.style.width = `${newWidth}px`;
                bar.style.left = `${newLeft}px`;
            }
        }
    }

    handleMouseUp() {
        if (!this.dragState.isDragging && !this.dragState.isResizing) return;

        const bar = document.querySelector(`[data-task-id="${this.dragState.taskId}"]`);
        if (bar) {
            bar.classList.remove('dragging');

            // Calculate new dates based on final position
            const deltaX = parseInt(bar.style.left) - this.dragState.originalLeft;
            const daysMoved = Math.round(deltaX / this.zoomLevel);
            
            let newStartDate, newEndDate;

            if (this.dragState.isDragging) {
                newStartDate = new Date(this.dragState.startDate);
                newEndDate = new Date(this.dragState.endDate);
                newStartDate.setDate(newStartDate.getDate() + daysMoved);
                newEndDate.setDate(newEndDate.getDate() + daysMoved);
            } else if (this.dragState.isResizing) {
                const newWidth = parseInt(bar.style.width);
                const newDuration = Math.max(1, Math.round(newWidth / this.zoomLevel));

                if (this.dragState.resizeDirection === 'right') {
                    newStartDate = new Date(this.dragState.startDate);
                    newEndDate = new Date(this.dragState.startDate);
                    newEndDate.setDate(newEndDate.getDate() + newDuration - 1);
                } else {
                    const daysShifted = Math.round(deltaX / this.zoomLevel);
                    newStartDate = new Date(this.dragState.startDate);
                    newStartDate.setDate(newStartDate.getDate() + daysShifted);
                    newEndDate = new Date(this.dragState.endDate);
                }
            }

            // Update database
            if (newStartDate && newEndDate && newStartDate <= newEndDate) {
                this.updateTaskDates(
                    this.dragState.taskId,
                    newStartDate.toISOString().split('T')[0],
                    newEndDate.toISOString().split('T')[0]
                );
            } else {
                // Invalid dates, reload to reset
                this.loadTasks();
            }
        }

        this.dragState = {
            isDragging: false,
            isResizing: false,
            resizeDirection: null,
            taskId: null,
            startX: 0,
            startDate: null,
            originalWidth: 0
        };
    }

    // UTILITY FUNCTIONS
    getProjectDateRange() {
        if (this.tasks.length === 0) {
            const today = new Date();
            const nextWeek = new Date();
            nextWeek.setDate(nextWeek.getDate() + 7);
            return { 
                startDate: today.toISOString().split('T')[0], 
                endDate: nextWeek.toISOString().split('T')[0] 
            };
        }

        let minDate = new Date(this.tasks[0].start_date);
        let maxDate = new Date(this.tasks[0].end_date);

        this.tasks.forEach(task => {
            const start = new Date(task.start_date);
            const end = new Date(task.end_date);
            
            if (start < minDate) minDate = start;
            if (end > maxDate) maxDate = end;
        });

        minDate.setDate(minDate.getDate() - 7);
        maxDate.setDate(maxDate.getDate() + 7);

        return { 
            startDate: minDate.toISOString().split('T')[0], 
            endDate: maxDate.toISOString().split('T')[0] 
        };
    }

    generateDateRange(startDate, endDate) {
        const dates = [];
        const current = new Date(startDate);
        const end = new Date(endDate);

        while (current <= end) {
            dates.push(current.toISOString().split('T')[0]);
            current.setDate(current.getDate() + 1);
        }

        return dates;
    }

    calculateTaskDuration(task) {
        const start = new Date(task.start_date);
        const end = new Date(task.end_date);
        return Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
        });
    }

    exportToExcel() {
        if (!this.currentProjectId) {
            alert('Please select a project first!');
            return;
        }

        if (this.tasks.length === 0) {
            alert('No tasks to export!');
            return;
        }

        const excelData = this.tasks.map(task => {
            const duration = this.calculateTaskDuration(task);
            const parentTask = task.parent_id ? 
                this.tasks.find(t => t.id === task.parent_id)?.wbs_id : 'None';
            
            return {
                'WBS ID': task.wbs_id,
                'Task Name': task.name,
                'Start Date': task.start_date,
                'End Date': task.end_date,
                'Duration (days)': duration,
                'Progress (%)': task.progress,
                'Assignee': task.assignee || 'Unassigned',
                'Parent Task': parentTask,
                'Status': task.progress === 100 ? 'Completed' : 
                         task.progress > 0 ? 'In Progress' : 'Not Started'
            };
        });

        excelData.sort((a, b) => a['WBS ID'].localeCompare(b['WBS ID']));

        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.json_to_sheet(excelData);
        
        ws['!cols'] = [
            { wch: 10 }, { wch: 30 }, { wch: 12 }, { wch: 12 }, 
            { wch: 15 }, { wch: 12 }, { wch: 20 }, { wch: 15 }, { wch: 12 }
        ];
        
        XLSX.utils.book_append_sheet(wb, ws, 'WBS Tasks');

        const summary = this.generateProjectSummary();
        const wsSummary = XLSX.utils.json_to_sheet(summary);
        XLSX.utils.book_append_sheet(wb, wsSummary, 'Project Summary');

        // Get project name
        const stmt = this.db.prepare('SELECT name FROM projects WHERE id = ?', [this.currentProjectId]);
        stmt.step();
        const project = stmt.getAsObject();
        stmt.free();

        const timestamp = new Date().toISOString().split('T')[0];
        const filename = `${project.name.replace(/[^a-z0-9]/gi, '_')}_WBS_${timestamp}.xlsx`;

        XLSX.writeFile(wb, filename);
        alert(`Excel file "${filename}" has been downloaded successfully!`);
    }

    generateProjectSummary() {
        const totalTasks = this.tasks.length;
        const completedTasks = this.tasks.filter(t => t.progress === 100).length;
        const inProgressTasks = this.tasks.filter(t => t.progress > 0 && t.progress < 100).length;
        const notStartedTasks = this.tasks.filter(t => t.progress === 0).length;
        
        const { startDate, endDate } = this.getProjectDateRange();
        const avgProgress = totalTasks > 0 ? Math.round(
            this.tasks.reduce((sum, task) => sum + task.progress, 0) / totalTasks
        ) : 0;

        return [
            { 'Metric': 'Total Tasks', 'Value': totalTasks },
            { 'Metric': 'Completed Tasks', 'Value': completedTasks },
            { 'Metric': 'In Progress Tasks', 'Value': inProgressTasks },
            { 'Metric': 'Not Started Tasks', 'Value': notStartedTasks },
            { 'Metric': 'Overall Progress', 'Value': `${avgProgress}%` },
            { 'Metric': 'Project Start Date', 'Value': startDate },
            { 'Metric': 'Project End Date', 'Value': endDate }
        ];
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new WBSGanttApp();
});
