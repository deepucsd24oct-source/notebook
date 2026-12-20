import React, { useRef, useState } from 'react';
import {
  Bell,
  Cloud,
  Download,
  Lock,
  LogOut,
  Moon,
  RefreshCw,
  Send,
  Sun,
  Trash2,
  Upload,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useNotebook } from '../../context/NotebookContext';
import { downloadTextFile, formatDisplayDateTime, hashPin, todayISO } from '../../lib/utils';
import {
  DeviceNotifPermission,
  getNotificationPermission,
  playReminderChime,
  requestDeviceNotificationPermission,
  showDeviceNotification,
} from '../../lib/notifications';
import { ConfirmDialog } from '../ui/ConfirmDialog';

export function SettingsView() {
  const {
    user,
    isGuest,
    isCloudSynced,
    prefs,
    updatePrefs,
    syncState,
    lastSyncedAt,
    manualSyncNow,
    loginWithGoogle,
    signOutUser,
    deleteAccountData,
    lockApp,
    exportAllDataJSON,
    importBackupJSON,
    clearAllLocalData,
    showToast,
  } = useNotebook();

  const [pinDraft, setPinDraft] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmDeleteAcct, setConfirmDeleteAcct] = useState(false);
  const [notifPerm, setNotifPerm] = useState<DeviceNotifPermission>(() => getNotificationPermission());
  const importRef = useRef<HTMLInputElement>(null);
  const soundEnabled = prefs.reminderSound !== false;

  const handleEnableNotifications = async () => {
    const res = await requestDeviceNotificationPermission();
    setNotifPerm(res);
    if (res === 'granted') {
      playReminderChime(soundEnabled);
      showToast('Device notifications enabled');
    } else if (res === 'denied') {
      showToast('Notifications blocked in browser settings');
    } else {
      showToast('In-app alerts remain active');
    }
  };

  const handleTestAlert = async () => {
    playReminderChime(soundEnabled);
    if (notifPerm !== 'granted') {
      const res = await requestDeviceNotificationPermission();
      setNotifPerm(res);
      if (res !== 'granted') {
        showToast('Allow notifications in browser settings to receive system alerts');
        return;
      }
    }
    const ok = await showDeviceNotification({
      title: 'NOTEBOOK Reminder Test',
      body: 'Alerts are configured and ready for your scheduled reminders.',
      tag: `notebook_settings_test_${Date.now()}`,
    });
    showToast(ok ? 'Test notification sent' : 'Could not dispatch system notification');
  };

  const handleEnablePin = async () => {
    if (!/^\d{4}$/.test(pinDraft)) {
      showToast('Enter exactly 4 digits');
      return;
    }
    const hashed = await hashPin(pinDraft);
    updatePrefs({ pinEnabled: true, pinHash: hashed });
    setPinDraft('');
    showToast('App lock PIN enabled');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      await importBackupJSON(raw);
    } catch {
      showToast('Could not read backup file');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6 nb-animate-in max-w-3xl">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">Settings & Security</h1>
        <p className="text-xs opacity-70 mt-1">Manage theme, privacy lock, backup, and cloud synchronization</p>
      </div>

      {/* Account & Profile */}
      <section className="nb-surface rounded-2xl p-5 space-y-4">
        <h2 className="font-display font-semibold text-base">Account</h2>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#C0E6BA] text-[#013237] flex items-center justify-center overflow-hidden shrink-0">
              {prefs.photoUrl ? (
                <img src={prefs.photoUrl} alt="Profile" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              ) : (
                <User className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-sm truncate">
                {user ? user.displayName || prefs.name || 'Account' : isGuest ? 'Guest Workspace' : 'Local User'}
              </div>
              <div className="text-xs opacity-70 truncate">
                {user ? user.email : 'Offline local storage only'}
              </div>
            </div>
          </div>

          {user ? (
            <button
              type="button"
              onClick={signOutUser}
              className="nb-btn-secondary min-h-[40px] px-4 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={loginWithGoogle}
              className="nb-btn-primary min-h-[40px] px-4 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Sign in with Google
            </button>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t">
          <div className="space-y-1">
            <label className="text-xs opacity-70">Display name</label>
            <input
              type="text"
              value={prefs.name}
              onChange={(e) => updatePrefs({ name: e.target.value })}
              placeholder="Your name"
              className="nb-input w-full min-h-[42px] px-3 rounded-xl text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs opacity-70">Expense currency</label>
            <div className="nb-input w-full min-h-[42px] px-3.5 rounded-2xl text-sm flex items-center font-medium">
              ₹ Indian Rupee (INR)
            </div>
          </div>
        </div>
      </section>

      {/* Appearance */}
      <section className="nb-surface rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-semibold text-base">Appearance</h2>
          <p className="text-xs opacity-70 mt-0.5">Switch between dark and light surfaces</p>
        </div>
        <div className="flex items-center p-1 rounded-full nb-elevated">
          <button
            type="button"
            onClick={() => updatePrefs({ theme: 'light' })}
            className={`min-h-[38px] px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
              prefs.theme === 'light' ? 'nb-pill-active' : 'opacity-65'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            Light
          </button>
          <button
            type="button"
            onClick={() => updatePrefs({ theme: 'dark' })}
            className={`min-h-[38px] px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
              prefs.theme === 'dark' ? 'nb-pill-active' : 'opacity-65'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            Forest
          </button>
        </div>
      </section>

      {/* Reminders & Device Notifications */}
      <section className="nb-surface rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-semibold text-base flex items-center gap-2">
              <Bell className="w-4 h-4" />
              <span>Reminders & Device Alerts</span>
            </h2>
            <p className="text-xs opacity-70 mt-0.5">
              {notifPerm === 'granted' && 'Device notifications enabled for scheduled reminders'}
              {notifPerm === 'default' && 'Turn on alerts so your device notifies you when a reminder is due'}
              {notifPerm === 'denied' && 'Blocked in browser site settings — allow Notifications to enable'}
              {notifPerm === 'unsupported' && 'System notifications unavailable; in-app alerts remain active'}
            </p>
          </div>
          {notifPerm === 'default' && (
            <button
              type="button"
              onClick={handleEnableNotifications}
              className="nb-btn-primary min-h-[40px] px-4 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Enable Alerts
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t">
          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              updatePrefs({ reminderSound: next });
              if (next) playReminderChime(true);
              showToast(next ? 'Alert sound enabled' : 'Alert sound muted');
            }}
            className="nb-btn-secondary min-h-[40px] px-4 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 opacity-70" />}
            <span>{soundEnabled ? 'Sound On' : 'Sound Muted'}</span>
          </button>
          <button
            type="button"
            onClick={handleTestAlert}
            className="nb-btn-secondary min-h-[40px] px-4 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Test Alert</span>
          </button>
        </div>
      </section>

      {/* Cloud Sync & Backup */}
      <section className="nb-surface rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-semibold text-base flex items-center gap-2">
              <Cloud className="w-4 h-4" />
              <span>Backup & Cloud Sync</span>
            </h2>
            <p className="text-xs opacity-70 mt-0.5 font-mono-num">
              {isCloudSynced
                ? `Status: ${syncState}${lastSyncedAt ? ` · Last synced ${formatDisplayDateTime(lastSyncedAt)}` : ''}`
                : 'Working offline in local browser storage'}
            </p>
          </div>
          <button
            type="button"
            onClick={manualSyncNow}
            className="nb-btn-secondary min-h-[40px] px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync Now</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t">
          <button
            type="button"
            onClick={() => {
              downloadTextFile(`notebook_backup_${todayISO()}.json`, exportAllDataJSON(), 'application/json');
              showToast('Backup JSON exported');
            }}
            className="nb-btn-primary min-h-[42px] px-4 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export Backup</span>
          </button>
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="nb-btn-secondary min-h-[42px] px-4 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Restore Backup</span>
          </button>
          <input ref={importRef} type="file" accept="application/json" onChange={handleImport} className="hidden" />
        </div>
      </section>

      {/* Privacy & App Lock */}
      <section className="nb-surface rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-semibold text-base flex items-center gap-2">
              <Lock className="w-4 h-4" />
              <span>App Lock & Privacy</span>
            </h2>
            <p className="text-xs opacity-70 mt-0.5">
              {prefs.pinEnabled ? '4-digit PIN lock is enabled' : 'Protect NOTEBOOK on this device with a PIN'}
            </p>
          </div>
          {prefs.pinEnabled && (
            <button
              type="button"
              onClick={lockApp}
              className="nb-btn-secondary min-h-[38px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Lock Now
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t">
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pinDraft}
            onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder="Enter 4-digit PIN"
            className="nb-input min-h-[42px] px-3.5 rounded-xl text-sm font-mono-num w-44"
          />
          <button
            type="button"
            onClick={handleEnablePin}
            className="nb-btn-primary min-h-[42px] px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            {prefs.pinEnabled ? 'Update PIN' : 'Enable PIN'}
          </button>
          {prefs.pinEnabled && (
            <button
              type="button"
              onClick={() => {
                updatePrefs({ pinEnabled: false, pinHash: undefined });
                showToast('App lock disabled');
              }}
              className="nb-btn-secondary min-h-[42px] px-4 rounded-xl text-xs font-medium cursor-pointer"
            >
              Disable
            </button>
          )}
        </div>
      </section>

      {/* Data Deletion */}
      <section className="nb-surface rounded-2xl p-5 space-y-3">
        <h2 className="font-display font-semibold text-base">Data Management</h2>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="nb-btn-secondary min-h-[42px] px-4 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear Local Data</span>
          </button>
          {user && (
            <button
              type="button"
              onClick={() => setConfirmDeleteAcct(true)}
              className="nb-btn-secondary min-h-[42px] px-4 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Delete Account Data
            </button>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={confirmClear}
        title="Clear local workspace"
        description="This removes all locally cached notes, tasks, recordings, and images on this device. Cloud-synced data remains in your account."
        confirmLabel="Clear Local"
        onConfirm={clearAllLocalData}
        onCancel={() => setConfirmClear(false)}
      />

      <ConfirmDialog
        open={confirmDeleteAcct}
        title="Delete account data"
        description="Remove your profile record and clear all local workspace data on this device?"
        confirmLabel="Delete Data"
        onConfirm={deleteAccountData}
        onCancel={() => setConfirmDeleteAcct(false)}
      />
    </div>
  );
}
