"use client";

import { useState, type FormEvent } from "react";
import { Bike, Car, Check, Plus, X } from "lucide-react";
import { formatNumber } from "@/lib/format";
import type { CreateVehicleInput, Vehicle, VehicleType } from "@/types/vehicle";

interface VehicleDrawerModalProps {
  isOpen: boolean;
  vehicles: Vehicle[];
  activeVehicleId: string | null;
  onClose: () => void;
  onSelectVehicle: (vehicleId: string) => void;
  onCreateVehicle: (input: CreateVehicleInput, photoFile?: File | null) => Promise<void>;
}

export function VehicleDrawerModal({
  isOpen,
  vehicles,
  activeVehicleId,
  onClose,
  onSelectVehicle,
  onCreateVehicle,
}: VehicleDrawerModalProps) {
  const [showAddForm, setShowAddForm] = useState(vehicles.length === 0);
  const [vehicleType, setVehicleType] = useState<VehicleType>("motorcycle");
  const [name, setName] = useState("");
  const [year, setYear] = useState("");
  const [mileage, setMileage] = useState("0");
  const [seedDefaults, setSeedDefaults] = useState(true);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      setSubmitting(true);
      await onCreateVehicle(
        {
          name: name.trim(),
          vehicle_type: vehicleType,
          year: year.trim() ? Number(year) : null,
          current_mileage: Number(mileage) || 0,
          seed_defaults: seedDefaults,
        },
        photoFile
      );
      setName("");
      setYear("");
      setMileage("0");
      setPhotoFile(null);
      setShowAddForm(false);
      onClose();
    } finally {
      setSubmitting(false);
    }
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
            <h2 className="text-lg font-bold text-slate-900">
              เลือกรถ / เพิ่มรถ
            </h2>
            <p className="text-xs text-slate-500">
              รองรับทั้งมอเตอร์ไซค์และรถยนต์
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* รายการรถที่มีอยู่ */}
        {vehicles.length > 0 && (
          <div className="mt-4 space-y-2">
            {vehicles.map((v) => {
              const isSelected = v.id === activeVehicleId;
              const Icon = v.vehicle_type === "car" ? Car : Bike;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    onSelectVehicle(v.id);
                    onClose();
                  }}
                  className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition ${
                    isSelected
                      ? "border-orange-500 bg-orange-50/70"
                      : "border-slate-200 bg-white hover:bg-orange-50/30"
                  }`}
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100">
                    {v.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={v.image_url}
                        alt={v.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Icon className="h-6 w-6 text-slate-500" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-bold text-slate-900">
                        {v.name}
                        {v.year ? ` ปี ${v.year}` : ""}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {v.vehicle_type === "car" ? "รถยนต์" : "มอเตอร์ไซค์"} • ไมล์{" "}
                      {formatNumber(v.current_mileage)} กม.
                    </div>
                  </div>
                  {isSelected && (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-500 text-white">
                      <Check className="h-4 w-4" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* ปุ่มเปิดฟอร์มเพิ่มรถ */}
        {!showAddForm ? (
          <button
            type="button"
            onClick={() => setShowAddForm(true)}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-orange-300 py-3 text-sm font-semibold text-orange-700 transition hover:border-orange-500 hover:bg-orange-50"
          >
            <Plus className="h-4 w-4" />
            เพิ่มรถคันใหม่
          </button>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="mt-4 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">เพิ่มรถคันใหม่</h3>
              {vehicles.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="text-xs font-medium text-slate-500 hover:text-slate-700"
                >
                  ยกเลิก
                </button>
              )}
            </div>

            {/* เลือกประเภท: มอเตอร์ไซค์ / รถยนต์ */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setVehicleType("motorcycle")}
                className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-semibold transition ${
                  vehicleType === "motorcycle"
                    ? "border-orange-500 bg-orange-500 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-orange-50"
                }`}
              >
                <Bike className="h-4 w-4" />
                มอเตอร์ไซค์
              </button>
              <button
                type="button"
                onClick={() => setVehicleType("car")}
                className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-semibold transition ${
                  vehicleType === "car"
                    ? "border-orange-500 bg-orange-500 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-orange-50"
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
                placeholder={
                  vehicleType === "motorcycle"
                    ? "เช่น CBR 150, PCX 160"
                    : "เช่น Honda Civic, Toyota Yaris"
                }
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">
                  ปีรถ (ค.ศ. หรือ พ.ศ.)
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="เช่น 2004"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-700">
                  เลขไมล์ปัจจุบัน (กม.)
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={mileage}
                  onChange={(e) => setMileage(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                รูปประจำตัวรถ (ไม่บังคับ)
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
                className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-200 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-300"
              />
            </label>

            <label className="flex items-center gap-2 pt-1 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={seedDefaults}
                onChange={(e) => setSeedDefaults(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              สร้างหมวดหมู่ซ่อมบำรุงพื้นฐานให้โดยอัตโนมัติ
            </label>

            <button
              type="submit"
              disabled={submitting || !name.trim()}
              className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white transition hover:bg-orange-600 disabled:opacity-50"
            >
              {submitting ? "กำลังเพิ่มรถ..." : "บันทึกรถคันใหม่"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
