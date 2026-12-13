import { addMonthsToIsoDate } from "@/lib/format";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import {
  DEFAULT_CATEGORIES_BY_TYPE,
  type CreateCategoryInput,
  type CreateDocumentInput,
  type CreateGarageRepairInput,
  type CreateVehicleInput,
  type GarageRepair,
  type MaintenanceCategory,
  type MaintenanceLog,
  type RecordCategoryServiceInput,
  type UpdateCategoryInput,
  type UpdateDocumentInput,
  type UpdateGarageRepairInput,
  type UpdateVehicleInput,
  type Vehicle,
  type VehicleDocument,
} from "@/types/vehicle";

interface LocalStore {
  vehicles: Vehicle[];
  categories: MaintenanceCategory[];
  logs: MaintenanceLog[];
  repairs: GarageRepair[];
  documents: VehicleDocument[];
}

const STORAGE_KEY = "vehicle-manual-local-db-v1";

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeVehicle(v: Partial<Vehicle> & { id: string; name: string }): Vehicle {
  return {
    id: v.id,
    name: v.name,
    vehicle_type: v.vehicle_type ?? "motorcycle",
    year: v.year ?? null,
    current_mileage: v.current_mileage ?? 0,
    image_url: v.image_url ?? null,
    alert_before_km: v.alert_before_km ?? 300,
    specs: v.specs ?? {},
    created_at: v.created_at ?? new Date().toISOString(),
    updated_at: v.updated_at ?? new Date().toISOString(),
  };
}

function normalizeCategory(
  c: Partial<MaintenanceCategory> & { id: string; vehicle_id: string; name: string }
): MaintenanceCategory {
  const intervalMonths = c.interval_months ?? null;
  const nextDueDate =
    c.next_due_date ??
    addMonthsToIsoDate(c.last_done_date, intervalMonths);
  return {
    id: c.id,
    vehicle_id: c.vehicle_id,
    name: c.name,
    interval_km: c.interval_km ?? 1000,
    interval_months: intervalMonths,
    last_done_date: c.last_done_date ?? null,
    last_done_mileage: c.last_done_mileage ?? null,
    next_due_mileage: c.next_due_mileage ?? null,
    next_due_date: nextDueDate,
    created_at: c.created_at ?? new Date().toISOString(),
    updated_at: c.updated_at ?? new Date().toISOString(),
  };
}

function createInitialDemoStore(): LocalStore {
  const now = new Date().toISOString();
  const cbrId = "demo-cbr-150";
  const oilCatId = "demo-cat-oil";
  const chainCatId = "demo-cat-chain";
  const brakeCatId = "demo-cat-brake";

  return {
    vehicles: [
      {
        id: cbrId,
        name: "CBR 150",
        vehicle_type: "motorcycle",
        year: 2004,
        current_mileage: 40350,
        image_url: null,
        alert_before_km: 300,
        specs: {
          tire_pressure_front: "29 PSI",
          tire_pressure_rear: "33 PSI",
          engine_oil: "10W-40 (1.0 ลิตร)",
          spark_plug: "NGK CR8E",
        },
        created_at: now,
        updated_at: now,
      },
    ],
    categories: [
      {
        id: oilCatId,
        vehicle_id: cbrId,
        name: "ถ่ายน้ำมันเครื่อง",
        interval_km: 1500,
        interval_months: 6,
        last_done_date: "2026-01-10",
        last_done_mileage: 40000,
        next_due_mileage: 41500,
        next_due_date: "2026-07-10",
        created_at: now,
        updated_at: now,
      },
      {
        id: chainCatId,
        vehicle_id: cbrId,
        name: "ทำความสะอาด/ตั้งโซ่",
        interval_km: 1000,
        interval_months: null,
        last_done_date: "2026-01-05",
        last_done_mileage: 39600,
        next_due_mileage: 40600,
        next_due_date: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: brakeCatId,
        vehicle_id: cbrId,
        name: "ตรวจเช็คผ้าเบรก",
        interval_km: 5000,
        interval_months: 12,
        last_done_date: "2025-11-20",
        last_done_mileage: 37000,
        next_due_mileage: 42000,
        next_due_date: "2026-11-20",
        created_at: now,
        updated_at: now,
      },
    ],
    logs: [
      {
        id: "demo-log-1",
        vehicle_id: cbrId,
        category_id: oilCatId,
        category_name: "ถ่ายน้ำมันเครื่อง",
        service_date: "2026-01-10",
        mileage: 40000,
        cost: 280,
        note: "สังเคราะห์แท้ 10W-40",
        receipt_url: null,
        created_at: now,
      },
    ],
    repairs: [],
    documents: [],
  };
}

