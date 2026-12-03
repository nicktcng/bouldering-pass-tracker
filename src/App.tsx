import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Archive,
  History,
  LayoutGrid,
  Mountain,
  Plus,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { AddPassModal } from './components/AddPassModal';
import { BackupModal } from './components/BackupModal';
import { CheckInModal } from './components/CheckInModal';
import { ConfirmModal } from './components/ConfirmModal';
import { HistoryView } from './components/HistoryView';
import { PassCard } from './components/PassCard';
import { createInitialData } from './data/presets';
import { isFirebaseConfigured } from './firebase';
import { getT } from './i18n';
import { AppData, BoulderingPass, CheckInLog, Language } from './types';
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
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    destructive: boolean;
    onConfirm: () => void;
  } | null>(null);
  const [undoState, setUndoState] = useState<UndoState | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  const lang: Language = data.language === 'en' ? 'en' : 'zh';
  const t = getT(lang);

  const anyModalOpen = Boolean(
    checkInTarget || editingPass || showAddModal || showSettingsModal || confirmState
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

  const handleChangeLanguage = (nextLang: Language) => {
    setData((prev) => ({ ...prev, language: nextLang }));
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
        title: t.confirmArchiveTitle,
        description: t.confirmArchiveDesc(`${target.gymName} · ${target.passName}`, target.remainingUses),
        confirmLabel: t.confirmArchiveBtn,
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
      title: t.confirmDeletePassTitle,
      description: t.confirmDeletePassDesc(
        target ? `${target.gymName} · ${target.passName}` : 'this pass'
      ),
      confirmLabel: t.confirmDeletePassBtn,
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
      title: t.confirmDeleteLogTitle,
      description: t.confirmDeleteLogDesc(targetLog.date, targetLog.gymName, restoreCount),
      confirmLabel: t.confirmDeleteLogBtn,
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

  const syncDotColor = !isFirebaseConfigured
    ? 'bg-slate-400'
    : syncStatus === 'error'
      ? 'bg-rose-500'
      : syncStatus === 'syncing'
        ? 'bg-amber-400'
        : 'bg-emerald-500';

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
                {t.appSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSettingsModal(true)}
              aria-label={t.settings}
              title={t.settings}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <SlidersHorizontal className="h-4.5 w-4.5" />
              <span
                className={`absolute top-1.5 right-1.5 h-2 w-2 rounded-full ring-2 ring-white dark:ring-slate-900 ${syncDotColor}`}
              />
            </button>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="flex h-10 items-center gap-1 rounded-xl bg-orange-500 px-3.5 text-sm font-bold text-white shadow-xs transition hover:bg-orange-600 active:scale-[0.97]"
            >
              <Plus className="h-4 w-4" />
              {t.addPass}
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
                {t.activePasses(activePasses.length)}
              </h2>
              <button
                type="button"
                onClick={() => setShowSettingsModal(true)}
                className="text-xs font-semibold text-slate-400 hover:text-orange-500"
              >
                {t.shareCodeLabel}: {syncId}
              </button>
            </div>

            {activePasses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-8 text-center dark:border-slate-800 dark:bg-slate-900/50">
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  {t.noActivePasses}
                </p>
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-sm font-bold text-white"
                >
                  <Plus className="h-4 w-4" />
                  {t.addFirstPass}
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                {activePasses.map((pass) => (
                  <PassCard
                    key={pass.id}
                    pass={pass}
                    lang={lang}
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
          <HistoryView logs={data.logs} lang={lang} onDeleteLog={handleDeleteLog} />
        )}

        {activeTab === 'archive' && (
          <div className="space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t.archivedPasses(archivedPasses.length)}
            </h2>
            {archivedPasses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-8 text-center dark:border-slate-800 dark:bg-slate-900/50">
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  {t.noArchivedPasses}
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {archivedPasses.map((pass) => (
                  <PassCard
                    key={pass.id}
                    pass={pass}
                    lang={lang}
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
              {t.undoRecorded(undoState.gymName, undoState.count)}
            </span>
            <button
              type="button"
              onClick={handleUndoCheckIn}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-orange-500 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-orange-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t.undoBtn}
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
            {t.tabDashboard}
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
            {t.tabHistory}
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
            {t.tabArchive}
          </button>
        </div>
      </nav>

      {/* Modals */}
      {checkInTarget && (
        <CheckInModal
          pass={checkInTarget}
          lang={lang}
          onConfirm={handleConfirmCheckIn}
          onClose={() => setCheckInTarget(null)}
        />
      )}

      {(showAddModal || editingPass) && (
        <AddPassModal
          initialPass={editingPass}
          lang={lang}
          onAdd={handleSavePass}
          onClose={() => {
            setShowAddModal(false);
            setEditingPass(null);
          }}
        />
      )}

      {showSettingsModal && (
        <BackupModal
          data={data}
          lang={lang}
          syncId={syncId}
          cloudEnabled={isFirebaseConfigured}
          syncStatus={syncStatus}
          syncError={syncError}
          onToggleDark={handleToggleDark}
          onChangeLanguage={handleChangeLanguage}
          onChangeSyncId={handleChangeSyncId}
          onForcePushCloud={() => syncToCloud(data.passes, data.logs)}
          onImport={(imported) =>
            updateAndSync((prev) => ({
              ...imported,
              language: prev.language ?? imported.language,
            }))
          }
          onResetDemo={() =>
            updateAndSync((prev) => ({
              ...createInitialData(),
              darkMode: prev.darkMode,
              language: prev.language,
            }))
          }
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {confirmState && (
        <ConfirmModal
          title={confirmState.title}
          description={confirmState.description}
          confirmLabel={confirmState.confirmLabel}
          cancelLabel={t.cancelBtn}
          destructive={confirmState.destructive}
          onConfirm={confirmState.onConfirm}
          onCancel={() => setConfirmState(null)}
        />
      )}
    </div>
  );
}

export default App;
