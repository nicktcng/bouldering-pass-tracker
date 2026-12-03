import React, { useState } from 'react';
import { Check, Phone, Plus, Tag, X } from 'lucide-react';
import { HK_GYM_PRESETS } from '../data/presets';
import { BoulderingPass, PassType } from '../types';
import { addDaysISO, addMonthsISO, getTodayISO } from '../utils/date';

interface AddPassModalProps {
  initialPass?: BoulderingPass | null;
  onAdd: (pass: BoulderingPass) => void;
  onClose: () => void;
}

export const AddPassModal: React.FC<AddPassModalProps> = ({ initialPass, onAdd, onClose }) => {
  const isEditing = Boolean(initialPass);
  const today = getTodayISO();
  const [passType, setPassType] = useState<PassType>(initialPass?.passType ?? 'punch');
  const [gymName, setGymName] = useState(initialPass?.gymName ?? '');
  const [passName, setPassName] = useState(initialPass?.passName ?? '10次套票');
  const [passNameEdited, setPassNameEdited] = useState(isEditing);
  const [branches, setBranches] = useState<string[]>(initialPass?.branches ?? []);
  const [branchInput, setBranchInput] = useState('');
  const [holderPhone, setHolderPhone] = useState(initialPass?.holderPhone ?? '');
  const [purchaseDate, setPurchaseDate] = useState(initialPass?.purchaseDate ?? today);
  const [totalUses, setTotalUses] = useState(
    initialPass?.totalUses && initialPass.totalUses > 0 ? initialPass.totalUses : 10
  );
  const [remainingUses, setRemainingUses] = useState(
    initialPass ? initialPass.remainingUses : 10
  );
  const [purchasePrice, setPurchasePrice] = useState(
    initialPass ? String(initialPass.purchasePrice) : '1800'
  );
  const [expiryDate, setExpiryDate] = useState(
    initialPass?.expiryDate ?? addMonthsISO(today, 6)
  );

  const priceNum = Number(purchasePrice) || 0;
  const unitPrice =
    passType === 'punch' && totalUses > 0 && priceNum > 0
      ? Math.round(priceNum / totalUses)
      : 0;

  const handlePassTypeChange = (nextType: PassType) => {
    setPassType(nextType);
    if (!passNameEdited) {
      if (nextType === 'unlimited') {
        setPassName('月票');
        setExpiryDate(addMonthsISO(purchaseDate || today, 1));
      } else {
        setPassName(`${totalUses}次套票`);
        setExpiryDate(addMonthsISO(purchaseDate || today, 6));
      }
    }
  };

  const handleSelectPeriodPreset = (
    label: string,
    duration: { months?: number; days?: number }
  ) => {
    const base = purchaseDate || today;
    setPassName(label);
    setPassNameEdited(false);
    if (duration.days) {
      setExpiryDate(addDaysISO(base, duration.days));
    } else if (duration.months) {
      setExpiryDate(addMonthsISO(base, duration.months));
    }
  };

  const handleSelectPreset = (presetGym: string, presetBranches: string[]) => {
    setGymName(presetGym);
    setBranches(presetBranches);
  };

  const handleTotalUsesChange = (val: number) => {
    const safeVal = Math.max(1, val);
    setTotalUses(safeVal);
    if (!isEditing) {
      setRemainingUses(safeVal);
    } else {
      setRemainingUses((prev) => Math.min(safeVal, prev));
    }
    if (!passNameEdited) {
      setPassName(`${safeVal}次套票`);
    }
  };

  const handleAddBranch = () => {
    const trimmed = branchInput.trim();
    if (!trimmed) return;
    if (!branches.includes(trimmed)) {
      setBranches((prev) => [...prev, trimmed]);
    }
    setBranchInput('');
  };

  const handleRemoveBranch = (branch: string) => {
    setBranches((prev) => prev.filter((b) => b !== branch));
  };

  const handleQuickExpiry = (months: number) => {
    const base = purchaseDate || getTodayISO();
    setExpiryDate(addMonthsISO(base, months));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gymName.trim()) return;

    const pendingBranch = branchInput.trim();
    const finalBranches =
      pendingBranch && !branches.includes(pendingBranch)
        ? [...branches, pendingBranch]
        : branches;

    const savedPass: BoulderingPass = {
      id: initialPass?.id ?? `pass-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      passType,
      gymName: gymName.trim(),
      passName: passName.trim() || (passType === 'unlimited' ? '月票' : `${totalUses}次套票`),
      branches: finalBranches,
      holderPhone: holderPhone.trim() || undefined,
      purchaseDate,
      expiryDate,
      totalUses: passType === 'unlimited' ? 0 : totalUses,
      remainingUses:
        passType === 'unlimited'
          ? 0
          : isEditing
            ? Math.max(0, Math.min(totalUses, remainingUses))
            : totalUses,
      purchasePrice: priceNum,
      archived: initialPass?.archived ?? false,
      createdAt: initialPass?.createdAt ?? new Date().toISOString(),
    };

    onAdd(savedPass);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-x-hidden bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-x-hidden overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-5 pb-8 shadow-2xl sm:rounded-3xl sm:pb-6 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {isEditing ? '編輯套票' : '新增攀石套票'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉"
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Pass Type Toggle */}
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => handlePassTypeChange('punch')}
              className={`min-h-[40px] rounded-xl text-sm font-bold transition ${
                passType === 'punch'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              計次套票
            </button>
            <button
              type="button"
              onClick={() => handlePassTypeChange('unlimited')}
              className={`min-h-[40px] rounded-xl text-sm font-bold transition ${
                passType === 'unlimited'
                  ? 'bg-white text-orange-600 shadow-xs dark:bg-slate-900 dark:text-orange-400'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              無限次通行
            </button>
          </div>

          {/* Quick HK Gym Presets */}
          <div>
            <p className="mb-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              常見香港場館快選
            </p>
            <div className="flex flex-wrap gap-1.5">
              {HK_GYM_PRESETS.map((preset) => (
                <button
                  key={preset.gymName}
                  type="button"
                  onClick={() => handleSelectPreset(preset.gymName, preset.branches)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    gymName === preset.gymName
                      ? 'bg-orange-500 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {preset.gymName}
                </button>
              ))}
            </div>
          </div>

          {/* Gym Name & Pass Name */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                場館名稱 *
              </label>
              <input
                type="text"
                required
                value={gymName}
                onChange={(e) => setGymName(e.target.value)}
                placeholder="例如：Just Climb / Crux"
                className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                套票名稱
              </label>
              <input
                type="text"
                value={passName}
                onChange={(e) => {
                  setPassName(e.target.value);
                  setPassNameEdited(true);
                }}
                placeholder={passType === 'unlimited' ? '例如：月票 / Week Pass' : '例如：10次套票'}
                className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          {/* Holder Phone (for Share Pass) */}
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300">
              <Phone className="h-4 w-4 text-slate-400" />
              持票人電話（選填，方便 Share Pass 聯絡）
            </label>
            <input
              type="tel"
              value={holderPhone}
              onChange={(e) => setHolderPhone(e.target.value)}
              placeholder="例如：9123 4567"
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {/* Branch Tags */}
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300">
              <Tag className="h-4 w-4 text-slate-400" />
              適用分店標籤（可多個）
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={branchInput}
                onChange={(e) => setBranchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddBranch();
                  }
                }}
                placeholder="輸入分店後按加入（如：美孚 / 太子）"
                className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="button"
                onClick={handleAddBranch}
                className="min-h-[44px] rounded-xl bg-slate-200 px-3.5 text-sm font-bold text-slate-800 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-100"
              >
                加入
              </button>
            </div>
            {branches.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {branches.map((b) => (
                  <span
                    key={b}
                    className="inline-flex items-center gap-1 rounded-lg bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700 dark:bg-orange-500/15 dark:text-orange-300"
                  >
                    {b}
                    <button
                      type="button"
                      onClick={() => handleRemoveBranch(b)}
                      className="rounded-full p-0.5 hover:bg-orange-200/60 dark:hover:bg-orange-500/30"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Total Uses (punch) OR Period Presets (unlimited) + Price */}
          <div className="grid min-h-[124px] grid-cols-1 gap-3 sm:grid-cols-2">
            {passType === 'punch' ? (
              <div className="min-w-0">
                <label className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                  總次數 *
                </label>
                <div className="mb-2 flex gap-1.5">
                  {[5, 10, 20].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => handleTotalUsesChange(cnt)}
                      className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
                        totalUses === cnt
                          ? 'bg-orange-500 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {cnt} 次
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={1}
                  max={999}
                  required
                  value={totalUses}
                  onChange={(e) => handleTotalUsesChange(Number(e.target.value) || 1)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                {isEditing && (
                  <div className="mt-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                      目前剩餘次數
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={totalUses}
                      value={remainingUses}
                      onChange={(e) =>
                        setRemainingUses(Math.max(0, Math.min(totalUses, Number(e.target.value) || 0)))
                      }
                      className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="min-w-0">
                <label className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                  通行方案快選
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { label: 'Week Pass', days: 7 },
                    { label: '月票', months: 1 },
                    { label: '季票', months: 3 },
                    { label: '半年票', months: 6 },
                    { label: '年票', months: 12 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => handleSelectPeriodPreset(opt.label, opt)}
                      className={`min-h-[38px] rounded-xl px-2 text-xs font-bold transition ${
                        passName === opt.label
                          ? 'bg-orange-500 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                  限期內任爬，打卡唔會扣減次數
                </p>
              </div>
            )}

            <div className="min-w-0">
              <label className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                購買金額（HK$）
              </label>
              <input
                type="number"
                min={0}
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                placeholder="1800"
                className="min-h-[44px] w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <p className="mt-1.5 min-h-[20px] text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {passType === 'punch'
                  ? unitPrice > 0
                    ? `平均每次單價：HK$${unitPrice} / 次`
                    : '輸入金額自動計算單價'
                  : priceNum > 0
                    ? `套票總額：HK$${priceNum}`
                    : ''}
              </p>
            </div>
          </div>

          {/* Purchase Date & Expiry Date */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                開始 / 購買日期
              </label>
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                required
                className="min-h-[44px] w-full min-w-0 max-w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                到期日 *
              </label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                required
                className="min-h-[44px] w-full min-w-0 max-w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <div className="mt-1.5 flex gap-1.5">
                {[
                  { label: '+1 個月', months: 1 },
                  { label: '+3 個月', months: 3 },
                  { label: '+6 個月', months: 6 },
                  { label: '+1 年', months: 12 },
                ].map((opt) => (
                  <button
                    key={opt.months}
                    type="button"
                    onClick={() => handleQuickExpiry(opt.months)}
                    className="flex-1 rounded-lg bg-slate-100 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-orange-500 px-4 py-3 text-base font-bold text-white shadow-md shadow-orange-500/25 transition hover:bg-orange-600 active:scale-[0.98]"
            >
              {isEditing ? <Check className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
              {isEditing ? '儲存修改' : '儲存新套票'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
