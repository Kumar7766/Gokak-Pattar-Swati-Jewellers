import React, { useRef, useState } from 'react';
import {
  Database,
  Download,
  Lock,
  LogOut,
  RotateCcw,
  Shield,
  Store,
  Upload,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmationDialog } from '@/src/components/shared/ConfirmationDialog';
import { ImageUpload } from '@/src/components/shared/ImageUpload';
import { useGirviStore } from '@/src/hooks/useGirviStore';
import { authService } from '@/src/services';
import type { GirviBackupPayload } from '@/src/types';
import { formatDate } from '@/src/utils/formatters';

export function SettingsPage() {
  const {
    settings,
    user,
    updateSettings,
    lockApp,
    signIn,
    createAccount,
    signOut,
    exportBackup,
    restoreBackup,
    resetDemoData,
  } = useGirviStore();

  // Shop profile state
  const [shopName, setShopName] = useState(settings.shopName);
  const [shopPhone, setShopPhone] = useState(settings.shopPhone);
  const [shopAddress, setShopAddress] = useState(settings.shopAddress);
  const [shopLogoUrl, setShopLogoUrl] = useState<string | undefined>(settings.shopLogoUrl);
  const [shopCoverUrl, setShopCoverUrl] = useState<string | undefined>(settings.shopCoverUrl);
  const [goldRate, setGoldRate] = useState(settings.currentGoldRate22K);
  const [silverRate, setSilverRate] = useState(settings.currentSilverRate);
  const [defaultGoldInt, setDefaultGoldInt] = useState(settings.defaultGoldInterestRate);
  const [defaultSilverInt, setDefaultSilverInt] = useState(
    settings.defaultSilverInterestRate
  );

  // Security state
  const [pinEnabled, setPinEnabled] = useState(settings.pinEnabled);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  // Account tab state
  const [authTab, setAuthTab] = useState<'profile' | 'signin' | 'signup' | 'forgot'>(
    'profile'
  );
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState(user.email);
  const [authPassword, setAuthPassword] = useState('');

  // Backup restore
  const restoreInputRef = useRef<HTMLInputElement>(null);
  const [pendingRestore, setPendingRestore] = useState<GirviBackupPayload | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const handleSaveShopProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim() || !shopPhone.trim()) {
      toast.error('Shop name and phone are required');
      return;
    }
    await updateSettings({
      shopName: shopName.trim(),
      shopPhone: shopPhone.trim(),
      shopAddress: shopAddress.trim(),
      shopLogoUrl: shopLogoUrl || settings.shopLogoUrl,
      shopCoverUrl: shopCoverUrl || settings.shopCoverUrl,
      currentGoldRate22K: Number(goldRate) || settings.currentGoldRate22K,
      currentSilverRate: Number(silverRate) || settings.currentSilverRate,
      defaultGoldInterestRate: Number(defaultGoldInt) || settings.defaultGoldInterestRate,
      defaultSilverInterestRate:
        Number(defaultSilverInt) || settings.defaultSilverInterestRate,
    });
  };

  const handleTogglePin = async () => {
    const next = !pinEnabled;
    setPinEnabled(next);
    await updateSettings({ pinEnabled: next });
  };

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin.length < 4 || newPin !== confirmPin) {
      toast.error('PIN must be at least 4 digits and match confirmation');
      return;
    }
    await updateSettings({ pinCode: newPin, pinEnabled: true });
    setPinEnabled(true);
    setNewPin('');
    setConfirmPin('');
  };

  const handleBackupFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as GirviBackupPayload;
        setPendingRestore(parsed);
      } catch {
        toast.error('Could not parse JSON backup file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h2 className="text-xl font-semibold text-[#0F1D3A]">Shop &amp; System Settings</h2>
        <p className="text-sm text-slate-500">
          Configure shop identity, default metal rates, local PIN security, backups, and account
        </p>
      </div>

      {/* 1. Shop Profile */}
      <form
        onSubmit={handleSaveShopProfile}
        className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
          <Store className="w-4 h-4 text-[#9C7216]" />
          <h3 className="text-base font-semibold text-[#0F1D3A]">Shop Profile &amp; Rates</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Shop Name *
            </label>
            <input
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#0F1D3A]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Shop Phone *
            </label>
            <input
              type="text"
              value={shopPhone}
              onChange={(e) => setShopPhone(e.target.value)}
              className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:border-[#0F1D3A]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Shop Address
          </label>
          <input
            type="text"
            value={shopAddress}
            onChange={(e) => setShopAddress(e.target.value)}
            className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#0F1D3A]"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              22K Gold Rate (₹/g)
            </label>
            <input
              type="number"
              value={goldRate}
              onChange={(e) => setGoldRate(Number(e.target.value))}
              className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Silver Rate (₹/g)
            </label>
            <input
              type="number"
              value={silverRate}
              onChange={(e) => setSilverRate(Number(e.target.value))}
              className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Default Gold Int (%/mo)
            </label>
            <input
              type="number"
              step="0.1"
              value={defaultGoldInt}
              onChange={(e) => setDefaultGoldInt(Number(e.target.value))}
              className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Default Silver Int (%/mo)
            </label>
            <input
              type="number"
              step="0.1"
              value={defaultSilverInt}
              onChange={(e) => setDefaultSilverInt(Number(e.target.value))}
              className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ImageUpload
            label="Shop Logo"
            value={shopLogoUrl}
            onChange={setShopLogoUrl}
            aspectClass="aspect-square max-w-[160px]"
          />
          <ImageUpload
            label="Shop Cover Image"
            value={shopCoverUrl}
            onChange={setShopCoverUrl}
            aspectClass="aspect-video"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-5 py-2.5 bg-[#0F1D3A] text-white text-sm font-medium rounded-lg hover:bg-[#172B54]"
          >
            Save Shop Profile
          </button>
        </div>
      </form>

      {/* 2. Security & PIN Lock */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <Shield className="w-4 h-4 text-[#9C7216]" />
            <h3 className="text-base font-semibold text-[#0F1D3A]">Security &amp; PIN Lock</h3>
          </div>
          <button
            type="button"
            onClick={lockApp}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-800 text-xs font-medium rounded-lg hover:bg-slate-200"
          >
            <Lock className="w-3.5 h-3.5" />
            Lock App Now
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200">
          <div>
            <p className="text-sm font-medium text-slate-900">Enable Local PIN Lock</p>
            <p className="text-xs text-slate-500">
              Require a 4-digit PIN when opening or unlocking the Girvi manager
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={pinEnabled}
            onClick={handleTogglePin}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0 ${
              pinEnabled ? 'bg-[#0F1D3A]' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                pinEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <form onSubmit={handleChangePin} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              New PIN (min 4 digits)
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
              placeholder="••••"
              className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Confirm PIN
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
              placeholder="••••"
              className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm font-mono"
            />
          </div>
          <button
            type="submit"
            className="h-10 px-4 bg-[#0F1D3A] text-white text-sm font-medium rounded-lg hover:bg-[#172B54]"
          >
            Update PIN
          </button>
        </form>
      </div>

      {/* 3. Data Management */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <Database className="w-4 h-4 text-[#9C7216]" />
            <h3 className="text-base font-semibold text-[#0F1D3A]">Data Management</h3>
          </div>
          {settings.lastBackupAt && (
            <span className="text-xs text-slate-500">
              Last backup: {formatDate(settings.lastBackupAt)}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => exportBackup(false)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0F1D3A] text-white text-xs font-semibold rounded-lg hover:bg-[#172B54]"
          >
            <Download className="w-4 h-4" />
            Download Backup (JSON)
          </button>

          <button
            type="button"
            onClick={() => restoreInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:border-[#0F1D3A]"
          >
            <Upload className="w-4 h-4" />
            Restore Backup
          </button>

          <button
            type="button"
            onClick={() => exportBackup(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:border-[#0F1D3A]"
          >
            <Download className="w-4 h-4" />
            Download Automatic Backup
          </button>

          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-red-200 text-red-600 text-xs font-semibold rounded-lg hover:bg-red-50 ml-auto"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Sample Data
          </button>
        </div>

        <input
          ref={restoreInputRef}
          type="file"
          accept="application/json,.json"
          onChange={handleBackupFileSelect}
          className="hidden"
        />
      </div>

      {/* 4. Account */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <UserCheck className="w-4 h-4 text-[#9C7216]" />
            <h3 className="text-base font-semibold text-[#0F1D3A]">Account &amp; Session</h3>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                ['profile', 'Active Session'],
                ['signin', 'Sign In'],
                ['signup', 'Create Account'],
                ['forgot', 'Forgot Password'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setAuthTab(k)}
                className={`px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                  authTab === k ? 'bg-white text-[#0F1D3A] shadow-xs' : 'text-slate-600'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {authTab === 'profile' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {user.name} ({user.role})
              </p>
              <p className="text-xs text-slate-500">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-red-200 text-red-600 text-xs font-semibold rounded-lg hover:bg-red-50 self-start"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        )}

        {authTab === 'signin' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await signIn(authEmail, authPassword);
            }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Password
              </label>
              <input
                type="password"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm"
              />
            </div>
            <button
              type="submit"
              className="h-10 px-4 bg-[#0F1D3A] text-white text-sm font-medium rounded-lg"
            >
              Sign In
            </button>
          </form>
        )}

        {authTab === 'signup' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!authName.trim() || !authEmail.trim() || authPassword.length < 6) {
                toast.error('Fill name, email, and 6+ char password');
                return;
              }
              await createAccount(authName, authEmail, authPassword);
            }}
            className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Name</label>
              <input
                type="text"
                value={authName}
                onChange={(e) => setAuthName(e.target.value)}
                className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Password
              </label>
              <input
                type="password"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm"
              />
            </div>
            <button
              type="submit"
              className="h-10 px-4 bg-[#0F1D3A] text-white text-sm font-medium rounded-lg"
            >
              Create Account
            </button>
          </form>
        )}

        {authTab === 'forgot' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await authService.requestPasswordReset(authEmail);
              toast.success(res.message);
            }}
            className="flex flex-col sm:flex-row gap-3 items-end"
          >
            <div className="flex-1 w-full">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Registered Email Address
              </label>
              <input
                type="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm"
              />
            </div>
            <button
              type="submit"
              className="h-10 px-5 bg-[#0F1D3A] text-white text-sm font-medium rounded-lg whitespace-nowrap shrink-0"
            >
              Request Reset
            </button>
          </form>
        )}
      </div>

      <ConfirmationDialog
        open={Boolean(pendingRestore)}
        title="Restore Backup Data?"
        description="Restoring this JSON backup will replace current customers, Girvi pledges, payments, and advance records in this browser."
        confirmLabel="Restore Backup"
        variant="primary"
        onConfirm={() => {
          if (pendingRestore) {
            restoreBackup(pendingRestore);
            setPendingRestore(null);
          }
        }}
        onCancel={() => setPendingRestore(null)}
      />

      <ConfirmationDialog
        open={confirmResetOpen}
        title="Reset to Sample Data?"
        description="This will restore the default Gokak Pattar Swati Jewellers demo dataset and discard local edits."
        confirmLabel="Reset Data"
        onConfirm={() => {
          resetDemoData();
          setConfirmResetOpen(false);
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}
