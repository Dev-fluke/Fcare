-- ============================================================================
-- Vehicle Manual (คู่มือดูแลรถส่วนตัว) - Supabase PostgreSQL Schema
-- ============================================================================
-- วิธีใช้:
-- 1. เปิด Supabase Dashboard > SQL Editor > New query
-- 2. คัดลอกไฟล์นี้ทั้งหมดแล้วกด Run
-- ============================================================================

-- 1) ตารางเก็บข้อมูลรถ (รถยนต์ / มอเตอร์ไซค์)
create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  vehicle_type text not null default 'motorcycle' check (vehicle_type in ('motorcycle', 'car')),
  year integer,
  current_mileage integer not null default 0 check (current_mileage >= 0),
  image_url text,
  alert_before_km integer not null default 300 check (alert_before_km >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2) ตารางหมวดหมู่ซ่อมบำรุงตามระยะ (เช่น ถ่ายน้ำมันเครื่อง ทุกๆ 1,500 กม.)
create table if not exists public.maintenance_categories (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  name text not null,
  interval_km integer not null check (interval_km > 0),
  last_done_date date,
  last_done_mileage integer check (last_done_mileage is null or last_done_mileage >= 0),
  next_due_mileage integer check (next_due_mileage is null or next_due_mileage >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3) ตารางประวัติการซ่อมตามหมวดหมู่ (เก็บ log ย้อนหลังทุกครั้งที่กดบันทึก)
create table if not exists public.maintenance_logs (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  category_id uuid references public.maintenance_categories(id) on delete set null,
  category_name text not null,
  service_date date not null default current_date,
  mileage integer not null check (mileage >= 0),
  cost numeric(10, 2) check (cost is null or cost >= 0),
  note text,
  created_at timestamptz not null default now()
);

-- 4) ตารางบันทึกการซ่อมที่อู่ (กรณีอื่นๆ ตามอาการรถ)
create table if not exists public.garage_repairs (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  service_date date not null default current_date,
  mileage integer not null check (mileage >= 0),
  garage_name text not null,
  description text not null,
  cost numeric(10, 2) not null default 0 check (cost >= 0),
  recheck_in_km integer check (recheck_in_km is null or recheck_in_km > 0),
  recheck_due_mileage integer check (recheck_due_mileage is null or recheck_due_mileage >= 0),
  recheck_done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes สำหรับค้นหาเร็วขึ้น
create index if not exists idx_maintenance_categories_vehicle_id
  on public.maintenance_categories(vehicle_id);

create index if not exists idx_maintenance_logs_vehicle_id
  on public.maintenance_logs(vehicle_id, service_date desc);

create index if not exists idx_garage_repairs_vehicle_id
  on public.garage_repairs(vehicle_id, service_date desc);

-- Trigger อัปเดต updated_at อัตโนมัติ
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_vehicles_updated_at on public.vehicles;
create trigger trg_vehicles_updated_at
  before update on public.vehicles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_maintenance_categories_updated_at on public.maintenance_categories;
create trigger trg_maintenance_categories_updated_at
  before update on public.maintenance_categories
  for each row execute function public.set_updated_at();

drop trigger if exists trg_garage_repairs_updated_at on public.garage_repairs;
create trigger trg_garage_repairs_updated_at
  before update on public.garage_repairs
  for each row execute function public.set_updated_at();

-- ============================================================================
-- Row Level Security (โหมดส่วนตัวแบบไม่ล็อกอิน)
-- หมายเหตุ: หากอนาคตต้องการเปิดล็อกอิน ให้เปลี่ยน policy เป็น auth.uid() แทน
-- ============================================================================
alter table public.vehicles enable row level security;
alter table public.maintenance_categories enable row level security;
alter table public.maintenance_logs enable row level security;
alter table public.garage_repairs enable row level security;

drop policy if exists "Allow all on vehicles" on public.vehicles;
create policy "Allow all on vehicles" on public.vehicles
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "Allow all on maintenance_categories" on public.maintenance_categories;
create policy "Allow all on maintenance_categories" on public.maintenance_categories
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "Allow all on maintenance_logs" on public.maintenance_logs;
create policy "Allow all on maintenance_logs" on public.maintenance_logs
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "Allow all on garage_repairs" on public.garage_repairs;
create policy "Allow all on garage_repairs" on public.garage_repairs
  for all to anon, authenticated using (true) with check (true);

-- ============================================================================
-- Storage Bucket สำหรับเก็บรูปประจำตัวรถ (Profile Photo)
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('vehicle-images', 'vehicle-images', true)
on conflict (id) do nothing;

drop policy if exists "Public read vehicle-images" on storage.objects;
create policy "Public read vehicle-images" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'vehicle-images');

drop policy if exists "Public upload vehicle-images" on storage.objects;
create policy "Public upload vehicle-images" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'vehicle-images');

drop policy if exists "Public update vehicle-images" on storage.objects;
create policy "Public update vehicle-images" on storage.objects
  for update to anon, authenticated
  using (bucket_id = 'vehicle-images');

drop policy if exists "Public delete vehicle-images" on storage.objects;
create policy "Public delete vehicle-images" on storage.objects
  for delete to anon, authenticated
  using (bucket_id = 'vehicle-images');
