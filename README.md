# WBS Gantt Chart Application

A comprehensive Work Breakdown Structure (WBS) application with interactive Gantt Chart visualization, project management, team coordination, and Excel export functionality.

## Features

✨ **Core Features:**
- 📊 **Interactive Gantt Chart** - Visual timeline representation of tasks
- 🌳 **WBS Tree Structure** - Hierarchical task organization with parent-child relationships
- ➕ **Task Management** - Add, edit, and delete tasks with full details
- 📈 **Progress Tracking** - Track completion percentage for each task
- 📥 **Excel Export** - Download complete WBS data and project summary
- 🔍 **Zoom Controls** - Adjust Gantt chart timeline view
- 🎨 **Modern UI** - Beautiful gradient design with responsive layout
- 📱 **Mobile Responsive** - Works on all screen sizes

✨ **Project & Category Management (NEW):**
- 📁 **Full Project CRUD** - Create, Read, Update, Delete projects
- 📂 **Category Management** - Organize projects with customizable categories
- 🔍 **Search & Filter** - Real-time search and category-based filtering
- 🏷️ **Color-Coded Categories** - Visual organization with custom colors
- 👥 **Team Assignment** - Assign projects to multiple teams
- 📊 **Project Analytics** - View team counts and project metadata
- ✅ **Data Integrity** - Cascade delete with data validation

✨ **Team Management:**
- 👥 **Team Board** - View and manage all teams
- 🤝 **Team Profiles** - Detailed team information and project assignments
- 📋 **Team Projects** - Organized by category within teams
- ➕ **Project Assignment** - Assign available projects to teams
- 🗑️ **Project Removal** - Remove projects from teams

## Getting Started

### Prerequisites
- A modern web browser (Chrome, Firefox, Safari, Edge)
- No installation required - it's a standalone HTML application!

### User Roles

**Admin** has full access to:
- All task management features
- Project creation and management
- Category management
- Team management
- Data export

**General User** can:
- View tasks and charts
- View team information
- View project details

### Quick Start Guide

#### 1. Login
- Enter your full name
- Select your role (Admin for full access)
- Click "Login"

#### 2. Create Projects (Admin Only)
- Click **"📁 Manage Projects"** tab
- Click "Create your first project" or "Create Project" button
- Enter project name and description
- Select an optional category
- Click "Create Project"

#### 3. Create Categories (Admin Only)
- Click **"📂 Manage Categories"** tab
- Click "Create your first category" or new category button
- Enter category name and select a color
- Click "Save Category"

#### 4. Manage Teams (Admin Only)
- Click **"👥 Team Board"** tab
- Click "➕ Create Team" button
- Enter team name and description
- Click "Save Team"
- Click on a team card to view and assign projects

#### 5. Add Tasks
- Click **"📋 Task List"** tab
- Select a project from the dropdown (or create one first)
- Click "➕ Add Task"
- Fill in task details:
  - Task Name *
  - WBS ID (e.g., 1.0, 1.1) *
  - Start and End dates *
  - Progress percentage
  - Assignee name
  - Parent task (for hierarchy)
- Click "Save Task"

#### 6. View Project Timeline
- Click **"📊 Gantt Chart"** tab
- Use zoom controls (🔍+, 🔍-) to adjust timeline
- Drag task bars to reschedule
- Today's date is highlighted in yellow
- Weekends are shown in light gray

#### 7. Export Data
- Click **"📥 Export to Excel"** button
- File downloads as `WBS_Gantt_Chart_YYYY-MM-DD.xlsx`
- Includes all tasks and project summary

### Usage Examples

#### Example 1: Complete Project Setup
```
1. Create a category → "Enterprise Projects"
2. Create a project → "SAP Implementation"
3. Assign to category
4. Create a team → "IT Department"
5. Assign project to team
6. Add tasks to the project
7. View in Gantt chart
8. Track progress
9. Export to Excel
```

#### Example 2: Search and Filter
```
1. Click "📁 Manage Projects"
2. Type "SAP" in search box
3. Projects matching "SAP" appear instantly
4. Filter by category using dropdown
5. Clear filters with "Clear Filters" button
```

#### Example 3: Update Project Details
```
1. Click "📁 Manage Projects"
2. Find project in table
3. Click "✏️ Edit" button
4. Modify project name or category
5. Click "Update Project"
```

## Documentation

Comprehensive documentation is available:

- **CRUD_OPERATIONS.md** - Complete guide to project and category management
- **CRUD_QUICK_REFERENCE.md** - Quick reference with cheat sheets
- **FEATURE_OVERVIEW.md** - Visual overview and workflow examples
- **IMPLEMENTATION_SUMMARY.md** - Technical architecture and implementation
- **TEST_CREDENTIALS.md** - Test login credentials

## Project Structure

```
WBS/
│
├── index.html          # Main HTML structure
├── styles.css          # Styling and layout
├── app.js             # Application logic and functionality
└── README.md          # This file
```

## Features in Detail

### WBS Tree View
- Hierarchical task display with visual indentation
- Color-coded by level (Level 1: Purple, Level 2: Green, Level 3: Orange)
- Shows task ID, name, dates, assignee, and progress bar
- Quick edit and delete actions

### Gantt Chart
- Timeline visualization of all tasks
- Color-coded task bars:
  - Purple gradient: Not started or in progress
  - Blue gradient: In progress
  - Green gradient: Completed
- Progress indicator within each bar
- Weekend highlighting
- Current date marker
- Interactive task bars (click to edit)

### Excel Export
The exported Excel file contains two sheets:

**Sheet 1: WBS Tasks**
- WBS ID
- Task Name
- Start Date
- End Date
- Duration (days)
- Progress (%)
- Assignee
- Parent Task
- Status

**Sheet 2: Project Summary**
- Total Tasks
- Completed Tasks
- In Progress Tasks
- Not Started Tasks
- Overall Progress
- Project Start Date
- Project End Date

## Sample Data

The application comes with sample project data to demonstrate all features:
- Project Planning phase with sub-tasks
- Design Phase with UI/UX and Database design
- Development phase with Frontend and Backend tasks

You can delete these and add your own tasks or modify them as needed.

## Browser Compatibility

- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+

## Technologies Used

- HTML5
- CSS3 (with Flexbox and Grid)
- Vanilla JavaScript (ES6+)
- [SheetJS (xlsx)](https://github.com/SheetJS/sheetjs) - Excel export functionality

## Tips

1. **Organizing Tasks**: Use a numbering scheme like 1.0, 1.1, 1.2 for hierarchical organization
2. **Date Planning**: The duration is automatically calculated when you select dates
3. **Progress Tracking**: Update progress regularly to keep the Gantt chart meaningful
4. **Parent-Child Relationships**: Use parent tasks to group related activities
5. **Excel Reports**: Export regularly to track project history

## Future Enhancements

Potential features for future versions:
- [ ] Save/Load project data (localStorage or file)
- [ ] Drag-and-drop to reorder tasks
- [ ] Task dependencies and critical path
- [ ] Resource allocation view
- [ ] Print/PDF export
- [ ] Dark mode theme
- [ ] Multi-user collaboration
- [ ] Milestone markers

## License

This project is open source and available for personal and commercial use.

## Support

For issues, questions, or suggestions, please create an issue in the project repository.

---

**Created with ❤️ for Project Managers and Teams**

Enjoy planning your projects! 🚀
