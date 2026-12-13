import type { MaintenanceCategory } from "@/types/vehicle";

export type DueStatus = "overdue" | "warning" | "ok" | "untracked";

export const THAI_SHORT_MONTHS = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
];

/**
 * แปลงวันที่ ISO (YYYY-MM-DD) เป็นรูปแบบ พ.ศ. แบบสั้น เช่น 10/1/69
 */
export function formatThaiShortDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "-";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!year || !month || !day) return isoDate;
  const beShort = (year + 543) % 100;
  return `${day}/${month}/${String(beShort).padStart(2, "0")}`;
}

/**
 * แปลงวันที่ ISO (YYYY-MM-DD) เป็นรูปแบบ พ.ศ. เต็ม เช่น 10 ม.ค. 2569
 */
export function formatThaiMediumDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "-";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  const monthLabel = THAI_SHORT_MONTHS[month - 1];
  if (!monthLabel) return isoDate;
  return `${day} ${monthLabel} ${year + 543}`;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * บวกจำนวนเดือนเข้ากับวันที่ ISO (YYYY-MM-DD) โดยจัดการวันสิ้นเดือนอย่างถูกต้อง
 */
export function addMonthsToIsoDate(
  isoDate: string | null | undefined,
  months: number | null | undefined
): string | null {
  if (!isoDate || !months || months <= 0) return null;
  const parts = isoDate.split("-");
  if (parts.length !== 3) return null;
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  if (!y || !m || !d) return null;

  const targetMonthIndex = m - 1 + Math.round(months);
  const targetYear = y + Math.floor(targetMonthIndex / 12);
  const targetMonth = ((targetMonthIndex % 12) + 12) % 12;
  const maxDayInMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
  const finalDay = Math.min(d, maxDayInMonth);

  return `${targetYear}-${String(targetMonth + 1).padStart(2, "0")}-${String(
    finalDay
  ).padStart(2, "0")}`;
}

export function addYearsToIsoDate(isoDate: string, years = 1): string {
  return addMonthsToIsoDate(isoDate, years * 12) ?? isoDate;
}

/**
 * คำนวณจำนวนวันคงเหลือตั้งแต่วันนี้ถึงวันที่เป้าหมาย (ติดลบ = เลยกำหนดแล้ว)
 */
export function getDaysRemaining(isoDate: string | null | undefined): number | null {
  if (!isoDate) return null;
  const parts = isoDate.split("-");
  if (parts.length !== 3) return null;
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  if (!y || !m || !d) return null;

  const today = new Date();
  const todayMidnight = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );
  const targetMidnight = Date.UTC(y, m - 1, d);
  return Math.round((targetMidnight - todayMidnight) / (1000 * 60 * 60 * 24));
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "-";
  return Math.round(value).toLocaleString("th-TH");
}

export function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "-";
  return `${Number(value).toLocaleString("th-TH", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} บาท`;
}

export function getDueStatus(
  nextDueMileage: number | null | undefined,
  currentMileage: number,
  alertBeforeKm: number
): {
  status: DueStatus;
  remainingKm: number | null;
} {
  if (nextDueMileage === null || nextDueMileage === undefined) {
    return { status: "untracked", remainingKm: null };
  }
  const remainingKm = nextDueMileage - currentMileage;
  if (remainingKm <= 0) {
    return { status: "overdue", remainingKm };
  }
  if (remainingKm <= alertBeforeKm) {
    return { status: "warning", remainingKm };
  }
  return { status: "ok", remainingKm };
}

export function getDateDueStatus(
  targetIsoDate: string | null | undefined,
  alertBeforeDays: number
): {
  status: DueStatus;
  remainingDays: number | null;
} {
  const remainingDays = getDaysRemaining(targetIsoDate);
  if (remainingDays === null) {
    return { status: "untracked", remainingDays: null };
  }
  if (remainingDays <= 0) {
    return { status: "overdue", remainingDays };
  }
  if (remainingDays <= alertBeforeDays) {
    return { status: "warning", remainingDays };
  }
  return { status: "ok", remainingDays };
}

const STATUS_SEVERITY: Record<DueStatus, number> = {
  overdue: 3,
  warning: 2,
  ok: 1,
  untracked: 0,
};

/**
 * รวมสถานะแจ้งเตือนแบบ "กิโลเมตร หรือ จำนวนเดือน อย่างใดอย่างหนึ่งถึงก่อน"
 */
export function getCombinedMaintenanceStatus(
  category: MaintenanceCategory,
  currentMileage: number,
  alertBeforeKm: number,
  alertBeforeDays = 14
): {
  status: DueStatus;
  remainingKm: number | null;
  remainingDays: number | null;
  dueBy: "km" | "time" | "none";
} {
  const kmResult = getDueStatus(
    category.next_due_mileage,
    currentMileage,
    alertBeforeKm
  );
  const effectiveNextDate =
    category.next_due_date ??
    addMonthsToIsoDate(category.last_done_date, category.interval_months);
  const timeResult = getDateDueStatus(effectiveNextDate, alertBeforeDays);

  const kmSeverity = STATUS_SEVERITY[kmResult.status];
  const timeSeverity = STATUS_SEVERITY[timeResult.status];

  if (kmSeverity === 0 && timeSeverity === 0) {
    return {
      status: "untracked",
      remainingKm: null,
      remainingDays: null,
      dueBy: "none",
    };
  }

  if (timeSeverity > kmSeverity) {
    return {
      status: timeResult.status,
      remainingKm: kmResult.remainingKm,
      remainingDays: timeResult.remainingDays,
      dueBy: "time",
    };
  }

  return {
    status: kmResult.status,
    remainingKm: kmResult.remainingKm,
    remainingDays: timeResult.remainingDays,
    dueBy: kmSeverity > 0 ? "km" : "time",
  };
}

export function getProgressPercent(
  lastDoneMileage: number | null | undefined,
  intervalKm: number,
  currentMileage: number
): number {
  if (
    lastDoneMileage === null ||
    lastDoneMileage === undefined ||
    intervalKm <= 0
  ) {
    return 0;
  }
  const used = Math.max(0, currentMileage - lastDoneMileage);
  return Math.min(100, Math.round((used / intervalKm) * 100));
}
