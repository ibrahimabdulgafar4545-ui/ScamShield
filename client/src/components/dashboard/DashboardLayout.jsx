import { useState, useRef, useEffect } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, LayoutDashboard, Search, Map, BookOpen, LogOut, Moon, Sun, Phone, User, Settings, ShieldAlert, Crown, Menu } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import PlanBadge from '../shared/PlanBadge';
import LearnAboutPremium from '../shared/LearnAboutPremium';
import NotificationBell from './NotificationBell';
import InstallPrompt from './InstallPrompt';
import ConnectionStatus from '../shared/ConnectionStatus';

const ADMIN_ROLES = ['admin', 'moderator', 'support', 'content_manager'];

const navItems = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', exact: true },
  { path: '/dashboard/investigations', icon: Search, label: 'Investigation', exact: false },
  { path: '/dashboard/community-map', icon: Map, label: 'Community Map', exact: false },
  { path: '/dashboard/report-phone', icon: Phone, label: 'Report', exact: false },
  { path: '/dashboard/learn', icon: BookOpen, label: 'Learn', exact: false },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClick = (e) => { if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setDropdownOpen(false); };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleLogout = () => { logout(); navigate('/'); };

  const isAdmin = user && ADMIN_ROLES.includes(user.role);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#0B1220] flex overflow-x-hidden">
      {sidebarOpen && <div className="fixed inset-0 bg-black/60 z-20 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      <aside className={`fixed top-0 left-0 z-30 w-64 h-screen shrink-0 bg-white dark:bg-[#111827] border-r border-gray-200 dark:border-[#1E293B] transform transition-transform duration-200 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'} flex flex-col overflow-hidden`}>
        <div className="p-5 border-b border-gray-200 dark:border-[#1E293B] flex-shrink-0">
          <NavLink to="/dashboard" className="flex items-center space-x-2.5">
            <img src="/scamlogo.png" alt="ScamShield" className="h-7 w-7 shrink-0" />
            <span className="font-bold text-lg text-gray-900 dark:text-[#F1F5F9] truncate">ScamShield</span>
          </NavLink>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink key={item.path} to={item.path} end={item.exact} onClick={() => setSidebarOpen(false)} className={({ isActive }) =>
              `flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-[#2563EB] text-white shadow-sm shadow-blue-500/20'
                  : 'text-[#64748B] dark:text-[#94A3B8] hover:bg-gray-100 dark:hover:bg-[#1E293B] hover:text-gray-900 dark:hover:text-[#F1F5F9]'
              }`
            }>
              <item.icon className="h-5 w-5 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col min-h-screen lg:ml-64">
        <header className="sticky top-0 z-10 bg-white dark:bg-[#111827] border-b border-gray-200 dark:border-[#1E293B] px-4 lg:px-6">
          <div className="flex items-center justify-between h-16">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg text-gray-500 dark:text-[#94A3B8] hover:bg-gray-100 dark:hover:bg-[#1E293B]">
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex-1" />
            <div className="flex items-center space-x-1">
              <ConnectionStatus />
              <NotificationBell />
              <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="p-2 rounded-lg text-gray-500 dark:text-[#94A3B8] hover:bg-gray-100 dark:hover:bg-[#1E293B] transition-colors">
                {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </button>
              <div className="relative" ref={dropdownRef}>
                <button onClick={() => setDropdownOpen(!dropdownOpen)} className="flex items-center space-x-2 p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-[#1E293B] transition-colors">
                  <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-[#1E293B] flex items-center justify-center overflow-hidden ring-2 ring-transparent dark:ring-[#334155]">
                    {user?.avatar ? (
                      <img src={user.avatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-sm font-semibold text-primary-700 dark:text-[#F1F5F9]">{user?.name?.charAt(0)?.toUpperCase() || 'U'}</span>
                    )}
                  </div>
                  <span className="hidden sm:block text-sm font-medium text-gray-700 dark:text-[#F1F5F9]">{user?.name}</span>
                  <PlanBadge plan={user?.plan} showIcon={false} className="hidden sm:inline-flex" />
                </button>
                <AnimatePresence>
                  {dropdownOpen && (
                    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="absolute right-0 mt-2 w-48 bg-white dark:bg-[#1E293B] border border-gray-200 dark:border-[#334155] rounded-lg shadow-lg py-1 z-50">
                      <div className="px-4 py-2 border-b border-gray-200 dark:border-[#334155]">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500 dark:text-[#94A3B8]">Plan</span>
                          <PlanBadge plan={user?.plan} />
                        </div>
                      </div>
                      <button onClick={() => { setDropdownOpen(false); navigate('/dashboard/profile'); }} className="w-full flex items-center space-x-2 px-4 py-2.5 text-sm text-gray-700 dark:text-[#F1F5F9] hover:bg-gray-100 dark:hover:bg-[#273449] transition-colors">
                        <User className="h-4 w-4" /><span>Profile</span>
                      </button>
                      <button onClick={() => { setDropdownOpen(false); navigate('/dashboard/settings'); }} className="w-full flex items-center space-x-2 px-4 py-2.5 text-sm text-gray-700 dark:text-[#F1F5F9] hover:bg-gray-100 dark:hover:bg-[#273449] transition-colors">
                        <Settings className="h-4 w-4" /><span>Settings</span>
                      </button>
                      {user?.plan === 'free' && (
                        <button onClick={() => { setDropdownOpen(false); setShowPremiumModal(true); }} className="w-full flex items-center space-x-2 px-4 py-2.5 text-sm text-yellow-600 dark:text-yellow-400 hover:bg-yellow-50 dark:hover:bg-[#273449] transition-colors">
                          <Crown className="h-4 w-4" /><span>Upgrade Plan</span>
                        </button>
                      )}
                      {isAdmin && (
                        <button onClick={() => { setDropdownOpen(false); navigate('/admin'); }} className="w-full flex items-center space-x-2 px-4 py-2.5 text-sm text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-[#273449] transition-colors">
                          <ShieldAlert className="h-4 w-4" /><span>Admin Panel</span>
                        </button>
                      )}
                      <hr className="my-1 border-gray-200 dark:border-[#334155]" />
                      <button onClick={handleLogout} className="w-full flex items-center space-x-2 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-[#273449] transition-colors">
                        <LogOut className="h-4 w-4" /><span>Logout</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 overflow-y-auto pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-6">
          <Outlet />
        </main>
      </div>

      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-[#111827] border-t border-gray-200 dark:border-[#1E293B] lg:hidden pb-[env(safe-area-inset-bottom)]">
        <div className="flex items-center justify-around h-14 sm:h-16 px-1 sm:px-2">
          {navItems.map((item, index) => {
            const isActive = item.exact
              ? location.pathname === item.path
              : location.pathname.startsWith(item.path);
            const isMiddle = index === 2;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`relative flex flex-col items-center justify-center transition-colors ${isMiddle ? '-mt-4' : ''}`}
              >
                <div className={`flex items-center justify-center transition-all duration-200 ${isMiddle ? 'w-14 h-14 rounded-full bg-primary-600 text-white shadow-lg shadow-primary-600/30 -mt-2' : isActive ? 'text-primary-600' : 'text-gray-400 dark:text-[#64748B]'}`}>
                  <item.icon className={`${isMiddle ? 'h-6 w-6' : 'h-5 w-5'}`} />
                </div>
                <span className={`text-[10px] mt-0.5 font-medium ${isActive ? 'text-primary-600' : 'text-gray-400 dark:text-[#64748B]'} ${isMiddle ? 'hidden' : ''}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
      <InstallPrompt />
      <LearnAboutPremium open={showPremiumModal} onClose={() => setShowPremiumModal(false)} />
    </div>
  );
}
