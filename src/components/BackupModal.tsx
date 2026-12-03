import React, { useRef, useState } from 'react';
import {
  Check,
  Cloud,
  CloudOff,
  Copy,
  Download,
  Globe,
  Link2,
  Moon,
  RefreshCw,
  RotateCcw,
  Sun,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { getT } from '../i18n';
import { AppData, Language } from '../types';
import { getTodayISO } from '../utils/date';
import { validateImportedData } from '../utils/storage';
import { generateSyncId, isValidSyncId } from '../utils/sync';
import { ConfirmModal } from './ConfirmModal';

interface BackupModalProps {
  data: AppData;
  lang: Language;
  syncId: string;
  cloudEnabled: boolean;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  syncError: string | null;
  onToggleDark: () => void;
  onChangeLanguage: (lang: Language) => void;
  onChangeSyncId: (newId: string, pushLocalIfEmpty: boolean) => void;
  onForcePushCloud: () => void;
  onImport: (newData: AppData) => void;
  onResetDemo: () => void;
  onClose: () => void;
}

interface PendingConfirm {
  title: string;
  description: string;
  confirmLabel: string;
  destructive: boolean;
  action: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  data,
  lang,
  syncId,
  cloudEnabled,
  syncStatus,
  syncError,
  onToggleDark,
  onChangeLanguage,
  onChangeSyncId,
  onForcePushCloud,
  onImport,
  onResetDemo,
  onClose,
}) => {
  const t = getT(lang);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [inputId, setInputId] = useState(syncId);
  const [copiedType, setCopiedType] = useState<'id' | 'link' | null>(null);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);

  const handleCopy = async (type: 'id' | 'link') => {
    const url = new URL(window.location.href);
    url.searchParams.set('id', syncId);
    const text = type === 'id' ? syncId : url.toString();
    await navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
  };

  const handleApplySyncId = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputId.trim();
    if (!isValidSyncId(trimmed)) {
      setMessage({ type: 'err', text: t.invalidCodeErr });
      return;
    }
    if (trimmed === syncId) return;
    setPendingConfirm({
      title: t.confirmSwitchTitle,
      description: t.confirmSwitchDesc(trimmed),
      confirmLabel: t.confirmSwitchBtn,
      destructive: false,
      action: () => {
        onChangeSyncId(trimmed, false);
        setMessage({ type: 'ok', text: t.switchedCodeMsg(trimmed) });
        setPendingConfirm(null);
      },
    });
  };

  const handleCreateNewId = () => {
    setPendingConfirm({
      title: t.confirmNewCodeTitle,
      description: t.confirmNewCodeDesc,
      confirmLabel: t.confirmNewCodeBtn,
      destructive: false,
      action: () => {
        const fresh = generateSyncId();
        setInputId(fresh);
        onChangeSyncId(fresh, true);
        setMessage({ type: 'ok', text: t.newCodeCreatedMsg(fresh) });
        setPendingConfirm(null);
      },
    });
  };

  const handleExport = () => {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `boulderpass-backup-${getTodayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage({ type: 'ok', text: t.exportedMsg });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const validated = validateImportedData(parsed);
      if (!validated) {
        setMessage({ type: 'err', text: t.invalidFileErr });
        return;
      }
      setPendingConfirm({
        title: t.confirmRestoreTitle,
        description: t.confirmRestoreDesc(validated.passes.length, validated.logs.length),
        confirmLabel: t.confirmRestoreBtn,
        destructive: true,
        action: () => {
          onImport(validated);
          setMessage({
            type: 'ok',
            text: t.restoredMsg(validated.passes.length, validated.logs.length),
          });
          setPendingConfirm(null);
        },
      });
    } catch {
      setMessage({ type: 'err', text: t.readFileErr });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRequestResetDemo = () => {
    setPendingConfirm({
      title: t.confirmResetTitle,
      description: t.confirmResetDesc,
      confirmLabel: t.confirmResetBtn,
      destructive: true,
      action: () => {
        onResetDemo();
        setMessage({ type: 'ok', text: t.resetDoneMsg });
        setPendingConfirm(null);
      },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-x-hidden bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-md overflow-x-hidden overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-5 pb-8 shadow-2xl sm:rounded-3xl sm:pb-6 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{t.settingsTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Appearance & Language */}
        <div className="mt-4 space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {t.appearanceSection}
          </p>

          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
              <Globe className="h-4 w-4 text-slate-400" />
              {t.languageLabel}
            </span>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-200/80 p-1 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => onChangeLanguage('zh')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  lang === 'zh'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                繁體中文
              </button>
              <button
                type="button"
                onClick={() => onChangeLanguage('en')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  lang === 'en'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                English
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
              {data.darkMode ? (
                <Moon className="h-4 w-4 text-slate-400" />
              ) : (
                <Sun className="h-4 w-4 text-slate-400" />
              )}
              {t.darkModeLabel}
            </span>
            <button
              type="button"
              onClick={onToggleDark}
              aria-label={t.darkModeLabel}
              className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition ${
                data.darkMode ? 'bg-orange-500' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-xs transition ${
                  data.darkMode ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Share & Sync Section */}
        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              {cloudEnabled ? (
                <Users className="h-4 w-4 shrink-0 text-orange-500" />
              ) : (
                <CloudOff className="h-4 w-4 shrink-0 text-slate-400" />
              )}
              <span className="truncate text-sm font-bold text-slate-900 dark:text-white">
                {t.shareSyncTitle}
              </span>
            </div>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                !cloudEnabled
                  ? 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                  : syncStatus === 'error'
                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                    : syncStatus === 'syncing'
                      ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                      : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
              }`}
            >
              {!cloudEnabled
                ? t.syncLocalOnly
                : syncStatus === 'error'
                  ? t.syncError
                  : syncStatus === 'syncing'
                    ? t.syncing
                    : t.synced}
            </span>
          </div>

          <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {t.shareDesc}
          </p>

          {syncError && (
            <p className="mt-2 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
              {syncError}
            </p>
          )}

          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
            <code className="min-w-0 truncate text-sm font-bold text-orange-600 dark:text-orange-400">
              {syncId}
            </code>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => handleCopy('id')}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
              >
                {copiedType === 'id' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedType === 'id' ? t.copied : t.copyCode}
              </button>
              <button
                type="button"
                onClick={() => handleCopy('link')}
                className="inline-flex items-center gap-1 rounded-lg bg-orange-50 px-2.5 py-1.5 text-xs font-semibold text-orange-700 hover:bg-orange-100 dark:bg-orange-500/15 dark:text-orange-300"
              >
                {copiedType === 'link' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <Link2 className="h-3.5 w-3.5" />
                )}
                {copiedType === 'link' ? t.copied : t.shareLink}
              </button>
            </div>
          </div>

          <form onSubmit={handleApplySyncId} className="mt-3 flex gap-2">
            <input
              type="text"
              value={inputId}
              onChange={(e) => setInputId(e.target.value)}
              placeholder={t.friendCodePlaceholder}
              className="min-h-[42px] min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <button
              type="submit"
              className="min-h-[42px] shrink-0 rounded-xl bg-slate-900 px-3.5 text-xs font-bold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
            >
              {t.joinBtn}
            </button>
          </form>

          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              onClick={handleCreateNewId}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {t.newCodeBtn}
            </button>
            {cloudEnabled && (
              <button
                type="button"
                onClick={() => {
                  onForcePushCloud();
                  setMessage({ type: 'ok', text: t.manualSavedMsg });
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                <Cloud className="h-3.5 w-3.5" />
                {t.manualSyncBtn}
              </button>
            )}
          </div>
        </div>

        {message && (
          <div
            className={`mt-4 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
              message.type === 'ok'
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
            }`}
          >
            {message.text}
          </div>
        )}

        {/* JSON Backup Section */}
        <div className="mt-4 space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {t.backupSection}
          </p>
          <button
            type="button"
            onClick={handleExport}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
          >
            <Download className="h-4 w-4" />
            {t.downloadBackup}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
          >
            <Upload className="h-4 w-4" />
            {t.restoreBackup}
          </button>

          <button
            type="button"
            onClick={handleRequestResetDemo}
            className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t.resetDemo}
          </button>
        </div>
      </div>

      {pendingConfirm && (
        <ConfirmModal
          title={pendingConfirm.title}
          description={pendingConfirm.description}
          confirmLabel={pendingConfirm.confirmLabel}
          cancelLabel={t.cancelBtn}
          destructive={pendingConfirm.destructive}
          onConfirm={pendingConfirm.action}
          onCancel={() => setPendingConfirm(null)}
        />
      )}
    </div>
  );
};
