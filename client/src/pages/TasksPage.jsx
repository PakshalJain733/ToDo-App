import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ListTodo, Search, X } from 'lucide-react';
import { QuickAddBar } from '../components/QuickAddBar';
import { TaskCard } from '../components/TaskCard';
import { TaskModal } from '../components/TaskModal';
import { TaskListSkeleton } from '../components/Skeletons';
import { EmptyState } from '../components/EmptyState';
import {
  useDeferredDeleteTask,
  useTasks,
  useToggleTask,
  useUpdateTask,
} from '../hooks/useTasks';
import { useNow } from '../hooks/useNow';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';

const VIEW_TABS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
];

export function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const nowMs = useNow(30_000);

  const view = searchParams.get('view') || 'all';
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchParams.get('search') || '');
  const [priority, setPriority] = useState('');
  const [status, setStatus] = useState('');
  const [dueFrom, setDueFrom] = useState('');
  const [dueTo, setDueTo] = useState('');
  const [sort, setSort] = useState('dueDate_asc');
  const [page, setPage] = useState(1);

  const [selectedId, setSelectedId] = useState(null);
  const [editingTask, setEditingTask] = useState(null);

  // Debounce search input for smooth server-side partial regex queries
  useEffect(() => {
    const id = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(id);
  }, [searchInput]);

  // Reset page when view changes
  useEffect(() => {
    setPage(1);
  }, [view]);

  const queryParams = useMemo(
    () => ({
      view,
      search: debouncedSearch || undefined,
      priority: priority || undefined,
      status: status || undefined,
      dueFrom: dueFrom ? new Date(`${dueFrom}T00:00:00`).toISOString() : undefined,
      dueTo: dueTo ? new Date(`${dueTo}T23:59:59.999`).toISOString() : undefined,
      sort,
      page,
      limit: 12,
    }),
    [view, debouncedSearch, priority, status, dueFrom, dueTo, sort, page]
  );

  const { data, isLoading, isError, error } = useTasks(queryParams);
  const toggleTask = useToggleTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeferredDeleteTask();

  const tasks = data?.tasks || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };
  const selectedTask = tasks.find((t) => t.id === selectedId) || null;

  useKeyboardShortcuts({
    onEditSelected: () => {
      if (!selectedTask) return false;
      setEditingTask(selectedTask);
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

  const hasActiveFilters = Boolean(debouncedSearch || priority || status || dueFrom || dueTo);

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setPriority('');
    setStatus('');
    setDueFrom('');
    setDueTo('');
    setPage(1);
  };

  const viewTitles = {
    all: 'All Tasks',
    pending: 'Pending',
    overdue: 'Overdue',
    upcoming: 'Upcoming',
    completed: 'Completed',
  };

  return (
    <div>
      <header style={{ marginBottom: 20 }}>
        <h1 className="display-title">{viewTitles[view] || 'Tasks'}</h1>
        <p className="today-meta">
          {pagination.total} {pagination.total === 1 ? 'task' : 'tasks'} in this view
        </p>
      </header>

      <QuickAddBar />

      <div className="tabs" role="tablist" aria-label="Task views">
        {VIEW_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={view === tab.id}
            className={`tab ${view === tab.id ? 'active' : ''}`}
            onClick={() => handleViewChange(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="filter-grid">
        <div style={{ position: 'relative' }}>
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
            style={{ paddingLeft: 36 }}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search tasks... (press /)"
            aria-label="Search tasks"
          />
        </div>

        <select
          className="select"
          value={priority}
          onChange={(e) => {
            setPriority(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by priority"
        >
          <option value="">All priorities</option>
          <option value="high">High priority</option>
          <option value="medium">Medium priority</option>
          <option value="low">Low priority</option>
        </select>

        <select
          className="select"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by status"
        >
          <option value="">Any status</option>
          <option value="pending">Pending</option>
          <option value="completed">Completed</option>
        </select>

        <select
          className="select"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
          aria-label="Sort tasks"
        >
          <option value="dueDate_asc">Due soonest</option>
          <option value="dueDate_desc">Due latest</option>
          <option value="priority_desc">Priority: High → Low</option>
          <option value="priority_asc">Priority: Low → High</option>
          <option value="createdAt_desc">Newest first</option>
          <option value="title_asc">Title: A → Z</option>
        </select>
      </div>

      <div className="filter-dates">
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.84rem' }}>
          <span className="muted">From</span>
          <input
            type="date"
            className="input"
            style={{ width: 'auto', padding: '6px 10px' }}
            value={dueFrom}
            onChange={(e) => {
              setDueFrom(e.target.value);
              setPage(1);
            }}
          />
        </label>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.84rem' }}>
          <span className="muted">To</span>
          <input
            type="date"
            className="input"
            style={{ width: 'auto', padding: '6px 10px' }}
            value={dueTo}
            onChange={(e) => {
              setDueTo(e.target.value);
              setPage(1);
            }}
          />
        </label>

        {hasActiveFilters && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
            <X size={14} />
            Clear filters
          </button>
        )}
      </div>

      {isError && (
        <div className="alert alert-error" style={{ marginBottom: 16 }} role="alert">
          {error?.message || 'Could not load tasks.'}
        </div>
      )}

      {isLoading ? (
        <TaskListSkeleton count={5} />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={ListTodo}
          title={hasActiveFilters ? 'No matching tasks' : `No ${view === 'all' ? '' : view + ' '}tasks yet`}
          description={
            hasActiveFilters
              ? 'Try adjusting your search or clearing active filters.'
              : 'Use the quick-add bar above to capture your next task.'
          }
          action={
            hasActiveFilters ? (
              <button type="button" className="btn btn-secondary btn-sm" onClick={clearFilters}>
                Clear filters
              </button>
            ) : null
          }
        />
      ) : (
        <>
          <div className="task-list">
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                nowMs={nowMs}
                selected={selectedId === task.id}
                onSelect={setSelectedId}
                onToggle={(t) => toggleTask.mutate(t)}
                onEdit={setEditingTask}
                onDelete={deleteTask}
              />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: 22,
              }}
            >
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
        </>
      )}

      <TaskModal
        isOpen={Boolean(editingTask)}
        task={editingTask}
        onClose={() => setEditingTask(null)}
        onSave={(payload) => updateTask.mutateAsync({ id: editingTask.id, payload })}
        isSaving={updateTask.isPending}
      />
    </div>
  );
}
