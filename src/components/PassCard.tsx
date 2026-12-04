import React from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronUp,
  Infinity as InfinityIcon,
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
  index: number;
  isLast: boolean;
  isExpanded: boolean;
  lang: Language;
  onToggleExpand: () => void;
  onCheckIn?: (pass: BoulderingPass) => void;
  onEdit?: (pass: BoulderingPass) => void;
  onArchive?: (passId: string) => void;
  onRestore?: (passId: string) => void;
  onDelete?: (passId: string) => void;
}

const ACTIVE_THEMES = [
  {
    bg: 'bg-[#C8ACFF] text-zinc-950',
    btn: 'bg-zinc-950 text-white hover:bg-zinc-800',
    track: 'bg-zinc-950/15',
    fill: 'bg-zinc-950',
    outlineBtn: 'border-zinc-950/30 text-zinc-950 hover:bg-zinc-950/10',
  },
  {
    bg: 'bg-[#E3FF66] text-zinc-950',
    btn: 'bg-zinc-950 text-white hover:bg-zinc-800',
    track: 'bg-zinc-950/15',
    fill: 'bg-zinc-950',
    outlineBtn: 'border-zinc-950/30 text-zinc-950 hover:bg-zinc-950/10',
  },
  {
    bg: 'bg-[#3B5BFF] text-white',
    btn: 'bg-zinc-950 text-white hover:bg-zinc-800',
    track: 'bg-white/25',
    fill: 'bg-white',
    outlineBtn: 'border-white/35 text-white hover:bg-white/15',
  },
];

const WARNING_THEME = {
  bg: 'bg-[#FF5C35] text-white',
  btn: 'bg-zinc-950 text-white hover:bg-zinc-800',
  track: 'bg-white/25',
  fill: 'bg-white',
  outlineBtn: 'border-white/35 text-white hover:bg-white/15',
};

const ARCHIVE_THEMES = [
  {
    bg: 'bg-[#E5E7EB] text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100',
    btn: 'bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900',
    track: 'bg-zinc-900/15 dark:bg-white/20',
    fill: 'bg-zinc-900 dark:bg-white',
    outlineBtn: 'border-zinc-900/25 text-zinc-900 hover:bg-zinc-900/10 dark:border-white/25 dark:text-white',
  },
  {
    bg: 'bg-[#D8DEE9] text-zinc-900 dark:bg-zinc-800/80 dark:text-zinc-200',
    btn: 'bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900',
    track: 'bg-zinc-900/15 dark:bg-white/20',
    fill: 'bg-zinc-900 dark:bg-white',
    outlineBtn: 'border-zinc-900/25 text-zinc-900 hover:bg-zinc-900/10 dark:border-white/25 dark:text-white',
  },
];

