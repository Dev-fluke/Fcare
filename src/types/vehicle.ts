export type VehicleType = "motorcycle" | "car";

export type DocumentType = "tax" | "prb" | "insurance" | "inspection" | "other";

export interface VehicleSpecs {
  tire_pressure_front?: string;
  tire_pressure_rear?: string;
  tire_size_front?: string;
  tire_size_rear?: string;
  engine_oil?: string;
  spark_plug?: string;
  battery?: string;
  chain_sprocket?: string;
  fuel_type?: string;
  custom_notes?: string;
}

export interface Vehicle {
  id: string;
  name: string;
  vehicle_type: VehicleType;
  year: number | null;
  current_mileage: number;
  image_url: string | null;
  alert_before_km: number;
  specs: VehicleSpecs;
  created_at: string;
  updated_at: string;
}

export interface MaintenanceCategory {
  id: string;
  vehicle_id: string;
  name: string;
  interval_km: number;
  interval_months: number | null;
  last_done_date: string | null; // YYYY-MM-DD
  last_done_mileage: number | null;
  next_due_mileage: number | null;
  next_due_date: string | null; // YYYY-MM-DD
  created_at: string;
  updated_at: string;
}

export interface MaintenanceLog {
  id: string;
  vehicle_id: string;
  category_id: string | null;
  category_name: string;
  service_date: string; // YYYY-MM-DD
  mileage: number;
  cost: number | null;
  note: string | null;
  receipt_url: string | null;
  created_at: string;
}

export interface GarageRepair {
  id: string;
  vehicle_id: string;
  service_date: string; // YYYY-MM-DD
  mileage: number;
  garage_name: string;
  description: string;
  cost: number;
  recheck_in_km: number | null;
  recheck_due_mileage: number | null;
  recheck_done: boolean;
  receipt_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface VehicleDocument {
  id: string;
  vehicle_id: string;
  doc_type: DocumentType;
  title: string;
  expiry_date: string; // YYYY-MM-DD
  alert_before_days: number;
  cost: number | null;
  note: string | null;
  receipt_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateVehicleInput {
  name: string;
  vehicle_type: VehicleType;
  year: number | null;
  current_mileage: number;
  image_url?: string | null;
  alert_before_km?: number;
  specs?: VehicleSpecs;
  seed_defaults?: boolean;
}

export interface UpdateVehicleInput {
  name?: string;
  vehicle_type?: VehicleType;
  year?: number | null;
  current_mileage?: number;
  image_url?: string | null;
  alert_before_km?: number;
  specs?: VehicleSpecs;
}

export interface CreateCategoryInput {
  vehicle_id: string;
  name: string;
  interval_km: number;
  interval_months?: number | null;
  last_done_date?: string | null;
  last_done_mileage?: number | null;
}

export interface UpdateCategoryInput {
  name?: string;
  interval_km?: number;
  interval_months?: number | null;
  last_done_date?: string | null;
  last_done_mileage?: number | null;
  next_due_mileage?: number | null;
  next_due_date?: string | null;
}

export interface RecordCategoryServiceInput {
  category: MaintenanceCategory;
  service_date: string;
  mileage: number;
  cost?: number | null;
  note?: string | null;
  receipt_url?: string | null;
  receipt_file?: File | null;
}

export interface CreateGarageRepairInput {
  vehicle_id: string;
  service_date: string;
  mileage: number;
  garage_name: string;
  description: string;
  cost: number;
  recheck_in_km?: number | null;
  receipt_url?: string | null;
  receipt_file?: File | null;
}

export interface UpdateGarageRepairInput {
  service_date?: string;
  mileage?: number;
  garage_name?: string;
  description?: string;
  cost?: number;
  recheck_in_km?: number | null;
  recheck_done?: boolean;
  receipt_url?: string | null;
  receipt_file?: File | null;
}

export interface CreateDocumentInput {
  vehicle_id: string;
  doc_type: DocumentType;
  title: string;
  expiry_date: string;
  alert_before_days?: number;
  cost?: number | null;
  note?: string | null;
  receipt_url?: string | null;
  receipt_file?: File | null;
}

export interface UpdateDocumentInput {
  doc_type?: DocumentType;
  title?: string;
  expiry_date?: string;
  alert_before_days?: number;
  cost?: number | null;
  note?: string | null;
  receipt_url?: string | null;
  receipt_file?: File | null;
}

export const DOCUMENT_TYPE_OPTIONS: Array<{
  value: DocumentType;
  label: string;
  defaultTitle: string;
}> = [
  { value: "tax", label: "ภาษีรถประจำปี", defaultTitle: "ต่อภาษีรถประจำปี" },
  { value: "prb", label: "พ.ร.บ.", defaultTitle: "พ.ร.บ. คุ้มครองผู้ประสบภัย" },
  { value: "insurance", label: "ประกันภัย", defaultTitle: "ประกันภัยรถยนต์/มอเตอร์ไซค์" },
  { value: "inspection", label: "ตรวจสภาพ ตรอ.", defaultTitle: "ตรวจสภาพรถ (ตรอ.)" },
  { value: "other", label: "เอกสารอื่นๆ", defaultTitle: "" },
];

export const DEFAULT_CATEGORIES_BY_TYPE: Record<
  VehicleType,
  Array<{ name: string; interval_km: number; interval_months?: number | null }>
> = {
  motorcycle: [
    { name: "ถ่ายน้ำมันเครื่อง", interval_km: 1500, interval_months: 6 },
    { name: "ทำความสะอาด/ตั้งโซ่", interval_km: 1000, interval_months: null },
    { name: "ตรวจเช็คผ้าเบรก", interval_km: 5000, interval_months: 12 },
    { name: "เปลี่ยนไส้กรองอากาศ", interval_km: 8000, interval_months: 12 },
    { name: "เปลี่ยนหัวเทียน", interval_km: 8000, interval_months: 12 },
    { name: "เปลี่ยนน้ำยาหล่อเย็น", interval_km: 12000, interval_months: 24 },
  ],
  car: [
    { name: "ถ่ายน้ำมันเครื่อง + ไส้กรอง", interval_km: 10000, interval_months: 6 },
    { name: "สลับยางและถ่วงล้อ", interval_km: 10000, interval_months: 6 },
    { name: "เปลี่ยนไส้กรองอากาศ", interval_km: 20000, interval_months: 12 },
    { name: "เปลี่ยนไส้กรองแอร์", interval_km: 15000, interval_months: 12 },
    { name: "ถ่ายน้ำมันเกียร์", interval_km: 40000, interval_months: 24 },
    { name: "ตรวจเช็คผ้าเบรกและน้ำมันเบรก", interval_km: 20000, interval_months: 24 },
  ],
};
