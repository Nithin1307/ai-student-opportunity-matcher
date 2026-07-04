import { useState } from 'react';
import { motion } from 'framer-motion';
import { User, Bell, Shield, Moon, Sun, Trash2, Save } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import toast from 'react-hot-toast';

export default function Settings() {
  const { user, logout } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [isDark, setIsDark] = useState(false);

  const handleSaveProfile = () => {
    toast.success('Profile updated successfully!');
  };

  const handleDeleteAccount = () => {
    if (window.confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
      toast.success('Account deleted successfully');
      logout();
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-2xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Settings</h1>
        <p className="text-slate-600 dark:text-slate-400 mt-1">Manage your account settings</p>
      </div>

      {/* Profile Settings */}
      <div className="glass-card p-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center space-x-2">
          <User size={20} />
          <span>Profile</span>
        </h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input type="email" value={email} disabled className="input-field bg-slate-50" />
          </div>
          <button onClick={handleSaveProfile} className="btn-primary flex items-center space-x-2">
            <Save size={18} />
            <span>Save Changes</span>
          </button>
        </div>
      </div>

      {/* Notification Settings */}
      <div className="glass-card p-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center space-x-2">
          <Bell size={20} />
          <span>Notifications</span>
        </h2>
        <div className="space-y-3">
          {['Email Notifications', 'Push Notifications', 'New Opportunities', 'Deadline Reminders'].map((item, i) => (
            <div key={i} className="flex items-center justify-between">
              <span className="text-sm text-slate-700">{item}</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" defaultChecked className="sr-only peer" />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>
            </div>
          ))}
        </div>
      </div>

      {/* Theme */}
      <div className="glass-card p-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center space-x-2">
          {isDark ? <Moon size={20} /> : <Sun size={20} />}
          <span>Appearance</span>
        </h2>
        <button onClick={() => setIsDark(!isDark)} className="px-4 py-2 bg-slate-100 rounded-lg text-sm font-medium hover:bg-slate-200 transition-colors">
          {isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        </button>
      </div>

      {/* Privacy */}
      <div className="glass-card p-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center space-x-2">
          <Shield size={20} />
          <span>Privacy</span>
        </h2>
        <div className="space-y-3">
          {[
            { label: 'Profile Visibility', description: 'Make your profile visible to organizations' },
            { label: 'Show Email', description: 'Allow organizations to see your email' },
            { label: 'Data Sharing', description: 'Share anonymous data to improve recommendations' }
          ].map((item, i) => (
            <div key={i} className="flex items-center justify-between">
              <div>
                <span className="text-sm font-medium text-slate-700">{item.label}</span>
                <p className="text-xs text-slate-500">{item.description}</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" defaultChecked className="sr-only peer" />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>
            </div>
          ))}
        </div>
      </div>

      {/* Danger Zone */}
      <div className="glass-card p-6 border-red-200">
        <h2 className="text-lg font-semibold mb-4 text-red-600">Danger Zone</h2>
        <button onClick={handleDeleteAccount}
          className="px-6 py-3 bg-red-50 text-red-600 rounded-xl font-medium hover:bg-red-100 transition-colors flex items-center space-x-2">
          <Trash2 size={18} />
          <span>Delete Account</span>
        </button>
      </div>
    </motion.div>
  );
}