import { LogOut, Save, Shield, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { SupportedLanguage, UserProfile } from '../../shared/types.ts';
import { api } from '../lib/api.ts';

interface SettingsPageProps {
  user: UserProfile;
  onUserUpdated: (user: UserProfile) => void;
  onLogout: () => void;
  onAccountDeleted: () => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function SettingsPage({
  user,
  onUserUpdated,
  onLogout,
  onAccountDeleted,
  onNotify,
}: SettingsPageProps) {
  const [fullName, setFullName] = useState(user.fullName);
  const [preferredLanguage, setPreferredLanguage] = useState<SupportedLanguage>(
    user.preferredLanguage
  );
  const [deadlineReminders, setDeadlineReminders] = useState(
    user.notifications.deadlineReminders
  );
  const [riskAlerts, setRiskAlerts] = useState(user.notifications.riskAlerts);
  const [weeklySummary, setWeeklySummary] = useState(user.notifications.weeklySummary);
  const [autoDeleteDays, setAutoDeleteDays] = useState(user.privacy.autoDeleteDays);
  const [anonymizeReports, setAnonymizeReports] = useState(user.privacy.anonymizeReports);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      onNotify('error', 'Please enter a valid full name.');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await api.updateProfile({
        fullName: fullName.trim(),
        preferredLanguage,
        notifications: {
          deadlineReminders,
          riskAlerts,
          weeklySummary,
        },
        privacy: {
          autoDeleteDays,
          anonymizeReports,
        },
      });
      onUserUpdated(res.user);
      onNotify('success', 'Settings saved successfully.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not save settings.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    if (newPassword.length < 8) {
      onNotify('error', 'New password must be at least 8 characters long.');
      return;
    }
    setChangingPassword(true);
    try {
      const res = await api.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      onNotify('success', res.message);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Password change failed.');
    } finally {
      setChangingPassword(false);
    }
  }

  async function handleDeleteAccount() {
    setDeleting(true);
    try {
      await api.deleteAccount();
      onNotify('info', 'Your account and documents have been deleted.');
      onAccountDeleted();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not delete account.');
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6 animate-soft-reveal">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F1D3A] tracking-tight">
          Settings
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Manage your profile, preferred explanation language, notifications, and privacy controls.
        </p>
      </div>

      {/* Profile, Language, Notifications & Privacy */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200"
      >
        <div className="p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#0F1D3A]">
            Profile &amp; Preferred Language
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/25 focus:border-[#6D28D9]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={user.email}
                disabled
                className="w-full px-3.5 py-2 text-sm border border-slate-200 bg-slate-50 text-slate-500 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Preferred Explanation Language
              </label>
              <select
                value={preferredLanguage}
                onChange={(e) =>
                  setPreferredLanguage(e.target.value as SupportedLanguage)
                }
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/25 focus:border-[#6D28D9]"
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi (हिन्दी)</option>
                <option value="Telugu">Telugu (తెలుగు)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-3">
          <h2 className="text-base font-semibold text-[#0F1D3A]">
            Notification Preferences
          </h2>
          <label className="flex items-center justify-between gap-4 text-sm text-slate-700 cursor-pointer">
            <span>Deadline reminder alerts</span>
            <input
              type="checkbox"
              checked={deadlineReminders}
              onChange={(e) => setDeadlineReminders(e.target.checked)}
              className="accent-[#6D28D9] w-4 h-4"
            />
          </label>
          <label className="flex items-center justify-between gap-4 text-sm text-slate-700 cursor-pointer">
            <span>High-risk clause summaries</span>
            <input
              type="checkbox"
              checked={riskAlerts}
              onChange={(e) => setRiskAlerts(e.target.checked)}
              className="accent-[#6D28D9] w-4 h-4"
            />
          </label>
          <label className="flex items-center justify-between gap-4 text-sm text-slate-700 cursor-pointer">
            <span>Weekly upcoming lease digest</span>
            <input
              type="checkbox"
              checked={weeklySummary}
              onChange={(e) => setWeeklySummary(e.target.checked)}
              className="accent-[#6D28D9] w-4 h-4"
            />
          </label>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#6D28D9]" />
            <h2 className="text-base font-semibold text-[#0F1D3A]">
              Privacy Settings
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 items-center">
            <div>
              <p className="text-sm font-medium text-[#0F1D3A]">
                Auto-delete retention preference
              </p>
              <p className="text-xs text-slate-500">
                Preferred retention window for uploaded lease records.
              </p>
            </div>
            <select
              value={autoDeleteDays}
              onChange={(e) => setAutoDeleteDays(Number(e.target.value))}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value={30}>30 days</option>
              <option value={90}>90 days</option>
              <option value={180}>180 days</option>
              <option value={365}>365 days</option>
            </select>
          </div>

          <label className="flex items-start justify-between gap-4 text-sm text-slate-700 cursor-pointer">
            <span>
              Anonymize names &amp; property address in exported PDF reports
            </span>
            <input
              type="checkbox"
              checked={anonymizeReports}
              onChange={(e) => setAnonymizeReports(e.target.checked)}
              className="accent-[#6D28D9] w-4 h-4 mt-0.5"
            />
          </label>
        </div>

        <div className="px-6 py-4 bg-slate-50/70 flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#0F1D3A] hover:bg-[#172A52] disabled:opacity-60 rounded-lg cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {savingProfile ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>

      {/* Change Password */}
      <form
        onSubmit={handleChangePassword}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <h2 className="text-base font-semibold text-[#0F1D3A]">Change Password</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              New Password
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={changingPassword}
            className="px-4 py-2 text-sm font-semibold text-[#0F1D3A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer disabled:opacity-60"
          >
            {changingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>

      {/* Logout & Delete Account */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#0F1D3A]">Session &amp; Account</h2>
          <p className="text-xs text-slate-500 mt-1">
            Sign out cleanly or permanently delete your account and stored analyses.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#0F1D3A] bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>

          {confirmDelete ? (
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleting}
                className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="text-xs text-slate-600 hover:text-[#0F1D3A] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-lg cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Delete Account
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
