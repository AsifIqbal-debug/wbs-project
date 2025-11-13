import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

dotenv.config();

const prisma = new PrismaClient();
const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

const includeTree = {
  categories: {
    include: {
      projects: {
        orderBy: { createdAt: 'desc' }
      }
    }
  }
};

const TASK_STATUSES = new Set(['PLANNED', 'IN_PROGRESS', 'BLOCKED', 'COMPLETED']);
const MS_PER_DAY = 1000 * 60 * 60 * 24;

const normalizeProgress = (value, fallback = 0) => {
  const num = Number(value);
  if (Number.isNaN(num)) {
    return fallback;
  }
  return Math.min(100, Math.max(0, Math.round(num)));
};

const parseRequiredDate = (value, fieldName) => {
  const result = new Date(value);
  if (Number.isNaN(result.getTime())) {
    throw new Error(`Valid ${fieldName} is required`);
  }
  return result;
};

const parseOptionalDate = (value, fieldName) => {
  if (value === undefined) {
    return undefined;
  }
  if (value === null || value === '') {
    return null;
  }
  const result = new Date(value);
  if (Number.isNaN(result.getTime())) {
    throw new Error(`Invalid ${fieldName}`);
  }
  return result;
};

const computeSlipDays = (plannedEnd, actualEnd) => {
  if (!plannedEnd || !actualEnd) {
    return null;
  }
  const diff = actualEnd.getTime() - plannedEnd.getTime();
  return Math.round(diff / MS_PER_DAY);
};

const serializeTask = (task) => {
  const slipDays = computeSlipDays(task.plannedEnd, task.actualEnd);
  return {
    ...task,
    slipDays,
  };
};

app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

app.get('/api/teams', async (_req, res) => {
  try {
    const teams = await prisma.team.findMany({
      orderBy: { createdAt: 'desc' },
      include: includeTree
    });
    res.json(teams);
  } catch (error) {
    console.error('Failed to list teams', error);
    res.status(500).json({ message: 'Failed to load teams' });
  }
});

app.post('/api/teams', async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Team name is required' });
    }
    const team = await prisma.team.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null
      },
      include: includeTree
    });
    res.status(201).json(team);
  } catch (error) {
    console.error('Failed to create team', error);
    res.status(500).json({ message: 'Failed to create team' });
  }
});

app.put('/api/teams/:teamId', async (req, res) => {
  try {
    const teamId = Number(req.params.teamId);
    if (Number.isNaN(teamId)) {
      return res.status(400).json({ message: 'Invalid team id' });
    }
    const { name, description } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Team name is required' });
    }
    const team = await prisma.team.update({
      where: { id: teamId },
      data: {
        name: name.trim(),
        description: description?.trim() || null
      },
      include: includeTree
    });
    res.json(team);
  } catch (error) {
    console.error('Failed to update team', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ message: 'Team not found' });
    }
    if (error.code === 'P2002') {
      return res.status(409).json({ message: 'Team name already exists' });
    }
    res.status(500).json({ message: 'Failed to update team' });
  }
});

app.delete('/api/teams/:teamId', async (req, res) => {
  try {
    const teamId = Number(req.params.teamId);
    if (Number.isNaN(teamId)) {
      return res.status(400).json({ message: 'Invalid team id' });
    }
    await prisma.team.delete({ where: { id: teamId } });
    res.status(204).send();
  } catch (error) {
    console.error('Failed to delete team', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ message: 'Team not found' });
    }
    res.status(500).json({ message: 'Failed to delete team' });
  }
});

app.get('/api/teams/:teamId', async (req, res) => {
  try {
    const { teamId } = req.params;
    const team = await prisma.team.findUnique({
      where: { id: Number(teamId) },
      include: includeTree
    });
    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }
    res.json(team);
  } catch (error) {
    console.error('Failed to fetch team', error);
    res.status(500).json({ message: 'Failed to fetch team' });
  }
});

app.post('/api/teams/:teamId/categories', async (req, res) => {
  try {
    const { teamId } = req.params;
    const { name, description } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Category name is required' });
    }

    const category = await prisma.category.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        team: { connect: { id: Number(teamId) } }
      },
      include: { projects: true }
    });
    res.status(201).json(category);
  } catch (error) {
    console.error('Failed to create category', error);
    if (error.code === 'P2003') {
      return res.status(404).json({ message: 'Team not found' });
    }
    if (error.code === 'P2002') {
      return res.status(409).json({ message: 'Category name already exists for this team' });
    }
    res.status(500).json({ message: 'Failed to create category' });
  }
});

app.get('/api/teams/:teamId/categories', async (req, res) => {
  try {
    const { teamId } = req.params;
    const categories = await prisma.category.findMany({
      where: { teamId: Number(teamId) },
      include: { projects: true },
      orderBy: { createdAt: 'desc' }
    });
    res.json(categories);
  } catch (error) {
    console.error('Failed to list categories', error);
    res.status(500).json({ message: 'Failed to load categories' });
  }
});

