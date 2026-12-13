import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Fcare - คู่มือดูแลรถของฉัน",
    short_name: "Fcare",
    description:
      "เว็บแอปบันทึกเลขไมล์ ติดตามรอบซ่อมบำรุง และประวัติการซ่อมที่อู่",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#f97316",
    lang: "th",
  };
}
