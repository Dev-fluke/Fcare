import { connection, NextResponse } from "next/server";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

/**
 * Endpoint เบาๆ สำหรับให้ Vercel Cron เรียกสัปดาห์ละ 1 ครั้ง
 * เพื่อป้องกันไม่ให้ Supabase Free Tier ถูก Auto-pause เมื่อไม่ได้เปิดใช้งานเกิน 7 วัน
 */
export async function GET() {
  await connection();
  if (!isSupabaseConfigured) {
    return NextResponse.json({ ok: true, mode: "local" });
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: "Supabase not initialized" }, { status: 500 });
  }

  const { error } = await supabase
    .from("vehicles")
    .select("id", { count: "exact", head: true });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, mode: "supabase", timestamp: new Date().toISOString() });
}
