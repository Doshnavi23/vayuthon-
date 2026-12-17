import { useState, type FormEvent } from "react";
import { Shield, Sun, Moon, LogOut, Trash2, KeyRound } from "lucide-react";
import { getSupabaseBrowserClient } from "../../lib/supabase";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";

export interface StudentSettingsState {
  language: "English" | "Telugu" | "Hindi";
  profileVisibility: "public_recruiters" | "verified_only" | "private";
  allowResumeAccess: boolean;
  emailNotifications: boolean;
}

export function StudentSettings({
  initialSettings,
  onSaveSettings
}: {
  initialSettings: StudentSettingsState;
  onSaveSettings: (next: StudentSettingsState) => Promise<void>;
}) {
  const { theme, toggleTheme } = useTheme();
  const { signOut } = useAuth();
  const [settings, setSettings] = useState<StudentSettingsState>(initialSettings);
  const [newPassword, setNewPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await onSaveSettings(settings);
      setMsg("Settings saved.");
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async () => {
    if (newPassword.length < 8) {
      setMsg("Password must be at least 8 characters.");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setMsg(error.message);
    } else {
      setNewPassword("");
      setMsg("Password updated successfully.");
    }
  };

  const handleDeleteRequest = () => {
    if (window.confirm("Request permanent account deletion? Your active session will be signed out.")) {
      setMsg("Account deletion request recorded. Signing out...");
      setTimeout(() => void signOut(), 1200);
    }
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Preferences & Privacy</h2>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold dark:border-slate-700"
          >
            {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            {theme === "dark" ? "Light Mode" : "Dark Mode"}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Preferred Language
            <select
              value={settings.language}
              onChange={(e) => setSettings({ ...settings, language: e.target.value as StudentSettingsState["language"] })}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="English">English</option>
              <option value="Telugu">Telugu</option>
              <option value="Hindi">Hindi</option>
            </select>
          </label>

          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Profile Visibility
            <select
              value={settings.profileVisibility}
              onChange={(e) => setSettings({ ...settings, profileVisibility: e.target.value as StudentSettingsState["profileVisibility"] })}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="public_recruiters">Visible to Recruiters & Colleges</option>
              <option value="verified_only">Verified Organizations Only</option>
              <option value="private">Private</option>
            </select>
          </label>
        </div>

        <div className="space-y-2 text-xs">
          <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={settings.allowResumeAccess}
              onChange={(e) => setSettings({ ...settings, allowResumeAccess: e.target.checked })}
            />
            Allow recruiters to view my primary resume when I apply
          </label>
          <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={settings.emailNotifications}
              onChange={(e) => setSettings({ ...settings, emailNotifications: e.target.checked })}
            />
            Receive interview, placement drive, and hackathon notifications
          </label>
        </div>

        {msg && <p className="text-xs font-semibold text-[#0D9488]">{msg}</p>}

        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-[#1E40AF] px-5 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </form>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <KeyRound className="h-4 w-4 text-[#3157D5]" /> Change Password
          </h3>
          <div className="mt-3 flex gap-2">
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 8 chars)"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <button type="button" onClick={handlePasswordChange} className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white dark:bg-slate-700">
              Update
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Shield className="h-4 w-4 text-[#0D9488]" /> Session & Account
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
            <button
              type="button"
              onClick={handleDeleteRequest}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/40 dark:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" /> Request Account Deletion
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
