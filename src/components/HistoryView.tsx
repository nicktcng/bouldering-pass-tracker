import React from 'react';
import { Calendar, Coins, Flame, MapPin, Trash2, Trophy } from 'lucide-react';
import { getT } from '../i18n';
import { CheckInLog, Language } from '../types';
import { getTodayISO, isSameMonth } from '../utils/date';

interface HistoryViewProps {
  logs: CheckInLog[];
  lang: Language;
  onDeleteLog: (logId: string) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({ logs, lang, onDeleteLog }) => {
  const t = getT(lang);
  const today = getTodayISO();

  const sortedLogs = [...logs].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt.localeCompare(a.createdAt);
  });

  const thisMonthCount = logs
    .filter((l) => isSameMonth(l.date, today))
    .reduce((sum, l) => sum + (l.count ?? 1), 0);

  const gymCounts = logs.reduce<Record<string, number>>((acc, log) => {
    acc[log.gymName] = (acc[log.gymName] || 0) + (log.count ?? 1);
    return acc;
  }, {});
  const topGym =
    Object.entries(gymCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—';

  const pricedLogs = logs.filter((l) => l.unitPrice > 0);
  const totalPricedCount = pricedLogs.reduce((sum, l) => sum + (l.count ?? 1), 0);
  const avgCost =
    totalPricedCount > 0
      ? Math.round(
          pricedLogs.reduce((sum, l) => sum + l.unitPrice * (l.count ?? 1), 0) /
            totalPricedCount
        )
      : 0;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Flame className="h-3.5 w-3.5 text-orange-500" />
            {t.monthClimbs}
          </div>
          <p className="mt-1.5 text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
            {thisMonthCount}
            <span className="ml-1 text-xs font-medium text-slate-400">
              {lang === 'en' ? 'x' : '次'}
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Trophy className="h-3.5 w-3.5 text-amber-500" />
            {t.topGym}
          </div>
          <p className="mt-1.5 truncate text-base font-bold text-slate-900 dark:text-white" title={topGym}>
            {topGym}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Coins className="h-3.5 w-3.5 text-emerald-500" />
            {t.avgCost}
          </div>
          <p className="mt-1.5 text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
            {avgCost > 0 ? `$${avgCost}` : '—'}
          </p>
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t.timelineTitle(sortedLogs.length)}
          </h2>
        </div>

        {sortedLogs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-8 text-center dark:border-slate-800 dark:bg-slate-900/40">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              {t.noLogsYet}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {sortedLogs.map((log) => {
              const usedCount = log.count ?? 1;
              return (
                <div
                  key={log.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        <Calendar className="h-3.5 w-3.5" />
                        {log.date}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {log.passName}
                      </span>
                      {usedCount > 1 && (
                        <span className="rounded-md bg-orange-500/15 px-2 py-0.5 text-xs font-bold text-orange-600 dark:text-orange-400">
                          -{usedCount} {lang === 'en' ? 'uses' : '次'}
                        </span>
                      )}
                      {log.unitPrice > 0 && (
                        <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          HK${log.unitPrice * usedCount}
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="text-base font-bold text-slate-900 dark:text-white">
                        {log.gymName}
                      </span>
                      {log.branch && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-orange-50 px-2 py-0.5 text-xs font-medium text-orange-700 dark:bg-orange-500/15 dark:text-orange-300">
                          <MapPin className="h-3 w-3" />
                          {log.branch}
                        </span>
                      )}
                    </div>

                    {log.note && (
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{log.note}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteLog(log.id)}
                    title={t.deleteLogTitle(usedCount)}
                    className="shrink-0 rounded-xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
