import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  ListTodo,
  LogOut,
  Moon,
  Plus,
  Search,
  Sun,
  User,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export function CommandPalette({ isOpen, onClose, onNavigate, onNewTask, onLogout }) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const { theme, toggleTheme } = useTheme();

  const commands = useMemo(
    () => [
      { id: 'new', label: 'Create new task', icon: Plus, shortcut: 'n', run: onNewTask },
      { id: 'today', label: 'Go to Today focus view', icon: Sun, run: () => onNavigate('/') },
      {
        id: 'tasks',
        label: 'Go to All tasks',
        icon: ListTodo,
        run: () => onNavigate('/tasks'),
      },
      {
        id: 'overdue',
        label: 'Go to Overdue tasks',
        icon: AlertCircle,
        run: () => onNavigate('/tasks?view=overdue'),
      },
      {
        id: 'upcoming',
        label: 'Go to Upcoming tasks',
        icon: CalendarClock,
        run: () => onNavigate('/tasks?view=upcoming'),
      },
      {
        id: 'completed',
        label: 'Go to Completed tasks',
        icon: CheckCircle2,
        run: () => onNavigate('/tasks?view=completed'),
      },
      {
        id: 'insights',
        label: 'Open Personal Insights',
        icon: BarChart3,
        run: () => onNavigate('/insights'),
      },
      {
        id: 'profile',
        label: 'Open Profile & Security',
        icon: User,
        run: () => onNavigate('/profile'),
      },
      {
        id: 'theme',
        label: `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`,
        icon: theme === 'dark' ? Sun : Moon,
        run: toggleTheme,
      },
      { id: 'logout', label: 'Sign out', icon: LogOut, run: onLogout },
    ],
    [onNavigate, onNewTask, onLogout, theme, toggleTheme]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) => c.label.toLowerCase().includes(q));
  }, [commands, query]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => Math.min(filtered.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].run();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, filtered, activeIndex, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div className="palette">
        <div className="palette-input-wrap">
          <Search size={18} className="muted" aria-hidden="true" />
          <input
            type="text"
            className="palette-input"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Type a command or jump to a view..."
            autoFocus
          />
          <span className="kbd">Esc</span>
        </div>

        <div className="palette-list" role="listbox">
          {filtered.length === 0 ? (
            <div className="muted" style={{ padding: '20px 14px', textAlign: 'center' }}>
              No matching commands
            </div>
          ) : (
            filtered.map((cmd, idx) => {
              const Icon = cmd.icon;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  role="option"
                  aria-selected={idx === activeIndex}
                  className={`palette-item ${idx === activeIndex ? 'active' : ''}`}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    cmd.run();
                    onClose();
                  }}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{cmd.label}</span>
                  {cmd.shortcut && <span className="kbd">{cmd.shortcut}</span>}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
