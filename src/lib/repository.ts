import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import {
  DEFAULT_CATEGORIES_BY_TYPE,
  type CreateCategoryInput,
  type CreateGarageRepairInput,
  type CreateVehicleInput,
  type GarageRepair,
  type MaintenanceCategory,
  type MaintenanceLog,
  type RecordCategoryServiceInput,
  type UpdateCategoryInput,
  type UpdateGarageRepairInput,
  type UpdateVehicleInput,
  type Vehicle,
} from "@/types/vehicle";

interface LocalStore {
  vehicles: Vehicle[];
  categories: MaintenanceCategory[];
  logs: MaintenanceLog[];
  repairs: GarageRepair[];
}

const STORAGE_KEY = "vehicle-manual-local-db-v1";

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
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
        last_done_date: "2026-01-10",
        last_done_mileage: 40000,
        next_due_mileage: 41500,
        created_at: now,
        updated_at: now,
      },
      {
        id: chainCatId,
        vehicle_id: cbrId,
        name: "ทำความสะอาด/ตั้งโซ่",
        interval_km: 1000,
        last_done_date: "2026-01-05",
        last_done_mileage: 39600,
        next_due_mileage: 40600,
        created_at: now,
        updated_at: now,
      },
      {
        id: brakeCatId,
        vehicle_id: cbrId,
        name: "ตรวจเช็คผ้าเบรก",
        interval_km: 5000,
        last_done_date: "2025-11-20",
        last_done_mileage: 37000,
        next_due_mileage: 42000,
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
        created_at: now,
      },
    ],
    repairs: [],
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
      vehicles: parsed.vehicles ?? [],
      categories: parsed.categories ?? [],
      logs: parsed.logs ?? [],
      repairs: parsed.repairs ?? [],
    };
  } catch {
    const seeded = createInitialDemoStore();
    return seeded;
  }
}

function writeLocalStore(store: LocalStore): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 480;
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
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = () => reject(new Error("ไม่สามารถอ่านไฟล์รูปภาพได้"));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("ไม่สามารถโหลดไฟล์รูปภาพได้"));
    reader.readAsDataURL(file);
  });
}

export const repository = {
  mode: isSupabaseConfigured ? ("supabase" as const) : ("local" as const),

  async uploadVehicleImage(file: File, vehicleId: string): Promise<string> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return compressImageToDataUrl(file);
    }

    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const filePath = `${vehicleId}/${Date.now()}.${ext}`;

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
    return (data ?? []) as Vehicle[];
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
            last_done_date: null,
            last_done_mileage: null,
            next_due_mileage: null,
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
      })
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    const vehicle = data as Vehicle;

    if (input.seed_defaults) {
      const templates = DEFAULT_CATEGORIES_BY_TYPE[input.vehicle_type];
      const rows = templates.map((item) => ({
        vehicle_id: vehicle.id,
        name: item.name,
        interval_km: item.interval_km,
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

    const { data, error } = await supabase
      .from("vehicles")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return data as Vehicle;
  },

  async deleteVehicle(id: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      const store = readLocalStore();
      store.vehicles = store.vehicles.filter((v) => v.id !== id);
      store.categories = store.categories.filter((c) => c.vehicle_id !== id);
      store.logs = store.logs.filter((l) => l.vehicle_id !== id);
      store.repairs = store.repairs.filter((r) => r.vehicle_id !== id);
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
    return (data ?? []) as MaintenanceCategory[];
  },

  async createCategory(input: CreateCategoryInput): Promise<MaintenanceCategory> {
    const now = new Date().toISOString();
    const intervalKm = Math.max(1, Math.round(input.interval_km));
    const lastMileage =
      input.last_done_mileage !== undefined && input.last_done_mileage !== null
        ? Math.max(0, Math.round(input.last_done_mileage))
        : null;
    const nextDue = lastMileage !== null ? lastMileage + intervalKm : null;

    const supabase = getSupabaseClient();
    if (!supabase) {
      const store = readLocalStore();
      const cat: MaintenanceCategory = {
        id: createId(),
        vehicle_id: input.vehicle_id,
        name: input.name.trim(),
        interval_km: intervalKm,
        last_done_date: input.last_done_date ?? null,
        last_done_mileage: lastMileage,
        next_due_mileage: nextDue,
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
        last_done_date: input.last_done_date ?? null,
        last_done_mileage: lastMileage,
        next_due_mileage: nextDue,
      })
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return data as MaintenanceCategory;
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
      const lastDoneMileage =
        input.last_done_mileage !== undefined
          ? input.last_done_mileage
          : current.last_done_mileage;
      const nextDueMileage =
        input.next_due_mileage !== undefined
          ? input.next_due_mileage
          : lastDoneMileage !== null
            ? lastDoneMileage + intervalKm
            : null;

      const updated: MaintenanceCategory = {
        ...current,
        name: input.name !== undefined ? input.name.trim() : current.name,
        interval_km: intervalKm,
        last_done_date:
          input.last_done_date !== undefined
            ? input.last_done_date
            : current.last_done_date,
        last_done_mileage: lastDoneMileage,
        next_due_mileage: nextDueMileage,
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
    if (input.last_done_date !== undefined)
      payload.last_done_date = input.last_done_date;
    if (input.last_done_mileage !== undefined)
      payload.last_done_mileage = input.last_done_mileage;
    if (input.next_due_mileage !== undefined)
      payload.next_due_mileage = input.next_due_mileage;

    const { data, error } = await supabase
      .from("maintenance_categories")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return data as MaintenanceCategory;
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
    const now = new Date().toISOString();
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
      })
      .select("*")
      .single();

    if (logError) throw new Error(logError.message);

    // อัปเดตเลขไมล์รถหากเลขไมล์ที่บันทึกมากกว่าปัจจุบัน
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
      category: catData as MaintenanceCategory,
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
    input: UpdateGarageRepairInput
  ): Promise<GarageRepair> {
    const now = new Date().toISOString();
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
};
