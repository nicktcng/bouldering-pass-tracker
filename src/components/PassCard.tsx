import React from 'react';
import {
  AlertTriangle,
  Archive,
  Calendar,
  CheckCircle2,
  Infinity as InfinityIcon,
  MapPin,
  MinusCircle,
  Pencil,
  Phone,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { getT } from '../i18n';
import { BoulderingPass, Language } from '../types';
import { getDaysRemaining } from '../utils/date';

interface PassCardProps {
  pass: BoulderingPass;
  lang: Language;
  onCheckIn?: (pass: BoulderingPass) => void;
  onEdit?: (pass: BoulderingPass) => void;
  onArchive?: (passId: string) => void;
  onRestore?: (passId: string) => void;
  onDelete?: (passId: string) => void;
}

export const PassCard: React.FC<PassCardProps> = ({
  pass,
  lang,
  onCheckIn,
  onEdit,
  onArchive,
  onRestore,
  onDelete,
}) => {
  const t = getT(lang);
  const isUnlimited = pass.passType === 'unlimited';
  const daysRemaining = getDaysRemaining(pass.expiryDate);
  const isExpired = daysRemaining < 0;
  const isExpiringSoon = !isExpired && daysRemaining < 14;
  const isEmpty = !isUnlimited && pass.remainingUses <= 0;
  const isLowBalance = !isUnlimited && !isEmpty && pass.remainingUses < 2;

  let progressPct = 0;
  if (isUnlimited) {
    const startMs = new Date(pass.purchaseDate).getTime();
    const endMs = new Date(pass.expiryDate).getTime();
    const totalDays = Math.max(1, Math.round((endMs - startMs) / 86400000));
    progressPct = isExpired ? 0 : Math.max(0, Math.min(100, (daysRemaining / totalDays) * 100));
  } else {
    progressPct =
      pass.totalUses > 0 ? Math.max(0, Math.min(100, (pass.remainingUses / pass.totalUses) * 100)) : 0;
  }

  const unitPrice =
    !isUnlimited && pass.totalUses > 0 && pass.purchasePrice > 0
      ? Math.round(pass.purchasePrice / pass.totalUses)
      : 0;

  let barColor = isUnlimited ? 'bg-sky-500' : 'bg-emerald-500';
  if (isEmpty || isExpired) {
    barColor = 'bg-rose-500';
  } else if (isLowBalance || isExpiringSoon) {
    barColor = 'bg-amber-500';
  }

  return (
    <div
      className={`rounded-2xl border p-4 shadow-sm transition-all ${
        pass.archived
          ? 'border-slate-200 bg-slate-100/80 opacity-85 dark:border-slate-800 dark:bg-slate-900/60'
          : isEmpty || isExpired
            ? 'border-rose-300 bg-white dark:border-rose-500/40 dark:bg-slate-900'
            : isLowBalance || isExpiringSoon
              ? 'border-amber-300 bg-white dark:border-amber-500/40 dark:bg-slate-900'
              : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
      }`}
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              {pass.gymName}
            </h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                isUnlimited
                  ? 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {pass.passName}
            </span>
          </div>

          {(pass.branches.length > 0 || pass.holderPhone) && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {pass.branches.length > 0 && (
                <>
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  {pass.branches.map((branch) => (
                    <span
                      key={branch}
                      className="rounded-md bg-orange-50 px-2 py-0.5 text-xs font-medium text-orange-700 dark:bg-orange-500/15 dark:text-orange-300"
                    >
                      {branch}
                    </span>
                  ))}
                </>
              )}
              {pass.holderPhone && (
                <a
                  href={`tel:${pass.holderPhone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  <Phone className="h-3 w-3 text-slate-400" />
                  {t.holderPhone}: {pass.holderPhone}
                </a>
              )}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {!pass.archived && onEdit && (
            <button
              type="button"
              onClick={() => onEdit(pass)}
              title={t.editPass}
              aria-label={t.editPass}
              className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <Pencil className="h-4 w-4" />
            </button>
          )}
          {!pass.archived && onArchive && (
            <button
              type="button"
              onClick={() => onArchive(pass.id)}
              title={t.archivePass}
              className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <Archive className="h-4 w-4" />
            </button>
          )}
          {pass.archived && onRestore && (
            <button
              type="button"
              onClick={() => onRestore(pass.id)}
              title={t.restorePass}
              className="rounded-xl p-2 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
          {pass.archived && onDelete && (
            <button
              type="button"
              onClick={() => onDelete(pass.id)}
              title={t.deletePass}
              className="rounded-xl p-2 text-rose-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Warning Badges */}
      {!pass.archived && (isEmpty || isLowBalance || isExpired || isExpiringSoon) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {isEmpty && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              {t.usesExhausted}
            </span>
          )}
          {isLowBalance && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              {t.lowBalance(pass.remainingUses)}
            </span>
          )}
          {isExpired && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              {t.expiredDays(Math.abs(daysRemaining))}
            </span>
          )}
          {isExpiringSoon && (
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-1 text-xs font-bold text-orange-800 dark:bg-orange-500/20 dark:text-orange-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              {daysRemaining === 0 ? t.expiresToday : t.expiringSoon(daysRemaining)}
            </span>
          )}
        </div>
      )}

      {/* Progress Section */}
      <div className="mt-4">
        <div className="flex items-baseline justify-between">
          {isUnlimited ? (
            <div className="flex items-center gap-1.5">
              <InfinityIcon className="h-5 w-5 text-sky-500" />
              <span className="text-base font-extrabold text-slate-900 dark:text-white">
                {t.unlimitedAccess}
              </span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.noDeductionHint}
              </span>
            </div>
          ) : (
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                {pass.remainingUses}
              </span>
              <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                / {pass.totalUses} {t.usesUnit}
              </span>
            </div>
          )}

          {isUnlimited && pass.purchasePrice > 0 ? (
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              HK${pass.purchasePrice}
            </span>
          ) : (
            unitPrice > 0 && (
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.avgPerUse(unitPrice)}
              </span>
            )
          )}
        </div>

        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-300 ${barColor}`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Expiry Info */}
      <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5" />
          {t.expiryDateLabel}: {pass.expiryDate}
        </span>
        <span
          className={`font-semibold ${
            isExpired
              ? 'text-rose-600 dark:text-rose-400'
              : isExpiringSoon
                ? 'text-orange-600 dark:text-orange-400'
                : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          {isExpired
            ? t.expiredDays(Math.abs(daysRemaining))
            : daysRemaining === 0
              ? t.expiresToday
              : t.daysLeft(daysRemaining)}
        </span>
      </div>

      {/* Primary Action Button */}
      {!pass.archived && onCheckIn && (
        <div className="mt-4">
          {isEmpty ? (
            <button
              type="button"
              onClick={() => onArchive?.(pass.id)}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm font-bold text-slate-700 transition active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Archive className="h-4 w-4" />
              {t.archiveEmptyBtn}
            </button>
          ) : isUnlimited ? (
            <button
              type="button"
              onClick={() => onCheckIn(pass)}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-3 text-base font-bold text-white shadow-sm shadow-sky-500/25 transition hover:bg-sky-600 active:scale-[0.98]"
            >
              <CheckCircle2 className="h-5 w-5" />
              {t.checkInUnlimitedBtn}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onCheckIn(pass)}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-3 text-base font-bold text-white shadow-sm shadow-orange-500/25 transition hover:bg-orange-600 active:scale-[0.98] dark:bg-orange-500 dark:hover:bg-orange-400"
            >
              <MinusCircle className="h-5 w-5" />
              {t.checkInPunchBtn}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
