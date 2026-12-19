import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { focusApi } from '../api/focus.api';

const FocusContext = createContext(null);
export const FOCUS_SUMMARY_KEY = ['focus-summary'];
const DEFAULT_DURATION_SEC = 25 * 60;

export function FocusProvider({ children }) {
  const queryClient = useQueryClient();
  const [activeTask, setActiveTask] = useState(null);
  const [totalSeconds, setTotalSeconds] = useState(DEFAULT_DURATION_SEC);
  const [remainingSeconds, setRemainingSeconds] = useState(DEFAULT_DURATION_SEC);
  const [isRunning, setIsRunning] = useState(false);
  const [justFinished, setJustFinished] = useState(false);
  const loggedRef = useRef(false);

  const logSession = useCallback(
    async (task, minutes) => {
      const clamped = Math.max(1, Math.min(180, Math.round(minutes)));
      try {
        await focusApi.create({
          taskId: task?.id || null,
          taskTitle: task?.title || 'Focus session',
          durationMinutes: clamped,
        });
        queryClient.invalidateQueries({ queryKey: FOCUS_SUMMARY_KEY });
      } catch {
        // Non-blocking: timer state still resolves cleanly
      }
    },
    [queryClient]
  );

  useEffect(() => {
    if (!isRunning) return undefined;
    const id = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          setJustFinished(true);
          if (!loggedRef.current) {
            loggedRef.current = true;
            logSession(activeTask, Math.round(totalSeconds / 60));
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isRunning, activeTask, totalSeconds, logSession]);

  const startFocus = useCallback((task, minutes = 25) => {
    const secs = minutes * 60;
    loggedRef.current = false;
    setActiveTask(task ? { id: task.id, title: task.title } : { id: null, title: 'Deep work' });
    setTotalSeconds(secs);
    setRemainingSeconds(secs);
    setJustFinished(false);
    setIsRunning(true);
  }, []);

  const togglePause = useCallback(() => {
    if (remainingSeconds === 0) return;
    setIsRunning((r) => !r);
  }, [remainingSeconds]);

  const resetTimer = useCallback(() => {
    loggedRef.current = false;
    setIsRunning(false);
    setJustFinished(false);
    setRemainingSeconds(totalSeconds);
  }, [totalSeconds]);

  const finishEarly = useCallback(async () => {
    const elapsedMin = Math.max(1, Math.round((totalSeconds - remainingSeconds) / 60));
    setIsRunning(false);
    if (!loggedRef.current && elapsedMin >= 1) {
      loggedRef.current = true;
      await logSession(activeTask, elapsedMin);
    }
    setActiveTask(null);
    setJustFinished(false);
    setRemainingSeconds(DEFAULT_DURATION_SEC);
  }, [activeTask, totalSeconds, remainingSeconds, logSession]);

  const closeWidget = useCallback(() => {
    setIsRunning(false);
    setActiveTask(null);
    setJustFinished(false);
    setRemainingSeconds(DEFAULT_DURATION_SEC);
  }, []);

  return (
    <FocusContext.Provider
      value={{
        activeTask,
        totalSeconds,
        remainingSeconds,
        isRunning,
        justFinished,
        startFocus,
        togglePause,
        resetTimer,
        finishEarly,
        closeWidget,
      }}
    >
      {children}
    </FocusContext.Provider>
  );
}

export function useFocus() {
  const ctx = useContext(FocusContext);
  if (!ctx) throw new Error('useFocus must be used within FocusProvider');
  return ctx;
}
