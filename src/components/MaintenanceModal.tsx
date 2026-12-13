"use client";

import { useState, type FormEvent } from "react";
import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  History,
  Image as ImageIcon,
  Pencil,
  Plus,
  Store,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import {
  addMonthsToIsoDate,
  formatCurrency,
  formatNumber,
  formatThaiMediumDate,
  getTodayIsoDate,
} from "@/lib/format";
import type {
  CreateCategoryInput,
  CreateGarageRepairInput,
  GarageRepair,
  MaintenanceCategory,
  MaintenanceLog,
  RecordCategoryServiceInput,
  UpdateCategoryInput,
  UpdateGarageRepairInput,
  Vehicle,
} from "@/types/vehicle";

interface MaintenanceModalProps {
  initialTab: "categories" | "garage";
  vehicle: Vehicle;
  categories: MaintenanceCategory[];
  logs: MaintenanceLog[];
  repairs: GarageRepair[];
  onClose: () => void;
  onCreateCategory: (input: CreateCategoryInput) => Promise<void>;
  onUpdateCategory: (id: string, input: UpdateCategoryInput) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
  onRecordService: (input: RecordCategoryServiceInput) => Promise<void>;
  onDeleteLog: (id: string) => Promise<void>;
  onCreateRepair: (input: CreateGarageRepairInput) => Promise<void>;
  onUpdateRepair: (id: string, input: UpdateGarageRepairInput) => Promise<void>;
  onDeleteRepair: (id: string) => Promise<void>;
  onPreviewReceipt: (url: string, title?: string) => void;
}

