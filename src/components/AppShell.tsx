import { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  ChevronDown,
  ClipboardCheck,
  FileText,
  Gamepad2,
  Home,
  Layers,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  UserCircle2,
  X,
} from 'lucide-react';
import type { AppView, LearningBand, User } from '../types';

interface AppShellProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  user: User | null;
  totalPoints: number;
  learningBands: LearningBand[];
  activeBandId: string;
  onSelectBand: (bandId: string) => void;
  onOpenAuth: () => void;
  onOpenProfile: () => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

const VIEW_LABELS: Record<AppView, string> = {
  home: 'Study Desk',
  lectures: 'Lectures',
  flashcards: 'Flashcards',
  quizzes: 'Quizzes',
  games: 'EduGames',
  reports: 'Report Analysis',
  notes: 'My Notes',
  admin: 'Admin Studio',
};

export function AppShell({
  activeView,
  onNavigate,
  user,
  totalPoints,
  learningBands,
  activeBandId,
  onSelectBand,
  onOpenAuth,
  onOpenProfile,
  onSignOut,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const navItems: Array<{
    id: AppView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'home', label: 'Study Desk', icon: Home },
    { id: 'lectures', label: 'Lectures', icon: BookOpen },
    { id: 'flashcards', label: 'Flashcards', icon: Layers },
    { id: 'quizzes', label: 'Quizzes', icon: ClipboardCheck },
    { id: 'games', label: 'EduGames', icon: Gamepad2 },
    { id: 'reports', label: 'Report Analysis', icon: BarChart3 },
    { id: 'notes', label: 'My Notes', icon: FileText },
    ...(user?.role === 'admin'
      ? [{ id: 'admin' as AppView, label: 'Admin Studio', icon: ShieldCheck }]
      : []),
  ];

  const activeBandName =
    learningBands.find((b) => b.id === activeBandId)?.name || 'All Stages';

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-900 text-slate-100">
      <div className="h-14 px-5 flex items-center justify-between border-b border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNavigate('home');
            setMobileOpen(false);
          }}
          className="font-editorial text-xl font-semibold tracking-tight text-white whitespace-nowrap cursor-pointer"
        >
          EduAna
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Stage Filter inside Sidebar */}
      <div className="p-4 border-b border-slate-800/80 space-y-1.5">
        <label
          htmlFor="sidebar-band-select"
          className="block text-[11px] font-medium text-slate-400"
        >
          Active learning level
        </label>
        <select
          id="sidebar-band-select"
          value={activeBandId}
          onChange={(e) => onSelectBand(e.target.value)}
          className="w-full px-3 py-2 text-xs font-medium text-slate-100 bg-slate-800 border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 cursor-pointer"
        >
          <option value="">All 7 Learning Stages</option>
          {learningBands.map((band) => (
            <option key={band.id} value={band.id}>
              {band.name}
            </option>
          ))}
        </select>
      </div>

      <nav aria-label="Workspace navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                setMobileOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  active ? 'text-white' : 'text-slate-400'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Subtle Optional Account Footer */}
      <div className="p-4 border-t border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">Earned points</span>
          <span className="font-mono font-semibold text-white tabular-nums">
            {totalPoints} pts
          </span>
        </div>
        {user ? (
          <div className="text-[11px] text-slate-400 truncate">
            Signed in as {user.name}
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="w-full py-2 px-3 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            Sign in to sync (optional)
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open workspace menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-semibold text-slate-900 whitespace-nowrap">
                {VIEW_LABELS[activeView]}
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="text-xs text-slate-500 truncate hidden sm:inline">
                {activeBandName}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden sm:inline-block text-xs text-slate-500 tabular-nums">
              Points:{' '}
              <strong className="font-mono font-semibold text-slate-900">
                {totalPoints}
              </strong>
            </span>

            {!user ? (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserCircle2 className="w-3.5 h-3.5 text-slate-500" />
                Sign in
              </button>
            ) : (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200/80 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span className="max-w-[140px] truncate">{user.name}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-52 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-40">
                    <div className="px-3.5 py-2 border-b border-slate-100">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {user.name}
                      </p>
                      <p className="text-[11px] text-slate-500 capitalize">{user.role}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onOpenProfile();
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <Settings className="w-3.5 h-3.5 text-slate-500" />
                      Stage & profile settings
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onSignOut();
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs text-red-700 hover:bg-red-50 flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5 text-red-600" />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
