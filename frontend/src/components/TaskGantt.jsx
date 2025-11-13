import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { format, formatDetailed } from '../utils/date.js';

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const MIN_WINDOW_MS = MS_PER_DAY;

const statusClass = (status) => `status-${(status || 'PLANNED').toLowerCase()}`;

const toTime = (value) => {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  const time = date.getTime();
  return Number.isNaN(time) ? null : time;
};

const toDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const computeRange = (tasks) => {
  if (!tasks.length) {
    return null;
  }
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  tasks.forEach((task) => {
    const startCandidates = [toTime(task.plannedStart), toTime(task.actualStart)].filter((time) => time !== null);
    const endCandidates = [toTime(task.plannedEnd), toTime(task.actualEnd)].filter((time) => time !== null);

    if (startCandidates.length) {
      min = Math.min(min, Math.min(...startCandidates));
    }
    if (endCandidates.length) {
      max = Math.max(max, Math.max(...endCandidates));
    }
  });

  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    return null;
  }

  if (max <= min) {
    max = min + MIN_WINDOW_MS;
  }

  const totalDays = Math.max(1, Math.ceil((max - min) / MS_PER_DAY) + 1);
  return { min, max, totalDays };
};

const buildHeader = (range) => {
  const segments = [];
  const start = range.min;
  const totalWeeks = Math.ceil(range.totalDays / 7);
  for (let week = 0; week < totalWeeks; week += 1) {
    const weekStart = new Date(start + week * 7 * MS_PER_DAY);
    segments.push({
      label: `Week ${week + 1} · ${format(weekStart)}`,
      width: `${(Math.min(7, range.totalDays - week * 7) / range.totalDays) * 100}%`,
    });
  }
  return segments;
};

const computeBarStyle = (range, startValue, endValue) => {
  const startDate = toDate(startValue);
  const endDate = toDate(endValue);

  if (!startDate || !endDate) {
    return null;
  }

  const startTime = startDate.getTime();
  const endTime = endDate.getTime();
  const normalizedStart = Math.min(startTime, endTime);
  const normalizedEnd = Math.max(startTime, endTime);
  const spanMs = Math.max(normalizedEnd - normalizedStart, 0);
  const inclusiveSpan = Math.max(MIN_WINDOW_MS, spanMs + MS_PER_DAY);
  const rangeSpan = Math.max(range.max - range.min, MIN_WINDOW_MS);
  const left = Math.max(0, Math.min(1, (normalizedStart - range.min) / rangeSpan));
  const width = Math.min(1 - left, inclusiveSpan / rangeSpan);

  return {
    left: `${left * 100}%`,
    width: `${Math.max(width, 0.01) * 100}%`,
  };
};

const normalizeWindowRange = (windowRange, baseRange) => {
  if (!baseRange) return null;
  if (!windowRange) {
    return {
      start: baseRange.min,
      end: baseRange.max,
    };
  }
  let { start, end } = windowRange;
  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return {
      start: baseRange.min,
      end: baseRange.max,
    };
  }
  if (start > end) {
    [start, end] = [end, start];
  }
  const baseSpan = Math.max(0, baseRange.max - baseRange.min);
  if (baseSpan === 0) {
    return {
      start: baseRange.min,
      end: baseRange.max,
    };
  }
  const minSpan = Math.min(MIN_WINDOW_MS, baseSpan);
  let span = Math.max(minSpan, end - start);
  span = Math.min(span, baseSpan);
  let nextStart = Math.max(baseRange.min, Math.min(start, baseRange.max - span));
  let nextEnd = nextStart + span;
  if (nextEnd > baseRange.max) {
    nextEnd = baseRange.max;
    nextStart = nextEnd - span;
  }
  return {
    start: nextStart,
    end: nextEnd,
  };
};

