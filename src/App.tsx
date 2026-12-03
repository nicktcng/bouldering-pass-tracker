import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Archive,
  Cloud,
  CloudOff,
  History,
  LayoutGrid,
  Moon,
  Mountain,
  Plus,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { AddPassModal } from './components/AddPassModal';
import { BackupModal } from './components/BackupModal';
import { CheckInModal } from './components/CheckInModal';
import { ConfirmModal } from './components/ConfirmModal';
import { HistoryView } from './components/HistoryView';
import { PassCard } from './components/PassCard';
import { createInitialData } from './data/presets';
import { isFirebaseConfigured } from './firebase';
import { AppData, BoulderingPass, CheckInLog } from './types';
import { loadAppData, saveAppData } from './utils/storage';
import {
  getInitialSyncId,
  persistSyncId,
  pushWorkspaceToCloud,
  subscribeWorkspace,
} from './utils/sync';

type Tab = 'dashboard' | 'history' | 'archive';

interface UndoState {
  logId: string;
  passId: string;
  gymName: string;
  count: number;
}

export function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [syncId, setSyncId] = useState<string>(() => getInitialSyncId());
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [checkInTarget, setCheckInTarget] = useState<BoulderingPass | null>(null);
  const [editingPass, setEditingPass] = useState<BoulderingPass | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    destructive: boolean;
    onConfirm: () => void;
  } | null>(null);
  const [undoState, setUndoState] = useState<UndoState | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  const anyModalOpen = Boolean(
    checkInTarget || editingPass || showAddModal || showBackupModal || confirmState
  );

  useEffect(() => {
    document.body.style.overflow = anyModalOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [anyModalOpen]);

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', data.darkMode);
  }, [data.darkMode]);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setSyncStatus('idle');
      return;
    }

    setSyncStatus('syncing');
    setSyncError(null);
    const unsub = subscribeWorkspace(
      syncId,
      (cloudData, exists) => {
        setSyncStatus('synced');
        setSyncError(null);
        if (exists && cloudData) {
          setData((prev) => ({
            ...prev,
            passes: cloudData.passes,
            logs: cloudData.logs,
          }));
        }
      },
      (err) => {
        setSyncStatus('error');
        setSyncError(err.message);
      }
    );

    return () => {
      unsub?.();
    };
  }, [syncId]);

  const syncToCloud = useCallback(
    (passes: BoulderingPass[], logs: CheckInLog[]) => {
      if (!isFirebaseConfigured) return;
      setSyncStatus('syncing');
      pushWorkspaceToCloud(syncId, passes, logs)
        .then(() => {
          setSyncStatus('synced');
          setSyncError(null);
        })
        .catch((err: Error) => {
          setSyncStatus('error');
          setSyncError(err.message);
        });
    },
    [syncId]
  );

  const updateAndSync = useCallback(
    (updater: (prev: AppData) => AppData) => {
      setData((prev) => {
        const next = updater(prev);
        syncToCloud(next.passes, next.logs);
        return next;
      });
    },
    [syncToCloud]
  );

  const clearUndoTimer = () => {
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
  };

  const handleToggleDark = () => {
    setData((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  };

  const handleChangeSyncId = (newId: string, pushLocalIfEmpty: boolean) => {
    persistSyncId(newId);
    setSyncId(newId);
    if (pushLocalIfEmpty && isFirebaseConfigured) {
      pushWorkspaceToCloud(newId, data.passes, data.logs).catch((err: Error) => {
        setSyncStatus('error');
        setSyncError(err.message);
      });
    }
  };

  const handleSavePass = (savedPass: BoulderingPass) => {
    updateAndSync((prev) => {
      const exists = prev.passes.some((p) => p.id === savedPass.id);
      return {
        ...prev,
        passes: exists
          ? prev.passes.map((p) => (p.id === savedPass.id ? savedPass : p))
          : [savedPass, ...prev.passes],
      };
    });
    setShowAddModal(false);
    setEditingPass(null);
    setActiveTab('dashboard');
  };

  const handleConfirmCheckIn = (payload: {
    date: string;
    count: number;
    branch?: string;
    note?: string;
  }) => {
    if (!checkInTarget) return;
    const target = checkInTarget;
    const isUnlimited = target.passType === 'unlimited';
    const deductCount = isUnlimited ? 0 : Math.max(1, Math.min(target.remainingUses, payload.count));
    const unitPrice =
      !isUnlimited && target.totalUses > 0 && target.purchasePrice > 0
        ? Math.round(target.purchasePrice / target.totalUses)
        : 0;

    const newLog: CheckInLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      passId: target.id,
      gymName: target.gymName,
      passName: target.passName,
      branch: payload.branch,
      date: payload.date,
      note: payload.note,
      count: isUnlimited ? 1 : deductCount,
      unitPrice,
      createdAt: new Date().toISOString(),
    };

    updateAndSync((prev) => ({
      ...prev,
      passes: prev.passes.map((p) =>
        p.id === target.id && p.passType !== 'unlimited'
          ? { ...p, remainingUses: Math.max(0, p.remainingUses - deductCount) }
          : p
      ),
      logs: [newLog, ...prev.logs],
    }));

    setCheckInTarget(null);
    clearUndoTimer();
    setUndoState({
      logId: newLog.id,
      passId: target.id,
      gymName: target.gymName,
      count: deductCount,
    });
    undoTimerRef.current = window.setTimeout(() => {
      setUndoState(null);
    }, 7000);
  };

  const handleUndoCheckIn = () => {
    if (!undoState) return;
    const { logId, passId, count } = undoState;
    clearUndoTimer();
    setUndoState(null);

    updateAndSync((prev) => ({
      ...prev,
      passes: prev.passes.map((p) =>
        p.id === passId && p.passType !== 'unlimited'
          ? { ...p, remainingUses: Math.min(p.totalUses, p.remainingUses + count) }
          : p
      ),
      logs: prev.logs.filter((l) => l.id !== logId),
    }));
  };

  const handleArchivePass = (passId: string) => {
    const target = data.passes.find((p) => p.id === passId);
    if (!target) return;
    const hasRemaining = target.passType !== 'unlimited' && target.remainingUses > 0;
    if (hasRemaining) {
      setConfirmState({
        title: '確定要歸檔此套票？',
        description: `「${target.gymName} · ${target.passName}」仲有 ${target.remainingUses} 次未用，歸檔後可隨時喺「歷史套票」還原。`,
        confirmLabel: '確定歸檔',
        destructive: false,
        onConfirm: () => {
          updateAndSync((prev) => ({
            ...prev,
            passes: prev.passes.map((p) => (p.id === passId ? { ...p, archived: true } : p)),
          }));
          setConfirmState(null);
        },
      });
      return;
    }

    updateAndSync((prev) => ({
      ...prev,
      passes: prev.passes.map((p) => (p.id === passId ? { ...p, archived: true } : p)),
    }));
  };

  const handleRestorePass = (passId: string) => {
    updateAndSync((prev) => ({
      ...prev,
      passes: prev.passes.map((p) => (p.id === passId ? { ...p, archived: false } : p)),
    }));
  };

  const handleDeletePass = (passId: string) => {
    const target = data.passes.find((p) => p.id === passId);
    setConfirmState({
      title: '永久刪除套票？',
      description: `確定要永久刪除「${target ? `${target.gymName} · ${target.passName}` : '此套票'}」？刪除後無法還原。`,
      confirmLabel: '永久刪除',
      destructive: true,
      onConfirm: () => {
        updateAndSync((prev) => ({
          ...prev,
          passes: prev.passes.filter((p) => p.id !== passId),
        }));
        setConfirmState(null);
      },
    });
  };

  const handleDeleteLog = (logId: string) => {
    const targetLog = data.logs.find((l) => l.id === logId);
    if (!targetLog) return;
    const restoreCount = targetLog.count ?? 1;
    setConfirmState({
      title: '刪除打卡紀錄？',
      description: `確定要刪除「${targetLog.date} · ${targetLog.gymName}」嘅紀錄？（如屬計次套票會自動補回 ${restoreCount} 次餘額）`,
      confirmLabel: '確定刪除',
      destructive: true,
      onConfirm: () => {
        updateAndSync((prev) => {
          const logToDelete = prev.logs.find((l) => l.id === logId);
          if (!logToDelete) return prev;
          const countToRestore = logToDelete.count ?? 1;
          return {
            ...prev,
            passes: prev.passes.map((p) =>
              p.id === logToDelete.passId && p.passType !== 'unlimited'
                ? { ...p, remainingUses: Math.min(p.totalUses, p.remainingUses + countToRestore) }
                : p
            ),
            logs: prev.logs.filter((l) => l.id !== logId),
          };
        });
        setConfirmState(null);
      },
    });
  };

  const activePasses = data.passes.filter((p) => !p.archived);
  const archivedPasses = data.passes.filter((p) => p.archived);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white shadow-sm shadow-orange-500/30">
              <Mountain className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold leading-tight tracking-tight text-slate-900 dark:text-white">
                BoulderPass
              </h1>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                攀石套票追蹤
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleDark}
              aria-label="切換深色模式"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {data.darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            <button
              type="button"
              onClick={() => setShowBackupModal(true)}
              aria-label="雲端同步與資料備份"
              title={`同步碼: ${syncId}`}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {isFirebaseConfigured ? (
                <Cloud
                  className={`h-5 w-5 ${
                    syncStatus === 'error'
                      ? 'text-rose-500'
                      : syncStatus === 'syncing'
                        ? 'text-amber-500'
                        : 'text-emerald-500'
                  }`}
                />
              ) : (
                <CloudOff className="h-5 w-5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="flex h-10 items-center gap-1 rounded-xl bg-orange-500 px-3.5 text-sm font-bold text-white shadow-xs transition hover:bg-orange-600 active:scale-[0.97]"
            >
              <Plus className="h-4 w-4" />
              新增套票
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-lg px-4 pt-4 pb-28">
        {activeTab === 'dashboard' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                使用中套票（{activePasses.length}）
              </h2>
              <button
                type="button"
                onClick={() => setShowBackupModal(true)}
                className="text-xs font-semibold text-slate-400 hover:text-orange-500"
              >
                共用碼：{syncId}
              </button>
            </div>

            {activePasses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-8 text-center dark:border-slate-800 dark:bg-slate-900/50">
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  目前沒有使用中的套票
                </p>
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-sm font-bold text-white"
                >
                  <Plus className="h-4 w-4" />
                  立即新增一張套票
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                {activePasses.map((pass) => (
                  <PassCard
                    key={pass.id}
                    pass={pass}
                    onCheckIn={(p) => setCheckInTarget(p)}
                    onEdit={(p) => setEditingPass(p)}
                    onArchive={handleArchivePass}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'history' && (
          <HistoryView logs={data.logs} onDeleteLog={handleDeleteLog} />
        )}

        {activeTab === 'archive' && (
          <div className="space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              歷史套票（{archivedPasses.length}）
            </h2>
            {archivedPasses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-8 text-center dark:border-slate-800 dark:bg-slate-900/50">
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  已用完或過期的套票可歸檔至此處保存紀錄。
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {archivedPasses.map((pass) => (
                  <PassCard
                    key={pass.id}
                    pass={pass}
                    onRestore={handleRestorePass}
                    onDelete={handleDeletePass}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Undo Toast */}
      {undoState && (
        <div className="fixed right-4 bottom-20 left-4 z-40 mx-auto max-w-lg">
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-white shadow-xl dark:bg-slate-800">
            <span className="text-sm font-medium">
              已記錄 <strong className="font-bold text-orange-400">{undoState.gymName}</strong>{' '}
              {undoState.count === 0 ? '打卡 1 次' : `使用 ${undoState.count} 次`}
            </span>
            <button
              type="button"
              onClick={handleUndoCheckIn}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-orange-500 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-orange-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              撤銷 (Undo)
            </button>
          </div>
        </div>
      )}

      {/* Bottom Navigation */}
      <nav className="fixed right-0 bottom-0 left-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto grid max-w-lg grid-cols-3">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-xs font-bold transition ${
              activeTab === 'dashboard'
                ? 'text-orange-500'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <LayoutGrid className="h-5 w-5" />
            套票首頁
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-xs font-bold transition ${
              activeTab === 'history'
                ? 'text-orange-500'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <History className="h-5 w-5" />
            紀錄與統計
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('archive')}
            className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-xs font-bold transition ${
              activeTab === 'archive'
                ? 'text-orange-500'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Archive className="h-5 w-5" />
            歷史套票
          </button>
        </div>
      </nav>

      {/* Modals */}
      {checkInTarget && (
        <CheckInModal
          pass={checkInTarget}
          onConfirm={handleConfirmCheckIn}
          onClose={() => setCheckInTarget(null)}
        />
      )}

      {(showAddModal || editingPass) && (
        <AddPassModal
          initialPass={editingPass}
          onAdd={handleSavePass}
          onClose={() => {
            setShowAddModal(false);
            setEditingPass(null);
          }}
        />
      )}

      {showBackupModal && (
        <BackupModal
          data={data}
          syncId={syncId}
          cloudEnabled={isFirebaseConfigured}
          syncStatus={syncStatus}
          syncError={syncError}
          onChangeSyncId={handleChangeSyncId}
          onForcePushCloud={() => syncToCloud(data.passes, data.logs)}
          onImport={(imported) => updateAndSync(() => imported)}
          onResetDemo={() => updateAndSync(() => createInitialData())}
          onClose={() => setShowBackupModal(false)}
        />
      )}

      {confirmState && (
        <ConfirmModal
          title={confirmState.title}
          description={confirmState.description}
          confirmLabel={confirmState.confirmLabel}
          destructive={confirmState.destructive}
          onConfirm={confirmState.onConfirm}
          onCancel={() => setConfirmState(null)}
        />
      )}
    </div>
  );
}

export default App;