app.post('/api/teams/:teamId/categories/:categoryId/projects', async (req, res) => {
  try {
    const { teamId, categoryId } = req.params;
    const { name, description } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Project name is required' });
    }

    const category = await prisma.category.findFirst({
      where: {
        id: Number(categoryId),
        teamId: Number(teamId)
      }
    });

    if (!category) {
      return res.status(404).json({ message: 'Category not found for this team' });
    }

    const project = await prisma.project.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        category: { connect: { id: Number(categoryId) } }
      }
    });

    res.status(201).json(project);
  } catch (error) {
    console.error('Failed to create project', error);
    res.status(500).json({ message: 'Failed to create project' });
  }
});

app.get('/api/teams/:teamId/categories/:categoryId/projects', async (req, res) => {
  try {
    const { teamId, categoryId } = req.params;
    const projects = await prisma.project.findMany({
      where: {
        categoryId: Number(categoryId),
        category: { teamId: Number(teamId) }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(projects);
  } catch (error) {
    console.error('Failed to list projects', error);
    res.status(500).json({ message: 'Failed to load projects' });
  }
});

app.get('/api/projects/:projectId', async (req, res) => {
  try {
    const projectId = Number(req.params.projectId);
    if (Number.isNaN(projectId)) {
      return res.status(400).json({ message: 'Invalid project id' });
    }
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        category: {
          include: {
            team: true
          }
        },
        tasks: {
          orderBy: [{ orderIndex: 'asc' }, { plannedStart: 'asc' }, { id: 'asc' }]
        }
      }
    });
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }
    const response = {
      ...project,
      tasks: project.tasks.map(serializeTask)
    };
    res.json(response);
  } catch (error) {
    console.error('Failed to fetch project', error);
    res.status(500).json({ message: 'Failed to fetch project' });
  }
});

app.post('/api/projects/:projectId/tasks', async (req, res) => {
  try {
    const projectId = Number(req.params.projectId);
    if (Number.isNaN(projectId)) {
      return res.status(400).json({ message: 'Invalid project id' });
    }
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const {
      name,
      description,
      plannedStart,
      plannedEnd,
      actualStart,
      actualEnd,
      status = 'PLANNED',
      progress = 0,
      focalName,
      parentId,
      remarks,
      jiraId,
      uatDate
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Task name is required' });
    }

    let plannedStartDate;
    let plannedEndDate;
    let actualStartDate;
    let actualEndDate;
    let uatDateValue;

    try {
      plannedStartDate = parseRequiredDate(plannedStart, 'planned start date');
      plannedEndDate = parseRequiredDate(plannedEnd, 'planned end date');
      actualStartDate = parseOptionalDate(actualStart, 'actual start date');
      actualEndDate = parseOptionalDate(actualEnd, 'actual end date');
      uatDateValue = parseOptionalDate(uatDate, 'UAT date');
    } catch (validationError) {
      return res.status(400).json({ message: validationError.message });
    }

    if (plannedStartDate > plannedEndDate) {
      return res.status(400).json({ message: 'Planned start date must be before planned end date' });
    }

    if (actualStartDate && actualEndDate && actualStartDate > actualEndDate) {
      return res.status(400).json({ message: 'Actual start date must be before actual end date' });
    }

    const normalizedStatus = String(status).toUpperCase();
    if (!TASK_STATUSES.has(normalizedStatus)) {
      return res.status(400).json({ message: 'Invalid task status' });
    }

    let parentTaskId = null;
    if (parentId !== undefined && parentId !== null) {
      const parent = await prisma.task.findFirst({ where: { id: Number(parentId), projectId } });
      if (!parent) {
        return res.status(404).json({ message: 'Parent task not found in this project' });
      }
      parentTaskId = parent.id;
    }

    const lastTask = await prisma.task.findFirst({
      where: { projectId },
      orderBy: { orderIndex: 'desc' }
    });

    const task = await prisma.task.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        plannedStart: plannedStartDate,
        plannedEnd: plannedEndDate,
        actualStart: actualStartDate ?? undefined,
        actualEnd: actualEndDate ?? undefined,
        uatDate: uatDateValue ?? undefined,
        jiraId: jiraId?.trim() || null,
        status: normalizedStatus,
        progress: normalizeProgress(progress),
        focalName: focalName?.trim() || null,
        remarks: remarks?.trim() || null,
        orderIndex: (lastTask?.orderIndex ?? 0) + 1,
        parentId: parentTaskId,
        project: { connect: { id: projectId } }
      }
    });

    res.status(201).json(serializeTask(task));
  } catch (error) {
    console.error('Failed to create task', error);
    if (error.message?.startsWith('Valid ') || error.message?.startsWith('Invalid ') || error.message?.includes('Planned') || error.message?.includes('Actual')) {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Failed to create task' });
  }
});

