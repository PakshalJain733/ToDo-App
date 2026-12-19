import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { tasksApi } from '../api/tasks.api';
import { getBrowserTimeZone } from '../utils/time';
import { useUndoToast } from '../context/UndoToastContext';

export const TASKS_KEY = ['tasks'];
export const INSIGHTS_KEY = ['insights'];

export function useTasks(params = {}) {
  const tz = getBrowserTimeZone();
  const merged = { tz, ...params };

  return useQuery({
    queryKey: [...TASKS_KEY, merged],
    queryFn: () => tasksApi.list(merged),
    placeholderData: (prev) => prev,
    staleTime: 15_000,
  });
}

export function useCreateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => tasksApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TASKS_KEY });
      queryClient.invalidateQueries({ queryKey: INSIGHTS_KEY });
    },
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }) => tasksApi.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TASKS_KEY });
      queryClient.invalidateQueries({ queryKey: INSIGHTS_KEY });
    },
  });
}

export function useToggleTask() {
  const queryClient = useQueryClient();
  const { showToast } = useUndoToast();

  return useMutation({
    mutationFn: (task) => tasksApi.toggle(task.id),
    onMutate: async (task) => {
      await queryClient.cancelQueries({ queryKey: TASKS_KEY });
      const previous = queryClient.getQueriesData({ queryKey: TASKS_KEY });

      const nextStatus = task.status === 'pending' ? 'completed' : 'pending';
      queryClient.setQueriesData({ queryKey: TASKS_KEY }, (old) => {
        if (!old || !Array.isArray(old.tasks)) return old;
        return {
          ...old,
          tasks: old.tasks.map((t) =>
            t.id === task.id
              ? {
                  ...t,
                  status: nextStatus,
                  completedAt: nextStatus === 'completed' ? new Date().toISOString() : null,
                  isOverdue: nextStatus === 'completed' ? false : t.isOverdue,
                }
              : t
          ),
        };
      });

      return { previous, previousStatus: task.status };
    },
    onError: (_err, _task, ctx) => {
      if (ctx?.previous) {
        ctx.previous.forEach(([key, data]) => queryClient.setQueryData(key, data));
      }
    },
    onSuccess: (data, task) => {
      queryClient.invalidateQueries({ queryKey: TASKS_KEY });
      queryClient.invalidateQueries({ queryKey: INSIGHTS_KEY });

      const completed = data.task.status === 'completed';
      showToast({
        message: completed ? `Completed "${task.title}"` : `Reopened "${task.title}"`,
        undoLabel: 'Undo',
        onUndo: async () => {
          await tasksApi.toggle(task.id);
          queryClient.invalidateQueries({ queryKey: TASKS_KEY });
          queryClient.invalidateQueries({ queryKey: INSIGHTS_KEY });
        },
      });
    },
  });
}

/**
 * Deferred delete: optimistically removes the task from UI caches and waits
 * 5 seconds before sending the real DELETE request. Clicking Undo cancels
 * the timer and restores the cached snapshots — no re-creation needed.
 */
export function useDeferredDeleteTask() {
  const queryClient = useQueryClient();
  const { showToast } = useUndoToast();

  return (task) => {
    const snapshots = queryClient.getQueriesData({ queryKey: TASKS_KEY });

    queryClient.setQueriesData({ queryKey: TASKS_KEY }, (old) => {
      if (!old || !Array.isArray(old.tasks)) return old;
      const filtered = old.tasks.filter((t) => t.id !== task.id);
      const removed = filtered.length !== old.tasks.length;
      if (!removed) return old;
      return {
        ...old,
        tasks: filtered,
        pagination: old.pagination
          ? { ...old.pagination, total: Math.max(0, old.pagination.total - 1) }
          : old.pagination,
      };
    });

    showToast({
      message: `Deleted "${task.title}"`,
      undoLabel: 'Undo',
      duration: 5000,
      onUndo: () => {
        snapshots.forEach(([key, data]) => queryClient.setQueryData(key, data));
      },
      onCommit: async () => {
        try {
          await tasksApi.remove(task.id);
          queryClient.invalidateQueries({ queryKey: TASKS_KEY });
          queryClient.invalidateQueries({ queryKey: INSIGHTS_KEY });
        } catch {
          // Restore on failure so user doesn't silently lose data
          snapshots.forEach(([key, data]) => queryClient.setQueryData(key, data));
        }
      },
    });
  };
}