export function MaintenanceModal({
  initialTab,
  vehicle,
  categories,
  logs,
  repairs,
  onClose,
  onCreateCategory,
  onUpdateCategory,
  onDeleteCategory,
  onRecordService,
  onDeleteLog,
  onCreateRepair,
  onUpdateRepair,
  onDeleteRepair,
  onPreviewReceipt,
}: MaintenanceModalProps) {
  const [activeTab, setActiveTab] = useState<"categories" | "garage">(initialTab);

  // ---------- Category CRUD state ----------
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState("");
  const [catInterval, setCatInterval] = useState("1500");
  const [catIntervalMonths, setCatIntervalMonths] = useState("");
  const [catLastDate, setCatLastDate] = useState("");
  const [catLastMileage, setCatLastMileage] = useState("");
  const [catSaving, setCatSaving] = useState(false);

  // ---------- Record Service state inside modal ----------
  const [recordingCat, setRecordingCat] = useState<MaintenanceCategory | null>(null);
  const [serviceDate, setServiceDate] = useState(getTodayIsoDate());
  const [serviceMileage, setServiceMileage] = useState(String(vehicle.current_mileage));
  const [serviceCost, setServiceCost] = useState("");
  const [serviceNote, setServiceNote] = useState("");
  const [serviceReceiptFile, setServiceReceiptFile] = useState<File | null>(null);

  // ---------- Garage Repair Form state ----------
  const [editingRepairId, setEditingRepairId] = useState<string | null>(null);
  const [repairDate, setRepairDate] = useState(getTodayIsoDate());
  const [repairMileage, setRepairMileage] = useState(String(vehicle.current_mileage));
  const [garageName, setGarageName] = useState("");
  const [repairDesc, setRepairDesc] = useState("");
  const [repairCost, setRepairCost] = useState("");
  const [recheckInKm, setRecheckInKm] = useState("");
  const [repairReceiptFile, setRepairReceiptFile] = useState<File | null>(null);
  const [repairExistingReceipt, setRepairExistingReceipt] = useState<string | null>(null);
  const [removeRepairReceipt, setRemoveRepairReceipt] = useState(false);
  const [repairSaving, setRepairSaving] = useState(false);

  // -------------------- Category Handlers --------------------

  function resetCategoryForm() {
    setEditingCatId(null);
    setCatName("");
    setCatInterval("1500");
    setCatIntervalMonths("");
    setCatLastDate("");
    setCatLastMileage("");
  }

  function startEditCategory(cat: MaintenanceCategory) {
    setEditingCatId(cat.id);
    setCatName(cat.name);
    setCatInterval(String(cat.interval_km));
    setCatIntervalMonths(
      cat.interval_months !== null ? String(cat.interval_months) : ""
    );
    setCatLastDate(cat.last_done_date ?? "");
    setCatLastMileage(
      cat.last_done_mileage !== null ? String(cat.last_done_mileage) : ""
    );
  }

  async function handleCategorySubmit(e: FormEvent) {
    e.preventDefault();
    const interval = Number(catInterval);
    if (!catName.trim() || Number.isNaN(interval) || interval <= 0) return;

    const monthsVal =
      catIntervalMonths.trim() !== "" && Number(catIntervalMonths) > 0
        ? Math.round(Number(catIntervalMonths))
        : null;
    const lastMileageVal =
      catLastMileage.trim() !== "" ? Number(catLastMileage) : null;
    const lastDateVal = catLastDate.trim() !== "" ? catLastDate : null;

    try {
      setCatSaving(true);
      if (editingCatId) {
        const nextDue =
          lastMileageVal !== null
            ? Math.round(lastMileageVal) + Math.round(interval)
            : null;
        const nextDueDate = addMonthsToIsoDate(lastDateVal, monthsVal);
        await onUpdateCategory(editingCatId, {
          name: catName.trim(),
          interval_km: Math.round(interval),
          interval_months: monthsVal,
          last_done_date: lastDateVal,
          last_done_mileage:
            lastMileageVal !== null ? Math.round(lastMileageVal) : null,
          next_due_mileage: nextDue,
          next_due_date: nextDueDate,
        });
      } else {
        await onCreateCategory({
          vehicle_id: vehicle.id,
          name: catName.trim(),
          interval_km: Math.round(interval),
          interval_months: monthsVal,
          last_done_date: lastDateVal,
          last_done_mileage:
            lastMileageVal !== null ? Math.round(lastMileageVal) : null,
        });
      }
      resetCategoryForm();
    } finally {
      setCatSaving(false);
    }
  }

  async function handleDeleteCategoryClick(cat: MaintenanceCategory) {
    const ok = window.confirm(`ต้องการลบหมวดหมู่ “${cat.name}” ใช่หรือไม่?`);
    if (!ok) return;
    await onDeleteCategory(cat.id);
    if (editingCatId === cat.id) resetCategoryForm();
  }

  async function handleRecordServiceSubmit(e: FormEvent) {
    e.preventDefault();
    if (!recordingCat) return;
    const mileageVal = Number(serviceMileage);
    if (Number.isNaN(mileageVal) || mileageVal < 0) return;

    try {
      setCatSaving(true);
      await onRecordService({
        category: recordingCat,
        service_date: serviceDate || getTodayIsoDate(),
        mileage: Math.round(mileageVal),
        cost: serviceCost.trim() !== "" ? Number(serviceCost) : null,
        note: serviceNote.trim() || null,
        receipt_file: serviceReceiptFile,
      });
      setRecordingCat(null);
      setServiceCost("");
      setServiceNote("");
      setServiceReceiptFile(null);
    } finally {
      setCatSaving(false);
    }
  }

  // -------------------- Garage Repair Handlers --------------------

  function resetRepairForm() {
    setEditingRepairId(null);
    setRepairDate(getTodayIsoDate());
    setRepairMileage(String(vehicle.current_mileage));
    setGarageName("");
    setRepairDesc("");
    setRepairCost("");
    setRecheckInKm("");
    setRepairReceiptFile(null);
    setRepairExistingReceipt(null);
    setRemoveRepairReceipt(false);
  }

  function startEditRepair(r: GarageRepair) {
    setEditingRepairId(r.id);
    setRepairDate(r.service_date);
    setRepairMileage(String(r.mileage));
    setGarageName(r.garage_name);
    setRepairDesc(r.description);
    setRepairCost(String(r.cost));
    setRecheckInKm(r.recheck_in_km !== null ? String(r.recheck_in_km) : "");
    setRepairReceiptFile(null);
    setRepairExistingReceipt(r.receipt_url);
    setRemoveRepairReceipt(false);
  }

  async function handleRepairSubmit(e: FormEvent) {
    e.preventDefault();
    if (!garageName.trim() || !repairDesc.trim()) return;
    const mileageVal = Number(repairMileage) || 0;
    const costVal = Number(repairCost) || 0;
    const recheckVal =
      recheckInKm.trim() !== "" && Number(recheckInKm) > 0
        ? Math.round(Number(recheckInKm))
        : null;

    try {
      setRepairSaving(true);
      if (editingRepairId) {
        await onUpdateRepair(editingRepairId, {
          service_date: repairDate || getTodayIsoDate(),
          mileage: Math.round(mileageVal),
          garage_name: garageName.trim(),
          description: repairDesc.trim(),
          cost: costVal,
          recheck_in_km: recheckVal,
          receipt_file: repairReceiptFile,
          ...(removeRepairReceipt && !repairReceiptFile
            ? { receipt_url: null }
            : {}),
        });
      } else {
        await onCreateRepair({
          vehicle_id: vehicle.id,
          service_date: repairDate || getTodayIsoDate(),
          mileage: Math.round(mileageVal),
          garage_name: garageName.trim(),
          description: repairDesc.trim(),
          cost: costVal,
          recheck_in_km: recheckVal,
          receipt_file: repairReceiptFile,
        });
      }
      resetRepairForm();
    } finally {
      setRepairSaving(false);
    }
  }

  async function handleDeleteRepairClick(r: GarageRepair) {
    const ok = window.confirm(
      `ต้องการลบบันทึกการซ่อมที่ “${r.garage_name}” ใช่หรือไม่?`
    );
    if (!ok) return;
    await onDeleteRepair(r.id);
    if (editingRepairId === r.id) resetRepairForm();
  }

  const totalGarageCost = repairs.reduce((sum, r) => sum + Number(r.cost || 0), 0);
  const previewRecheckDue =
    recheckInKm.trim() !== "" && Number(recheckInKm) > 0
      ? (Number(repairMileage) || 0) + Number(recheckInKm)
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/55 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              ซ่อมบำรุง • {vehicle.name}
            </h2>
            <p className="text-xs text-slate-500">
              จัดการหมวดหมู่ตามระยะ/เวลา และบันทึกการซ่อมที่อู่พร้อมรูปใบเสร็จ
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

        {/* Tab Switcher */}
        <div className="grid grid-cols-2 gap-2 border-b border-orange-100 bg-orange-50/50 px-5 py-2.5">
          <button
            type="button"
            onClick={() => setActiveTab("categories")}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition sm:text-sm ${
              activeTab === "categories"
                ? "bg-orange-500 text-white shadow-xs"
                : "bg-white text-slate-600 hover:bg-orange-50 hover:text-orange-700"
            }`}
          >
            <Wrench className="h-4 w-4" />
            หมวดหมู่ซ่อม ({categories.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("garage")}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition sm:text-sm ${
              activeTab === "garage"
                ? "bg-orange-500 text-white shadow-xs"
                : "bg-white text-slate-600 hover:bg-orange-50 hover:text-orange-700"
            }`}
          >
            <Store className="h-4 w-4" />
            บันทึกซ่อมที่อู่ ({repairs.length})
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {activeTab === "categories" ? (
            <div className="space-y-5">
              {/* ฟอร์มเพิ่ม / แก้ไขหมวดหมู่ซ่อม */}
              <form
                onSubmit={handleCategorySubmit}
                className="space-y-3 rounded-2xl border border-orange-200/80 bg-orange-50/40 p-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    {editingCatId
                      ? "แก้ไขหมวดหมู่ซ่อมบำรุง"
                      : "เพิ่มหมวดหมู่ซ่อมบำรุงใหม่"}
                  </h3>
                  {editingCatId && (
                    <button
                      type="button"
                      onClick={resetCategoryForm}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-700"
                    >
                      ยกเลิกแก้ไข
                    </button>
                  )}
                </div>

                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    ชื่อหมวดหมู่ซ่อม *
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="เช่น ถ่ายน้ำมันเครื่อง, ตั้งโซ่, ผ้าเบรก"
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="text-xs font-semibold text-slate-700">
                      ทุกๆ (กม.) *
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      required
                      placeholder="1500"
                      value={catInterval}
                      onChange={(e) => setCatInterval(e.target.value)}
                      className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900 focus:border-orange-500 focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold text-slate-700">
                      หรือทุกๆ (เดือน){" "}
                      <span className="font-normal text-slate-400">
                        (ไม่บังคับ)
                      </span>
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      placeholder="เช่น 6"
                      value={catIntervalMonths}
                      onChange={(e) => setCatIntervalMonths(e.target.value)}
                      className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900 focus:border-orange-500 focus:outline-none"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600">
                      วันที่ทำครั้งล่าสุด (ไม่บังคับ)
                    </span>
                    <input
                      type="date"
                      value={catLastDate}
                      onChange={(e) => setCatLastDate(e.target.value)}
                      className="mt-1 h-9 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-900 focus:border-orange-500 focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600">
                      เลขไมล์ตอนทำล่าสุด (ไม่บังคับ)
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      placeholder={`เช่น ${vehicle.current_mileage}`}
                      value={catLastMileage}
                      onChange={(e) => setCatLastMileage(e.target.value)}
                      className="mt-1 h-9 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-900 focus:border-orange-500 focus:outline-none"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={catSaving || !catName.trim()}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white transition hover:bg-orange-600 disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  {catSaving
                    ? "กำลังบันทึก..."
                    : editingCatId
                      ? "บันทึกการแก้ไขหมวดหมู่"
                      : "เพิ่มหมวดหมู่ซ่อม"}
                </button>
              </form>

              {/* ฟอร์มย่อยสำหรับกด "บันทึกทำแล้ว" */}
              {recordingCat && (
                <form
                  onSubmit={handleRecordServiceSubmit}
                  className="space-y-3 rounded-2xl border border-emerald-300 bg-emerald-50/70 p-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-emerald-900">
                      บันทึกทำรายการ: {recordingCat.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setRecordingCat(null)}
                      className="text-xs font-semibold text-emerald-700 hover:underline"
                    >
                      ปิด
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <label className="block">
                      <span className="text-xs font-medium text-emerald-900">
                        วันที่ทำ
                      </span>
                      <input
                        type="date"
                        required
                        value={serviceDate}
                        onChange={(e) => setServiceDate(e.target.value)}
                        className="mt-1 h-9 w-full rounded-lg border border-emerald-300 bg-white px-2 text-xs"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-emerald-900">
                        เลขไมล์ (กม.)
                      </span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        required
                        value={serviceMileage}
                        onChange={(e) => setServiceMileage(e.target.value)}
                        className="mt-1 h-9 w-full rounded-lg border border-emerald-300 bg-white px-2.5 text-xs font-semibold"
                      />
                    </label>
                    <label className="col-span-2 block sm:col-span-1">
                      <span className="text-xs font-medium text-emerald-900">
                        ค่าใช้จ่าย (บาท)
                      </span>
                      <input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="any"
                        placeholder="ไม่บังคับ"
                        value={serviceCost}
                        onChange={(e) => setServiceCost(e.target.value)}
                        className="mt-1 h-9 w-full rounded-lg border border-emerald-300 bg-white px-2.5 text-xs"
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    placeholder="หมายเหตุ (ไม่บังคับ)"
                    value={serviceNote}
                    onChange={(e) => setServiceNote(e.target.value)}
                    className="h-9 w-full rounded-lg border border-emerald-300 bg-white px-2.5 text-xs"
                  />
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-emerald-300 bg-white px-2.5 py-2 text-xs text-emerald-800 hover:bg-emerald-50">
                    <Camera className="h-4 w-4 shrink-0" />
                    <span className="truncate">
                      {serviceReceiptFile
                        ? `แนบรูปแล้ว: ${serviceReceiptFile.name}`
                        : "แนบรูปใบเสร็จ / อะไหล่ (ไม่บังคับ)"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        setServiceReceiptFile(e.target.files?.[0] ?? null)
                      }
                      className="hidden"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={catSaving}
                    className="w-full rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    ยืนยันบันทึก (รอบถัดไป{" "}
                    {formatNumber(
                      (Number(serviceMileage) || 0) + recordingCat.interval_km
                    )}{" "}
                    กม.)
                  </button>
                </form>
              )}

              {/* รายการหมวดหมู่ทั้งหมด */}
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                  รายการหมวดหมู่ทั้งหมด ({categories.length})
                </h3>
                {categories.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-400">
                    ยังไม่มีหมวดหมู่ซ่อมบำรุง
                  </p>
                ) : (
                  <div className="space-y-2">
                    {categories.map((cat) => (
                      <div
                        key={cat.id}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-slate-900">
                            {cat.name}
                          </div>
                          <div className="text-xs text-slate-500">
                            ทุกๆ{" "}
                            <strong className="text-slate-700">
                              {formatNumber(cat.interval_km)} กม.
                            </strong>
                            {cat.interval_months && (
                              <span>
                                {" "}
                                หรือ{" "}
                                <strong className="text-orange-600">
                                  {cat.interval_months} เดือน
                                </strong>
                              </span>
                            )}
                            {cat.next_due_mileage !== null && (
                              <span>
                                {" "}
                                • รอบถัดไป {formatNumber(cat.next_due_mileage)} กม.
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setRecordingCat(cat);
                              setServiceDate(getTodayIsoDate());
                              setServiceMileage(String(vehicle.current_mileage));
                              setServiceCost("");
                              setServiceNote("");
                              setServiceReceiptFile(null);
                            }}
                            title="บันทึกทำแล้ว"
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">ทำแล้ว</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditCategory(cat)}
                            title="แก้ไขหมวดหมู่"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCategoryClick(cat)}
                            title="ลบหมวดหมู่"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* ประวัติการทำตามหมวดหมู่ล่าสุด */}
              {logs.length > 0 && (
                <div className="pt-1">
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-500">
                    <History className="h-3.5 w-3.5" />
                    ประวัติการบำรุงรักษาล่าสุด ({logs.length})
                  </h3>
                  <div className="space-y-1.5">
                    {logs.slice(0, 10).map((log) => (
                      <div
                        key={log.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-slate-800">
                            {log.category_name}
                          </span>
                          <span className="mx-1.5 text-slate-400">•</span>
                          <span className="text-slate-600">
                            {formatThaiMediumDate(log.service_date)}
                          </span>
                          <span className="mx-1.5 text-slate-400">•</span>
                          <span className="font-medium text-slate-700">
                            {formatNumber(log.mileage)} กม.
                          </span>
                          {log.cost !== null && (
                            <span className="ml-1.5 text-emerald-700">
                              ({formatCurrency(log.cost)})
                            </span>
                          )}
                          {log.note && (
                            <div className="mt-0.5 text-[11px] text-slate-500">
                              {log.note}
                            </div>
                          )}
                          {log.receipt_url && (
                            <button
                              type="button"
                              onClick={() =>
                                onPreviewReceipt(
                                  log.receipt_url!,
                                  `${log.category_name} (${formatThaiMediumDate(log.service_date)})`
                                )
                              }
                              className="mt-1 inline-flex items-center gap-1 rounded-md bg-orange-100/70 px-2 py-0.5 text-[11px] font-semibold text-orange-700 hover:bg-orange-100"
                            >
                              <ImageIcon className="h-3 w-3" />
                              ดูรูปใบเสร็จ
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteLog(log.id)}
                          title="ลบประวัติ"
                          className="shrink-0 p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* -------------------- TAB 2: บันทึกการซ่อมที่อู่ -------------------- */
            <div className="space-y-5">
              <form
                onSubmit={handleRepairSubmit}
                className="space-y-3 rounded-2xl border border-orange-200/80 bg-orange-50/40 p-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    {editingRepairId
                      ? "แก้ไขบันทึกการซ่อมที่อู่"
                      : "บันทึกการซ่อมที่อู่ (กรณีอื่นๆ ตามอาการรถ)"}
                  </h3>
                  {editingRepairId && (
                    <button
                      type="button"
                      onClick={resetRepairForm}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-700"
                    >
                      ยกเลิกแก้ไข
                    </button>
                  )}
                </div>

                {/* วันที่ + เลขไมล์ตอนซ่อม */}
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="text-xs font-semibold text-slate-700">
                      วันที่ซ่อม *
                    </span>
                    <input
                      type="date"
                      required
                      value={repairDate}
                      onChange={(e) => setRepairDate(e.target.value)}
                      className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-slate-700">
                      เลขไมล์ตอนซ่อม (กม.) *
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      required
                      value={repairMileage}
                      onChange={(e) => setRepairMileage(e.target.value)}
                      className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900 focus:border-orange-500 focus:outline-none"
                    />
                  </label>
                </div>

                {/* 3.1 ชื่ออู่ */}
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    ชื่ออู่ *
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="เช่น อู่ช่างเอก, ศูนย์ฮอนด้า"
                    value={garageName}
                    onChange={(e) => setGarageName(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
                  />
                </label>

                {/* 3.1.1 รายละเอียดที่ซ่อมบำรุง */}
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    รายละเอียดที่ซ่อมบำรุง *
                  </span>
                  <textarea
                    required
                    rows={3}
                    placeholder="เช่น เปลี่ยนซีลโช้คหน้า, ตั้งวาล์ว, เปลี่ยนลูกปืนล้อหลัง..."
                    value={repairDesc}
                    onChange={(e) => setRepairDesc(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
                  />
                </label>

                {/* 3.1.2 ค่าซ่อมบำรุง & 3.1.3 ตรวจเช็คอีกครั้งในอีก ... กม. */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-semibold text-slate-700">
                      ค่าซ่อมบำรุง (บาท) *
                    </span>
                    <input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="any"
                      required
                      placeholder="เช่น 850"
                      value={repairCost}
                      onChange={(e) => setRepairCost(e.target.value)}
                      className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900 focus:border-orange-500 focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold text-slate-700">
                      ตรวจเช็คอีกครั้งในอีก ... กม.{" "}
                      <span className="font-normal text-slate-400">
                        (ไม่บังคับ)
                      </span>
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      placeholder="เช่น 500"
                      value={recheckInKm}
                      onChange={(e) => setRecheckInKm(e.target.value)}
                      className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
                    />
                  </label>
                </div>

                {/* แนบรูปใบเสร็จ / อะไหล่ */}
                <div className="space-y-1">
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-orange-300 bg-white px-3 py-2.5 text-xs font-medium text-orange-700 hover:bg-orange-50">
                    <Camera className="h-4 w-4 shrink-0" />
                    <span className="truncate">
                      {repairReceiptFile
                        ? `เลือกรูปใหม่แล้ว: ${repairReceiptFile.name}`
                        : repairExistingReceipt && !removeRepairReceipt
                          ? "เปลี่ยนรูปใบเสร็จ / อะไหล่"
                          : "แนบรูปใบเสร็จ / อะไหล่ (ไม่บังคับ)"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        setRepairReceiptFile(e.target.files?.[0] ?? null);
                        setRemoveRepairReceipt(false);
                      }}
                      className="hidden"
                    />
                  </label>
                  {repairExistingReceipt && !repairReceiptFile && (
                    <label className="flex items-center gap-2 text-xs text-rose-600">
                      <input
                        type="checkbox"
                        checked={removeRepairReceipt}
                        onChange={(e) => setRemoveRepairReceipt(e.target.checked)}
                      />
                      ลบรูปใบเสร็จเดิม
                    </label>
                  )}
                </div>

                {previewRecheckDue !== null && (
                  <p className="rounded-lg bg-orange-100/80 px-3 py-1.5 text-xs text-orange-800">
                    ระบบจะแจ้งเตือนให้ตรวจเช็คอีกครั้งที่ไมล์{" "}
                    <strong>{formatNumber(previewRecheckDue)} กม.</strong>{" "}
                    บนหน้าหลัก
                  </p>
                )}

                <button
                  type="submit"
                  disabled={
                    repairSaving || !garageName.trim() || !repairDesc.trim()
                  }
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white transition hover:bg-orange-600 disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  {repairSaving
                    ? "กำลังบันทึก..."
                    : editingRepairId
                      ? "บันทึกการแก้ไข"
                      : "บันทึกการซ่อมที่อู่"}
                </button>
              </form>

              {/* ประวัติการซ่อมที่อู่ */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    ประวัติการซ่อมที่อู่ ({repairs.length})
                  </h3>
                  {repairs.length > 0 && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                      รวม {formatCurrency(totalGarageCost)}
                    </span>
                  )}
                </div>

                {repairs.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-400">
                    ยังไม่มีประวัติการซ่อมที่อู่
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {repairs.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-2xl border border-slate-200 bg-white p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span className="text-sm font-bold text-slate-900">
                                {r.garage_name}
                              </span>
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
                                {formatCurrency(r.cost)}
                              </span>
                            </div>
                            <p className="mt-1 whitespace-pre-line text-xs text-slate-700 sm:text-sm">
                              {r.description}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-500">
                              <span>{formatThaiMediumDate(r.service_date)}</span>
                              <span>•</span>
                              <span>ไมล์ {formatNumber(r.mileage)} กม.</span>
                              {r.recheck_due_mileage !== null && (
                                <>
                                  <span>•</span>
                                  <span
                                    className={`font-semibold ${
                                      r.recheck_done
                                        ? "text-emerald-600 line-through"
                                        : "text-orange-600"
                                    }`}
                                  >
                                    ตรวจเช็คอีก {formatNumber(r.recheck_in_km)}{" "}
                                    กม. (ที่ไมล์{" "}
                                    {formatNumber(r.recheck_due_mileage)})
                                  </span>
                                </>
                              )}
                            </div>

                            {r.receipt_url && (
                              <button
                                type="button"
                                onClick={() =>
                                  onPreviewReceipt(
                                    r.receipt_url!,
                                    `ใบเสร็จ ${r.garage_name} (${formatThaiMediumDate(r.service_date)})`
                                  )
                                }
                                className="mt-2 inline-flex items-center gap-1 rounded-lg bg-orange-100/80 px-2.5 py-1 text-xs font-semibold text-orange-700 hover:bg-orange-100"
                              >
                                <ImageIcon className="h-3.5 w-3.5" />
                                ดูรูปใบเสร็จ
                              </button>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            {r.recheck_due_mileage !== null && (
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateRepair(r.id, {
                                    recheck_done: !r.recheck_done,
                                  })
                                }
                                title={
                                  r.recheck_done
                                    ? "ยกเลิกสถานะตรวจเช็คแล้ว"
                                    : "ทำเครื่องหมายตรวจเช็คแล้ว"
                                }
                                className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                                  r.recheck_done
                                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                    : "border-orange-200 bg-orange-50 text-orange-700"
                                }`}
                              >
                                <ClipboardCheck className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => startEditRepair(r)}
                              title="แก้ไข"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteRepairClick(r)}
                              title="ลบ"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
