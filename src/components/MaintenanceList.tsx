"use client";

import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  CalendarClock,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Plus,
  Wrench,
} from "lucide-react";
import {
  addMonthsToIsoDate,
  formatNumber,
  formatThaiShortDate,
  getCombinedMaintenanceStatus,
  getDueStatus,
  getProgressPercent,
  getTodayIsoDate,
  type DueStatus,
} from "@/lib/format";
import type {
  GarageRepair,
  MaintenanceCategory,
  RecordCategoryServiceInput,
  Vehicle,
} from "@/types/vehicle";

interface MaintenanceListProps {
  vehicle: Vehicle;
  categories: MaintenanceCategory[];
  pendingRechecks: GarageRepair[];
  onRecordService: (input: RecordCategoryServiceInput) => Promise<void>;
  onMarkRecheckDone: (repairId: string) => Promise<void>;
  onOpenMaintenance: (tab?: "categories" | "garage") => void;
}

const STATUS_ORDER: Record<DueStatus, number> = {
  overdue: 0,
  warning: 1,
  ok: 2,
  untracked: 3,
};

export function MaintenanceList({
  vehicle,
  categories,
  pendingRechecks,
  onRecordService,
  onMarkRecheckDone,
  onOpenMaintenance,
}: MaintenanceListProps) {
  const [quickRecordId, setQuickRecordId] = useState<string | null>(null);
  const [recordDate, setRecordDate] = useState<string>(getTodayIsoDate());
  const [recordMileage, setRecordMileage] = useState<string>("");
  const [recordCost, setRecordCost] = useState<string>("");
  const [recordNote, setRecordNote] = useState<string>("");
  const [recordReceiptFile, setRecordReceiptFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const sortedCategories = [...categories].sort((a, b) => {
    const sa = getCombinedMaintenanceStatus(
      a,
      vehicle.current_mileage,
      vehicle.alert_before_km
    );
    const sb = getCombinedMaintenanceStatus(
      b,
      vehicle.current_mileage,
      vehicle.alert_before_km
    );
    if (STATUS_ORDER[sa.status] !== STATUS_ORDER[sb.status]) {
      return STATUS_ORDER[sa.status] - STATUS_ORDER[sb.status];
    }
    return (sa.remainingKm ?? Infinity) - (sb.remainingKm ?? Infinity);
  });

  function openQuickRecord(cat: MaintenanceCategory) {
    if (quickRecordId === cat.id) {
      setQuickRecordId(null);
      return;
    }
    setQuickRecordId(cat.id);
    setRecordDate(getTodayIsoDate());
    setRecordMileage(String(vehicle.current_mileage));
    setRecordCost("");
    setRecordNote("");
    setRecordReceiptFile(null);
  }

  async function handleQuickRecordSubmit(
    e: FormEvent,
    category: MaintenanceCategory
  ) {
    e.preventDefault();
    const mileage = Number(recordMileage);
    if (Number.isNaN(mileage) || mileage < 0) return;

    try {
      setSubmitting(true);
      await onRecordService({
        category,
        service_date: recordDate || getTodayIsoDate(),
        mileage: Math.round(mileage),
        cost: recordCost.trim() !== "" ? Number(recordCost) : null,
        note: recordNote.trim() || null,
        receipt_file: recordReceiptFile,
      });
      setQuickRecordId(null);
      setRecordReceiptFile(null);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section aria-label="รายการซ่อมบำรุง" className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-base font-bold text-slate-900">รายการซ่อมบำรุง</h2>
        <button
          type="button"
          onClick={() => onOpenMaintenance("categories")}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-orange-600 transition hover:bg-orange-50"
        >
          <Plus className="h-3.5 w-3.5" />
          จัดการหมวดหมู่
        </button>
      </div>

      {/* รายการซ่อมบำรุงตามรอบระยะ (กม. หรือ เดือน) */}
      {sortedCategories.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-orange-200 bg-white px-4 py-10 text-center">
          <Wrench className="mx-auto h-9 w-9 text-orange-300" />
          <p className="mt-2 text-sm font-semibold text-slate-700">
            ยังไม่มีรายการซ่อมบำรุงสำหรับรถคันนี้
          </p>
          <p className="mt-1 text-xs text-slate-500">
            กดปุ่ม “ซ่อมบำรุง” เพื่อเพิ่มหมวดหมู่ เช่น ถ่ายน้ำมันเครื่อง ทุกๆ 1,500 กม. หรือ 6 เดือน
          </p>
          <button
            type="button"
            onClick={() => onOpenMaintenance("categories")}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
          >
            <Plus className="h-4 w-4" />
            เพิ่มหมวดหมู่ซ่อมบำรุง
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {sortedCategories.map((cat) => {
            const { status, remainingKm, remainingDays, dueBy } =
              getCombinedMaintenanceStatus(
                cat,
                vehicle.current_mileage,
                vehicle.alert_before_km
              );
            const progress = getProgressPercent(
              cat.last_done_mileage,
              cat.interval_km,
              vehicle.current_mileage
            );
            const effectiveNextDate =
              cat.next_due_date ??
              addMonthsToIsoDate(cat.last_done_date, cat.interval_months);

            const borderClass =
              status === "overdue"
                ? "border-rose-300 bg-rose-50/40"
                : status === "warning"
                  ? "border-orange-300 bg-orange-50/60"
                  : "border-orange-100 bg-white";

            const badgeClass =
              status === "overdue"
                ? "bg-rose-100 text-rose-700"
                : status === "warning"
                  ? "bg-orange-100 text-orange-800"
                  : status === "ok"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-100 text-slate-600";

            const barClass =
              status === "overdue"
                ? "bg-rose-500"
                : status === "warning"
                  ? "bg-orange-500"
                  : "bg-emerald-500";

            const isQuickOpen = quickRecordId === cat.id;

            let badgeText = "รอบันทึก";
            if (dueBy === "time" && remainingDays !== null) {
              badgeText =
                remainingDays <= 0
                  ? `ครบเวลา (เลย ${formatNumber(Math.abs(remainingDays))} วัน)`
                  : `อีก ${formatNumber(remainingDays)} วัน`;
            } else if (remainingKm !== null) {
              badgeText =
                remainingKm <= 0
                  ? `เลย ${formatNumber(Math.abs(remainingKm))} กม.`
                  : `อีก ${formatNumber(remainingKm)} กม.`;
            }

            const previewNextDate = addMonthsToIsoDate(
              recordDate,
              cat.interval_months
            );

            return (
              <div
                key={cat.id}
                className={`rounded-2xl border p-4 shadow-sm transition ${borderClass}`}
              >
                {/* แถวบน: ชื่อรายการ + ระยะคงเหลือ */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-slate-900">
                      {cat.name}
                    </h3>
                    {cat.last_done_mileage !== null &&
                    cat.next_due_mileage !== null ? (
                      <div className="mt-1.5 space-y-0.5 text-xs text-slate-600 sm:text-sm">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                          <span>
                            เมื่อ{" "}
                            <strong className="font-semibold text-slate-800">
                              {formatThaiShortDate(cat.last_done_date)}
                            </strong>
                          </span>
                          <span>
                            ทำอีกครั้ง{" "}
                            <strong className="font-semibold text-orange-600">
                              {formatNumber(cat.next_due_mileage)}
                            </strong>
                            {effectiveNextDate && (
                              <span className="ml-1 text-xs text-slate-500">
                                หรือ{" "}
                                <strong className="font-semibold text-slate-700">
                                  {formatThaiShortDate(effectiveNextDate)}
                                </strong>
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                          <span>
                            ไมล์ {formatNumber(cat.last_done_mileage)}{" "}
                            <span className="font-medium text-slate-700">
                              (+{formatNumber(cat.interval_km)} กม.
                              {cat.interval_months
                                ? ` / ${cat.interval_months} เดือน`
                                : ""}
                              )
                            </span>
                          </span>
                          {effectiveNextDate &&
                            remainingDays !== null &&
                            dueBy !== "time" && (
                              <span className="inline-flex items-center gap-0.5 text-[11px] text-slate-500">
                                <Clock className="h-3 w-3 text-orange-400" />
                                {remainingDays <= 0
                                  ? `เลยเวลา ${Math.abs(remainingDays)} วัน`
                                  : `เหลือ ${remainingDays} วัน`}
                              </span>
                            )}
                        </div>
                      </div>
                    ) : (
                      <p className="mt-1 text-xs text-slate-500">
                        ทุกระยะ {formatNumber(cat.interval_km)} กม.
                        {cat.interval_months
                          ? ` หรือ ${cat.interval_months} เดือน`
                          : ""}{" "}
                        • ยังไม่เคยบันทึกครั้งล่าสุด
                      </p>
                    )}
                  </div>

                  {/* ป้ายสถานะ อีก ... กม. / วัน */}
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${badgeClass}`}
                    >
                      {status === "overdue" && (
                        <AlertTriangle className="h-3.5 w-3.5" />
                      )}
                      {badgeText}
                    </span>

                    <button
                      type="button"
                      onClick={() => openQuickRecord(cat)}
                      className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-white px-2.5 py-1 text-xs font-semibold text-orange-700 shadow-xs transition hover:border-orange-400 hover:bg-orange-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-orange-500" />
                      {isQuickOpen ? "ปิด" : "บันทึกทำแล้ว"}
                    </button>
                  </div>
                </div>

                {/* Progress Bar ระยะใช้งาน */}
                {cat.last_done_mileage !== null && (
                  <div className="mt-3">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${barClass}`}
                        style={{
                          width: `${
                            dueBy === "time" && status === "overdue"
                              ? 100
                              : progress
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* แบบฟอร์มบันทึกด่วนในตัวการ์ด */}
                {isQuickOpen && (
                  <form
                    onSubmit={(e) => handleQuickRecordSubmit(e, cat)}
                    className="mt-3 space-y-2.5 rounded-xl border border-orange-200 bg-white p-3"
                  >
                    <div className="text-xs font-bold text-slate-700">
                      บันทึกการทำ “{cat.name}” (+{formatNumber(cat.interval_km)}{" "}
                      กม.{cat.interval_months ? ` / ${cat.interval_months} เดือน` : ""})
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-500">
                          วันที่ทำ
                        </span>
                        <input
                          type="date"
                          required
                          value={recordDate}
                          onChange={(e) => setRecordDate(e.target.value)}
                          className="mt-0.5 h-9 w-full rounded-lg border border-slate-300 px-2 text-xs text-slate-900 focus:border-orange-500 focus:outline-none"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-500">
                          เลขไมล์ตอนทำ (กม.)
                        </span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          required
                          value={recordMileage}
                          onChange={(e) => setRecordMileage(e.target.value)}
                          className="mt-0.5 h-9 w-full rounded-lg border border-slate-300 px-2.5 text-xs font-semibold text-slate-900 focus:border-orange-500 focus:outline-none"
                        />
                      </label>
                      <label className="col-span-2 block sm:col-span-1">
                        <span className="text-[11px] font-medium text-slate-500">
                          ค่าใช้จ่าย (ไม่บังคับ)
                        </span>
                        <input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          step="any"
                          placeholder="บาท"
                          value={recordCost}
                          onChange={(e) => setRecordCost(e.target.value)}
                          className="mt-0.5 h-9 w-full rounded-lg border border-slate-300 px-2.5 text-xs text-slate-900 focus:border-orange-500 focus:outline-none"
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      placeholder="หมายเหตุเพิ่มเติม เช่น ยี่ห้อน้ำมันเครื่อง (ไม่บังคับ)"
                      value={recordNote}
                      onChange={(e) => setRecordNote(e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-300 px-2.5 text-xs text-slate-900 focus:border-orange-500 focus:outline-none"
                    />
                    <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-orange-200 bg-orange-50/40 px-2.5 py-2 text-xs text-orange-700 hover:bg-orange-50">
                      <Camera className="h-4 w-4 shrink-0" />
                      <span className="truncate">
                        {recordReceiptFile
                          ? `แนบรูปแล้ว: ${recordReceiptFile.name}`
                          : "แนบรูปใบเสร็จ / ขวดน้ำมัน / อะไหล่ (ไม่บังคับ)"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          setRecordReceiptFile(e.target.files?.[0] ?? null)
                        }
                        className="hidden"
                      />
                    </label>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <span className="text-[11px] text-slate-500">
                        รอบถัดไป:{" "}
                        <strong className="text-orange-600">
                          {recordMileage !== ""
                            ? formatNumber(
                                Number(recordMileage) + cat.interval_km
                              )
                            : "-"}{" "}
                          กม.
                        </strong>
                        {previewNextDate && (
                          <span>
                            {" "}
                            หรือ{" "}
                            <strong className="text-slate-700">
                              {formatThaiShortDate(previewNextDate)}
                            </strong>
                          </span>
                        )}
                      </span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setQuickRecordId(null)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          ยกเลิก
                        </button>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
                        >
                          {submitting ? "กำลังบันทึก..." : "ยืนยันบันทึก"}
                        </button>
                      </div>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* นัดตรวจเช็คจากการซ่อมที่อู่ */}
      {pendingRechecks.length > 0 && (
        <div className="pt-2">
          <div className="mb-2 flex items-center justify-between px-1">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
              <CalendarClock className="h-4 w-4 text-orange-600" />
              นัดตรวจเช็คจากการซ่อมที่อู่
            </h3>
            <button
              type="button"
              onClick={() => onOpenMaintenance("garage")}
              className="text-xs font-semibold text-orange-600 hover:underline"
            >
              ดูประวัติอู่ทั้งหมด
            </button>
          </div>

          <div className="space-y-2.5">
            {pendingRechecks.map((repair) => {
              const { status, remainingKm } = getDueStatus(
                repair.recheck_due_mileage,
                vehicle.current_mileage,
                vehicle.alert_before_km
              );
              const badgeClass =
                status === "overdue"
                  ? "bg-rose-100 text-rose-700"
                  : status === "warning"
                    ? "bg-orange-100 text-orange-800"
                    : "bg-orange-100 text-orange-700";

              return (
                <div
                  key={repair.id}
                  className="rounded-2xl border border-orange-200 bg-orange-50/50 p-3.5 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-orange-700">
                        อู่: {repair.garage_name}
                      </div>
                      <div className="mt-0.5 text-sm font-bold text-slate-900">
                        {repair.description}
                      </div>
                      <div className="mt-1 text-xs text-slate-600">
                        ซ่อมเมื่อ {formatThaiShortDate(repair.service_date)} •
                        ไมล์ {formatNumber(repair.mileage)} (+
                        {formatNumber(repair.recheck_in_km)}) • ตรวจเช็คอีกครั้ง{" "}
                        <strong className="text-slate-900">
                          {formatNumber(repair.recheck_due_mileage)}
                        </strong>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-bold ${badgeClass}`}
                      >
                        {status === "overdue" && remainingKm !== null
                          ? `เลย ${formatNumber(Math.abs(remainingKm))} กม.`
                          : remainingKm !== null
                            ? `อีก ${formatNumber(remainingKm)} กม.`
                            : "-"}
                      </span>

                      <button
                        type="button"
                        onClick={() => onMarkRecheckDone(repair.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-white px-2.5 py-1 text-xs font-semibold text-orange-700 hover:bg-orange-50"
                      >
                        <ClipboardCheck className="h-3.5 w-3.5" />
                        ตรวจเช็คแล้ว
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
