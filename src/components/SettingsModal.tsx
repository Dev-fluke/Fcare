"use client";

import { useState, type FormEvent } from "react";
import { Bike, Car, Database, HardDrive, Trash2, X } from "lucide-react";
import { repository } from "@/lib/repository";
import type { UpdateVehicleInput, Vehicle, VehicleType } from "@/types/vehicle";

interface SettingsModalProps {
  vehicle: Vehicle;
  onClose: () => void;
  onUpdateVehicle: (
    id: string,
    input: UpdateVehicleInput,
    photoFile?: File | null
  ) => Promise<void>;
  onDeleteVehicle: (id: string) => Promise<void>;
}

export function SettingsModal({
  vehicle,
  onClose,
  onUpdateVehicle,
  onDeleteVehicle,
}: SettingsModalProps) {
  const [name, setName] = useState(vehicle.name);
  const [vehicleType, setVehicleType] = useState<VehicleType>(
    vehicle.vehicle_type
  );
  const [year, setYear] = useState(vehicle.year ? String(vehicle.year) : "");
  const [alertBeforeKm, setAlertBeforeKm] = useState(
    String(vehicle.alert_before_km)
  );
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      setSaving(true);
      await onUpdateVehicle(
        vehicle.id,
        {
          name: name.trim(),
          vehicle_type: vehicleType,
          year: year.trim() ? Number(year) : null,
          alert_before_km: Math.max(0, Number(alertBeforeKm) || 0),
          ...(removePhoto ? { image_url: null } : {}),
        },
        photoFile
      );
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    const ok = window.confirm(
      `ยืนยันการลบรถ “${vehicle.name}” พร้อมประวัติการซ่อมทั้งหมดใช่หรือไม่?`
    );
    if (!ok) return;
    await onDeleteVehicle(vehicle.id);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">ตั้งค่ารถและระบบ</h2>
            <p className="text-xs text-slate-500">{vehicle.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setVehicleType("motorcycle")}
              className={`flex items-center justify-center gap-2 rounded-xl border py-2 text-sm font-semibold transition ${
                vehicleType === "motorcycle"
                  ? "border-orange-500 bg-orange-500 text-white"
                  : "border-slate-200 bg-white text-slate-700"
              }`}
            >
              <Bike className="h-4 w-4" />
              มอเตอร์ไซค์
            </button>
            <button
              type="button"
              onClick={() => setVehicleType("car")}
              className={`flex items-center justify-center gap-2 rounded-xl border py-2 text-sm font-semibold transition ${
                vehicleType === "car"
                  ? "border-orange-500 bg-orange-500 text-white"
                  : "border-slate-200 bg-white text-slate-700"
              }`}
            >
              <Car className="h-4 w-4" />
              รถยนต์
            </button>
          </div>

          <label className="block">
            <span className="text-xs font-semibold text-slate-700">
              ชื่อรุ่นรถ *
            </span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">ปีรถ</span>
              <input
                type="number"
                inputMode="numeric"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                แจ้งเตือนล่วงหน้า (กม.)
              </span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={alertBeforeKm}
                onChange={(e) => setAlertBeforeKm(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-slate-700">
              เปลี่ยนรูปประจำตัวรถ
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                setPhotoFile(e.target.files?.[0] ?? null);
                setRemovePhoto(false);
              }}
              className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-200 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-300"
            />
            {vehicle.image_url && !photoFile && (
              <label className="flex items-center gap-2 pt-1 text-xs text-rose-600">
                <input
                  type="checkbox"
                  checked={removePhoto}
                  onChange={(e) => setRemovePhoto(e.target.checked)}
                />
                ลบรูปประจำตัวรถปัจจุบัน
              </label>
            )}
          </div>

          <button
            type="submit"
            disabled={saving || !name.trim()}
            className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white transition hover:bg-orange-600 disabled:opacity-50"
          >
            {saving ? "กำลังบันทึก..." : "บันทึกการตั้งค่า"}
          </button>
        </form>

        {/* สถานะฐานข้อมูล */}
        <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
          <div className="flex items-center gap-2 font-bold text-slate-800">
            {repository.mode === "supabase" ? (
              <>
                <Database className="h-4 w-4 text-emerald-600" />
                <span>เชื่อมต่อฐานข้อมูล Supabase แล้ว</span>
              </>
            ) : (
              <>
                <HardDrive className="h-4 w-4 text-amber-600" />
                <span>โหมดทดสอบในเบราว์เซอร์ (LocalStorage)</span>
              </>
            )}
          </div>
          <p className="mt-1 text-slate-500">
            {repository.mode === "supabase"
              ? "ข้อมูลรถ รายการซ่อม และรูปภาพทั้งหมดถูกบันทึกไว้บน Supabase เรียบร้อยแล้ว"
              : "ยังไม่ได้ตั้งค่า NEXT_PUBLIC_SUPABASE_URL ใน .env.local ข้อมูลจึงถูกเก็บชั่วคราวในเบราว์เซอร์นี้ เมื่อตั้งค่า Supabase แล้วจะเชื่อมต่อให้อัตโนมัติ"}
          </p>
        </div>

        {/* ปุ่มลบรถ */}
        <div className="mt-4 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={handleDelete}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
          >
            <Trash2 className="h-4 w-4" />
            ลบรถคันนี้และประวัติทั้งหมด
          </button>
        </div>
      </div>
    </div>
  );
}
