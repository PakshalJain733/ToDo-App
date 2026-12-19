import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  ListTodo,
  LogOut,
  Menu,
  Moon,
  Plus,
  Sun,
  User,
  X,
} from 'lucide-react';
import { Logo } from './Logo';
import { CommandPalette } from './CommandPalette';
import { TaskModal } from './TaskModal';
import { FocusWidget } from './FocusWidget';
import { ConnectionBanner } from './ConnectionBanner';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useCreateTask, useTasks } from '../hooks/useTasks';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';

export function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [newTaskOpen, setNewTaskOpen] = useState(false);

  const createTask = useCreateTask();
  const { data: countsData } = useTasks({ page: 1, limit: 1 });
  const counts = countsData?.counts || { total: 0, pending: 0, completed: 0, overdue: 0, upcoming: 0 };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  useKeyboardShortcuts({
    onCommandPalette: () => setPaletteOpen((v) => !v),
    onNewTask: () => setNewTaskOpen(true),
    onSearch: () => {
      if (!location.pathname.startsWith('/tasks')) {
        navigate('/tasks');
      }
      setTimeout(() => {
        const el = document.getElementById('tasks-search-input');
        if (el) el.focus();
      }, 60);
    },
  });

  // Destinations only — no duplicate Overdue / Upcoming / Completed links
  const navItems = [
    { to: '/', label: 'Today', icon: Sun, exact: true },
    { to: '/tasks', label: 'Tasks', icon: ListTodo, badge: counts.pending || null },
    { to: '/insights', label: 'Insights', icon: BarChart3 },
    { to: '/profile', label: 'Profile', icon: User },
  ];

  const isNavActive = (item) => {
    if (item.exact) return location.pathname === '/';
    return location.pathname === item.to;
  };

  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Primary navigation">
        <div className="sidebar-brand">
          <Link to="/" onClick={() => setSidebarOpen(false)}>
            <Logo size={28} />
          </Link>
          <button
            type="button"
            className="btn-icon"
            onClick={() => (sidebarOpen ? setSidebarOpen(false) : toggleTheme())}
            aria-label={
              sidebarOpen
                ? 'Close menu'
                : `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`
            }
            title="Toggle theme"
          >
            {sidebarOpen ? (
              <X size={18} />
            ) : theme === 'dark' ? (
              <Sun size={17} />
            ) : (
              <Moon size={17} />
            )}
          </button>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          style={{ width: '100%', marginBottom: 16 }}
          onClick={() => {
            setSidebarOpen(false);
            setNewTaskOpen(true);
          }}
        >
          <Plus size={16} />
          New task
        </button>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`nav-item ${active ? 'active' : ''}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{item.label}</span>
                {item.badge !== null && item.badge !== undefined && (
                  <span className="nav-badge">{item.badge}</span>
                )}
              </Link>
            );
          })}
        </nav>

        <button
          type="button"
          className="cmd-hint-btn"
          onClick={() => setPaletteOpen(true)}
          aria-label="Open command palette (Ctrl or Cmd + K)"
        >
          <span>Shortcuts &amp; commands</span>
          <span className="kbd">⌘K</span>
        </button>

        <div className="sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 8px' }}>
            <div className="user-avatar" aria-hidden="true">
              {initials}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="user-name">{user?.name}</div>
              <div className="user-email muted">{user?.email}</div>
            </div>
          </div>

          <button type="button" className="nav-item" onClick={handleLogout}>
            <LogOut size={16} aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <ConnectionBanner />

        <header className="mobile-topbar">
          <button
            type="button"
            className="btn-icon"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu size={20} />
          </button>
          <Logo size={24} />
          <button
            type="button"
            className="btn-icon"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </header>

        <main className="page-container">
          <Outlet context={{ openNewTask: () => setNewTaskOpen(true) }} />
        </main>
      </div>

      <FocusWidget />

      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={(to) => navigate(to)}
        onNewTask={() => setNewTaskOpen(true)}
        onLogout={handleLogout}
      />

      <TaskModal
        isOpen={newTaskOpen}
        task={null}
        onClose={() => setNewTaskOpen(false)}
        onSave={(payload) => createTask.mutateAsync(payload)}
        isSaving={createTask.isPending}
      />
    </div>
  );
}
