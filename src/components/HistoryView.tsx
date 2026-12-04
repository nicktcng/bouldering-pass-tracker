import React from 'react';
import { Calendar, Trash2 } from 'lucide-react';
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
  const topGym = Object.entries(gymCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—';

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
      {/* Top 3 Uniform Colour-Block Stat Cards */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-[24px] bg-[#C8ACFF] p-4 text-zinc-950">
          <p className="text-[11px] font-bold opacity-75">{t.monthClimbs}</p>
          <p className="mt-2 text-2xl font-extrabold tabular-nums">
            {thisMonthCount}
            <span className="ml-0.5 text-xs font-bold">{lang === 'en' ? 'x' : '次'}</span>
          </p>
        </div>

        <div className="rounded-[24px] bg-[#E3FF66] p-4 text-zinc-950">
          <p className="text-[11px] font-bold opacity-75">{t.topGym}</p>
          <p className="mt-2 truncate text-base font-extrabold" title={topGym}>
            {topGym}
          </p>
        </div>

        <div className="rounded-[24px] bg-[#FF5C35] p-4 text-white">
          <p className="text-[11px] font-bold opacity-85">{t.avgCost}</p>
          <p className="mt-2 text-xl font-extrabold tabular-nums">
            {avgCost > 0 ? `$${avgCost}` : '—'}
          </p>
        </div>
      </div>

      {/* Timeline */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            {t.timelineTitle(sortedLogs.length)}
          </h2>
        </div>

        {sortedLogs.length === 0 ? (
          <div className="rounded-[24px] border border-dashed border-zinc-300 bg-white/60 p-8 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
            <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">{t.noLogsYet}</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {sortedLogs.map((log) => {
              const usedCount = log.count ?? 1;
              return (
                <div
                  key={log.id}
                  className="flex items-start justify-between gap-3 rounded-[22px] border border-zinc-200/80 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                        <Calendar className="h-3.5 w-3.5" />
                        {log.date}
                      </span>
                      <span className="rounded-full border border-zinc-200 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-600 dark:border-zinc-700 dark:text-zinc-300">
                        {log.passName}
                      </span>
                      {usedCount > 1 && (
                        <span className="rounded-full bg-orange-500/15 px-2.5 py-0.5 text-[11px] font-bold text-orange-600 dark:text-orange-400">
                          -{usedCount} {lang === 'en' ? 'uses' : '次'}
                        </span>
                      )}
                      {log.unitPrice > 0 && (
                        <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          HK${log.unitPrice * usedCount}
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 text-base font-bold text-zinc-900 dark:text-white">
                      {log.gymName}
                    </p>

                    {log.note && (
                      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">{log.note}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteLog(log.id)}
                    title={t.deleteLogTitle(usedCount)}
                    className="shrink-0 rounded-full p-2 text-zinc-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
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
