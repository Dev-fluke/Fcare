"use client";

import { useMemo, useState } from "react";
import {
  BarChart3,
  FileText,
  Image as ImageIcon,
  Search,
  Store,
  Wrench,
  X,
} from "lucide-react";
import {
  formatCurrency,
  formatNumber,
  formatThaiMediumDate,
  THAI_SHORT_MONTHS,
} from "@/lib/format";
import type {
  GarageRepair,
  MaintenanceLog,
  Vehicle,
  VehicleDocument,
} from "@/types/vehicle";

interface ExpenseTimelineModalProps {
  vehicle: Vehicle;
  logs: MaintenanceLog[];
  repairs: GarageRepair[];
  documents: VehicleDocument[];
  onClose: () => void;
  onPreviewReceipt: (url: string, title?: string) => void;
}

type TimelineKind = "maintenance" | "garage" | "document";

interface TimelineEntry {
  id: string;
  kind: TimelineKind;
  date: string; // YYYY-MM-DD
  year: number;
  monthIndex: number; // 0..11
  title: string;
  subtitle: string | null;
  mileage: number | null;
  cost: number;
  receiptUrl: string | null;
}

export function ExpenseTimelineModal({
  vehicle,
  logs,
  repairs,
  documents,
  onClose,
  onPreviewReceipt,
}: ExpenseTimelineModalProps) {
  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [selectedKind, setSelectedKind] = useState<"all" | TimelineKind>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const allEntries = useMemo<TimelineEntry[]>(() => {
    const entries: TimelineEntry[] = [];

    for (const log of logs) {
      const [y, m] = log.service_date.split("-").map(Number);
      entries.push({
        id: `log-${log.id}`,
        kind: "maintenance",
        date: log.service_date,
        year: y || new Date().getFullYear(),
        monthIndex: (m || 1) - 1,
        title: log.category_name,
        subtitle: log.note,
        mileage: log.mileage,
        cost: Number(log.cost ?? 0),
        receiptUrl: log.receipt_url,
      });
    }

    for (const r of repairs) {
      const [y, m] = r.service_date.split("-").map(Number);
      entries.push({
        id: `repair-${r.id}`,
        kind: "garage",
        date: r.service_date,
        year: y || new Date().getFullYear(),
        monthIndex: (m || 1) - 1,
        title: r.garage_name,
        subtitle: r.description,
        mileage: r.mileage,
        cost: Number(r.cost ?? 0),
        receiptUrl: r.receipt_url,
      });
    }

    for (const doc of documents) {
      const dateStr = doc.created_at.slice(0, 10);
      const [y, m] = dateStr.split("-").map(Number);
      entries.push({
        id: `doc-${doc.id}`,
        kind: "document",
        date: dateStr,
        year: y || new Date().getFullYear(),
        monthIndex: (m || 1) - 1,
        title: doc.title,
        subtitle: `หมดอายุ ${formatThaiMediumDate(doc.expiry_date)}${
          doc.note ? ` • ${doc.note}` : ""
        }`,
        mileage: null,
        cost: Number(doc.cost ?? 0),
        receiptUrl: doc.receipt_url,
      });
    }

    return entries.sort((a, b) => b.date.localeCompare(a.date));
  }, [logs, repairs, documents]);

  const availableYears = useMemo(() => {
    const set = new Set<number>();
    set.add(new Date().getFullYear());
    for (const e of allEntries) set.add(e.year);
    return Array.from(set).sort((a, b) => b - a);
  }, [allEntries]);

  const filteredByYear = useMemo(() => {
    if (selectedYear === "all") return allEntries;
    const yr = Number(selectedYear);
    return allEntries.filter((e) => e.year === yr);
  }, [allEntries, selectedYear]);

  const totals = useMemo(() => {
    let maintenance = 0;
    let garage = 0;
    let document = 0;
    for (const e of filteredByYear) {
      if (e.kind === "maintenance") maintenance += e.cost;
      else if (e.kind === "garage") garage += e.cost;
      else document += e.cost;
    }
    return {
      total: maintenance + garage + document,
      maintenance,
      garage,
      document,
    };
  }, [filteredByYear]);

  // กราฟแท่งรายเดือน (สำหรับปีที่เลือก หรือปีล่าสุดเมื่อเลือก "ทั้งหมด")
  const chartYear =
    selectedYear === "all" ? availableYears[0] : Number(selectedYear);

  const monthlyTotals = useMemo(() => {
    const sums = Array(12).fill(0) as number[];
    for (const e of allEntries) {
      if (e.year === chartYear && e.monthIndex >= 0 && e.monthIndex < 12) {
        sums[e.monthIndex] += e.cost;
      }
    }
    return sums;
  }, [allEntries, chartYear]);

  const maxMonthTotal = Math.max(...monthlyTotals, 1);

  const visibleEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return filteredByYear.filter((e) => {
      if (selectedKind !== "all" && e.kind !== selectedKind) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        (e.subtitle ?? "").toLowerCase().includes(q)
      );
    });
  }, [filteredByYear, selectedKind, searchQuery]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/55 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-orange-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
              <BarChart3 className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                ค่าใช้จ่าย & ประวัติ • {vehicle.name}
              </h2>
              <p className="text-xs text-slate-500">
                สรุปยอดดูแลรถและไทม์ไลน์ประวัติทั้งหมด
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
          {/* ตัวกรองปี + ยอดรวมทั้งหมด */}
          <div className="rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-500 to-orange-600 p-4 text-white shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-orange-100">
                ยอดค่าดูแลรถรวม
              </span>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                aria-label="เลือกปี"
                className="rounded-lg bg-white/20 px-2.5 py-1 text-xs font-bold text-white backdrop-blur focus:outline-none"
              >
                <option value="all" className="text-slate-900">
                  ทุกปี
                </option>
                {availableYears.map((y) => (
                  <option key={y} value={String(y)} className="text-slate-900">
                    ปี พ.ศ. {y + 543}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              {formatCurrency(totals.total)}
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/20 pt-3 text-center">
              <div className="rounded-xl bg-white/15 px-2 py-1.5">
                <div className="text-[10px] text-orange-100">ตามระยะ</div>
                <div className="text-xs font-bold">
                  {formatNumber(totals.maintenance)} ฿
                </div>
              </div>
              <div className="rounded-xl bg-white/15 px-2 py-1.5">
                <div className="text-[10px] text-orange-100">ซ่อมที่อู่</div>
                <div className="text-xs font-bold">
                  {formatNumber(totals.garage)} ฿
                </div>
              </div>
              <div className="rounded-xl bg-white/15 px-2 py-1.5">
                <div className="text-[10px] text-orange-100">ภาษี/เอกสาร</div>
                <div className="text-xs font-bold">
                  {formatNumber(totals.document)} ฿
                </div>
              </div>
            </div>
          </div>

          {/* กราฟรายเดือนของปีที่เลือก */}
          <div className="rounded-2xl border border-orange-100 bg-orange-50/35 p-3.5">
            <div className="mb-3 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800">
                ค่าใช้จ่ายรายเดือน (พ.ศ. {chartYear + 543})
              </span>
              <span className="text-[11px] text-slate-500">หน่วย: บาท</span>
            </div>
            <div className="grid h-28 grid-cols-12 items-end gap-1.5 pt-2">
              {monthlyTotals.map((amount, idx) => {
                const heightPct =
                  amount > 0
                    ? Math.max(12, Math.round((amount / maxMonthTotal) * 100))
                    : 4;
                return (
                  <div
                    key={THAI_SHORT_MONTHS[idx]}
                    className="flex h-full flex-col items-center justify-end gap-1"
                    title={`${THAI_SHORT_MONTHS[idx]}: ${formatCurrency(amount)}`}
                  >
                    <div className="flex w-full flex-1 items-end">
                      <div
                        className={`w-full rounded-t-md transition-all ${
                          amount > 0 ? "bg-orange-500" : "bg-orange-200/50"
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[9px] font-medium text-slate-500">
                      {THAI_SHORT_MONTHS[idx]}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ช่องค้นหา + ตัวกรองประเภท */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาชื่ออู่, รายการซ่อม, หมายเหตุ..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-900 focus:border-orange-500 focus:outline-none sm:text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: "ทั้งหมด" },
                  { id: "maintenance", label: "ซ่อมตามระยะ" },
                  { id: "garage", label: "ซ่อมที่อู่" },
                  { id: "document", label: "เอกสารรถ" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedKind(tab.id)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    selectedKind === tab.id
                      ? "bg-orange-500 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-orange-50 hover:text-orange-700"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Timeline ประวัติรวม */}
          {visibleEntries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-400">
              ไม่พบประวัติการดูแลรถตามเงื่อนไขที่เลือก
            </div>
          ) : (
            <div className="space-y-2.5">
              {visibleEntries.map((entry) => {
                const KindIcon =
                  entry.kind === "garage"
                    ? Store
                    : entry.kind === "document"
                      ? FileText
                      : Wrench;
                const kindLabel =
                  entry.kind === "garage"
                    ? "ซ่อมที่อู่"
                    : entry.kind === "document"
                      ? "เอกสารรถ"
                      : "ตามระยะ";
                const kindBadge =
                  entry.kind === "garage"
                    ? "bg-orange-100 text-orange-700"
                    : entry.kind === "document"
                      ? "bg-sky-100 text-sky-700"
                      : "bg-emerald-100 text-emerald-700";

                return (
                  <div
                    key={entry.id}
                    className="rounded-2xl border border-slate-200 bg-white p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${kindBadge}`}
                          >
                            <KindIcon className="h-3 w-3" />
                            {kindLabel}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {formatThaiMediumDate(entry.date)}
                          </span>
                          {entry.mileage !== null && (
                            <span className="text-[11px] font-medium text-slate-600">
                              • {formatNumber(entry.mileage)} กม.
                            </span>
                          )}
                        </div>

                        <div className="mt-1 text-sm font-bold text-slate-900">
                          {entry.title}
                        </div>

                        {entry.subtitle && (
                          <p className="mt-0.5 whitespace-pre-line text-xs text-slate-600">
                            {entry.subtitle}
                          </p>
                        )}

                        {entry.receiptUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              onPreviewReceipt(
                                entry.receiptUrl!,
                                `${entry.title} (${formatThaiMediumDate(entry.date)})`
                              )
                            }
                            className="mt-2 inline-flex items-center gap-1 rounded-lg bg-orange-100/80 px-2.5 py-1 text-xs font-semibold text-orange-700 hover:bg-orange-100"
                          >
                            <ImageIcon className="h-3.5 w-3.5" />
                            ดูรูปใบเสร็จ
                          </button>
                        )}
                      </div>

                      {entry.cost > 0 && (
                        <span className="shrink-0 rounded-full bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-700">
                          {formatCurrency(entry.cost)}
                        </span>
                      )}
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
