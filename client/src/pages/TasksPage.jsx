import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ListTodo, Search } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { QuickAddBar } from '../components/QuickAddBar';
import { FiltersPopover } from '../components/FiltersPopover';
import { TaskRow } from '../components/TaskRow';
import { TaskDrawer } from '../components/TaskDrawer';
import { BulkActionBar } from '../components/BulkActionBar';
import { TaskListSkeleton } from '../components/Skeletons';
import { EmptyState } from '../components/EmptyState';
import {
  INSIGHTS_KEY,
  TASKS_KEY,
  useDeferredDeleteTask,
  useTasks,
  useToggleTask,
  useUpdateTask,
} from '../hooks/useTasks';
import { useNow } from '../hooks/useNow';
import { useFocus } from '../context/FocusContext';
import { useUndoToast } from '../context/UndoToastContext';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { getDatePresetRange } from '../utils/datePresets';
import { groupTasksByDay } from '../utils/taskGrouping';
import { tasksApi } from '../api/tasks.api';

const SEGMENT_TABS = [
  { id: 'all', label: 'All', countKey: 'total' },
  { id: 'pending', label: 'Pending', countKey: 'pending' },
  { id: 'overdue', label: 'Overdue', countKey: 'overdue' },
  { id: 'upcoming', label: 'Upcoming', countKey: 'upcoming' },
  { id: 'completed', label: 'Completed', countKey: 'completed' },
];

