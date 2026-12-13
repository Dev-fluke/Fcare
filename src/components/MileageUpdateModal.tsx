"use client";

import { useState, type FormEvent } from "react";
import { Gauge, X } from "lucide-react";
import { formatNumber } from "@/lib/format";
import type { Vehicle } from "@/types/vehicle";

interface MileageUpdateModalProps {
  vehicle: Vehicle;
  onClose: () => void;
  onSaveMileage: (newMileage: number) => Promise<void>;
}

const QUICK_ADD_STEPS = [10, 50, 100, 500];

export function MileageUpdateModal({
  vehicle,
  onClose,
  onSaveMileage,
}: MileageUpdateModalProps) {
  const [mileageInput, setMileageInput] = useState<string>(
    String(vehicle.current_mileage)
  );
  const [saving, setSaving] = useState(false);

  const parsedValue = Number(mileageInput.replace(/,/g, "").trim());
  const isValid =
    mileageInput.trim() !== "" && !Number.isNaN(parsedValue) && parsedValue >= 0;
  const diff = isValid ? Math.round(parsedValue) - vehicle.current_mileage : 0;

  function handleQuickAdd(delta: number) {
    const base = isValid ? Math.round(parsedValue) : vehicle.current_mileage;
    setMileageInput(String(Math.max(0, base + delta)));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!isValid) return;
    try {
      setSaving(true);
      await onSaveMileage(Math.round(parsedValue));
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-orange-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
              <Gauge className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                อัปเดตเลขไมล์รถ
              </h2>
              <p className="text-xs text-slate-500">
                {vehicle.name} • ปัจจุบัน {formatNumber(vehicle.current_mileage)} กม.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิด"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              เลขไมล์ล่าสุด (กม.)
            </label>
            <div className="relative mt-1.5">
              <input
                type="number"
                inputMode="numeric"
                min={0}
                autoFocus
                required
                value={mileageInput}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setMileageInput(e.target.value)}
                placeholder="กรอกเลขไมล์ล่าสุด"
                className="h-14 w-full rounded-2xl border-2 border-orange-200 bg-orange-50/30 pl-4 pr-12 text-2xl font-bold text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                กม.
              </span>
            </div>

            {isValid && diff !== 0 && (
              <p className="mt-1.5 text-xs font-medium text-orange-600">
                {diff > 0
                  ? `เพิ่มขึ้น +${formatNumber(diff)} กม. จากครั้งล่าสุด`
                  : `ลดลง ${formatNumber(Math.abs(diff))} กม. จากครั้งล่าสุด`}
              </p>
            )}
          </div>

          {/* ปุ่มบวกเลขไมล์ด่วน */}
          <div className="flex items-center gap-1.5">
            {QUICK_ADD_STEPS.map((step) => (
              <button
                key={step}
                type="button"
                onClick={() => handleQuickAdd(step)}
                className="flex-1 rounded-xl border border-orange-200 bg-orange-50/60 py-1.5 text-xs font-semibold text-orange-700 transition hover:bg-orange-100 active:scale-[0.98]"
              >
                +{step}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={!isValid || saving}
              className="col-span-2 rounded-xl bg-orange-500 py-3 text-sm font-bold text-white shadow-xs shadow-orange-500/25 transition hover:bg-orange-600 active:scale-[0.99] disabled:opacity-50"
            >
              {saving ? "กำลังบันทึก..." : "บันทึกเลขไมล์"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
