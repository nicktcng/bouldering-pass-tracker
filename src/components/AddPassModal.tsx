import React, { useState } from 'react';
import { Archive, Check, Phone, Plus, X } from 'lucide-react';
import { HK_GYM_PRESETS } from '../data/presets';
import { getT } from '../i18n';
import { BoulderingPass, Language, PassType } from '../types';
import { addDaysISO, addMonthsISO, getTodayISO } from '../utils/date';

interface AddPassModalProps {
  initialPass?: BoulderingPass | null;
  lang: Language;
  onAdd: (pass: BoulderingPass) => void;
  onArchive?: (passId: string) => void;
  onClose: () => void;
}

export const AddPassModal: React.FC<AddPassModalProps> = ({
  initialPass,
  lang,
  onAdd,
  onArchive,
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

  const handleQuickExpiry = (months: number) => {
    const base = purchaseDate || getTodayISO();
    setExpiryDate(addMonthsISO(base, months));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gymName.trim()) return;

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
      className="fixed inset-0 z-50 flex items-end justify-center overflow-x-hidden bg-zinc-950/60 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-x-hidden overflow-y-auto overscroll-contain rounded-t-[28px] bg-[#FAFAFA] p-5 pb-8 shadow-2xl sm:rounded-[28px] sm:pb-6 dark:bg-zinc-950"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-extrabold tracking-tight text-zinc-950 dark:text-white">
            {isEditing ? t.editPassTitle : t.addPassTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-200/70 text-zinc-600 transition hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-zinc-100 p-1 dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => handlePassTypeChange('punch')}
              className={`min-h-[40px] rounded-xl text-sm font-bold transition ${
                passType === 'punch'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-900 dark:text-white'
                  : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400'
              }`}
            >
              {t.typePunch}
            </button>
            <button
              type="button"
              onClick={() => handlePassTypeChange('unlimited')}
              className={`min-h-[40px] rounded-xl text-sm font-bold transition ${
                passType === 'unlimited'
                  ? 'bg-white text-orange-600 shadow-xs dark:bg-zinc-900 dark:text-orange-400'
                  : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400'
              }`}
            >
              {t.typeUnlimited}
            </button>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
              {t.hkGymsQuick}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {HK_GYM_PRESETS.map((presetGym) => (
                <button
                  key={presetGym}
                  type="button"
                  onClick={() => setGymName(presetGym)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    gymName === presetGym
                      ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900'
                      : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                  }`}
                >
                  {presetGym}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                {t.gymNameLabel}
              </label>
              <input
                type="text"
                required
                value={gymName}
                onChange={(e) => setGymName(e.target.value)}
                placeholder={t.gymNamePlaceholder}
                className="min-h-[46px] w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-3.5 text-base text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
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
                className="min-h-[46px] w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-3.5 text-base text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
              <Phone className="h-4 w-4 text-zinc-400" />
              {t.holderPhoneLabel}
            </label>
            <input
              type="tel"
              value={holderPhone}
              onChange={(e) => setHolderPhone(e.target.value)}
              placeholder={t.holderPhonePlaceholder}
              className="min-h-[44px] w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-3.5 text-base text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            />
          </div>

          <div className="grid min-h-[124px] grid-cols-1 gap-3 sm:grid-cols-2">
            {passType === 'punch' ? (
              <div className="min-w-0">
                <label className="mb-1 block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                  {t.totalUsesLabel}
                </label>
                <div className="mb-2 flex gap-1.5">
                  {[5, 10, 20].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => handleTotalUsesChange(cnt)}
                      className={`flex-1 rounded-xl py-1.5 text-xs font-bold transition ${
                        totalUses === cnt
                          ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900'
                          : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300'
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
                  className="min-h-[44px] w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-3.5 text-base text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
                {isEditing && (
                  <div className="mt-2">
                    <label className="mb-1 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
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
                      className="min-h-[40px] w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="min-w-0">
                <label className="mb-1 block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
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
                          ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900'
                          : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {t.periodPresetsHint}
                </p>
              </div>
            )}

            <div className="min-w-0">
              <label className="mb-1 block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                {t.purchasePriceLabel}
              </label>
              <input
                type="number"
                min={0}
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                placeholder="1800"
                className="min-h-[44px] w-full min-w-0 rounded-2xl border border-zinc-200 bg-zinc-50 px-3.5 text-base text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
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
              <label className="mb-1 block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                {t.purchaseDateLabel}
              </label>
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                required
                className="min-h-[44px] w-full min-w-0 max-w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                {t.expiryDateInputLabel}
              </label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                required
                className="min-h-[44px] w-full min-w-0 max-w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              />
              <div className="mt-1.5 flex gap-1.5">
                {t.quickMonths.map((opt) => (
                  <button
                    key={opt.months}
                    type="button"
                    onClick={() => handleQuickExpiry(opt.months)}
                    className="flex-1 rounded-xl bg-zinc-100 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              type="submit"
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-zinc-900 px-4 py-3 text-base font-bold text-white shadow-md transition hover:bg-zinc-800 active:scale-[0.98] dark:bg-white dark:text-zinc-900"
            >
              {isEditing ? <Check className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
              {isEditing ? t.saveChangesBtn : t.saveNewPassBtn}
            </button>

            {isEditing && initialPass && onArchive && !initialPass.archived && (
              <button
                type="button"
                onClick={() => onArchive(initialPass.id)}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-zinc-200/70 px-4 py-2.5 text-sm font-bold text-zinc-700 transition hover:bg-zinc-200 active:scale-[0.98] dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
              >
                <Archive className="h-4 w-4" />
                {t.archivePass}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