function readLocalStore(): LocalStore {
  if (typeof window === "undefined") {
    return createInitialDemoStore();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createInitialDemoStore();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as Partial<LocalStore>;
    return {
      vehicles: (parsed.vehicles ?? []).map(normalizeVehicle),
      categories: (parsed.categories ?? []).map(normalizeCategory),
      logs: (parsed.logs ?? []).map((l) => ({
        ...l,
        receipt_url: l.receipt_url ?? null,
      })),
      repairs: (parsed.repairs ?? []).map((r) => ({
        ...r,
        receipt_url: r.receipt_url ?? null,
      })),
      documents: parsed.documents ?? [],
    };
  } catch {
    return createInitialDemoStore();
  }
}

function writeLocalStore(store: LocalStore): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

async function compressImageToDataUrl(file: File, maxSide = 720): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = () => reject(new Error("ไม่สามารถอ่านไฟล์รูปภาพได้"));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("ไม่สามารถโหลดไฟล์รูปภาพได้"));
    reader.readAsDataURL(file);
  });
}

async function uploadToBucket(
  file: File,
  folderPath: string,
  maxLocalSide = 720
): Promise<string> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return compressImageToDataUrl(file, maxLocalSide);
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const filePath = `${folderPath}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 7)}.${ext}`;

  const { error } = await supabase.storage
    .from("vehicle-images")
    .upload(filePath, file, { upsert: true });

  if (error) {
    throw new Error(`อัปโหลดรูปภาพไม่สำเร็จ: ${error.message}`);
  }

  const { data } = supabase.storage
    .from("vehicle-images")
    .getPublicUrl(filePath);

  return data.publicUrl;
}

