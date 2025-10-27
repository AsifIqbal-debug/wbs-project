# WBS Gantt Chart Application

A comprehensive Work Breakdown Structure (WBS) application with interactive Gantt Chart visualization and Excel export functionality.

## Features

✨ **Key Features:**
- 📊 **Interactive Gantt Chart** - Visual timeline representation of tasks
- 🌳 **WBS Tree Structure** - Hierarchical task organization with parent-child relationships
- ➕ **Task Management** - Add, edit, and delete tasks with full details
- 📈 **Progress Tracking** - Track completion percentage for each task
- 📥 **Excel Export** - Download complete WBS data and project summary
- 🔍 **Zoom Controls** - Adjust Gantt chart timeline view
- 🎨 **Modern UI** - Beautiful gradient design with responsive layout
- 📱 **Mobile Responsive** - Works on all screen sizes

## Getting Started

### Prerequisites
- A modern web browser (Chrome, Firefox, Safari, Edge)
- No installation required - it's a standalone HTML application!

### Usage

1. **Open the Application**
   - Simply open `index.html` in your web browser
   - Or double-click the file to launch it

2. **Add Tasks**
   - Click the "➕ Add Task" button
   - Fill in task details:
     - Task Name
     - WBS ID (e.g., 1.0, 1.1, 2.0)
     - Start and End dates
     - Progress percentage
     - Assignee name
     - Parent task (for hierarchical structure)
   - Click "Save Task"

3. **Edit Tasks**
   - Click the ✏️ edit icon on any task in the WBS tree
   - Modify the details
   - Save changes

4. **Delete Tasks**
   - Click the 🗑️ delete icon on any task
   - Confirm deletion (this will also remove child tasks)

5. **View Gantt Chart**
   - The Gantt chart automatically updates with your tasks
   - Use zoom controls (🔍+ and 🔍-) to adjust the view
   - Click on task bars to edit them
   - Today's date is highlighted in yellow

6. **Export to Excel**
   - Click "📥 Export to Excel"
   - Download includes:
     - Complete task list with all details
     - Project summary statistics
   - File is named with current date: `WBS_Gantt_Chart_YYYY-MM-DD.xlsx`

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
