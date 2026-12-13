export type VehicleType = "motorcycle" | "car";

export interface Vehicle {
  id: string;
  name: string;
  vehicle_type: VehicleType;
  year: number | null;
  current_mileage: number;
  image_url: string | null;
  alert_before_km: number;
  created_at: string;
  updated_at: string;
}

export interface MaintenanceCategory {
  id: string;
  vehicle_id: string;
  name: string;
  interval_km: number;
  last_done_date: string | null; // YYYY-MM-DD
  last_done_mileage: number | null;
  next_due_mileage: number | null;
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
  seed_defaults?: boolean;
}

export interface UpdateVehicleInput {
  name?: string;
  vehicle_type?: VehicleType;
  year?: number | null;
  current_mileage?: number;
  image_url?: string | null;
  alert_before_km?: number;
}

export interface CreateCategoryInput {
  vehicle_id: string;
  name: string;
  interval_km: number;
  last_done_date?: string | null;
  last_done_mileage?: number | null;
}

export interface UpdateCategoryInput {
  name?: string;
  interval_km?: number;
  last_done_date?: string | null;
  last_done_mileage?: number | null;
  next_due_mileage?: number | null;
}

export interface RecordCategoryServiceInput {
  category: MaintenanceCategory;
  service_date: string;
  mileage: number;
  cost?: number | null;
  note?: string | null;
}

export interface CreateGarageRepairInput {
  vehicle_id: string;
  service_date: string;
  mileage: number;
  garage_name: string;
  description: string;
  cost: number;
  recheck_in_km?: number | null;
}

export interface UpdateGarageRepairInput {
  service_date?: string;
  mileage?: number;
  garage_name?: string;
  description?: string;
  cost?: number;
  recheck_in_km?: number | null;
  recheck_done?: boolean;
}

export const DEFAULT_CATEGORIES_BY_TYPE: Record<
  VehicleType,
  Array<{ name: string; interval_km: number }>
> = {
  motorcycle: [
    { name: "ถ่ายน้ำมันเครื่อง", interval_km: 1500 },
    { name: "ทำความสะอาด/ตั้งโซ่", interval_km: 1000 },
    { name: "ตรวจเช็คผ้าเบรก", interval_km: 5000 },
    { name: "เปลี่ยนไส้กรองอากาศ", interval_km: 8000 },
    { name: "เปลี่ยนหัวเทียน", interval_km: 8000 },
    { name: "เปลี่ยนน้ำยาหล่อเย็น", interval_km: 12000 },
  ],
  car: [
    { name: "ถ่ายน้ำมันเครื่อง + ไส้กรอง", interval_km: 10000 },
    { name: "สลับยางและถ่วงล้อ", interval_km: 10000 },
    { name: "เปลี่ยนไส้กรองอากาศ", interval_km: 20000 },
    { name: "เปลี่ยนไส้กรองแอร์", interval_km: 15000 },
    { name: "ถ่ายน้ำมันเกียร์", interval_km: 40000 },
    { name: "ตรวจเช็คผ้าเบรกและน้ำมันเบรก", interval_km: 20000 },
  ],
};
