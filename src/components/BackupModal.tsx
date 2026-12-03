import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import { AppData } from '../types';
import { getTodayISO } from '../utils/date';
import { validateImportedData } from '../utils/storage';

interface BackupModalProps {
  data: AppData;
  onImport: (newData: AppData) => void;
  onResetDemo: () => void;
  onClose: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  data,
  onImport,
  onResetDemo,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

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
      setMessage({ type: 'ok', text: `成功匯入 ${validated.passes.length} 張套票及 ${validated.logs.length} 筆紀錄！` });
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
        className="w-full max-w-md rounded-t-3xl bg-white p-5 pb-8 shadow-2xl sm:rounded-3xl sm:pb-6 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">資料備份與還原</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉"
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          所有資料預設儲存在你的瀏覽器 LocalStorage。建議定期匯出 JSON 備份，方便更換裝置或防止清除瀏覽器紀錄時遺失。
        </p>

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

        <div className="mt-5 space-y-3">
          <button
            type="button"
            onClick={handleExport}
            className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-base font-bold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
          >
            <Download className="h-5 w-5" />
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
            className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-base font-bold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
          >
            <Upload className="h-5 w-5" />
            匯入 JSON 還原
          </button>

          <button
            type="button"
            onClick={() => {
              onResetDemo();
              setMessage({ type: 'ok', text: '已重設為預設香港場館示範資料。' });
            }}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-2 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <RotateCcw className="h-4 w-4" />
            重設為香港場館示範資料
          </button>
        </div>
      </div>
    </div>
  );
};
