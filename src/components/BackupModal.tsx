import React, { useRef, useState } from 'react';
import {
  Check,
  Cloud,
  CloudOff,
  Copy,
  Download,
  Link2,
  RefreshCw,
  RotateCcw,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { AppData } from '../types';
import { getTodayISO } from '../utils/date';
import { validateImportedData } from '../utils/storage';
import { generateSyncId, isValidSyncId } from '../utils/sync';
import { ConfirmModal } from './ConfirmModal';

interface BackupModalProps {
  data: AppData;
  syncId: string;
  cloudEnabled: boolean;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  syncError: string | null;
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
  syncId,
  cloudEnabled,
  syncStatus,
  syncError,
  onChangeSyncId,
  onForcePushCloud,
  onImport,
  onResetDemo,
  onClose,
}) => {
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
      setMessage({
        type: 'err',
        text: '共用碼至少要 10 個英文字母或數字（例如：bp-8k2m9x4p7q1z）',
      });
      return;
    }
    if (trimmed === syncId) return;
    setPendingConfirm({
      title: '切換共用碼？',
      description: `確定要切換至「${trimmed}」？畫面會載入該共用碼底下的套票與紀錄。`,
      confirmLabel: '確定切換',
      destructive: false,
      action: () => {
        onChangeSyncId(trimmed, false);
        setMessage({ type: 'ok', text: `已切換至共用碼：${trimmed}` });
        setPendingConfirm(null);
      },
    });
  };

  const handleCreateNewId = () => {
    setPendingConfirm({
      title: '開一組新共用碼？',
      description: '系統會產生一組全新共用碼，並將目前的套票資料上傳至新共用碼。舊共用碼仍會保留在雲端。',
      confirmLabel: '確定開新碼',
      destructive: false,
      action: () => {
        const fresh = generateSyncId();
        setInputId(fresh);
        onChangeSyncId(fresh, true);
        setMessage({ type: 'ok', text: `已開好新共用碼並儲存到雲端：${fresh}` });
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
    setMessage({ type: 'ok', text: '已下載備份檔案！' });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const validated = validateImportedData(parsed);
      if (!validated) {
        setMessage({ type: 'err', text: '檔案格式唔啱，請揀返之前匯出嘅備份檔。' });
        return;
      }
      setPendingConfirm({
        title: '確定從備份檔還原？',
        description: `將匯入 ${validated.passes.length} 張套票及 ${validated.logs.length} 筆紀錄，並覆蓋目前的套票資料。`,
        confirmLabel: '確定還原',
        destructive: true,
        action: () => {
          onImport(validated);
          setMessage({
            type: 'ok',
            text: `成功還原 ${validated.passes.length} 張套票同 ${validated.logs.length} 筆紀錄！`,
          });
          setPendingConfirm(null);
        },
      });
    } catch {
      setMessage({ type: 'err', text: '讀取檔案失敗，請確認係咪有效嘅備份檔。' });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRequestResetDemo = () => {
    setPendingConfirm({
      title: '重設為示範資料？',
      description: '目前的套票與打卡紀錄會被預設的香港場館示範資料覆蓋，確定繼續？',
      confirmLabel: '確定重設',
      destructive: true,
      action: () => {
        onResetDemo();
        setMessage({ type: 'ok', text: '已重設為預設香港場館示範資料。' });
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
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">分享與同步套票</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉"
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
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
                分享畀朋友一齊 Share / 換機同步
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
                ? '只存手機'
                : syncStatus === 'error'
                  ? '連線失敗'
                  : syncStatus === 'syncing'
                    ? '同步中...'
                    : '已連線同步'}
            </span>
          </div>

          <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            唔使註冊登入！複製下面條<strong>分享連結</strong>傳畀朋友，或者喺另一部手機打開，大家就可以一齊睇到同扣數，即時同步。（請只分享畀信得過嘅爬友）
          </p>

          {syncError && (
            <p className="mt-2 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
              {syncError}
            </p>
          )}

          {/* Current ID display + Copy buttons */}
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
                {copiedType === 'id' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedType === 'id' ? '已複製' : '複製碼'}
              </button>
              <button
                type="button"
                onClick={() => handleCopy('link')}
                className="inline-flex items-center gap-1 rounded-lg bg-orange-50 px-2.5 py-1.5 text-xs font-semibold text-orange-700 hover:bg-orange-100 dark:bg-orange-500/15 dark:text-orange-300"
              >
                {copiedType === 'link' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Link2 className="h-3.5 w-3.5" />}
                {copiedType === 'link' ? '已複製' : '分享連結'}
              </button>
            </div>
          </div>

          {/* Switch Sync ID */}
          <form onSubmit={handleApplySyncId} className="mt-3 flex gap-2">
            <input
              type="text"
              value={inputId}
              onChange={(e) => setInputId(e.target.value)}
              placeholder="輸入朋友嘅共用碼"
              className="min-h-[42px] min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <button
              type="submit"
              className="min-h-[42px] shrink-0 rounded-xl bg-slate-900 px-3.5 text-xs font-bold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
            >
              加入
            </button>
          </form>

          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              onClick={handleCreateNewId}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              開一組新共用碼
            </button>
            {cloudEnabled && (
              <button
                type="button"
                onClick={() => {
                  onForcePushCloud();
                  setMessage({ type: 'ok', text: '已儲存到雲端！' });
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                <Cloud className="h-3.5 w-3.5" />
                手動儲存雲端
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
            下載備份檔案
          </p>
          <button
            type="button"
            onClick={handleExport}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
          >
            <Download className="h-4 w-4" />
            下載備份（JSON）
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
            從備份檔還原
          </button>

          <button
            type="button"
            onClick={handleRequestResetDemo}
            className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            重設為香港場館示範資料
          </button>
        </div>
      </div>

      {pendingConfirm && (
        <ConfirmModal
          title={pendingConfirm.title}
          description={pendingConfirm.description}
          confirmLabel={pendingConfirm.confirmLabel}
          destructive={pendingConfirm.destructive}
          onConfirm={pendingConfirm.action}
          onCancel={() => setPendingConfirm(null)}
        />
      )}
    </div>
  );
};
