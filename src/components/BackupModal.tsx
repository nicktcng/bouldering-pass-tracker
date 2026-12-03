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
  X,
} from 'lucide-react';
import { AppData } from '../types';
import { getTodayISO } from '../utils/date';
import { validateImportedData } from '../utils/storage';
import { generateSyncId, isValidSyncId } from '../utils/sync';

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
        text: '同步碼需為 10–64 位英文、數字、- 或 _（例如：bp-8k2m9x4p7q1z）',
      });
      return;
    }
    onChangeSyncId(trimmed, false);
    setMessage({ type: 'ok', text: `已切換至同步碼：${trimmed}` });
  };

  const handleCreateNewId = () => {
    const fresh = generateSyncId();
    setInputId(fresh);
    onChangeSyncId(fresh, true);
    setMessage({ type: 'ok', text: `已產生新同步碼並上傳目前資料：${fresh}` });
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
    setMessage({ type: 'ok', text: '已匯出 JSON 備份檔案！' });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const validated = validateImportedData(parsed);
      if (!validated) {
        setMessage({ type: 'err', text: '檔案格式不正確，請選擇有效的備份 JSON。' });
        return;
      }
      onImport(validated);
      setMessage({
        type: 'ok',
        text: `成功匯入 ${validated.passes.length} 張套票及 ${validated.logs.length} 筆紀錄！`,
      });
    } catch {
      setMessage({ type: 'err', text: '無法讀取檔案，請確認是否為有效的 JSON 格式。' });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 pb-8 shadow-2xl sm:rounded-3xl sm:pb-6 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">雲端同步與備份</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉"
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Cloud Sync Section */}
        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {cloudEnabled ? (
                <Cloud className="h-4 w-4 text-emerald-500" />
              ) : (
                <CloudOff className="h-4 w-4 text-slate-400" />
              )}
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                免登入同步碼（Sync ID）
              </span>
            </div>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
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
                ? '未設 Firebase'
                : syncStatus === 'error'
                  ? '連線異常'
                  : syncStatus === 'syncing'
                    ? '同步中...'
                    : '雲端已連線'}
            </span>
          </div>

          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            不需要登入帳號！在另一部手機輸入相同同步碼或打開同步連結，即可即時同步套票與紀錄。
          </p>

          {syncError && (
            <p className="mt-2 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
              {syncError}
            </p>
          )}

          {/* Current ID display + Copy buttons */}
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
            <code className="truncate text-sm font-bold text-orange-600 dark:text-orange-400">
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
                {copiedType === 'link' ? '已複製' : '連結'}
              </button>
            </div>
          </div>

          {/* Switch Sync ID */}
          <form onSubmit={handleApplySyncId} className="mt-3 flex gap-2">
            <input
              type="text"
              value={inputId}
              onChange={(e) => setInputId(e.target.value)}
              placeholder="輸入朋友或另一部機的同步碼"
              className="min-h-[42px] flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-slate-900 px-3.5 text-xs font-bold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
            >
              套用
            </button>
          </form>

          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              onClick={handleCreateNewId}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              產生新同步碼
            </button>
            {cloudEnabled && (
              <button
                type="button"
                onClick={() => {
                  onForcePushCloud();
                  setMessage({ type: 'ok', text: '已將目前資料手動同步至雲端！' });
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                <Cloud className="h-3.5 w-3.5" />
                立即上傳雲端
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
            本機 JSON 檔案備份
          </p>
          <button
            type="button"
            onClick={handleExport}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
          >
            <Download className="h-4 w-4" />
            匯出 JSON 備份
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
            匯入 JSON 還原
          </button>

          <button
            type="button"
            onClick={() => {
              onResetDemo();
              setMessage({ type: 'ok', text: '已重設為預設香港場館示範資料。' });
            }}
            className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            重設為香港場館示範資料
          </button>
        </div>
      </div>
    </div>
  );
};