export const repository = {
  mode: isSupabaseConfigured ? ("supabase" as const) : ("local" as const),

  async uploadVehicleImage(file: File, vehicleId: string): Promise<string> {
    return uploadToBucket(file, vehicleId, 480);
  },

  async uploadReceiptImage(file: File, vehicleId: string): Promise<string> {
    return uploadToBucket(file, `receipts/${vehicleId}`, 960);
  },

  // -------------------- VEHICLES --------------------

  async listVehicles(): Promise<Vehicle[]> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return readLocalStore().vehicles;
    }

    const { data, error } = await supabase
      .from("vehicles")
      .select("*")
      .order("created_at", { ascending: true });

    if (error) throw new Error(error.message);
    return ((data ?? []) as Vehicle[]).map(normalizeVehicle);
  },

  async createVehicle(input: CreateVehicleInput): Promise<Vehicle> {
    const now = new Date().toISOString();
    const supabase = getSupabaseClient();

    if (!supabase) {
      const store = readLocalStore();
      const vehicle: Vehicle = {
        id: createId(),
        name: input.name.trim(),
        vehicle_type: input.vehicle_type,
        year: input.year,
        current_mileage: Math.max(0, Math.round(input.current_mileage || 0)),
        image_url: input.image_url ?? null,
        alert_before_km: input.alert_before_km ?? 300,
        specs: input.specs ?? {},
        created_at: now,
        updated_at: now,
      };
      store.vehicles.push(vehicle);

      if (input.seed_defaults) {
        const templates = DEFAULT_CATEGORIES_BY_TYPE[input.vehicle_type];
        for (const item of templates) {
          store.categories.push({
            id: createId(),
            vehicle_id: vehicle.id,
            name: item.name,
            interval_km: item.interval_km,
            interval_months: item.interval_months ?? null,
            last_done_date: null,
            last_done_mileage: null,
            next_due_mileage: null,
            next_due_date: null,
            created_at: now,
            updated_at: now,
          });
        }
      }

      writeLocalStore(store);
      return vehicle;
    }

    const { data, error } = await supabase
      .from("vehicles")
      .insert({
        name: input.name.trim(),
        vehicle_type: input.vehicle_type,
        year: input.year,
        current_mileage: Math.max(0, Math.round(input.current_mileage || 0)),
        image_url: input.image_url ?? null,
        alert_before_km: input.alert_before_km ?? 300,
        specs: input.specs ?? {},
      })
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    const vehicle = normalizeVehicle(data as Vehicle);

    if (input.seed_defaults) {
      const templates = DEFAULT_CATEGORIES_BY_TYPE[input.vehicle_type];
      const rows = templates.map((item) => ({
        vehicle_id: vehicle.id,
        name: item.name,
        interval_km: item.interval_km,
        interval_months: item.interval_months ?? null,
      }));
      const { error: catError } = await supabase
        .from("maintenance_categories")
        .insert(rows);
      if (catError) throw new Error(catError.message);
    }

    return vehicle;
  },

  async updateVehicle(id: string, input: UpdateVehicleInput): Promise<Vehicle> {
    const now = new Date().toISOString();
    const supabase = getSupabaseClient();

    if (!supabase) {
      const store = readLocalStore();
      const idx = store.vehicles.findIndex((v) => v.id === id);
      if (idx === -1) throw new Error("ไม่พบข้อมูลรถ");
      const updated: Vehicle = {
        ...store.vehicles[idx],
        ...input,
        name: input.name !== undefined ? input.name.trim() : store.vehicles[idx].name,
        specs: input.specs !== undefined ? input.specs : store.vehicles[idx].specs,
        updated_at: now,
      };
      store.vehicles[idx] = updated;
      writeLocalStore(store);
      return updated;
    }

    const payload: Record<string, unknown> = {};
    if (input.name !== undefined) payload.name = input.name.trim();
    if (input.vehicle_type !== undefined) payload.vehicle_type = input.vehicle_type;
    if (input.year !== undefined) payload.year = input.year;
    if (input.current_mileage !== undefined)
      payload.current_mileage = Math.max(0, Math.round(input.current_mileage));
    if (input.image_url !== undefined) payload.image_url = input.image_url;
    if (input.alert_before_km !== undefined)
      payload.alert_before_km = Math.max(0, Math.round(input.alert_before_km));
    if (input.specs !== undefined) payload.specs = input.specs;

    const { data, error } = await supabase
      .from("vehicles")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return normalizeVehicle(data as Vehicle);
  },

  async deleteVehicle(id: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      const store = readLocalStore();
      store.vehicles = store.vehicles.filter((v) => v.id !== id);
      store.categories = store.categories.filter((c) => c.vehicle_id !== id);
      store.logs = store.logs.filter((l) => l.vehicle_id !== id);
      store.repairs = store.repairs.filter((r) => r.vehicle_id !== id);
      store.documents = store.documents.filter((d) => d.vehicle_id !== id);
      writeLocalStore(store);
      return;
    }

    const { error } = await supabase.from("vehicles").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },

  // -------------------- MAINTENANCE CATEGORIES --------------------

  async listCategories(vehicleId: string): Promise<MaintenanceCategory[]> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return readLocalStore().categories.filter(
        (c) => c.vehicle_id === vehicleId
      );
    }

    const { data, error } = await supabase
      .from("maintenance_categories")
      .select("*")
      .eq("vehicle_id", vehicleId)
      .order("created_at", { ascending: true });

    if (error) throw new Error(error.message);
    return ((data ?? []) as MaintenanceCategory[]).map(normalizeCategory);
  },

  async createCategory(input: CreateCategoryInput): Promise<MaintenanceCategory> {
    const now = new Date().toISOString();
    const intervalKm = Math.max(1, Math.round(input.interval_km));
    const intervalMonths =
      input.interval_months && input.interval_months > 0
        ? Math.round(input.interval_months)
        : null;
    const lastMileage =
      input.last_done_mileage !== undefined && input.last_done_mileage !== null
        ? Math.max(0, Math.round(input.last_done_mileage))
        : null;
    const nextDue = lastMileage !== null ? lastMileage + intervalKm : null;
    const lastDate = input.last_done_date ?? null;
    const nextDueDate = addMonthsToIsoDate(lastDate, intervalMonths);

    const supabase = getSupabaseClient();
    if (!supabase) {
      const store = readLocalStore();
      const cat: MaintenanceCategory = {
        id: createId(),
        vehicle_id: input.vehicle_id,
        name: input.name.trim(),
        interval_km: intervalKm,
        interval_months: intervalMonths,
        last_done_date: lastDate,
        last_done_mileage: lastMileage,
        next_due_mileage: nextDue,
        next_due_date: nextDueDate,
        created_at: now,
        updated_at: now,
      };
      store.categories.push(cat);
      writeLocalStore(store);
      return cat;
    }

    const { data, error } = await supabase
      .from("maintenance_categories")
      .insert({
        vehicle_id: input.vehicle_id,
        name: input.name.trim(),
        interval_km: intervalKm,
        interval_months: intervalMonths,
        last_done_date: lastDate,
        last_done_mileage: lastMileage,
        next_due_mileage: nextDue,
        next_due_date: nextDueDate,
      })
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return normalizeCategory(data as MaintenanceCategory);
  },

  async updateCategory(
    id: string,
    input: UpdateCategoryInput
  ): Promise<MaintenanceCategory> {
    const now = new Date().toISOString();
    const supabase = getSupabaseClient();

    if (!supabase) {
      const store = readLocalStore();
      const idx = store.categories.findIndex((c) => c.id === id);
      if (idx === -1) throw new Error("ไม่พบหมวดหมู่ซ่อมบำรุง");
      const current = store.categories[idx];
      const intervalKm =
        input.interval_km !== undefined
          ? Math.max(1, Math.round(input.interval_km))
          : current.interval_km;
      const intervalMonths =
        input.interval_months !== undefined
          ? input.interval_months && input.interval_months > 0
            ? Math.round(input.interval_months)
            : null
          : current.interval_months;
      const lastDoneMileage =
        input.last_done_mileage !== undefined
          ? input.last_done_mileage
          : current.last_done_mileage;
      const lastDoneDate =
        input.last_done_date !== undefined
          ? input.last_done_date
          : current.last_done_date;
      const nextDueMileage =
        input.next_due_mileage !== undefined
          ? input.next_due_mileage
          : lastDoneMileage !== null
            ? lastDoneMileage + intervalKm
            : null;
      const nextDueDate =
        input.next_due_date !== undefined
          ? input.next_due_date
          : addMonthsToIsoDate(lastDoneDate, intervalMonths);

      const updated: MaintenanceCategory = {
        ...current,
        name: input.name !== undefined ? input.name.trim() : current.name,
        interval_km: intervalKm,
        interval_months: intervalMonths,
        last_done_date: lastDoneDate,
        last_done_mileage: lastDoneMileage,
        next_due_mileage: nextDueMileage,
        next_due_date: nextDueDate,
        updated_at: now,
      };
      store.categories[idx] = updated;
      writeLocalStore(store);
      return updated;
    }

    const payload: Record<string, unknown> = {};
    if (input.name !== undefined) payload.name = input.name.trim();
    if (input.interval_km !== undefined)
      payload.interval_km = Math.max(1, Math.round(input.interval_km));
    if (input.interval_months !== undefined)
      payload.interval_months =
        input.interval_months && input.interval_months > 0
          ? Math.round(input.interval_months)
          : null;
    if (input.last_done_date !== undefined)
      payload.last_done_date = input.last_done_date;
    if (input.last_done_mileage !== undefined)
      payload.last_done_mileage = input.last_done_mileage;
    if (input.next_due_mileage !== undefined)
      payload.next_due_mileage = input.next_due_mileage;
    if (input.next_due_date !== undefined)
      payload.next_due_date = input.next_due_date;

    const { data, error } = await supabase
      .from("maintenance_categories")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return normalizeCategory(data as MaintenanceCategory);
  },

  async deleteCategory(id: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      const store = readLocalStore();
      store.categories = store.categories.filter((c) => c.id !== id);
      writeLocalStore(store);
      return;
    }

    const { error } = await supabase
      .from("maintenance_categories")
      .delete()
      .eq("id", id);
    if (error) throw new Error(error.message);
  },

  async recordCategoryService(
    input: RecordCategoryServiceInput
  ): Promise<{ category: MaintenanceCategory; log: MaintenanceLog }> {
    const mileage = Math.max(0, Math.round(input.mileage));
    const nextDueMileage = mileage + input.category.interval_km;
    const nextDueDate = addMonthsToIsoDate(
      input.service_date,
      input.category.interval_months
    );
    const now = new Date().toISOString();

    let receiptUrl = input.receipt_url ?? null;
    if (input.receipt_file) {
      receiptUrl = await this.uploadReceiptImage(
        input.receipt_file,
        input.category.vehicle_id
      );
    }

    const supabase = getSupabaseClient();

    if (!supabase) {
      const store = readLocalStore();
      const catIdx = store.categories.findIndex(
        (c) => c.id === input.category.id
      );
      if (catIdx === -1) throw new Error("ไม่พบหมวดหมู่ซ่อมบำรุง");

      const updatedCat: MaintenanceCategory = {
        ...store.categories[catIdx],
        last_done_date: input.service_date,
        last_done_mileage: mileage,
        next_due_mileage: nextDueMileage,
        next_due_date: nextDueDate,
        updated_at: now,
      };
      store.categories[catIdx] = updatedCat;

      const log: MaintenanceLog = {
        id: createId(),
        vehicle_id: input.category.vehicle_id,
        category_id: input.category.id,
        category_name: input.category.name,
        service_date: input.service_date,
        mileage,
        cost: input.cost ?? null,
        note: input.note?.trim() || null,
        receipt_url: receiptUrl,
        created_at: now,
      };
      store.logs.unshift(log);

      const vIdx = store.vehicles.findIndex(
        (v) => v.id === input.category.vehicle_id
      );
      if (vIdx !== -1 && mileage > store.vehicles[vIdx].current_mileage) {
        store.vehicles[vIdx] = {
          ...store.vehicles[vIdx],
          current_mileage: mileage,
          updated_at: now,
        };
      }

      writeLocalStore(store);
      return { category: updatedCat, log };
    }

    const { data: catData, error: catError } = await supabase
      .from("maintenance_categories")
      .update({
        last_done_date: input.service_date,
        last_done_mileage: mileage,
        next_due_mileage: nextDueMileage,
        next_due_date: nextDueDate,
      })
      .eq("id", input.category.id)
      .select("*")
      .single();

    if (catError) throw new Error(catError.message);

    const { data: logData, error: logError } = await supabase
      .from("maintenance_logs")
      .insert({
        vehicle_id: input.category.vehicle_id,
        category_id: input.category.id,
        category_name: input.category.name,
        service_date: input.service_date,
        mileage,
        cost: input.cost ?? null,
        note: input.note?.trim() || null,
        receipt_url: receiptUrl,
      })
      .select("*")
      .single();

    if (logError) throw new Error(logError.message);

    const { data: vehicleData } = await supabase
      .from("vehicles")
      .select("current_mileage")
      .eq("id", input.category.vehicle_id)
      .single();

    if (vehicleData && mileage > (vehicleData.current_mileage ?? 0)) {
      await supabase
        .from("vehicles")
        .update({ current_mileage: mileage })
        .eq("id", input.category.vehicle_id);
    }

    return {
      category: normalizeCategory(catData as MaintenanceCategory),
      log: logData as MaintenanceLog,
    };
  },

  // -------------------- MAINTENANCE LOGS --------------------

  async listLogs(vehicleId: string): Promise<MaintenanceLog[]> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return readLocalStore()
        .logs.filter((l) => l.vehicle_id === vehicleId)
        .sort((a, b) => b.service_date.localeCompare(a.service_date));
    }

    const { data, error } = await supabase
      .from("maintenance_logs")
      .select("*")
      .eq("vehicle_id", vehicleId)
      .order("service_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    return (data ?? []) as MaintenanceLog[];
  },

  async deleteLog(id: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      const store = readLocalStore();
      store.logs = store.logs.filter((l) => l.id !== id);
      writeLocalStore(store);
      return;
    }

    const { error } = await supabase
      .from("maintenance_logs")
      .delete()
      .eq("id", id);
    if (error) throw new Error(error.message);
  },

  // -------------------- GARAGE REPAIRS --------------------

  async listGarageRepairs(vehicleId: string): Promise<GarageRepair[]> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return readLocalStore()
        .repairs.filter((r) => r.vehicle_id === vehicleId)
        .sort((a, b) => b.service_date.localeCompare(a.service_date));
    }

    const { data, error } = await supabase
      .from("garage_repairs")
      .select("*")
      .eq("vehicle_id", vehicleId)
      .order("service_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    return (data ?? []) as GarageRepair[];
  },

  async createGarageRepair(
    input: CreateGarageRepairInput
  ): Promise<GarageRepair> {
    const now = new Date().toISOString();
    const mileage = Math.max(0, Math.round(input.mileage));
    const recheckInKm =
      input.recheck_in_km && input.recheck_in_km > 0
        ? Math.round(input.recheck_in_km)
        : null;
    const recheckDueMileage = recheckInKm !== null ? mileage + recheckInKm : null;
    const cost = Math.max(0, Number(input.cost) || 0);

    let receiptUrl = input.receipt_url ?? null;
    if (input.receipt_file) {
      receiptUrl = await this.uploadReceiptImage(
        input.receipt_file,
        input.vehicle_id
      );
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      const store = readLocalStore();
      const repair: GarageRepair = {
        id: createId(),
        vehicle_id: input.vehicle_id,
        service_date: input.service_date,
        mileage,
        garage_name: input.garage_name.trim(),
        description: input.description.trim(),
        cost,
        recheck_in_km: recheckInKm,
        recheck_due_mileage: recheckDueMileage,
        recheck_done: false,
        receipt_url: receiptUrl,
        created_at: now,
        updated_at: now,
      };
      store.repairs.unshift(repair);

      const vIdx = store.vehicles.findIndex((v) => v.id === input.vehicle_id);
      if (vIdx !== -1 && mileage > store.vehicles[vIdx].current_mileage) {
        store.vehicles[vIdx] = {
          ...store.vehicles[vIdx],
          current_mileage: mileage,
          updated_at: now,
        };
      }

      writeLocalStore(store);
      return repair;
    }

    const { data, error } = await supabase
      .from("garage_repairs")
      .insert({
        vehicle_id: input.vehicle_id,
        service_date: input.service_date,
        mileage,
        garage_name: input.garage_name.trim(),
        description: input.description.trim(),
        cost,
        recheck_in_km: recheckInKm,
        recheck_due_mileage: recheckDueMileage,
        recheck_done: false,
        receipt_url: receiptUrl,
      })
      .select("*")
      .single();

    if (error) throw new Error(error.message);

    const { data: vehicleData } = await supabase
      .from("vehicles")
      .select("current_mileage")
      .eq("id", input.vehicle_id)
      .single();

    if (vehicleData && mileage > (vehicleData.current_mileage ?? 0)) {
      await supabase
        .from("vehicles")
        .update({ current_mileage: mileage })
        .eq("id", input.vehicle_id);
    }

    return data as GarageRepair;
  },

  async updateGarageRepair(
    id: string,
    input: UpdateGarageRepairInput,
    vehicleIdForUpload?: string
  ): Promise<GarageRepair> {
    const now = new Date().toISOString();
    let uploadedReceiptUrl = input.receipt_url;
    if (input.receipt_file && vehicleIdForUpload) {
      uploadedReceiptUrl = await this.uploadReceiptImage(
        input.receipt_file,
        vehicleIdForUpload
      );
    }

    const supabase = getSupabaseClient();

    if (!supabase) {
      const store = readLocalStore();
      const idx = store.repairs.findIndex((r) => r.id === id);
      if (idx === -1) throw new Error("ไม่พบรายการซ่อมที่อู่");
      const current = store.repairs[idx];
      const mileage =
        input.mileage !== undefined
          ? Math.max(0, Math.round(input.mileage))
          : current.mileage;
      const recheckInKm =
        input.recheck_in_km !== undefined
          ? input.recheck_in_km && input.recheck_in_km > 0
            ? Math.round(input.recheck_in_km)
            : null
          : current.recheck_in_km;
      const recheckDueMileage =
        recheckInKm !== null ? mileage + recheckInKm : null;

      const updated: GarageRepair = {
        ...current,
        service_date: input.service_date ?? current.service_date,
        mileage,
        garage_name:
          input.garage_name !== undefined
            ? input.garage_name.trim()
            : current.garage_name,
        description:
          input.description !== undefined
            ? input.description.trim()
            : current.description,
        cost:
          input.cost !== undefined
            ? Math.max(0, Number(input.cost) || 0)
            : current.cost,
        recheck_in_km: recheckInKm,
        recheck_due_mileage: recheckDueMileage,
        recheck_done:
          input.recheck_done !== undefined
            ? input.recheck_done
            : current.recheck_done,
        receipt_url:
          uploadedReceiptUrl !== undefined
            ? uploadedReceiptUrl
            : current.receipt_url,
        updated_at: now,
      };
      store.repairs[idx] = updated;
      writeLocalStore(store);
      return updated;
    }

    const payload: Record<string, unknown> = {};
    if (input.service_date !== undefined)
      payload.service_date = input.service_date;
    if (input.mileage !== undefined)
      payload.mileage = Math.max(0, Math.round(input.mileage));
    if (input.garage_name !== undefined)
      payload.garage_name = input.garage_name.trim();
    if (input.description !== undefined)
      payload.description = input.description.trim();
    if (input.cost !== undefined)
      payload.cost = Math.max(0, Number(input.cost) || 0);
    if (input.recheck_done !== undefined)
      payload.recheck_done = input.recheck_done;
    if (uploadedReceiptUrl !== undefined)
      payload.receipt_url = uploadedReceiptUrl;

    if (input.recheck_in_km !== undefined || input.mileage !== undefined) {
      const { data: existing, error: fetchError } = await supabase
        .from("garage_repairs")
        .select("mileage, recheck_in_km")
        .eq("id", id)
        .single();
      if (fetchError) throw new Error(fetchError.message);

      const finalMileage =
        input.mileage !== undefined
          ? Math.max(0, Math.round(input.mileage))
          : existing.mileage;
      const finalRecheckIn =
        input.recheck_in_km !== undefined
          ? input.recheck_in_km && input.recheck_in_km > 0
            ? Math.round(input.recheck_in_km)
            : null
          : existing.recheck_in_km;

      payload.recheck_in_km = finalRecheckIn;
      payload.recheck_due_mileage =
        finalRecheckIn !== null ? finalMileage + finalRecheckIn : null;
    }

    const { data, error } = await supabase
      .from("garage_repairs")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return data as GarageRepair;
  },

  async deleteGarageRepair(id: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      const store = readLocalStore();
      store.repairs = store.repairs.filter((r) => r.id !== id);
      writeLocalStore(store);
      return;
    }

    const { error } = await supabase
      .from("garage_repairs")
      .delete()
      .eq("id", id);
    if (error) throw new Error(error.message);
  },

  // -------------------- VEHICLE DOCUMENTS (ภาษี/พ.ร.บ./ประกัน/ตรอ.) --------------------

  async listDocuments(vehicleId: string): Promise<VehicleDocument[]> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return readLocalStore()
        .documents.filter((d) => d.vehicle_id === vehicleId)
        .sort((a, b) => a.expiry_date.localeCompare(b.expiry_date));
    }

    const { data, error } = await supabase
      .from("vehicle_documents")
      .select("*")
      .eq("vehicle_id", vehicleId)
      .order("expiry_date", { ascending: true });

    if (error) throw new Error(error.message);
    return (data ?? []) as VehicleDocument[];
  },

  async createDocument(input: CreateDocumentInput): Promise<VehicleDocument> {
    const now = new Date().toISOString();
    let receiptUrl = input.receipt_url ?? null;
    if (input.receipt_file) {
      receiptUrl = await this.uploadReceiptImage(
        input.receipt_file,
        input.vehicle_id
      );
    }

    const alertDays =
      input.alert_before_days !== undefined
        ? Math.max(0, Math.round(input.alert_before_days))
        : 30;
    const cost =
      input.cost !== undefined && input.cost !== null
        ? Math.max(0, Number(input.cost))
        : null;

    const supabase = getSupabaseClient();
    if (!supabase) {
      const store = readLocalStore();
      const doc: VehicleDocument = {
        id: createId(),
        vehicle_id: input.vehicle_id,
        doc_type: input.doc_type,
        title: input.title.trim(),
        expiry_date: input.expiry_date,
        alert_before_days: alertDays,
        cost,
        note: input.note?.trim() || null,
        receipt_url: receiptUrl,
        created_at: now,
        updated_at: now,
      };
      store.documents.push(doc);
      writeLocalStore(store);
      return doc;
    }

    const { data, error } = await supabase
      .from("vehicle_documents")
      .insert({
        vehicle_id: input.vehicle_id,
        doc_type: input.doc_type,
        title: input.title.trim(),
        expiry_date: input.expiry_date,
        alert_before_days: alertDays,
        cost,
        note: input.note?.trim() || null,
        receipt_url: receiptUrl,
      })
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return data as VehicleDocument;
  },

  async updateDocument(
    id: string,
    input: UpdateDocumentInput,
    vehicleIdForUpload?: string
  ): Promise<VehicleDocument> {
    const now = new Date().toISOString();
    let uploadedReceiptUrl = input.receipt_url;
    if (input.receipt_file && vehicleIdForUpload) {
      uploadedReceiptUrl = await this.uploadReceiptImage(
        input.receipt_file,
        vehicleIdForUpload
      );
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      const store = readLocalStore();
      const idx = store.documents.findIndex((d) => d.id === id);
      if (idx === -1) throw new Error("ไม่พบเอกสารรถ");
      const current = store.documents[idx];
      const updated: VehicleDocument = {
        ...current,
        doc_type: input.doc_type ?? current.doc_type,
        title: input.title !== undefined ? input.title.trim() : current.title,
        expiry_date: input.expiry_date ?? current.expiry_date,
        alert_before_days:
          input.alert_before_days !== undefined
            ? Math.max(0, Math.round(input.alert_before_days))
            : current.alert_before_days,
        cost:
          input.cost !== undefined
            ? input.cost !== null
              ? Math.max(0, Number(input.cost))
              : null
            : current.cost,
        note:
          input.note !== undefined ? input.note?.trim() || null : current.note,
        receipt_url:
          uploadedReceiptUrl !== undefined
            ? uploadedReceiptUrl
            : current.receipt_url,
        updated_at: now,
      };
      store.documents[idx] = updated;
      writeLocalStore(store);
      return updated;
    }

    const payload: Record<string, unknown> = {};
    if (input.doc_type !== undefined) payload.doc_type = input.doc_type;
    if (input.title !== undefined) payload.title = input.title.trim();
    if (input.expiry_date !== undefined) payload.expiry_date = input.expiry_date;
    if (input.alert_before_days !== undefined)
      payload.alert_before_days = Math.max(0, Math.round(input.alert_before_days));
    if (input.cost !== undefined)
      payload.cost = input.cost !== null ? Math.max(0, Number(input.cost)) : null;
    if (input.note !== undefined) payload.note = input.note?.trim() || null;
    if (uploadedReceiptUrl !== undefined)
      payload.receipt_url = uploadedReceiptUrl;

    const { data, error } = await supabase
      .from("vehicle_documents")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return data as VehicleDocument;
  },

  async deleteDocument(id: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      const store = readLocalStore();
      store.documents = store.documents.filter((d) => d.id !== id);
      writeLocalStore(store);
      return;
    }

    const { error } = await supabase
      .from("vehicle_documents")
      .delete()
      .eq("id", id);
    if (error) throw new Error(error.message);
  },
};