export function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { showToast } = useUndoToast();
  const { startFocus } = useFocus();
  const nowMs = useNow(30_000);

  const view = searchParams.get('view') || 'all';
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchParams.get('search') || '');
  const [priority, setPriority] = useState('');
  const [status, setStatus] = useState('');
  const [datePreset, setDatePreset] = useState('');
  const [customDates, setCustomDates] = useState({ from: '', to: '' });
  const [sort, setSort] = useState('dueDate_asc');
  const [page, setPage] = useState(1);

  const [selectedId, setSelectedId] = useState(null);
  const [bulkIds, setBulkIds] = useState(() => new Set());
  const [drawerTask, setDrawerTask] = useState(null);

  useEffect(() => {
    const id = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(id);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
    setBulkIds(new Set());
  }, [view]);

  const dateRange = useMemo(
    () => (datePreset ? getDatePresetRange(datePreset, new Date(), customDates) : null),
    [datePreset, customDates]
  );

  const queryParams = useMemo(
    () => ({
      view,
      search: debouncedSearch || undefined,
      priority: priority || undefined,
      status: status || undefined,
      dueFrom: dateRange?.dueFrom || undefined,
      dueTo: dateRange?.dueTo || undefined,
      tz: dateRange?.tz || undefined,
      sort,
      page,
      limit: 40,
    }),
    [view, debouncedSearch, priority, status, dateRange, sort, page]
  );

  const { data, isLoading, isError, error } = useTasks(queryParams);
  const toggleTask = useToggleTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeferredDeleteTask();

  const tasks = useMemo(() => data?.tasks || [], [data]);
  const counts = data?.counts || { total: 0, pending: 0, completed: 0, overdue: 0, upcoming: 0 };
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };
  const grouped = useMemo(() => groupTasksByDay(tasks, new Date(nowMs)), [tasks, nowMs]);

  const selectedTask = tasks.find((t) => t.id === selectedId) || null;

  useKeyboardShortcuts({
    onEditSelected: () => {
      if (!selectedTask) return false;
      setDrawerTask(selectedTask);
      return true;
    },
    onToggleSelected: () => {
      if (!selectedTask) return false;
      toggleTask.mutate(selectedTask);
      return true;
    },
  });

  const handleViewChange = (nextView) => {
    const next = new URLSearchParams(searchParams);
    if (nextView === 'all') next.delete('view');
    else next.set('view', nextView);
    setSearchParams(next);
  };

  const hasActiveFilters = Boolean(
    debouncedSearch || priority || status || datePreset || (sort && sort !== 'dueDate_asc')
  );

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setPriority('');
    setStatus('');
    setDatePreset('');
    setCustomDates({ from: '', to: '' });
    setSort('dueDate_asc');
    setPage(1);
  };

  const handleBulkToggle = (id) => {
    setBulkIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Bulk complete using existing owner-scoped PATCH /api/tasks/:id/toggle endpoint
  const handleBulkComplete = async () => {
    const targets = tasks.filter((t) => bulkIds.has(t.id) && t.status === 'pending');
    if (targets.length === 0) {
      setBulkIds(new Set());
      return;
    }
    setBulkIds(new Set());
    await Promise.all(targets.map((t) => tasksApi.toggle(t.id)));
    queryClient.invalidateQueries({ queryKey: TASKS_KEY });
    queryClient.invalidateQueries({ queryKey: INSIGHTS_KEY });
    showToast({
      message: `Completed ${targets.length} ${targets.length === 1 ? 'task' : 'tasks'}`,
      undoLabel: 'Undo',
      onUndo: async () => {
        await Promise.all(targets.map((t) => tasksApi.toggle(t.id)));
        queryClient.invalidateQueries({ queryKey: TASKS_KEY });
        queryClient.invalidateQueries({ queryKey: INSIGHTS_KEY });
      },
    });
  };

  // Bulk delete using deferred DELETE /api/tasks/:id per item (undo cancels all)
  const handleBulkDelete = () => {
    const idsToDelete = new Set(bulkIds);
    const count = idsToDelete.size;
    if (count === 0) return;

    const snapshots = queryClient.getQueriesData({ queryKey: TASKS_KEY });
    setBulkIds(new Set());

    queryClient.setQueriesData({ queryKey: TASKS_KEY }, (old) => {
      if (!old || !Array.isArray(old.tasks)) return old;
      const filtered = old.tasks.filter((t) => !idsToDelete.has(t.id));
      return { ...old, tasks: filtered };
    });

    showToast({
      message: `Deleted ${count} ${count === 1 ? 'task' : 'tasks'}`,
      undoLabel: 'Undo',
      duration: 5000,
      onUndo: () => {
        snapshots.forEach(([key, snap]) => queryClient.setQueryData(key, snap));
      },
      onCommit: async () => {
        try {
          await Promise.all(Array.from(idsToDelete).map((id) => tasksApi.remove(id)));
          queryClient.invalidateQueries({ queryKey: TASKS_KEY });
          queryClient.invalidateQueries({ queryKey: INSIGHTS_KEY });
        } catch {
          snapshots.forEach(([key, snap]) => queryClient.setQueryData(key, snap));
        }
      },
    });
  };

  return (
    <div>
      <header style={{ marginBottom: 20 }}>
        <h1 className="display-title">Tasks</h1>
        <p className="today-meta">
          {pagination.total} {pagination.total === 1 ? 'task' : 'tasks'} in this view
        </p>
      </header>

      <QuickAddBar />

      {/* Single segmented control with live counts */}
      <div className="segmented-control" role="tablist" aria-label="Task views">
        {SEGMENT_TABS.map((tab) => {
          const isActive = view === tab.id;
          const count = counts[tab.countKey] ?? 0;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`segment-btn ${isActive ? 'active' : ''}`}
              onClick={() => handleViewChange(tab.id)}
            >
              <span>{tab.label}</span>
              <span className={`segment-count ${tab.id === 'overdue' && count > 0 ? 'danger' : ''}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Single search input + Filters popover */}
      <div className="tasks-toolbar">
        <div className="tasks-search-wrap">
          <Search
            size={15}
            className="muted"
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
            aria-hidden="true"
          />
          <input
            id="tasks-search-input"
            type="search"
            className="input"
            style={{ paddingLeft: 36, paddingTop: 8, paddingBottom: 8 }}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search tasks... (press /)"
            aria-label="Search tasks"
          />
        </div>

        <FiltersPopover
          priority={priority}
          status={status}
          sort={sort}
          datePreset={datePreset}
          customFrom={customDates.from}
          customTo={customDates.to}
          dateLabel={dateRange?.label || ''}
          onPriorityChange={(v) => {
            setPriority(v);
            setPage(1);
          }}
          onStatusChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
          onSortChange={(v) => {
            setSort(v);
            setPage(1);
          }}
          onDatePresetChange={(v) => {
            setDatePreset(v);
            setPage(1);
          }}
          onCustomDateChange={(v) => {
            setCustomDates(v);
            setPage(1);
          }}
          onClearAll={clearFilters}
        />
      </div>

      {isError && (
        <div className="alert alert-error" style={{ marginBottom: 16 }} role="alert">
          {error?.message || 'Could not load tasks.'}
        </div>
      )}

      {isLoading ? (
        <TaskListSkeleton count={6} />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={ListTodo}
          title={hasActiveFilters ? 'No matching tasks' : `No ${view === 'all' ? '' : view + ' '}tasks yet`}
          description={
            hasActiveFilters
              ? 'Try adjusting your search or clearing active filters.'
              : 'Add a task above using plain English, like “Submit report tomorrow 5pm !high”.'
          }
          action={
            hasActiveFilters ? (
              <button type="button" className="btn btn-secondary btn-sm" onClick={clearFilters}>
                Clear all filters
              </button>
            ) : null
          }
        />
      ) : (
        <div className="grouped-tasks">
          {grouped.map((group) => (
            <section key={group.key} className="day-group" aria-label={group.label}>
              <div className={`day-group-header ${group.key === 'overdue' ? 'danger' : ''}`}>
                <span>{group.label}</span>
                <span className="day-group-count mono">{group.tasks.length}</span>
              </div>
              <div className="task-rows">
                {group.tasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    nowMs={nowMs}
                    selected={selectedId === task.id}
                    bulkSelected={bulkIds.has(task.id)}
                    showBulkCheckbox={bulkIds.size > 0}
                    onSelect={setSelectedId}
                    onBulkToggle={handleBulkToggle}
                    onToggle={(t) => toggleTask.mutate(t)}
                    onInlineSave={(t, payload) => updateTask.mutate({ id: t.id, payload })}
                    onOpenDrawer={setDrawerTask}
                    onStartFocus={(t) => startFocus(t, 25)}
                    onDelete={deleteTask}
                  />
                ))}
              </div>
            </section>
          ))}

          {pagination.totalPages > 1 && (
            <div className="pagination-bar">
              <span className="muted" style={{ fontSize: '0.86rem' }}>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={15} />
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                >
                  Next
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <BulkActionBar
        count={bulkIds.size}
        onCompleteSelected={handleBulkComplete}
        onDeleteSelected={handleBulkDelete}
        onClear={() => setBulkIds(new Set())}
      />

      <TaskDrawer
        isOpen={Boolean(drawerTask)}
        task={drawerTask}
        onClose={() => setDrawerTask(null)}
        onSave={(payload) => updateTask.mutateAsync({ id: drawerTask.id, payload })}
        onToggle={(t) => {
          toggleTask.mutate(t);
          setDrawerTask((prev) =>
            prev
              ? {
                  ...prev,
                  status: prev.status === 'pending' ? 'completed' : 'pending',
                  completedAt: prev.status === 'pending' ? new Date().toISOString() : null,
                }
              : null
          );
        }}
        onDelete={deleteTask}
        onStartFocus={(t) => startFocus(t, 25)}
        isSaving={updateTask.isPending}
      />
    </div>
  );
}
