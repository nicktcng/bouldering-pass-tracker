import React, { useState } from 'react';
import { Check, Phone, Plus, Tag, X } from 'lucide-react';
import { HK_GYM_PRESETS } from '../data/presets';
import { getT } from '../i18n';
import { BoulderingPass, Language, PassType } from '../types';
import { addDaysISO, addMonthsISO, getTodayISO } from '../utils/date';

interface AddPassModalProps {
  initialPass?: BoulderingPass | null;
  lang: Language;
  onAdd: (pass: BoulderingPass) => void;
  onClose: () => void;
}

export const AddPassModal: React.FC<AddPassModalProps> = ({
  initialPass,
  lang,
  onAdd,
  onClose,
}) => {
  const t = getT(lang);
  const isEditing = Boolean(initialPass);
  const today = getTodayISO();
  const [passType, setPassType] = useState<PassType>(initialPass?.passType ?? 'punch');
  const [gymName, setGymName] = useState(initialPass?.gymName ?? '');
  const [passName, setPassName] = useState(
    initialPass?.passName ?? (lang === 'en' ? '10-Visit Pass' : '10次套票')
  );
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
        setPassName(lang === 'en' ? 'Monthly' : '月票');
        setExpiryDate(addMonthsISO(purchaseDate || today, 1));
      } else {
        setPassName(lang === 'en' ? `${totalUses}-Visit Pass` : `${totalUses}次套票`);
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
      setPassName(lang === 'en' ? `${safeVal}-Visit Pass` : `${safeVal}次套票`);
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
      passName:
        passName.trim() ||
        (passType === 'unlimited'
          ? lang === 'en'
            ? 'Monthly'
            : '月票'
          : lang === 'en'
            ? `${totalUses}-Visit Pass`
            : `${totalUses}次套票`),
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
            {isEditing ? t.editPassTitle : t.addPassTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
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
              {t.typePunch}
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
              {t.typeUnlimited}
            </button>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              {t.hkGymsQuick}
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                {t.gymNameLabel}
              </label>
              <input
                type="text"
                required
                value={gymName}
                onChange={(e) => setGymName(e.target.value)}
                placeholder={t.gymNamePlaceholder}
                className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                {t.passNameLabel}
              </label>
              <input
                type="text"
                value={passName}
                onChange={(e) => {
                  setPassName(e.target.value);
                  setPassNameEdited(true);
                }}
                placeholder={
                  passType === 'unlimited'
                    ? t.passNamePlaceholderUnlimited
                    : t.passNamePlaceholderPunch
                }
                className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300">
              <Phone className="h-4 w-4 text-slate-400" />
              {t.holderPhoneLabel}
            </label>
            <input
              type="tel"
              value={holderPhone}
              onChange={(e) => setHolderPhone(e.target.value)}
              placeholder={t.holderPhonePlaceholder}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300">
              <Tag className="h-4 w-4 text-slate-400" />
              {t.branchesLabel}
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
                placeholder={t.branchPlaceholder}
                className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="button"
                onClick={handleAddBranch}
                className="min-h-[44px] shrink-0 rounded-xl bg-slate-200 px-3.5 text-sm font-bold text-slate-800 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-100"
              >
                {t.addBranchBtn}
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

          <div className="grid min-h-[124px] grid-cols-1 gap-3 sm:grid-cols-2">
            {passType === 'punch' ? (
              <div className="min-w-0">
                <label className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                  {t.totalUsesLabel}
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
                      {cnt} {lang === 'en' ? '' : '次'}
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
                      {t.remainingUsesLabel}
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
                  {t.periodPresetsLabel}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {t.periodPresets.map((opt) => (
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
                  {t.periodPresetsHint}
                </p>
              </div>
            )}

            <div className="min-w-0">
              <label className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                {t.purchasePriceLabel}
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
                    ? t.unitPriceCalc(unitPrice)
                    : t.unitPriceEmpty
                  : priceNum > 0
                    ? t.totalPriceDisplay(priceNum)
                    : ''}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                {t.purchaseDateLabel}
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
                {t.expiryDateInputLabel}
              </label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                required
                className="min-h-[44px] w-full min-w-0 max-w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <div className="mt-1.5 flex gap-1.5">
                {t.quickMonths.map((opt) => (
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
              {isEditing ? t.saveChangesBtn : t.saveNewPassBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