const RangeSelector = ({ baseRange, windowRange, onChange }) => {
  const containerRef = useRef(null);
  const dragRef = useRef(null);

  const handlePointerMove = useCallback(
    (event) => {
      const dragState = dragRef.current;
      if (!dragState || !containerRef.current) return;
      if (dragState.rect.width <= 0) return;
      const totalSpan = baseRange.max - baseRange.min;
      if (totalSpan <= 0) return;
      event.preventDefault();
      const deltaPx = event.clientX - dragState.originX;
      const deltaMs = (deltaPx / dragState.rect.width) * totalSpan;
      const selectionSpan = dragState.initial.end - dragState.initial.start;
      const minGap = Math.min(MIN_WINDOW_MS, Math.abs(selectionSpan));

      if (dragState.mode === 'start') {
        const maxStart = dragState.initial.end - minGap;
        const nextStart = Math.min(
          Math.max(baseRange.min, dragState.initial.start + deltaMs),
          maxStart
        );
        onChange({ start: nextStart, end: dragState.initial.end });
      } else if (dragState.mode === 'end') {
        const minEnd = dragState.initial.start + minGap;
        const nextEnd = Math.max(
          Math.min(baseRange.max, dragState.initial.end + deltaMs),
          minEnd
        );
        onChange({ start: dragState.initial.start, end: nextEnd });
      } else if (dragState.mode === 'move') {
        const span = selectionSpan;
        let nextStart = dragState.initial.start + deltaMs;
        let nextEnd = dragState.initial.end + deltaMs;
        if (nextStart < baseRange.min) {
          nextStart = baseRange.min;
          nextEnd = nextStart + span;
        }
        if (nextEnd > baseRange.max) {
          nextEnd = baseRange.max;
          nextStart = nextEnd - span;
        }
        onChange({ start: nextStart, end: nextEnd });
      }
    },
    [baseRange, onChange]
  );

  const handlePointerUp = useCallback(() => {
    dragRef.current = null;
    window.removeEventListener('pointermove', handlePointerMove);
    window.removeEventListener('pointerup', handlePointerUp);
    window.removeEventListener('pointercancel', handlePointerUp);
  }, [handlePointerMove]);

  useEffect(() => {
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [handlePointerMove, handlePointerUp]);

  if (!baseRange || !windowRange) {
    return null;
  }

  const totalSpan = baseRange.max - baseRange.min;
  const safeSpan = totalSpan === 0 ? MIN_WINDOW_MS : totalSpan;
  const leftPercent = totalSpan === 0 ? 0 : ((windowRange.start - baseRange.min) / safeSpan) * 100;
  const widthPercent = totalSpan === 0 ? 100 : ((windowRange.end - windowRange.start) / safeSpan) * 100;
  const constrainedLeft = Math.max(0, Math.min(leftPercent, 100));
  const constrainedWidth = Math.max(0, Math.min(widthPercent, 100 - constrainedLeft));

  const beginDrag = (event, mode) => {
    if (!containerRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    const rect = containerRef.current.getBoundingClientRect();
    dragRef.current = {
      originX: event.clientX,
      rect,
      mode,
      initial: {
        start: windowRange.start,
        end: windowRange.end,
      },
    };
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
  };

  return (
    <div className="gantt-range">
      <div className="gantt-range-control" ref={containerRef}>
        <div className="gantt-range-track" />
        <div
          className="gantt-range-selection"
          style={{ left: `${constrainedLeft}%`, width: `${constrainedWidth}%` }}
          onPointerDown={(event) => beginDrag(event, 'move')}
        >
          <div
            className="gantt-handle gantt-handle-start"
            onPointerDown={(event) => beginDrag(event, 'start')}
            role="presentation"
          />
          <div className="gantt-selection-fill" />
          <div
            className="gantt-handle gantt-handle-end"
            onPointerDown={(event) => beginDrag(event, 'end')}
            role="presentation"
          />
        </div>
      </div>
      <div className="gantt-range-readout">
        <span>{formatDetailed(windowRange.start)}</span>
        <span>{formatDetailed(windowRange.end)}</span>
      </div>
    </div>
  );
};

const pad2 = (value) => String(value).padStart(2, '0');

const formatApiDate = (value) => {
  const date = toDate(value);
  if (!date) return null;
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
};

export default function TaskGantt({ tasks, onShiftTask }) {
  const baseRange = useMemo(() => computeRange(tasks), [tasks]);
  const [windowRange, setWindowRange] = useState(null);
  const [dragPreview, setDragPreview] = useState(null);
  const dragStateRef = useRef(null);
  const viewRangeRef = useRef(null);
  const onShiftTaskRef = useRef(onShiftTask);

  useEffect(() => {
    onShiftTaskRef.current = onShiftTask;
  }, [onShiftTask]);

  useEffect(() => {
    if (!baseRange) {
      setWindowRange(null);
      return;
    }
    setWindowRange((prev) => normalizeWindowRange(prev, baseRange));
  }, [baseRange]);

  const handleTaskDragMove = useCallback((event) => {
    const dragState = dragStateRef.current;
    const range = viewRangeRef.current;
    if (!dragState || !range) return;
    if (dragState.trackWidth <= 0) return;

    const totalSpan = range.max - range.min;
    if (totalSpan <= 0) return;

    const deltaPx = event.clientX - dragState.originX;
    const deltaMs = (deltaPx / dragState.trackWidth) * totalSpan;
    const shiftDays = Math.round(deltaMs / MS_PER_DAY);

    if (shiftDays === dragState.shiftDays) {
      return;
    }

    dragState.shiftDays = shiftDays;
    setDragPreview({ taskId: dragState.taskId, shiftDays });
  }, []);

  const handleTaskDragEnd = useCallback(() => {
    const dragState = dragStateRef.current;
    dragStateRef.current = null;
    window.removeEventListener('pointermove', handleTaskDragMove);
    window.removeEventListener('pointerup', handleTaskDragEnd);
    window.removeEventListener('pointercancel', handleTaskDragEnd);

    if (!dragState) {
      setDragPreview(null);
      return;
    }

    const { shiftDays, initialStartMs, initialEndMs, taskId } = dragState;
    setDragPreview(null);

    if (!shiftDays) {
      return;
    }

    const shiftMs = shiftDays * MS_PER_DAY;
    const nextStart = new Date(initialStartMs + shiftMs);
    const nextEnd = new Date(initialEndMs + shiftMs);

    const payload = {
      plannedStart: formatApiDate(nextStart),
      plannedEnd: formatApiDate(nextEnd),
    };

    const maybePromise = onShiftTaskRef.current?.(taskId, payload);
    if (maybePromise && typeof maybePromise.catch === 'function') {
      maybePromise.catch(() => {});
    }
  }, [handleTaskDragMove]);

  const beginTaskDrag = useCallback(
    (event, task) => {
      if (event.button !== undefined && event.button !== 0) {
        return;
      }
      const track = event.currentTarget.closest('.gantt-bar-track');
      if (!track) return;

      const plannedStart = toDate(task.plannedStart);
      const plannedEnd = toDate(task.plannedEnd);
      if (!plannedStart || !plannedEnd) {
        return;
      }

      const rect = track.getBoundingClientRect();
      dragStateRef.current = {
        taskId: task.id,
        originX: event.clientX,
        trackWidth: rect.width,
        initialStartMs: plannedStart.getTime(),
        initialEndMs: plannedEnd.getTime(),
        shiftDays: 0,
      };

      setDragPreview({ taskId: task.id, shiftDays: 0 });
      window.addEventListener('pointermove', handleTaskDragMove);
      window.addEventListener('pointerup', handleTaskDragEnd);
      window.addEventListener('pointercancel', handleTaskDragEnd);
      event.preventDefault();
      event.stopPropagation();
    },
    [handleTaskDragEnd, handleTaskDragMove]
  );

  useEffect(() => {
    return () => {
      window.removeEventListener('pointermove', handleTaskDragMove);
      window.removeEventListener('pointerup', handleTaskDragEnd);
      window.removeEventListener('pointercancel', handleTaskDragEnd);
    };
  }, [handleTaskDragEnd, handleTaskDragMove]);

  if (!tasks.length) {
    return (
      <div className="empty-state">
        <p>No tasks scheduled yet.</p>
      </div>
    );
  }

  if (!baseRange) {
    return (
      <div className="empty-state">
        <p>Unable to build timeline for these tasks.</p>
      </div>
    );
  }

  const viewRange = windowRange
    ? {
        min: windowRange.start,
        max: windowRange.end,
        totalDays: Math.max(
          1,
          Math.ceil((windowRange.end - windowRange.start) / MS_PER_DAY) + 1
        ),
      }
    : {
        min: baseRange.min,
        max: baseRange.max,
        totalDays: baseRange.totalDays,
      };

  viewRangeRef.current = viewRange;

  const headerSegments = buildHeader(viewRange);

  const visibleTasks = tasks.filter((task) => {
    const startTimes = [toTime(task.plannedStart), toTime(task.actualStart)].filter((value) => value !== null);
    const endTimes = [toTime(task.plannedEnd), toTime(task.actualEnd)].filter((value) => value !== null);
    if (!startTimes.length || !endTimes.length) {
      return false;
    }
    const earliest = Math.min(...startTimes);
    const latest = Math.max(...endTimes);
    return latest >= viewRange.min && earliest <= viewRange.max;
  });

  return (
    <div className="gantt-wrapper">
      <RangeSelector
        baseRange={baseRange}
        windowRange={windowRange}
        onChange={(next) => {
          setWindowRange(normalizeWindowRange(next, baseRange));
        }}
      />
      <div className="gantt-header">
        {headerSegments.map((segment) => (
          <div key={segment.label} className="gantt-header-segment" style={{ width: segment.width }}>
            {segment.label}
          </div>
        ))}
      </div>
      <div className="gantt-body">
        {visibleTasks.length === 0 ? (
          <div className="gantt-empty-range">
            <p>No tasks in the selected window.</p>
          </div>
        ) : (
          visibleTasks.map((task) => {
            const previewShift = dragPreview?.taskId === task.id ? dragPreview.shiftDays : 0;
            const plannedStart = toDate(task.plannedStart);
            const plannedEnd = toDate(task.plannedEnd);
            const shiftedPlannedStart = plannedStart
              ? new Date(plannedStart.getTime() + previewShift * MS_PER_DAY)
              : null;
            const shiftedPlannedEnd = plannedEnd
              ? new Date(plannedEnd.getTime() + previewShift * MS_PER_DAY)
              : null;
            const plannedStyle = computeBarStyle(viewRange, shiftedPlannedStart, shiftedPlannedEnd);
            const actualStyle = computeBarStyle(viewRange, task.actualStart, task.actualEnd);
            const slipLabel = typeof task.slipDays === 'number'
              ? task.slipDays === 0
                ? 'On time'
                : `${task.slipDays > 0 ? '+' : ''}${task.slipDays} day${Math.abs(task.slipDays) === 1 ? '' : 's'}`
              : null;

            return (
              <div className="gantt-row" key={task.id}>
                <div className="gantt-label">
                  <strong>{task.name}</strong>
                  <span>Plan: {formatDetailed(task.plannedStart)} → {formatDetailed(task.plannedEnd)}</span>
                  {task.actualStart || task.actualEnd ? (
                    <span>Actual: {formatDetailed(task.actualStart)} → {formatDetailed(task.actualEnd)}</span>
                  ) : null}
                  <span>
                    Focal: {task.focalName || '—'} • Status: {task.status || 'PLANNED'} • Progress: {task.progress}%
                  </span>
                  {slipLabel ? <span>Slip: {slipLabel}</span> : null}
                </div>
                <div className="gantt-bar-track">
                  {plannedStyle ? (
                    <div
                      className={`gantt-bar gantt-plan ${statusClass(task.status)}`}
                      style={plannedStyle}
                      onPointerDown={(event) => beginTaskDrag(event, task)}
                      role="presentation"
                    >
                      <span>Plan</span>
                    </div>
                  ) : null}
                  {actualStyle ? (
                    <div className="gantt-bar gantt-actual" style={actualStyle}>
                      <span>Actual</span>
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
