"use client";

import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  CalendarCheck2,
  Camera,
  FileText,
  Image as ImageIcon,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import {
  addYearsToIsoDate,
  formatCurrency,
  formatNumber,
  formatThaiMediumDate,
  getDateDueStatus,
  getTodayIsoDate,
} from "@/lib/format";
import {
  DOCUMENT_TYPE_OPTIONS,
  type CreateDocumentInput,
  type DocumentType,
  type UpdateDocumentInput,
  type Vehicle,
  type VehicleDocument,
} from "@/types/vehicle";

interface DocumentsModalProps {
  vehicle: Vehicle;
  documents: VehicleDocument[];
  onClose: () => void;
  onCreateDocument: (input: CreateDocumentInput) => Promise<void>;
  onUpdateDocument: (id: string, input: UpdateDocumentInput) => Promise<void>;
  onDeleteDocument: (id: string) => Promise<void>;
  onPreviewReceipt: (url: string, title?: string) => void;
}

export function DocumentsModal({
  vehicle,
  documents,
  onClose,
  onCreateDocument,
  onUpdateDocument,
  onDeleteDocument,
  onPreviewReceipt,
}: DocumentsModalProps) {
  const [showForm, setShowForm] = useState(documents.length === 0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [docType, setDocType] = useState<DocumentType>("tax");
  const [title, setTitle] = useState("ต่อภาษีรถประจำปี");
  const [expiryDate, setExpiryDate] = useState(
    addYearsToIsoDate(getTodayIsoDate(), 1)
  );
  const [alertDays, setAlertDays] = useState("30");
  const [cost, setCost] = useState("");
  const [note, setNote] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [existingReceipt, setExistingReceipt] = useState<string | null>(null);
  const [removeReceipt, setRemoveReceipt] = useState(false);
  const [saving, setSaving] = useState(false);

  function resetForm() {
    setEditingId(null);
    setDocType("tax");
    setTitle("ต่อภาษีรถประจำปี");
    setExpiryDate(addYearsToIsoDate(getTodayIsoDate(), 1));
    setAlertDays("30");
    setCost("");
    setNote("");
    setReceiptFile(null);
    setExistingReceipt(null);
    setRemoveReceipt(false);
  }

  function handleSelectType(nextType: DocumentType) {
    setDocType(nextType);
    const opt = DOCUMENT_TYPE_OPTIONS.find((o) => o.value === nextType);
    if (!editingId && opt && opt.defaultTitle) {
      setTitle(opt.defaultTitle);
    }
  }

  function startEdit(doc: VehicleDocument) {
    setEditingId(doc.id);
    setDocType(doc.doc_type);
    setTitle(doc.title);
    setExpiryDate(doc.expiry_date);
    setAlertDays(String(doc.alert_before_days));
    setCost(doc.cost !== null ? String(doc.cost) : "");
    setNote(doc.note ?? "");
    setReceiptFile(null);
    setExistingReceipt(doc.receipt_url);
    setRemoveReceipt(false);
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !expiryDate) return;
    try {
      setSaving(true);
      const costVal = cost.trim() !== "" ? Number(cost) : null;
      const alertVal = Math.max(0, Number(alertDays) || 30);

      if (editingId) {
        await onUpdateDocument(editingId, {
          doc_type: docType,
          title: title.trim(),
          expiry_date: expiryDate,
          alert_before_days: alertVal,
          cost: costVal,
          note: note.trim() || null,
          receipt_file: receiptFile,
          ...(removeReceipt && !receiptFile ? { receipt_url: null } : {}),
        });
      } else {
        await onCreateDocument({
          vehicle_id: vehicle.id,
          doc_type: docType,
          title: title.trim(),
          expiry_date: expiryDate,
          alert_before_days: alertVal,
          cost: costVal,
          note: note.trim() || null,
          receipt_file: receiptFile,
        });
      }
      resetForm();
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickRenew(doc: VehicleDocument) {
    const nextExpiry = addYearsToIsoDate(doc.expiry_date, 1);
    const ok = window.confirm(
      `ยืนยันต่ออายุ “${doc.title}” +1 ปี\nวันหมดอายุใหม่: ${formatThaiMediumDate(nextExpiry)}`
    );
    if (!ok) return;
    await onUpdateDocument(doc.id, { expiry_date: nextExpiry });
  }

  async function handleDelete(doc: VehicleDocument) {
    const ok = window.confirm(`ต้องการลบเอกสาร “${doc.title}” ใช่หรือไม่?`);
    if (!ok) return;
    await onDeleteDocument(doc.id);
    if (editingId === doc.id) {
      resetForm();
      setShowForm(false);
    }
  }

  const sortedDocs = [...documents].sort((a, b) =>
    a.expiry_date.localeCompare(b.expiry_date)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/55 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-orange-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
              <FileText className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                เอกสารประจำรถ • {vehicle.name}
              </h2>
              <p className="text-xs text-slate-500">
                ภาษีรถประจำปี, พ.ร.บ., ประกันภัย และตรวจสภาพ ตรอ.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* ปุ่มเปิดฟอร์มเพิ่มเอกสาร */}
          {!showForm ? (
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowForm(true);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-orange-300 bg-orange-50/40 py-3 text-sm font-semibold text-orange-700 transition hover:border-orange-500 hover:bg-orange-50"
            >
              <Plus className="h-4 w-4" />
              เพิ่มเอกสาร (ภาษี / พ.ร.บ. / ประกัน / ตรอ.)
            </button>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="space-y-3 rounded-2xl border border-orange-200 bg-orange-50/40 p-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  {editingId ? "แก้ไขเอกสารรถ" : "เพิ่มเอกสารประจำรถ"}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setShowForm(false);
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-700"
                >
                  ซ่อนฟอร์ม
                </button>
              </div>

              {/* ประเภทเอกสาร */}
              <div className="flex flex-wrap gap-1.5">
                {DOCUMENT_TYPE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleSelectType(opt.value)}
                    className={`rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                      docType === opt.value
                        ? "border-orange-500 bg-orange-500 text-white"
                        : "border-orange-200 bg-white text-slate-700 hover:bg-orange-50"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <label className="block">
                <span className="text-xs font-semibold text-slate-700">
                  ชื่อรายการ *
                </span>
                <input
                  type="text"
                  required
                  placeholder="เช่น ต่อภาษีรถประจำปี, พ.ร.บ., ประกันชั้น 3+"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    วันหมดอายุ *
                  </span>
                  <input
                    type="date"
                    required
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    เตือนล่วงหน้า (วัน)
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={alertDays}
                    onChange={(e) => setAlertDays(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900 focus:border-orange-500 focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    ค่าใช้จ่าย (บาท){" "}
                    <span className="font-normal text-slate-400">
                      (ไม่บังคับ)
                    </span>
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="any"
                    placeholder="เช่น 450"
                    value={cost}
                    onChange={(e) => setCost(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">
                    หมายเหตุ / บริษัทประกัน
                  </span>
                  <input
                    type="text"
                    placeholder="เช่น วิริยะ, ต่อออนไลน์"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
                  />
                </label>
              </div>

              <div className="space-y-1">
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-orange-300 bg-white px-3 py-2 text-xs font-medium text-orange-700 hover:bg-orange-50">
                  <Camera className="h-4 w-4 shrink-0" />
                  <span className="truncate">
                    {receiptFile
                      ? `เลือกรูปแล้ว: ${receiptFile.name}`
                      : existingReceipt && !removeReceipt
                        ? "เปลี่ยนรูปเอกสาร / ใบเสร็จ"
                        : "แนบรูปป้ายภาษี / กรมธรรม์ / ใบเสร็จ (ไม่บังคับ)"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      setReceiptFile(e.target.files?.[0] ?? null);
                      setRemoveReceipt(false);
                    }}
                    className="hidden"
                  />
                </label>
                {existingReceipt && !receiptFile && (
                  <label className="flex items-center gap-2 text-xs text-rose-600">
                    <input
                      type="checkbox"
                      checked={removeReceipt}
                      onChange={(e) => setRemoveReceipt(e.target.checked)}
                    />
                    ลบรูปเอกสารเดิม
                  </label>
                )}
              </div>

              <button
                type="submit"
                disabled={saving || !title.trim()}
                className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white transition hover:bg-orange-600 disabled:opacity-50"
              >
                {saving
                  ? "กำลังบันทึก..."
                  : editingId
                    ? "บันทึกการแก้ไข"
                    : "บันทึกเอกสารรถ"}
              </button>
            </form>
          )}

          {/* รายการเอกสารทั้งหมด */}
          {sortedDocs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-400">
              ยังไม่มีรายการเอกสารสำหรับรถคันนี้
            </div>
          ) : (
            <div className="space-y-2.5">
              {sortedDocs.map((doc) => {
                const { status, remainingDays } = getDateDueStatus(
                  doc.expiry_date,
                  doc.alert_before_days
                );
                const cardClass =
                  status === "overdue"
                    ? "border-rose-300 bg-rose-50/40"
                    : status === "warning"
                      ? "border-orange-300 bg-orange-50/60"
                      : "border-slate-200 bg-white";

                const badgeClass =
                  status === "overdue"
                    ? "bg-rose-100 text-rose-700"
                    : status === "warning"
                      ? "bg-orange-100 text-orange-800"
                      : "bg-emerald-100 text-emerald-800";

                return (
                  <div
                    key={doc.id}
                    className={`rounded-2xl border p-3.5 ${cardClass}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-slate-900">
                            {doc.title}
                          </span>
                          {doc.cost !== null && (
                            <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                              {formatCurrency(doc.cost)}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                          <CalendarCheck2 className="h-3.5 w-3.5 text-orange-500" />
                          <span>
                            หมดอายุ:{" "}
                            <strong className="text-slate-900">
                              {formatThaiMediumDate(doc.expiry_date)}
                            </strong>
                          </span>
                        </div>
                        {doc.note && (
                          <p className="mt-1 text-xs text-slate-500">
                            {doc.note}
                          </p>
                        )}
                        {doc.receipt_url && (
                          <button
                            type="button"
                            onClick={() =>
                              onPreviewReceipt(doc.receipt_url!, doc.title)
                            }
                            className="mt-2 inline-flex items-center gap-1 rounded-lg bg-orange-100/80 px-2.5 py-1 text-xs font-semibold text-orange-700 hover:bg-orange-100"
                          >
                            <ImageIcon className="h-3.5 w-3.5" />
                            ดูรูปเอกสาร
                          </button>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${badgeClass}`}
                        >
                          {status === "overdue" && (
                            <AlertTriangle className="h-3.5 w-3.5" />
                          )}
                          {remainingDays !== null && remainingDays <= 0
                            ? `หมดอายุ ${formatNumber(Math.abs(remainingDays))} วัน`
                            : remainingDays !== null
                              ? `อีก ${formatNumber(remainingDays)} วัน`
                              : "-"}
                        </span>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleQuickRenew(doc)}
                            title="ต่ออายุ +1 ปี"
                            className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-white px-2 py-1 text-[11px] font-semibold text-orange-700 hover:bg-orange-50"
                          >
                            <RefreshCw className="h-3 w-3" />
                            +1 ปี
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(doc)}
                            title="แก้ไข"
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(doc)}
                            title="ลบ"
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
