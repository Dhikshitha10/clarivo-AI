import { useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Camera,
  Loader2,
  Save,
  Shield,
  User,
} from 'lucide-react';
import DashboardCard from '../../components/DashboardCard';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { resolveAssetUrl } from '../../services/api';
import { updateUserProfile } from '../../services/userService';

const ProfilePage = () => {
  const { user, updateUserState } = useAuth();
  const { addToast } = useToast();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const currentAvatar = previewUrl || resolveAssetUrl(user?.profileImage);
  const initials = (user?.fullName || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Please select a PNG, JPEG, or WEBP image.');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError('Profile image must be 2 MB or smaller.');
      return;
    }

    setError('');
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = fullName.trim();

    if (trimmed.length < 2 || trimmed.length > 80) {
      setError('Full name must be between 2 and 80 characters.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('fullName', trimmed);
      if (selectedFile) {
        formData.append('profileImage', selectedFile);
      }

      const response = await updateUserProfile(formData);
      updateUserState(response.data?.user);
      setSelectedFile(null);

      addToast({
        type: 'success',
        title: 'Profile Updated',
        message: 'Your account profile has been saved.',
      });
    } catch (err) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <DashboardCard
        title="My Profile"
        subtitle="Manage your personal identity and avatar"
        icon={User}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Avatar Upload Row */}
          <div className="flex flex-col items-start gap-5 border-b border-clarivo-border/80 pb-6 sm:flex-row sm:items-center">
            {currentAvatar ? (
              <img
                src={currentAvatar}
                alt={user?.fullName || 'Profile avatar'}
                className="h-20 w-20 rounded-2xl object-cover border border-clarivo-violet/50 shadow-neon-purple"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-clarivo-darkPurple text-xl font-semibold text-clarivo-cyan border border-clarivo-border">
                {initials}
              </div>
            )}

            <div>
              <label className="btn-secondary cursor-pointer">
                <Camera className="h-4 w-4" />
                Upload Profile Image
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              <p className="mt-2 text-xs text-clarivo-muted">
                PNG, JPEG, or WEBP up to 2 MB.
              </p>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-full-name"
                className="mb-2 block text-xs font-semibold uppercase tracking-wider text-clarivo-muted"
              >
                Full Name
              </label>
              <input
                id="profile-full-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (error) setError('');
                }}
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
                Registered Email
              </label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="input-field opacity-70 cursor-not-allowed"
              />
            </div>

            <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
                <Shield className="h-3.5 w-3.5 text-clarivo-violet" />
                Account Role
              </div>
              <p className="mt-1.5 text-sm font-medium capitalize text-clarivo-text">
                {user?.role || 'user'}
              </p>
            </div>

            <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/70 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
                <Calendar className="h-3.5 w-3.5 text-clarivo-cyan" />
                Account Created
              </div>
              <p className="mt-1.5 text-sm font-medium text-clarivo-text">
                {user?.createdAt
                  ? new Date(user.createdAt).toLocaleDateString()
                  : '—'}
              </p>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving Changes...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Profile Changes
              </>
            )}
          </button>
        </form>
      </DashboardCard>
    </div>
  );
};

export default ProfilePage;
