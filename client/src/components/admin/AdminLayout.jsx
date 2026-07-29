import { useState, useRef, useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, ArrowLeft, LogOut, Moon, Sun, User, Settings } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClick = (e) => { if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setDropdownOpen(false); };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#0B1220] flex flex-col">
      <header className="sticky top-0 z-10 bg-white dark:bg-[#111827] border-b border-gray-200 dark:border-[#1E293B] px-4 lg:px-6">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-4">
            <button onClick={() => navigate('/dashboard')} className="p-2 rounded-lg text-gray-500 dark:text-[#94A3B8] hover:bg-gray-100 dark:hover:bg-[#1E293B] transition-colors">
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="flex items-center space-x-2.5">
              <img src="/scamlogo.png" alt="ScamShield" className="h-7 w-7" />
              <span className="font-bold text-lg text-gray-900 dark:text-[#F1F5F9]">Admin Panel</span>
            </div>
          </div>
          <div className="flex items-center space-x-3">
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
                <span className="text-sm font-medium text-gray-700 dark:text-[#F1F5F9]">{user?.name}</span>
              </button>
              <AnimatePresence>
                {dropdownOpen && (
                    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="absolute right-0 mt-2 w-48 bg-white dark:bg-[#1E293B] border border-gray-200 dark:border-[#334155] rounded-lg shadow-lg py-1 z-50">
                      <button onClick={() => { setDropdownOpen(false); navigate('/dashboard/profile'); }} className="w-full flex items-center space-x-2 px-4 py-2.5 text-sm text-gray-700 dark:text-[#F1F5F9] hover:bg-gray-100 dark:hover:bg-[#273449] transition-colors">
                        <User className="h-4 w-4" /><span>Profile</span>
                      </button>
                      <button onClick={() => { setDropdownOpen(false); navigate('/dashboard/settings'); }} className="w-full flex items-center space-x-2 px-4 py-2.5 text-sm text-gray-700 dark:text-[#F1F5F9] hover:bg-gray-100 dark:hover:bg-[#273449] transition-colors">
                        <Settings className="h-4 w-4" /><span>Settings</span>
                      </button>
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
      <main className="flex-1 p-4 lg:p-6 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
