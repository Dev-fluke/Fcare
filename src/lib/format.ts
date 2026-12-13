export type DueStatus = "overdue" | "warning" | "ok" | "untracked";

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
  const thaiMonths = [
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
  const monthLabel = thaiMonths[month - 1];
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
