import React, { useState } from 'react';
import {
  Calendar,
  Check,
  Infinity as InfinityIcon,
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
  onConfirm: (payload: { date: string; count: number; note?: string }) => void;
  onClose: () => void;
}

export const CheckInModal: React.FC<CheckInModalProps> = ({ pass, lang, onConfirm, onClose }) => {
  const t = getT(lang);
  const isUnlimited = pass.passType === 'unlimited';
  const [date, setDate] = useState(getTodayISO());
  const [count, setCount] = useState(1);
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
      note: note.trim() || undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-x-hidden bg-zinc-950/60 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-md overflow-x-hidden overflow-y-auto overscroll-contain rounded-t-[28px] bg-[#FAFAFA] p-5 pb-8 shadow-2xl sm:rounded-[28px] sm:pb-6 dark:bg-zinc-950"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#FF5C35]">
              {isUnlimited ? t.checkInHeaderUnlimited : t.checkInHeaderPunch}
            </p>
            <h2 className="mt-0.5 text-2xl font-extrabold tracking-tight text-zinc-950 dark:text-white">
              {pass.gymName} · {pass.passName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-200/70 text-zinc-600 transition hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
          >
            <X className="h-4.5 w-4.5" />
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
              <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                <Ticket className="h-4 w-4 text-zinc-400" />
                {t.deductCountLabel}
              </label>
              <div className="flex items-center gap-2">
                <div className="flex flex-1 gap-1.5">
                  {quickCounts.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => handleCountChange(n)}
                      className={`min-h-[44px] flex-1 rounded-2xl text-sm font-bold transition ${
                        count === n
                          ? 'bg-zinc-900 text-white shadow-xs dark:bg-white dark:text-zinc-900'
                          : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                      }`}
                    >
                      {n} {lang === 'en' ? 'x' : '次'}
                    </button>
                  ))}
                </div>

                <div className="flex items-center rounded-2xl border border-zinc-200 bg-zinc-50 p-1 dark:border-zinc-700 dark:bg-zinc-800">
                  <button
                    type="button"
                    onClick={() => handleCountChange(count - 1)}
                    disabled={count <= 1}
                    aria-label="-"
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-zinc-600 hover:bg-white disabled:opacity-35 dark:text-zinc-300 dark:hover:bg-zinc-700"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-8 text-center text-base font-extrabold tabular-nums text-zinc-900 dark:text-white">
                    {count}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCountChange(count + 1)}
                    disabled={count >= maxCount}
                    aria-label="+"
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-zinc-600 hover:bg-white disabled:opacity-35 dark:text-zinc-300 dark:hover:bg-zinc-700"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="min-w-0">
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
              <Calendar className="h-4 w-4 text-zinc-400" />
              {t.climbDateLabel}
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="min-h-[46px] w-full min-w-0 max-w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-3.5 text-base text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
              <StickyNote className="h-4 w-4 text-zinc-400" />
              {t.noteOptionalLabel}
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t.noteOptionalPlaceholder}
              className="min-h-[46px] w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-3.5 text-base text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-zinc-900 px-4 py-3 text-base font-bold text-white shadow-md transition hover:bg-zinc-800 active:scale-[0.98] dark:bg-white dark:text-zinc-900"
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
