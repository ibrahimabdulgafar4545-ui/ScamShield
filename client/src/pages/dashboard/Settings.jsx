import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { Moon, Sun, Bell, Shield, Loader, CheckCircle } from 'lucide-react';

export default function Settings() {
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const [notifications, setNotifications] = useState(true);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    localStorage.setItem('notifications', JSON.stringify(notifications));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-2xl mx-auto py-6 px-4">
      <button onClick={() => navigate(-1)} className="flex items-center text-sm text-gray-500 dark:text-[#64748B] hover:text-gray-700 dark:hover:text-[#F1F5F9] mb-6">&larr; Back</button>

      <h1 className="text-2xl font-bold text-gray-800 dark:text-[#F1F5F9] mb-8">Settings</h1>

      <div className="bg-white dark:bg-[#1E293B] rounded-lg divide-y dark:divide-[#334155]">
        <div className="p-5 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {theme === 'dark' ? <Moon className="h-5 w-5 text-gray-400" /> : <Sun className="h-5 w-5 text-gray-600" />}
            <div>
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">Dark Mode</p>
              <p className="text-xs text-gray-500 dark:text-[#64748B]">Toggle between light and dark theme</p>
            </div>
          </div>
          <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className={`relative w-11 h-6 rounded-full transition-colors ${theme === 'dark' ? 'bg-blue-600' : 'bg-gray-300 dark:bg-[#475569]'}`}>
            <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${theme === 'dark' ? 'translate-x-5' : ''}`} />
          </button>
        </div>

        <div className="p-5 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Bell className="h-5 w-5 text-gray-600 dark:text-[#64748B]" />
            <div>
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">Notifications</p>
              <p className="text-xs text-gray-500 dark:text-[#64748B]">Receive scam alert notifications</p>
            </div>
          </div>
          <button onClick={() => setNotifications(!notifications)} className={`relative w-11 h-6 rounded-full transition-colors ${notifications ? 'bg-blue-600' : 'bg-gray-300 dark:bg-[#475569]'}`}>
            <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${notifications ? 'translate-x-5' : ''}`} />
          </button>
        </div>

        <div className="p-5 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Shield className="h-5 w-5 text-gray-600 dark:text-[#64748B]" />
            <div>
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">Security</p>
              <p className="text-xs text-gray-500 dark:text-[#64748B]">Manage 2FA and security settings</p>
            </div>
          </div>
          <button onClick={() => navigate('/dashboard/profile')} className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300">Manage</button>
        </div>
      </div>

      <button onClick={handleSave} className="mt-6 w-full flex items-center justify-center px-4 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 dark:hover:bg-[#1E293B]">
        {saved ? <><CheckCircle className="h-4 w-4 mr-1.5" />Saved</> : 'Save Settings'}
      </button>
    </div>
  );
}
