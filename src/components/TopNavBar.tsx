"use client";

import { useState, type FormEvent } from "react";
import { Bike, Car, Check, ChevronDown, Settings, Wrench } from "lucide-react";
import type { Vehicle } from "@/types/vehicle";

interface TopNavBarProps {
  activeVehicle: Vehicle | null;
  vehicleCount: number;
  overdueCount: number;
  onOpenVehicles: () => void;
  onSaveMileage: (newMileage: number) => Promise<void>;
  onOpenMaintenance: () => void;
  onOpenSettings: () => void;
}

export function TopNavBar({
  activeVehicle,
  vehicleCount,
  overdueCount,
  onOpenVehicles,
  onSaveMileage,
  onOpenMaintenance,
  onOpenSettings,
}: TopNavBarProps) {
  const [draft, setDraft] = useState<{
    vehicleId: string;
    baseMileage: number;
    value: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const mileageInput =
    activeVehicle &&
    draft &&
    draft.vehicleId === activeVehicle.id &&
    draft.baseMileage === activeVehicle.current_mileage
      ? draft.value
      : activeVehicle
        ? String(activeVehicle.current_mileage)
        : "";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!activeVehicle) return;
    const parsed = Number(mileageInput.replace(/,/g, "").trim());
    if (Number.isNaN(parsed) || parsed < 0) return;

    try {
      setSaving(true);
      await onSaveMileage(Math.round(parsed));
      setDraft(null);
      setJustSaved(true);
      window.setTimeout(() => setJustSaved(false), 1800);
    } finally {
      setSaving(false);
    }
  }

  const VehicleIcon = activeVehicle?.vehicle_type === "car" ? Car : Bike;

  return (
    <header className="sticky top-0 z-30 border-b border-orange-100 bg-white/95 shadow-[0_1px_10px_rgba(249,115,22,0.06)] backdrop-blur">
      <div className="mx-auto max-w-2xl px-3 py-2.5 sm:px-4">
        <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
          {/* 1. ปุ่มเลือกรถ / เพิ่มรถ (icon car) */}
          <button
            type="button"
            onClick={onOpenVehicles}
            title="เลือกรถ / เพิ่มรถ"
            className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50/70 px-2.5 text-orange-900 transition hover:border-orange-300 hover:bg-orange-100/70 active:scale-[0.98]"
          >
            <VehicleIcon className="h-5 w-5 text-orange-600" />
            <span className="hidden text-xs font-semibold sm:inline">
              รถ ({vehicleCount})
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-orange-400" />
          </button>

          {/* 2. ช่องกรอกเลขไมล์ล่าสุด + ปุ่มบันทึก */}
          <form
            onSubmit={handleSubmit}
            className="flex min-w-0 flex-1 items-center gap-1.5"
          >
            <div className="relative min-w-0 flex-1">
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={mileageInput}
                onChange={(e) => {
                  if (!activeVehicle) return;
                  setDraft({
                    vehicleId: activeVehicle.id,
                    baseMileage: activeVehicle.current_mileage,
                    value: e.target.value,
                  });
                }}
                disabled={!activeVehicle || saving}
                placeholder="เลขไมล์ล่าสุด"
                aria-label="เลขไมล์ล่าสุด"
                className="h-11 w-full rounded-xl border border-orange-200 bg-white pl-3 pr-9 text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20 disabled:bg-slate-100"
              />
              <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                กม.
              </span>
            </div>
            <button
              type="submit"
              disabled={!activeVehicle || saving || mileageInput.trim() === ""}
              className={`flex h-11 shrink-0 items-center justify-center gap-1 rounded-xl px-3.5 text-sm font-semibold text-white transition active:scale-[0.98] disabled:opacity-50 ${
                justSaved
                  ? "bg-emerald-600 hover:bg-emerald-600"
                  : "bg-orange-500 hover:bg-orange-600 shadow-xs shadow-orange-500/20"
              }`}
            >
              {justSaved ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>แล้ว</span>
                </>
              ) : (
                <span>{saving ? "..." : "บันทึก"}</span>
              )}
            </button>
          </form>

          {/* 3. ปุ่มซ่อมบำรุง */}
          <button
            type="button"
            onClick={onOpenMaintenance}
            disabled={!activeVehicle}
            className="relative flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-orange-300 bg-white px-3 text-sm font-semibold text-orange-600 transition hover:border-orange-400 hover:bg-orange-50 active:scale-[0.98] disabled:opacity-50"
          >
            <Wrench className="h-4 w-4" />
            <span>ซ่อมบำรุง</span>
            {overdueCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[11px] font-bold text-white shadow">
                {overdueCount}
              </span>
            )}
          </button>

          {/* 4. ปุ่มตั้งค่า (เฟือง) */}
          <button
            type="button"
            onClick={onOpenSettings}
            disabled={!activeVehicle}
            title="ตั้งค่ารถและระบบ"
            aria-label="ตั้งค่า"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-orange-200 bg-white text-orange-600 transition hover:bg-orange-50 active:scale-[0.98] disabled:opacity-50"
          >
            <Settings className="h-5 w-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
