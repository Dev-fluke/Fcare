"use client";

import { Bike, Car, ChevronDown, Gauge, Settings, Wrench } from "lucide-react";
import type { Vehicle } from "@/types/vehicle";

interface TopNavBarProps {
  activeVehicle: Vehicle | null;
  vehicleCount: number;
  overdueCount: number;
  onOpenVehicles: () => void;
  onOpenMileageModal: () => void;
  onOpenMaintenance: () => void;
  onOpenSettings: () => void;
}

export function TopNavBar({
  activeVehicle,
  vehicleCount,
  overdueCount,
  onOpenVehicles,
  onOpenMileageModal,
  onOpenMaintenance,
  onOpenSettings,
}: TopNavBarProps) {
  const VehicleIcon = activeVehicle?.vehicle_type === "car" ? Car : Bike;

  return (
    <header className="sticky top-0 z-30 border-b border-orange-100 bg-white/95 shadow-[0_1px_10px_rgba(249,115,22,0.06)] backdrop-blur">
      <div className="mx-auto max-w-2xl px-3 py-2.5 sm:px-4">
        <div className="flex items-center gap-2">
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

          {/* 2. ปุ่มอัปเดตไมล์รถ (กดแล้วเปิด Pop-up กรอกเลขไมล์) */}
          <button
            type="button"
            onClick={onOpenMileageModal}
            disabled={!activeVehicle}
            className="flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-orange-500 px-3 text-sm font-bold text-white shadow-xs shadow-orange-500/25 transition hover:bg-orange-600 active:scale-[0.98] disabled:opacity-50"
          >
            <Gauge className="h-4 w-4 shrink-0" />
            <span className="truncate">อัปเดตไมล์รถ</span>
          </button>

          {/* 3. ปุ่มซ่อมบำรุง (ไอคอนประแจ) */}
          <button
            type="button"
            onClick={onOpenMaintenance}
            disabled={!activeVehicle}
            title="ซ่อมบำรุง"
            aria-label="ซ่อมบำรุง"
            className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-orange-300 bg-white text-orange-600 transition hover:border-orange-400 hover:bg-orange-50 active:scale-[0.98] disabled:opacity-50"
          >
            <Wrench className="h-5 w-5" />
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