app.put('/api/projects/:projectId/tasks/:taskId', async (req, res) => {
  try {
    const projectId = Number(req.params.projectId);
    const taskId = Number(req.params.taskId);
    if (Number.isNaN(projectId) || Number.isNaN(taskId)) {
      return res.status(400).json({ message: 'Invalid project or task id' });
    }

    const existingTask = await prisma.task.findFirst({ where: { id: taskId, projectId } });
    if (!existingTask) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const {
      name,
      description,
      plannedStart,
      plannedEnd,
      actualStart,
      actualEnd,
      status,
      progress,
      focalName,
      parentId,
      remarks,
      orderIndex,
      jiraId,
      uatDate
    } = req.body;

    const data = {};

    if (name !== undefined) {
      if (!name || !name.trim()) {
        return res.status(400).json({ message: 'Task name is required' });
      }
      data.name = name.trim();
    }

    if (description !== undefined) {
      data.description = description?.trim() || null;
    }

    let nextPlannedStart = existingTask.plannedStart;
    let nextPlannedEnd = existingTask.plannedEnd;

    if (plannedStart !== undefined) {
      try {
        nextPlannedStart = parseRequiredDate(plannedStart, 'planned start date');
      } catch (validationError) {
        return res.status(400).json({ message: validationError.message });
      }
    }

    if (plannedEnd !== undefined) {
      try {
        nextPlannedEnd = parseRequiredDate(plannedEnd, 'planned end date');
      } catch (validationError) {
        return res.status(400).json({ message: validationError.message });
      }
    }

    if (plannedStart !== undefined || plannedEnd !== undefined) {
      if (nextPlannedStart > nextPlannedEnd) {
        return res.status(400).json({ message: 'Planned start date must be before planned end date' });
      }
      data.plannedStart = nextPlannedStart;
      data.plannedEnd = nextPlannedEnd;
    }

    if (actualStart !== undefined) {
      let parsed;
      try {
        parsed = parseOptionalDate(actualStart, 'actual start date');
      } catch (validationError) {
        return res.status(400).json({ message: validationError.message });
      }
      data.actualStart = parsed ?? null;
    }

    if (actualEnd !== undefined) {
      let parsed;
      try {
        parsed = parseOptionalDate(actualEnd, 'actual end date');
      } catch (validationError) {
        return res.status(400).json({ message: validationError.message });
      }
      data.actualEnd = parsed ?? null;
    }

    const finalActualStart = data.actualStart !== undefined ? data.actualStart : existingTask.actualStart;
    const finalActualEnd = data.actualEnd !== undefined ? data.actualEnd : existingTask.actualEnd;
    if (finalActualStart && finalActualEnd && finalActualStart > finalActualEnd) {
      return res.status(400).json({ message: 'Actual start date must be before actual end date' });
    }

    if (status !== undefined) {
      const normalizedStatus = String(status).toUpperCase();
      if (!TASK_STATUSES.has(normalizedStatus)) {
        return res.status(400).json({ message: 'Invalid task status' });
      }
      data.status = normalizedStatus;
    }

    if (progress !== undefined) {
      data.progress = normalizeProgress(progress, existingTask.progress);
    }

    if (focalName !== undefined) {
      data.focalName = focalName?.trim() || null;
    }

    if (remarks !== undefined) {
      data.remarks = remarks?.trim() || null;
    }

    if (jiraId !== undefined) {
      data.jiraId = jiraId?.trim() || null;
    }

    if (uatDate !== undefined) {
      let parsed;
      try {
        parsed = parseOptionalDate(uatDate, 'UAT date');
      } catch (validationError) {
        return res.status(400).json({ message: validationError.message });
      }
      data.uatDate = parsed ?? null;
    }

    if (orderIndex !== undefined) {
      data.orderIndex = Number(orderIndex);
    }

    if (parentId !== undefined) {
      if (parentId === null) {
        data.parentId = null;
      } else {
        const parent = await prisma.task.findFirst({ where: { id: Number(parentId), projectId } });
        if (!parent) {
          return res.status(404).json({ message: 'Parent task not found in this project' });
        }
        if (parent.id === taskId) {
          return res.status(400).json({ message: 'Task cannot be its own parent' });
        }
        data.parentId = parent.id;
      }
    }

    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data
    });

    res.json(serializeTask(updatedTask));
  } catch (error) {
    console.error('Failed to update task', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ message: 'Task not found' });
    }
    res.status(500).json({ message: 'Failed to update task' });
  }
});

app.delete('/api/projects/:projectId/tasks/:taskId', async (req, res) => {
  try {
    const projectId = Number(req.params.projectId);
    const taskId = Number(req.params.taskId);
    if (Number.isNaN(projectId) || Number.isNaN(taskId)) {
      return res.status(400).json({ message: 'Invalid project or task id' });
    }

    const task = await prisma.task.findFirst({ where: { id: taskId, projectId } });
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    await prisma.task.delete({ where: { id: taskId } });
    res.status(204).send();
  } catch (error) {
    console.error('Failed to delete task', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ message: 'Task not found' });
    }
    res.status(500).json({ message: 'Failed to delete task' });
  }
});

app.use((req, res) => {
  res.status(404).json({ message: 'Not found' });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