export const PassCard: React.FC<PassCardProps> = ({
  pass,
  index,
  isLast,
  isExpanded,
  lang,
  onToggleExpand,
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
  const hasWarning = !pass.archived && (isEmpty || isLowBalance || isExpired || isExpiringSoon);

  const theme = pass.archived
    ? ARCHIVE_THEMES[index % ARCHIVE_THEMES.length]
    : hasWarning
      ? WARNING_THEME
      : ACTIVE_THEMES[index % ACTIVE_THEMES.length];

  let progressPct = 0;
  let elapsedPct = 0;
  if (isUnlimited) {
    const startMs = new Date(pass.purchaseDate).getTime();
    const endMs = new Date(pass.expiryDate).getTime();
    const totalDays = Math.max(1, Math.round((endMs - startMs) / 86400000));
    progressPct = isExpired ? 0 : Math.max(0, Math.min(100, (daysRemaining / totalDays) * 100));
    elapsedPct = isExpired ? 100 : Math.max(0, Math.min(100, 100 - progressPct));
  } else {
    progressPct =
      pass.totalUses > 0
        ? Math.max(0, Math.min(100, (pass.remainingUses / pass.totalUses) * 100))
        : 0;
  }

  const unitPrice =
    !isUnlimited && pass.totalUses > 0 && pass.purchasePrice > 0
      ? Math.round(pass.purchasePrice / pass.totalUses)
      : 0;

  const rightSummary = isUnlimited
    ? isExpired
      ? t.expiredDays(Math.abs(daysRemaining))
      : daysRemaining === 0
        ? t.expiresToday
        : t.daysLeft(daysRemaining)
    : `${pass.remainingUses} / ${pass.totalUses}`;

  return (
    <div
      onClick={onToggleExpand}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onToggleExpand();
        }
      }}
      className={`relative cursor-pointer select-none transition-all duration-300 ${
        index > 0 ? '-mt-5' : ''
      } ${
        isExpanded || isLast ? 'rounded-[28px]' : 'rounded-t-[28px]'
      } ${theme.bg} ${
        isExpanded ? 'z-10 px-5 pt-5 pb-7 shadow-lg' : 'min-h-[118px] px-5 pt-5 pb-9 shadow-sm'
      }`}
    >
      {/* Top Row: Gym Name + Summary */}
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="min-w-0 truncate text-2xl font-bold tracking-tight">{pass.gymName}</h3>
        <span className="shrink-0 text-sm font-bold tabular-nums opacity-85">{rightSummary}</span>
      </div>

      {/* Collapsed State: 1 uniform row of pills + circular action */}
      {!isExpanded && (
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5 overflow-hidden">
            <span className="shrink-0 rounded-full border border-current/35 px-3 py-1 text-xs font-semibold whitespace-nowrap">
              {pass.passName}
            </span>
            {hasWarning && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-current/45 px-2.5 py-1 text-xs font-bold whitespace-nowrap">
                <AlertTriangle className="h-3 w-3" />
                {isEmpty
                  ? t.usesExhausted
                  : isExpired
                    ? t.expiredDays(Math.abs(daysRemaining))
                    : isLowBalance
                      ? t.lowBalance(pass.remainingUses)
                      : t.expiringSoon(daysRemaining)}
              </span>
            )}
            {!hasWarning && pass.holderPhone && (
              <span className="inline-flex min-w-0 items-center gap-1 truncate rounded-full border border-current/35 px-2.5 py-1 text-xs font-semibold whitespace-nowrap">
                <Phone className="h-3 w-3 shrink-0" />
                {pass.holderPhone}
              </span>
            )}
          </div>

          {!pass.archived && onCheckIn && !isEmpty ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCheckIn(pass);
              }}
              aria-label={isUnlimited ? t.checkInUnlimitedBtn : t.checkInPunchBtn}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full shadow-xs transition active:scale-90 ${theme.btn}`}
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${theme.outlineBtn}`}
            >
              <ArrowRight className="h-4 w-4" />
            </span>
          )}
        </div>
      )}

      {/* Expanded State: Full details + actions */}
      {isExpanded && (
        <div className="mt-3 space-y-4">
          {/* Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full border border-current/35 px-3 py-1 text-xs font-semibold">
              {pass.passName}
            </span>
            {isUnlimited && (
              <span className="inline-flex items-center gap-1 rounded-full border border-current/35 px-3 py-1 text-xs font-semibold">
                <InfinityIcon className="h-3.5 w-3.5" />
                {t.unlimitedAccess}
              </span>
            )}
            {pass.holderPhone && (
              <a
                href={`tel:${pass.holderPhone.replace(/\s+/g, '')}`}
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 rounded-full border border-current/35 px-3 py-1 text-xs font-semibold hover:bg-black/5"
              >
                <Phone className="h-3 w-3" />
                {t.holderPhone}: {pass.holderPhone}
              </a>
            )}
            {hasWarning && (
              <span className="inline-flex items-center gap-1 rounded-full border border-current/50 px-3 py-1 text-xs font-bold">
                <AlertTriangle className="h-3 w-3" />
                {isEmpty
                  ? t.usesExhausted
                  : isExpired
                    ? t.expiredDays(Math.abs(daysRemaining))
                    : isLowBalance
                      ? t.lowBalance(pass.remainingUses)
                      : t.expiringSoon(daysRemaining)}
              </span>
            )}
          </div>

          {/* Progress bar / Timeline Scrubber & Expiry */}
          {isUnlimited ? (
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold opacity-75">
                <span>{pass.purchaseDate}</span>
                <span className="font-bold opacity-100">
                  {isExpired
                    ? t.expiredDays(Math.abs(daysRemaining))
                    : daysRemaining === 0
                      ? t.expiresToday
                      : `${t.daysLeft(daysRemaining)} · ${Math.round(progressPct)}%`}
                </span>
                <span>{pass.expiryDate}</span>
              </div>
              <div className={`relative h-2 w-full rounded-full ${theme.track}`}>
                <div
                  className="h-full rounded-full bg-current/25 transition-all duration-300"
                  style={{ width: `${elapsedPct}%` }}
                />
                <span
                  className={`absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-xs transition-all duration-300 ${theme.fill}`}
                  style={{ left: `${Math.max(4, Math.min(96, elapsedPct))}%` }}
                />
              </div>
              {pass.purchasePrice > 0 && (
                <div className="mt-2 flex justify-end text-xs font-semibold opacity-85">
                  <span>HK${pass.purchasePrice}</span>
                </div>
              )}
            </div>
          ) : (
            <div>
              <div className={`h-2 w-full overflow-hidden rounded-full ${theme.track}`}>
                <div
                  className={`h-full rounded-full transition-all duration-300 ${theme.fill}`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              <div className="mt-2 flex items-center justify-between text-xs font-semibold opacity-85">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  {t.expiryDateLabel}: {pass.expiryDate} ·{' '}
                  {isExpired
                    ? t.expiredDays(Math.abs(daysRemaining))
                    : daysRemaining === 0
                      ? t.expiresToday
                      : t.daysLeft(daysRemaining)}
                </span>
                {unitPrice > 0 && <span>{t.avgPerUse(unitPrice)}</span>}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
            {!pass.archived ? (
              <>
                {isEmpty ? (
                  <button
                    type="button"
                    onClick={() => onArchive?.(pass.id)}
                    className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-bold transition active:scale-[0.98] ${theme.btn}`}
                  >
                    <Archive className="h-4 w-4" />
                    {t.archiveEmptyBtn}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onCheckIn?.(pass)}
                    className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-bold transition active:scale-[0.98] ${theme.btn}`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {isUnlimited ? t.checkInUnlimitedBtn : t.checkInPunchBtn}
                  </button>
                )}

                {onEdit && (
                  <button
                    type="button"
                    onClick={() => onEdit(pass)}
                    title={t.editPass}
                    aria-label={t.editPass}
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition active:scale-95 ${theme.outlineBtn}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                )}
                {onArchive && (
                  <button
                    type="button"
                    onClick={() => onArchive(pass.id)}
                    title={t.archivePass}
                    aria-label={t.archivePass}
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition active:scale-95 ${theme.outlineBtn}`}
                  >
                    <Archive className="h-4 w-4" />
                  </button>
                )}
              </>
            ) : (
              <>
                {onRestore && (
                  <button
                    type="button"
                    onClick={() => onRestore(pass.id)}
                    className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-bold transition active:scale-[0.98] ${theme.btn}`}
                  >
                    <RotateCcw className="h-4 w-4" />
                    {t.restorePass}
                  </button>
                )}
                {onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(pass.id)}
                    title={t.deletePass}
                    aria-label={t.deletePass}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rose-600 text-white transition hover:bg-rose-700 active:scale-95"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              onClick={onToggleExpand}
              aria-label={t.close}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition active:scale-95 ${theme.outlineBtn}`}
            >
              <ChevronUp className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
