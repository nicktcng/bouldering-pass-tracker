import React, { useState } from 'react';
import { Calendar, Check, MapPin, StickyNote, X } from 'lucide-react';
import { BoulderingPass } from '../types';
import { getTodayISO } from '../utils/date';

interface CheckInModalProps {
  pass: BoulderingPass;
  onConfirm: (payload: { date: string; branch?: string; note?: string }) => void;
  onClose: () => void;
}

export const CheckInModal: React.FC<CheckInModalProps> = ({ pass, onConfirm, onClose }) => {
  const [date, setDate] = useState(getTodayISO());
  const [selectedBranch, setSelectedBranch] = useState<string>(
    pass.branches.length === 1 ? pass.branches[0] : ''
  );
  const [note, setNote] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm({
      date: date || getTodayISO(),
      branch: selectedBranch.trim() || undefined,
      note: note.trim() || undefined,
    });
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
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-500">
              打卡扣數 Check-in
            </p>
            <h2 className="mt-0.5 text-xl font-bold text-slate-900 dark:text-white">
              {pass.gymName} · {pass.passName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉"
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Date */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300">
              <Calendar className="h-4 w-4 text-slate-400" />
              攀石日期
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {/* Branch */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300">
              <MapPin className="h-4 w-4 text-slate-400" />
              分店（選填）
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
              placeholder="輸入或點選分店名稱"
              className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {/* Note */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300">
              <StickyNote className="h-4 w-4 text-slate-400" />
              備註（選填）
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="例如：V4 路線、同朋友一齊爬"
              className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-orange-500 px-4 py-3 text-base font-bold text-white shadow-md shadow-orange-500/25 transition hover:bg-orange-600 active:scale-[0.98]"
            >
              <Check className="h-5 w-5" />
              確認打卡（剩餘 {pass.remainingUses} → {pass.remainingUses - 1} 次）
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
