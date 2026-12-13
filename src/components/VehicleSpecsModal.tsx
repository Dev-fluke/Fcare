"use client";

import { useState, type FormEvent } from "react";
import { ClipboardList, Pencil, Save, X } from "lucide-react";
import type { Vehicle, VehicleSpecs } from "@/types/vehicle";

interface VehicleSpecsModalProps {
  vehicle: Vehicle;
  onClose: () => void;
  onSaveSpecs: (specs: VehicleSpecs) => Promise<void>;
}

export function VehicleSpecsModal({
  vehicle,
  onClose,
  onSaveSpecs,
}: VehicleSpecsModalProps) {
  const initialSpecs = vehicle.specs ?? {};
  const hasAnySpec = Object.values(initialSpecs).some(
    (v) => typeof v === "string" && v.trim() !== ""
  );

  const [isEditing, setIsEditing] = useState(!hasAnySpec);
  const [specs, setSpecs] = useState<VehicleSpecs>({
    tire_pressure_front: initialSpecs.tire_pressure_front ?? "",
    tire_pressure_rear: initialSpecs.tire_pressure_rear ?? "",
    tire_size_front: initialSpecs.tire_size_front ?? "",
    tire_size_rear: initialSpecs.tire_size_rear ?? "",
    engine_oil: initialSpecs.engine_oil ?? "",
    spark_plug: initialSpecs.spark_plug ?? "",
    battery: initialSpecs.battery ?? "",
    chain_sprocket: initialSpecs.chain_sprocket ?? "",
    fuel_type: initialSpecs.fuel_type ?? "",
    custom_notes: initialSpecs.custom_notes ?? "",
  });
  const [saving, setSaving] = useState(false);

  const isCar = vehicle.vehicle_type === "car";

  function updateField(key: keyof VehicleSpecs, value: string) {
    setSpecs((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      setSaving(true);
      const cleaned: VehicleSpecs = {};
      (Object.keys(specs) as Array<keyof VehicleSpecs>).forEach((k) => {
        const val = specs[k]?.trim();
        if (val) cleaned[k] = val;
      });
      await onSaveSpecs(cleaned);
      setIsEditing(false);
    } finally {
      setSaving(false);
    }
  }

  const displayItems = [
    {
      label: "แรงดันลมยาง (หน้า / หลัง)",
      value:
        specs.tire_pressure_front || specs.tire_pressure_rear
          ? `หน้า ${specs.tire_pressure_front || "-"} • หลัง ${specs.tire_pressure_rear || "-"}`
          : "",
    },
    {
      label: "ขนาดยาง (หน้า / หลัง)",
      value:
        specs.tire_size_front || specs.tire_size_rear
          ? `หน้า ${specs.tire_size_front || "-"} • หลัง ${specs.tire_size_rear || "-"}`
          : "",
    },
    { label: "น้ำมันเครื่อง (เบอร์ / ปริมาณ)", value: specs.engine_oil ?? "" },
    { label: "น้ำมันเชื้อเพลิงประจำ", value: specs.fuel_type ?? "" },
    { label: "เบอร์หัวเทียน", value: specs.spark_plug ?? "" },
    { label: "เบอร์แบตเตอรี่", value: specs.battery ?? "" },
    {
      label: isCar ? "เบอร์กรอง / สายพาน" : "เบอร์โซ่ / สเตอร์",
      value: specs.chain_sprocket ?? "",
    },
  ].filter((item) => item.value.trim() !== "");

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/55 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-orange-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
              <ClipboardList className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                สเปกประจำรถ • {vehicle.name}
              </h2>
              <p className="text-xs text-slate-500">
                จดข้อมูลที่ลืมบ่อย เปิดดูไวตอนเติมลมหรือซื้ออะไหล่
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {!isEditing && (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="inline-flex items-center gap-1 rounded-xl border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-xs font-bold text-orange-700 hover:bg-orange-100"
              >
                <Pencil className="h-3.5 w-3.5" />
                แก้ไข
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {!isEditing ? (
            <div className="space-y-3">
              {displayItems.length === 0 && !specs.custom_notes?.trim() ? (
                <div className="rounded-2xl border border-dashed border-orange-200 py-10 text-center">
                  <p className="text-sm font-semibold text-slate-700">
                    ยังไม่ได้บันทึกสเปกของรถคันนี้
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="mt-3 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600"
                  >
                    เริ่มบันทึกสเปกรถ
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {displayItems.map((item) => (
                      <div
                        key={item.label}
                        className="rounded-2xl border border-orange-100 bg-orange-50/40 p-3"
                      >
                        <div className="text-[11px] font-semibold text-orange-700">
                          {item.label}
                        </div>
                        <div className="mt-1 text-sm font-bold text-slate-900">
                          {item.value}
                        </div>
                      </div>
                    ))}
                  </div>

                  {specs.custom_notes?.trim() && (
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                      <div className="text-[11px] font-semibold text-slate-500">
                        โน้ตสเปกอื่นๆ เพิ่มเติม
                      </div>
                      <p className="mt-1 whitespace-pre-line text-sm text-slate-800">
                        {specs.custom_notes}
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    ลมยางหน้า
                  </span>
                  <input
                    type="text"
                    placeholder={isCar ? "เช่น 32 PSI" : "เช่น 29 PSI"}
                    value={specs.tire_pressure_front ?? ""}
                    onChange={(e) =>
                      updateField("tire_pressure_front", e.target.value)
                    }
                    className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    ลมยางหลัง
                  </span>
                  <input
                    type="text"
                    placeholder={isCar ? "เช่น 32 PSI" : "เช่น 33 PSI"}
                    value={specs.tire_pressure_rear ?? ""}
                    onChange={(e) =>
                      updateField("tire_pressure_rear", e.target.value)
                    }
                    className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    ขนาดยางหน้า
                  </span>
                  <input
                    type="text"
                    placeholder={isCar ? "เช่น 195/65 R15" : "เช่น 80/90-17"}
                    value={specs.tire_size_front ?? ""}
                    onChange={(e) =>
                      updateField("tire_size_front", e.target.value)
                    }
                    className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    ขนาดยางหลัง
                  </span>
                  <input
                    type="text"
                    placeholder={isCar ? "เช่น 195/65 R15" : "เช่น 100/80-17"}
                    value={specs.tire_size_rear ?? ""}
                    onChange={(e) =>
                      updateField("tire_size_rear", e.target.value)
                    }
                    className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    เบอร์ & ปริมาณน้ำมันเครื่อง
                  </span>
                  <input
                    type="text"
                    placeholder={
                      isCar ? "เช่น 5W-30 / 4.0 ลิตร" : "เช่น 10W-40 / 1.0 ลิตร"
                    }
                    value={specs.engine_oil ?? ""}
                    onChange={(e) => updateField("engine_oil", e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    น้ำมันเชื้อเพลิงที่ใช้ประจำ
                  </span>
                  <input
                    type="text"
                    placeholder="เช่น แก๊สโซฮอล์ 95, E20"
                    value={specs.fuel_type ?? ""}
                    onChange={(e) => updateField("fuel_type", e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    เบอร์หัวเทียน
                  </span>
                  <input
                    type="text"
                    placeholder="เช่น NGK CR8E"
                    value={specs.spark_plug ?? ""}
                    onChange={(e) => updateField("spark_plug", e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    เบอร์แบตเตอรี่
                  </span>
                  <input
                    type="text"
                    placeholder={isCar ? "เช่น 45Ah ขั้ว L" : "เช่น YTZ5S 12V 5Ah"}
                    value={specs.battery ?? ""}
                    onChange={(e) => updateField("battery", e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-semibold text-slate-700">
                  {isCar ? "เบอร์กรอง / สายพาน" : "เบอร์โซ่ / สเตอร์"}
                </span>
                <input
                  type="text"
                  placeholder={
                    isCar
                      ? "เช่น กรองน้ำมันเครื่อง เบอร์ ..."
                      : "เช่น โซ่ 428 / สเตอร์ 15-44"
                  }
                  value={specs.chain_sprocket ?? ""}
                  onChange={(e) => updateField("chain_sprocket", e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-orange-500 focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-700">
                  โน้ตสเปกอื่นๆ เพิ่มเติม
                </span>
                <textarea
                  rows={3}
                  placeholder="เช่น เบอร์หลอดไฟหน้า, เลขตัวถัง, เบอร์ผ้าเบรก..."
                  value={specs.custom_notes ?? ""}
                  onChange={(e) => updateField("custom_notes", e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-orange-500 focus:outline-none"
                />
              </label>

              <div className="flex gap-2 pt-1">
                {hasAnySpec && (
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    ยกเลิก
                  </button>
                )}
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex flex-[2] items-center justify-center gap-1.5 rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  {saving ? "กำลังบันทึก..." : "บันทึกสเปกรถ"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
