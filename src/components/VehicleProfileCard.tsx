"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Bike, Camera, Car, Gauge } from "lucide-react";
import { formatNumber } from "@/lib/format";
import type { Vehicle } from "@/types/vehicle";

interface VehicleProfileCardProps {
  vehicle: Vehicle;
  overdueCount: number;
  warningCount: number;
  onUploadPhoto: (file: File) => Promise<void>;
}

export function VehicleProfileCard({
  vehicle,
  overdueCount,
  warningCount,
  onUploadPhoto,
}: VehicleProfileCardProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      await onUploadPhoto(file);
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  const VehicleIcon = vehicle.vehicle_type === "car" ? Car : Bike;
  const typeLabel = vehicle.vehicle_type === "car" ? "รถยนต์" : "มอเตอร์ไซค์";

  return (
    <section aria-label="ข้อมูลรถที่เลือก">
      {/* แถบชื่อรถเล็กๆ ด้านบนการ์ดตามแบบร่าง */}
      <div className="mb-1.5 flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <VehicleIcon className="h-3.5 w-3.5 text-orange-500" />
          <span>{typeLabel}</span>
          <span>•</span>
          <span className="font-semibold text-orange-700">{vehicle.name}</span>
        </div>

        <div className="flex items-center gap-1.5">
          {overdueCount > 0 && (
            <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
              เลยกำหนด {overdueCount}
            </span>
          )}
          {warningCount > 0 && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
              ใกล้ครบ {warningCount}
            </span>
          )}
        </div>
      </div>

      {/* การ์ด Profile รถ */}
      <div className="rounded-2xl border border-orange-200/80 border-t-4 border-t-orange-500 bg-white p-4 shadow-sm shadow-orange-500/5">
        <div className="flex items-center gap-4">
          {/* รูป Profile วงกลม กดเปลี่ยนรูปได้ */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              title="แตะเพื่อเปลี่ยนรูปรถ"
              className="group relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-orange-200 bg-orange-50/70 transition hover:border-orange-500"
            >
              {vehicle.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={vehicle.image_url}
                  alt={vehicle.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center text-orange-500">
                  <VehicleIcon className="h-8 w-8" />
                  <span className="mt-0.5 text-[10px] font-semibold">Profile</span>
                </div>
              )}

              <span className="absolute inset-0 flex items-center justify-center bg-orange-600/55 text-white opacity-0 transition group-hover:opacity-100">
                <Camera className="h-5 w-5" />
              </span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {/* ชื่อรุ่น + ปี + เลขไมล์ปัจจุบัน */}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              {vehicle.name}
              {vehicle.year ? (
                <span className="ml-2 font-semibold text-slate-600">
                  ปี {vehicle.year}
                </span>
              ) : null}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-lg bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-800">
                <Gauge className="h-3.5 w-3.5 text-orange-600" />
                <span>ไมล์ปัจจุบัน:</span>
                <span className="text-orange-950">
                  {formatNumber(vehicle.current_mileage)} กม.
                </span>
              </div>
              {uploading && (
                <span className="text-xs text-orange-600">กำลังอัปโหลดรูป...</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
