import React, { useState } from 'react';
import {
  Calendar,
  Check,
  Infinity as InfinityIcon,
  MapPin,
  Minus,
  Plus,
  StickyNote,
  Ticket,
  X,
} from 'lucide-react';
import { getT } from '../i18n';
import { BoulderingPass, Language } from '../types';
import { getTodayISO } from '../utils/date';

interface CheckInModalProps {
  pass: BoulderingPass;
  lang: Language;
  onConfirm: (payload: { date: string; count: number; branch?: string; note?: string }) => void;
  onClose: () => void;
}

export const CheckInModal: React.FC<CheckInModalProps> = ({ pass, lang, onConfirm, onClose }) => {
  const t = getT(lang);
  const isUnlimited = pass.passType === 'unlimited';
  const [date, setDate] = useState(getTodayISO());
  const [count, setCount] = useState(1);
  const [selectedBranch, setSelectedBranch] = useState<string>(
    pass.branches.length === 1 ? pass.branches[0] : ''
  );
  const [note, setNote] = useState('');

  const maxCount = Math.max(1, pass.remainingUses);
  const quickCounts = [1, 2, 3].filter((n) => n <= maxCount);

  const handleCountChange = (next: number) => {
    setCount(Math.max(1, Math.min(maxCount, next)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm({
      date: date || getTodayISO(),
      count: isUnlimited ? 1 : count,
      branch: selectedBranch.trim() || undefined,
      note: note.trim() || undefined,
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
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-500">
              {isUnlimited ? t.checkInHeaderUnlimited : t.checkInHeaderPunch}
            </p>
            <h2 className="mt-0.5 text-xl font-bold text-slate-900 dark:text-white">
              {pass.gymName} · {pass.passName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {isUnlimited ? (
            <div className="flex items-center gap-2.5 rounded-2xl bg-sky-50 px-3.5 py-3 text-sm font-semibold text-sky-800 dark:bg-sky-500/15 dark:text-sky-300">
              <InfinityIcon className="h-5 w-5 shrink-0 text-sky-500" />
              {t.unlimitedBanner(pass.passName)}
            </div>
          ) : (
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300">
                <Ticket className="h-4 w-4 text-slate-400" />
                {t.deductCountLabel}
              </label>
              <div className="flex items-center gap-2">
                <div className="flex flex-1 gap-1.5">
                  {quickCounts.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => handleCountChange(n)}
                      className={`min-h-[44px] flex-1 rounded-xl text-sm font-bold transition ${
                        count === n
                          ? 'bg-orange-500 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      {n} {lang === 'en' ? 'x' : '次'}
                    </button>
                  ))}
                </div>

                <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => handleCountChange(count - 1)}
                    disabled={count <= 1}
                    aria-label="-"
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-white disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-8 text-center text-base font-extrabold tabular-nums text-slate-900 dark:text-white">
                    {count}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCountChange(count + 1)}
                    disabled={count >= maxCount}
                    aria-label="+"
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-white disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Date */}
          <div className="min-w-0">
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300">
              <Calendar className="h-4 w-4 text-slate-400" />
              {t.climbDateLabel}
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="min-h-[46px] w-full min-w-0 max-w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {/* Branch */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300">
              <MapPin className="h-4 w-4 text-slate-400" />
              {t.branchOptionalLabel}
            </label>
            {pass.branches.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-2">
                {pass.branches.map((branch) => {
                  const active = selectedBranch === branch;
                  return (
                    <button
                      key={branch}
                      type="button"
                      onClick={() => setSelectedBranch(active ? '' : branch)}
                      className={`min-h-[40px] rounded-xl px-3.5 py-1.5 text-sm font-semibold transition ${
                        active
                          ? 'bg-orange-500 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      {branch}
                    </button>
                  );
                })}
              </div>
            )}
            <input
              type="text"
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              placeholder={t.branchOptionalPlaceholder}
              className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {/* Note */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300">
              <StickyNote className="h-4 w-4 text-slate-400" />
              {t.noteOptionalLabel}
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t.noteOptionalPlaceholder}
              className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className={`flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-base font-bold text-white shadow-md transition active:scale-[0.98] ${
                isUnlimited
                  ? 'bg-sky-500 shadow-sky-500/25 hover:bg-sky-600'
                  : 'bg-orange-500 shadow-orange-500/25 hover:bg-orange-600'
              }`}
            >
              <Check className="h-5 w-5" />
              {isUnlimited
                ? t.confirmUnlimitedBtn
                : t.confirmPunchBtn(count, pass.remainingUses, pass.remainingUses - count)}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
