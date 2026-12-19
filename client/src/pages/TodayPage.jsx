import { useMemo, useRef, useState } from 'react';
import { AlertCircle, Moon, Sun, Sunrise, Sunset } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ProgressRing } from '../components/ProgressRing';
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
import { formatHeaderDate, getDayBucket, getGreeting, getTodayIsoRange } from '../utils/time';

export function TodayPage() {
  const { user } = useAuth();
  const nowMs = useNow(30_000);
  const quickAddRef = useRef(null);

  const [selectedId, setSelectedId] = useState(null);
  const [editingTask, setEditingTask] = useState(null);

  const todayRange = useMemo(() => getTodayIsoRange(), []);
  const { data: todayData, isLoading, isError, error } = useTasks({
    view: 'today',
    dueFrom: todayRange.dueFrom,
    dueTo: todayRange.dueTo,
    sort: 'dueDate_asc',
    limit: 100,
  });

  const { data: overdueData } = useTasks({
    view: 'overdue',
    sort: 'dueDate_asc',
    limit: 5,
  });

  const toggleTask = useToggleTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeferredDeleteTask();

  const tasks = useMemo(() => todayData?.tasks || [], [todayData]);
  const overdueTasks = useMemo(
    () => (overdueData?.tasks || []).filter((t) => !tasks.some((todayTask) => todayTask.id === t.id)),
    [overdueData, tasks]
  );

  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const totalCount = tasks.length;

  const grouped = useMemo(() => {
    const groups = { morning: [], afternoon: [], evening: [] };
    for (const task of tasks) {
      const bucket = getDayBucket(task.dueDate);
      if (groups[bucket]) groups[bucket].push(task);
      else groups.evening.push(task);
    }
    return groups;
  }, [tasks]);

  const allVisible = useMemo(() => [...overdueTasks, ...tasks], [overdueTasks, tasks]);
  const selectedTask = allVisible.find((t) => t.id === selectedId) || null;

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

  const firstName = (user?.name || 'there').split(' ')[0];

  const renderGroup = (key, title, Icon, list, isDanger = false) => {
    if (list.length === 0) return null;
    return (
      <section className="timeline-group" key={key} aria-label={title}>
        <div className={`timeline-header ${isDanger ? 'danger' : ''}`}>
          <Icon size={15} aria-hidden="true" />
          <span>{title}</span>
          <span className="mono" style={{ opacity: 0.7 }}>
            {list.length}
          </span>
        </div>
        <div className="task-list">
          {list.map((task) => (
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
      </section>
    );
  };

  return (
    <div>
      <header className="today-hero">
        <div>
          <h1 className="display-title">
            {getGreeting()}, {firstName}
          </h1>
          <p className="today-meta">{formatHeaderDate()}</p>
        </div>
        <ProgressRing completed={completedCount} total={totalCount} />
      </header>

      <QuickAddBar inputRef={quickAddRef} />

      {isError && (
        <div className="alert alert-error" style={{ marginBottom: 20 }} role="alert">
          {error?.message || 'Could not load today’s tasks.'}
        </div>
      )}

      {isLoading ? (
        <TaskListSkeleton count={5} />
      ) : tasks.length === 0 && overdueTasks.length === 0 ? (
        <EmptyState
          icon={Sun}
          title="A clear day ahead"
          description="You have no tasks scheduled for today. Type a quick task above like “Review notes today 3pm !medium” to plan your day."
        />
      ) : (
        <>
          {renderGroup('overdue', 'Needs attention (Overdue)', AlertCircle, overdueTasks, true)}
          {renderGroup('morning', 'Morning', Sunrise, grouped.morning)}
          {renderGroup('afternoon', 'Afternoon', Sunset, grouped.afternoon)}
          {renderGroup('evening', 'Evening', Moon, grouped.evening)}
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
