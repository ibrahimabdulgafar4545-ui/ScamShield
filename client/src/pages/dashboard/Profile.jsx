import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../../utils/api';
import { User, Mail, Shield, Loader, CheckCircle, AlertTriangle, Crown, Camera } from 'lucide-react';
import PlanBadge from '../../components/shared/PlanBadge';
import LearnAboutPremium from '../../components/shared/LearnAboutPremium';
import { useAuth } from '../../contexts/AuthContext';

export default function Profile() {
  const { updateUser } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', email: '' });
  const [showPremiumModal, setShowPremiumModal] = useState(false);

  useEffect(() => {
    authAPI.getProfile().then(res => {
      const u = res.data.user || res.data.data?.user || res.data.data;
      setUser(u);
      setForm({ name: u.name || '', email: u.email || '' });
    }).catch(() => setError('Failed to load profile')).finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await authAPI.updateProfile({ name: form.name, email: form.email });
      const updatedUser = res.data.user || res.data.data?.user || res.data.data;
      setUser(updatedUser);
      updateUser(updatedUser);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed');
    }
    setSaving(false);
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Image must be smaller than 2MB');
      return;
    }
    setAvatarUploading(true);
    setError('');
    try {
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const base64 = ev.target.result;
        try {
          const res = await authAPI.updateProfile({ avatar: base64 });
          const updatedUser = res.data.user || res.data.data?.user || res.data.data;
          setUser(updatedUser);
          updateUser(updatedUser);
        } catch (err) {
          setError(err.response?.data?.message || 'Failed to update avatar');
        }
        setAvatarUploading(false);
      };
      reader.readAsDataURL(file);
    } catch {
      setError('Failed to read image');
      setAvatarUploading(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setAvatarUploading(true);
    setError('');
    try {
      const res = await authAPI.updateProfile({ avatar: null });
      const updatedUser = res.data.user || res.data.data?.user || res.data.data;
      setUser(updatedUser);
      updateUser(updatedUser);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove avatar');
    }
    setAvatarUploading(false);
  };

  if (loading) return <div className="flex justify-center py-12"><Loader className="h-8 w-8 animate-spin text-blue-600" /></div>;

  return (
    <div className="max-w-2xl mx-auto py-6 px-4">
      <button onClick={() => navigate(-1)} className="flex items-center text-sm text-gray-500 dark:text-[#64748B] hover:text-gray-700 dark:hover:text-[#F1F5F9] mb-6">&larr; Back</button>

      <div className="flex items-center space-x-4 mb-8">
        <div className="relative group">
          <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center overflow-hidden">
            {user?.avatar ? (
              <img src={user.avatar} alt="" className="w-full h-full object-cover" />
            ) : (
              <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">{user?.name?.charAt(0)?.toUpperCase() || 'U'}</span>
            )}
          </div>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-md hover:bg-blue-700 transition-colors"
            title="Change photo"
          >
            {avatarUploading ? <Loader className="h-3 w-3 animate-spin" /> : <Camera className="h-3 w-3" />}
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-[#F1F5F9]">{user?.name}</h1>
          <p className="text-gray-500 dark:text-[#64748B]">{user?.email}</p>
          {user?.avatar && (
            <button onClick={handleRemoveAvatar} className="text-xs text-red-500 hover:underline mt-1">Remove photo</button>
          )}
        </div>
      </div>

      {error && <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg flex items-center text-red-700 dark:text-red-400 text-sm"><AlertTriangle className="w-4 h-4 mr-2" />{error}</div>}

      <form onSubmit={handleSave} className="bg-white dark:bg-[#1E293B] p-6 rounded-lg space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-[#94A3B8] mb-1">Full Name</label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="pl-9 block w-full rounded-lg border border-gray-300 dark:border-[#475569] bg-white dark:bg-[#1E293B] py-2.5 px-3 text-sm text-gray-900 dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-blue-500" required />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-[#94A3B8] mb-1">Email</label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="pl-9 block w-full rounded-lg border border-gray-300 dark:border-[#475569] bg-white dark:bg-[#1E293B] py-2.5 px-3 text-sm text-gray-900 dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-blue-500" required />
          </div>
        </div>
        <div className="flex items-center text-sm text-gray-500 dark:text-[#64748B]">
          <Shield className="h-4 w-4 mr-1.5 text-green-500" />
          Role: <span className="ml-1 capitalize font-medium">{user?.role || 'user'}</span>
        </div>
        <button type="submit" disabled={saving} className="w-full flex items-center justify-center px-4 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50">
          {saved ? <><CheckCircle className="h-4 w-4 mr-1.5" />Saved</> : saving ? <><Loader className="h-4 w-4 mr-1.5 animate-spin" />Saving...</> : 'Save Changes'}
        </button>
      </form>

      <div className="bg-white dark:bg-[#1E293B] p-6 rounded-lg space-y-4">
        <h2 className="text-lg font-bold text-gray-900 dark:text-[#F1F5F9] flex items-center gap-2">
          <Crown className="h-5 w-5 text-yellow-500" />
          Plan
        </h2>
        <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-[#273449] rounded-lg">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-gray-900 dark:text-[#F1F5F9]">Current Plan</span>
                <PlanBadge plan={user?.plan} />
              </div>
            </div>
          </div>
          {user?.plan === 'free' && (
            <button onClick={() => setShowPremiumModal(true)} className="btn-primary text-sm flex items-center gap-1.5 py-2 px-4">
              <Crown className="h-4 w-4" />
              Upgrade Plan
            </button>
          )}
        </div>
      </div>
      <LearnAboutPremium open={showPremiumModal} onClose={() => setShowPremiumModal(false)} />
    </div>
  );
}
