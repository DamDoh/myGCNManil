import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { Button } from '../../ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '../../ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../ui/dropdown-menu';
import { Sheet, SheetContent } from '../../ui/sheet';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '../../ui/command';
import ThemeToggle from '../../common/ThemeToggle';
import {
  LayoutDashboard,
  Users,
  ShieldAlert,
  AlertTriangle,
  Lock,
  BarChart3,
  Settings,
  Send,
  Search,
  LogOut,
  Menu,
  X,
  UserCog,
  Activity,
  Bell,
  RefreshCw,
} from 'lucide-react';
import { adminAPI } from '../../../lib/api';

const AdminDashboardLayout = () => {
  const { user, logout, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [commandOpen, setCommandOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const checkAdmin = async () => {
      if (!user && !loading) {
        setCheckingAuth(false);
        return;
      }
      if (user && (user.is_admin || (user.trust_score || 0) >= 500)) {
        setIsAdmin(true);
      } else {
        setIsAdmin(false);
      }
      setCheckingAuth(false);
    };
    checkAdmin();
  }, [user, loading]);

  useEffect(() => {
    const down = (e) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setCommandOpen((open) => !open);
      }
      if (e.key === '/' && document.activeElement?.tagName === 'BODY') {
        e.preventDefault();
        setCommandOpen(true);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const runCommand = (action) => {
    setCommandOpen(false);
    setMobileOpen(false);
    switch (action) {
      case 'dashboard':
        navigate('/admin');
        break;
      case 'users':
        navigate('/admin/users');
        break;
      case 'roles':
        navigate('/admin/roles');
        break;
      case 'moderation':
        navigate('/admin/moderation');
        break;
      case 'analytics':
        navigate('/admin/analytics');
        break;
      case 'security':
        navigate('/admin/security');
        break;
      case 'crisis':
        navigate('/admin/crisis');
        break;
      case 'push':
        navigate('/admin/push-scheduler');
        break;
      case 'config':
        navigate('/admin/config');
        break;
      case 'reindex':
        adminAPI.searchReindex().then(() => {
          alert('Search reindex triggered');
        }).catch(() => alert('Reindex failed'));
        break;
      case 'audit':
        navigate('/admin/security');
        break;
      default:
        break;
    }
  };

  const navGroups = [
    {
      title: 'Overview',
      items: [
        { path: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true, testId: 'admin-dashboard-link' },
        { path: '/admin/analytics', label: 'Analytics', icon: BarChart3, testId: 'analytics-link' },
      ],
    },
    {
      title: 'Management',
      items: [
        { path: '/admin/users', label: 'Users', icon: Users, testId: 'user-management-link' },
        { path: '/admin/roles', label: 'Roles Management', icon: UserCog, testId: 'roles-link' },
        { path: '/admin/moderation', label: 'Moderation Queue', icon: ShieldAlert, testId: 'moderation-queue-link' },
      ],
    },
    {
      title: 'Safety & Response',
      items: [
        { path: '/admin/crisis', label: 'Crisis Flags', icon: AlertTriangle, testId: 'crisis-link' },
        { path: '/admin/security', label: 'Security Center', icon: Lock, testId: 'security-link' },
      ],
    },
    {
      title: 'Operations',
      items: [
        { path: '/admin/push-scheduler', label: 'Push Scheduler', icon: Send, testId: 'push-scheduler-link' },
        { path: '/admin/config', label: 'System Config', icon: Settings, testId: 'config-link' },
      ],
    },
  ];

  const pageTitle = React.useMemo(() => {
    const path = location.pathname;
    if (path === '/admin' || path === '/admin/') return 'Command Center';
    if (path.includes('/users')) return 'User Management';
    if (path.includes('/moderation')) return 'Moderation Queue';
    if (path.includes('/analytics')) return 'Platform Analytics';
    if (path.includes('/security')) return 'Security Center';
    if (path.includes('/crisis')) return 'Crisis Response';
    if (path.includes('/push-scheduler')) return 'Push Notifications';
    if (path.includes('/config')) return 'System Configuration';
    return 'Admin';
  }, [location.pathname]);

  if (loading || checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-10 h-10 mx-auto mb-4 rounded-full bg-primary animate-pulse" />
          <p className="text-muted-foreground">Loading admin console...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex h-full flex-col bg-zinc-950 dark:bg-black text-zinc-200 border-r border-white/10">
      <div className="flex h-16 items-center justify-between px-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-lg tracking-tighter">A</span>
          </div>
          {(sidebarOpen || isMobile) && (
            <div>
              <div className="font-semibold text-lg tracking-tight">GCN Admin</div>
              <div className="text-[10px] text-muted-foreground -mt-1">COMMAND CENTER</div>
            </div>
          )}
        </div>
        {!isMobile && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </Button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto py-3 px-2 space-y-6">
        {navGroups.map((group, idx) => (
          <div key={idx}>
            {(sidebarOpen || isMobile) && (
              <div className="px-3 mb-1.5 text-[10px] font-semibold tracking-[1px] text-muted-foreground uppercase">
                {group.title}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.end}
                    onClick={() => isMobile && setMobileOpen(false)}
                    data-testid={item.testId}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-all group ${
                        isActive
                          ? 'bg-white/10 text-white'
                          : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {(sidebarOpen || isMobile) && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-border p-3">
          <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 text-sm text-red-400 hover:bg-white/5 hover:text-red-300 rounded-md transition"
        >
          <LogOut className="h-4 w-4" />
          {(sidebarOpen || isMobile) && 'Sign out'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block transition-all duration-300 ${
          sidebarOpen ? 'w-72' : 'w-16'
        } border-r border-white/10 bg-zinc-950 flex-shrink-0`}
      >
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="p-0 w-72 bg-zinc-950 text-zinc-200 border-r border-white/10">
          <SidebarContent isMobile />
        </SheetContent>
      </Sheet>

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Command Bar */}
        <header className="sticky top-0 z-40 flex h-16 items-center gap-4 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="hidden lg:flex items-center gap-2 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{pageTitle}</span>
            </div>
          </div>

          {/* Command Center Search */}
          <div className="flex-1 max-w-md mx-4">
            <div
              onClick={() => setCommandOpen(true)}
              className="flex items-center gap-2 h-10 rounded-lg border border-input bg-background px-3 text-sm text-muted-foreground cursor-pointer hover:border-primary/50 transition"
            >
              <Search className="h-4 w-4" />
              <span className="flex-1">Search commands, users, settings...</span>
              <kbd className="hidden md:inline-block text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded">⌘K</kbd>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              className="hidden md:flex gap-2"
              onClick={() => setCommandOpen(true)}
            >
              <Search className="h-3.5 w-3.5" />
              Command
            </Button>

            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-4 w-4" />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-red-500 rounded-full" />
            </Button>

            <div className="hidden md:block">
              <ThemeToggle variant="dropdown" />
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-2 pl-1 pr-2 h-9">
                  <Avatar className="h-7 w-7">
                    <AvatarImage src={user?.avatar_url} />
                    <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                      {user?.full_name?.[0] || user?.email?.[0] || 'A'}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden md:inline text-sm font-medium max-w-[120px] truncate">
                    {user?.full_name?.split(' ')[0] || 'Admin'}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="font-normal text-xs text-muted-foreground">Signed in as</div>
                  <div className="font-medium truncate">{user?.email}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/profile/' + user?.id)}>
                  <UserCog className="mr-2 h-4 w-4" /> Profile
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/settings')}>
                  <Settings className="mr-2 h-4 w-4" /> Preferences
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-destructive">
                  <LogOut className="mr-2 h-4 w-4" /> Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto">
          <div className="p-6 lg:p-8 max-w-[1600px] mx-auto">
            <Outlet />
          </div>
        </main>

        {/* Status Bar */}
        <div className="h-8 border-t border-border bg-muted/30 flex items-center px-4 text-[11px] text-muted-foreground justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
              System healthy
            </div>
            <div>API v2.4 • 142k events today</div>
          </div>
          <div>Last sync: just now</div>
        </div>
      </div>

      {/* Global Command Palette */}
      <CommandDialog open={commandOpen} onOpenChange={setCommandOpen}>
        <CommandInput placeholder="Type a command or search..." value={searchQuery} onValueChange={setSearchQuery} />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Navigation">
            <CommandItem onSelect={() => runCommand('dashboard')}>
              <LayoutDashboard className="mr-2 h-4 w-4" /> Go to Dashboard
            </CommandItem>
            <CommandItem onSelect={() => runCommand('users')}>
              <Users className="mr-2 h-4 w-4" /> Manage Users
            </CommandItem>
            <CommandItem onSelect={() => runCommand('roles')}>
              <UserCog className="mr-2 h-4 w-4" /> Manage User Roles
            </CommandItem>
            <CommandItem onSelect={() => runCommand('moderation')}>
              <ShieldAlert className="mr-2 h-4 w-4" /> Open Moderation Queue
            </CommandItem>
            <CommandItem onSelect={() => runCommand('analytics')}>
              <BarChart3 className="mr-2 h-4 w-4" /> View Analytics
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Actions">
            <CommandItem onSelect={() => runCommand('reindex')}>
              <RefreshCw className="mr-2 h-4 w-4" /> Trigger Search Reindex
            </CommandItem>
            <CommandItem onSelect={() => runCommand('push')}>
              <Send className="mr-2 h-4 w-4" /> Schedule Push Notification
            </CommandItem>
            <CommandItem onSelect={() => runCommand('config')}>
              <Settings className="mr-2 h-4 w-4" /> System Configuration
            </CommandItem>
            <CommandItem onSelect={() => runCommand('audit')}>
              <Activity className="mr-2 h-4 w-4" /> View Audit Logs
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Quick Links">
            <CommandItem onSelect={() => runCommand('crisis')}>
              <AlertTriangle className="mr-2 h-4 w-4" /> Crisis Management
            </CommandItem>
            <CommandItem onSelect={() => runCommand('security')}>
              <Lock className="mr-2 h-4 w-4" /> Security Dashboard
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </div>
  );
};

export default AdminDashboardLayout;
