import { useMemo, useRef, useState } from 'react';
import { AlertCircle, Moon, Sunrise, Sunset } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFocus } from '../context/FocusContext';
import { ProgressRing } from '../components/ProgressRing';
import { QuickAddBar } from '../components/QuickAddBar';
import { TaskRow } from '../components/TaskRow';
import { TaskDrawer } from '../components/TaskDrawer';
import { OnboardingEmptyState } from '../components/OnboardingEmptyState';
import { EodReviewBanner } from '../components/EodReviewBanner';
import { TaskListSkeleton } from '../components/Skeletons';
import {
  useCreateTask,
  useDeferredDeleteTask,
  useTasks,
  useToggleTask,
  useUpdateTask,
} from '../hooks/useTasks';
import { useNow } from '../hooks/useNow';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { parseQuickAdd } from '../utils/nlParser';
import { formatHeaderDate, getDayBucket, getGreeting, getTodayIsoRange } from '../utils/time';

export function TodayPage() {
  const { user } = useAuth();
  const { startFocus } = useFocus();
  const nowMs = useNow(30_000);
  const quickAddRef = useRef(null);

  const [selectedId, setSelectedId] = useState(null);
  const [drawerTask, setDrawerTask] = useState(null);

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

  const createTask = useCreateTask();
  const toggleTask = useToggleTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeferredDeleteTask();

  const tasks = useMemo(() => todayData?.tasks || [], [todayData]);
  const totalUserTasks = todayData?.counts?.total ?? tasks.length;
  const overdueTasks = useMemo(
    () => (overdueData?.tasks || []).filter((t) => !tasks.some((todayTask) => todayTask.id === t.id)),
    [overdueData, tasks]
  );

  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const totalCount = tasks.length;
  const unfinishedToday = useMemo(
    () => tasks.filter((t) => t.status === 'pending'),
    [tasks]
  );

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
      setDrawerTask(selectedTask);
      return true;
    },
    onToggleSelected: () => {
      if (!selectedTask) return false;
      toggleTask.mutate(selectedTask);
      return true;
    },
  });

  const handlePickOnboardingExample = async (phrase) => {
    const parsed = parseQuickAdd(phrase);
    await createTask.mutateAsync({
      title: parsed.title,
      priority: parsed.priority || 'medium',
      dueDate: parsed.dueDate ? parsed.dueDate.toISOString() : new Date().toISOString(),
    });
  };

  const handleMoveToTomorrow = async (task) => {
    const nextDue = task.dueDate ? new Date(task.dueDate) : new Date();
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    nextDue.setFullYear(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate());
    await updateTask.mutateAsync({ id: task.id, payload: { dueDate: nextDue.toISOString() } });
  };

  const handleMoveAllToTomorrow = async () => {
    await Promise.all(unfinishedToday.map(handleMoveToTomorrow));
  };

  const firstName = (user?.name || 'there').split(' ')[0];

  const renderGroup = (key, title, Icon, list, isDanger = false) => {
    if (list.length === 0) return null;
    return (
      <section className="day-group" key={key} aria-label={title}>
        <div className={`day-group-header ${isDanger ? 'danger' : ''}`}>
          <Icon size={14} aria-hidden="true" />
          <span>{title}</span>
          <span className="day-group-count mono">{list.length}</span>
        </div>
        <div className="task-rows">
          {list.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              nowMs={nowMs}
              selected={selectedId === task.id}
              onSelect={setSelectedId}
              onToggle={(t) => toggleTask.mutate(t)}
              onInlineSave={(t, payload) => updateTask.mutate({ id: t.id, payload })}
              onOpenDrawer={setDrawerTask}
              onStartFocus={(t) => startFocus(t, 25)}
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

      <EodReviewBanner
        unfinishedTasks={unfinishedToday}
        onMoveToTomorrow={handleMoveToTomorrow}
        onMoveAll={handleMoveAllToTomorrow}
      />

      {isError && (
        <div className="alert alert-error" style={{ marginBottom: 20 }} role="alert">
          {error?.message || 'Could not load today’s tasks.'}
        </div>
      )}

      {isLoading ? (
        <TaskListSkeleton count={5} />
      ) : tasks.length === 0 && overdueTasks.length === 0 ? (
        totalUserTasks === 0 ? (
          <OnboardingEmptyState onPickExample={handlePickOnboardingExample} />
        ) : (
          <OnboardingEmptyState onPickExample={handlePickOnboardingExample} />
        )
      ) : (
        <div className="grouped-tasks">
          {renderGroup('overdue', 'Overdue', AlertCircle, overdueTasks, true)}
          {renderGroup('morning', 'Morning', Sunrise, grouped.morning)}
          {renderGroup('afternoon', 'Afternoon', Sunset, grouped.afternoon)}
          {renderGroup('evening', 'Evening', Moon, grouped.evening)}
        </div>
      )}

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
