import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Archive,
  History,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Ticket,
  X,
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
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedPassId, setExpandedPassId] = useState<string | null | undefined>(undefined);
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
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', data.darkMode ? '#09090b' : '#FAFAFA');
    }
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
    setExpandedPassId(savedPass.id);
  };

  const handleConfirmCheckIn = (payload: { date: string; count: number; note?: string }) => {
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
          setExpandedPassId(null);
          setConfirmState(null);
        },
      });
      return;
    }

    updateAndSync((prev) => ({
      ...prev,
      passes: prev.passes.map((p) => (p.id === passId ? { ...p, archived: true } : p)),
    }));
    setExpandedPassId(null);
  };

  const handleRestorePass = (passId: string) => {
    updateAndSync((prev) => ({
      ...prev,
      passes: prev.passes.map((p) => (p.id === passId ? { ...p, archived: false } : p)),
    }));
    setExpandedPassId(null);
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
        setExpandedPassId(null);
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

  const q = searchQuery.trim().toLowerCase();
  const activePasses = data.passes
    .filter((p) => !p.archived)
    .filter(
      (p) => !q || p.gymName.toLowerCase().includes(q) || p.passName.toLowerCase().includes(q)
    )
    .sort((a, b) => Number(a.passType === 'unlimited') - Number(b.passType === 'unlimited'));

  const archivedPasses = data.passes.filter((p) => p.archived);

  const resolvedExpandedPassId =
    expandedPassId === undefined
      ? activePasses[activePasses.length - 1]?.id ?? null
      : expandedPassId;

  const resolvedArchiveExpandedId =
    expandedPassId === undefined
      ? archivedPasses[archivedPasses.length - 1]?.id ?? null
      : expandedPassId;

  const syncDotColor = !isFirebaseConfigured
    ? 'bg-zinc-400'
    : syncStatus === 'error'
      ? 'bg-rose-500'
      : syncStatus === 'syncing'
        ? 'bg-amber-400'
        : 'bg-emerald-500';

  const headerTitle =
    activeTab === 'dashboard'
      ? 'BoulderPass'
      : activeTab === 'history'
        ? t.historyTitle
        : t.archiveTitle;

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-zinc-950 transition-colors dark:bg-zinc-950 dark:text-zinc-100">
      {/* Frozen Top Header */}
      <header className="fixed top-0 right-0 left-0 z-30 bg-[#FAFAFA]/90 pt-[env(safe-area-inset-top)] backdrop-blur-md dark:bg-zinc-950/90">
        {/* Ensure white iOS status bar text stays readable in light mode */}
        {!data.darkMode && (
          <div className="fixed top-0 right-0 left-0 z-40 h-[env(safe-area-inset-top)] bg-zinc-950" />
        )}
        <div className="mx-auto flex max-w-lg items-center justify-between px-5 pt-4 pb-3">
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-950 dark:text-white">
            {headerTitle}
          </h1>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSettingsModal(true)}
              aria-label={t.settings}
              title={t.settings}
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <Settings className="h-4.5 w-4.5" />
              <span
                className={`absolute top-1.5 right-1.5 h-2 w-2 rounded-full ring-2 ring-white dark:ring-zinc-900 ${syncDotColor}`}
              />
            </button>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              aria-label={t.addPass}
              title={t.addPass}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-950 text-white shadow-sm transition hover:bg-zinc-800 active:scale-95 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-lg px-4 pt-[calc(4.75rem+env(safe-area-inset-top))] pb-32">
        {activeTab === 'dashboard' && (
          <div className="space-y-4">
            {/* Full-Width Pill Search Bar */}
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="min-h-[44px] w-full rounded-full bg-zinc-200/70 pr-10 pl-10 text-sm font-medium text-zinc-900 placeholder:text-zinc-500 focus:bg-zinc-200/90 focus:outline-none dark:bg-zinc-900 dark:text-white dark:placeholder:text-zinc-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={t.close}
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-zinc-400 hover:text-zinc-700"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Stacked Wallet Accordion */}
            {activePasses.length === 0 ? (
              <div className="rounded-[28px] border border-dashed border-zinc-300 bg-white/70 p-8 text-center dark:border-zinc-800 dark:bg-zinc-900/50">
                <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                  {q ? t.noSearchMatches : t.noActivePasses}
                </p>
                {!q && (
                  <button
                    type="button"
                    onClick={() => setShowAddModal(true)}
                    className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-zinc-950 px-5 py-2 text-sm font-bold text-white dark:bg-white dark:text-zinc-950"
                  >
                    <Plus className="h-4 w-4" />
                    {t.addFirstPass}
                  </button>
                )}
              </div>
            ) : (
              <div>
                {activePasses.map((pass, index) => (
                  <PassCard
                    key={pass.id}
                    pass={pass}
                    index={index}
                    isLast={index === activePasses.length - 1}
                    isExpanded={resolvedExpandedPassId === pass.id}
                    lang={lang}
                    onToggleExpand={() =>
                      setExpandedPassId(resolvedExpandedPassId === pass.id ? null : pass.id)
                    }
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
            {archivedPasses.length === 0 ? (
              <div className="rounded-[28px] border border-dashed border-zinc-300 bg-white/70 p-8 text-center dark:border-zinc-800 dark:bg-zinc-900/50">
                <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                  {t.noArchivedPasses}
                </p>
              </div>
            ) : (
              <div>
                {archivedPasses.map((pass, index) => (
                  <PassCard
                    key={pass.id}
                    pass={pass}
                    index={index}
                    isLast={index === archivedPasses.length - 1}
                    isExpanded={resolvedArchiveExpandedId === pass.id}
                    lang={lang}
                    onToggleExpand={() =>
                      setExpandedPassId(resolvedArchiveExpandedId === pass.id ? null : pass.id)
                    }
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
        <div className="fixed right-4 bottom-24 left-4 z-40 mx-auto max-w-lg">
          <div className="flex items-center justify-between gap-3 rounded-full bg-zinc-900 px-4 py-3 text-white shadow-xl dark:bg-zinc-800">
            <span className="pl-1 text-sm font-medium">
              {t.undoRecorded(undoState.gymName, undoState.count)}
            </span>
            <button
              type="button"
              onClick={handleUndoCheckIn}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-orange-500 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-orange-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t.undoBtn}
            </button>
          </div>
        </div>
      )}

      {/* Floating Dark Charcoal Pill Bottom Navigation */}
      <nav className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-30 w-[calc(100%-2rem)] max-w-xs -translate-x-1/2 rounded-full border border-white/10 bg-zinc-900/95 px-2 py-1.5 shadow-2xl backdrop-blur-md">
        <div className="grid grid-cols-3">
          <button
            type="button"
            onClick={() => {
              setActiveTab('dashboard');
              setExpandedPassId(undefined);
            }}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-bold transition ${
              activeTab === 'dashboard'
                ? 'bg-white/15 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Ticket className="h-4.5 w-4.5" />
            {t.tabDashboard}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('history');
              setExpandedPassId(undefined);
            }}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-bold transition ${
              activeTab === 'history'
                ? 'bg-white/15 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <History className="h-4.5 w-4.5" />
            {t.tabHistory}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('archive');
              setExpandedPassId(undefined);
            }}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-bold transition ${
              activeTab === 'archive'
                ? 'bg-white/15 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Archive className="h-4.5 w-4.5" />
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
          onArchive={(id) => {
            setEditingPass(null);
            handleArchivePass(id);
          }}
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
