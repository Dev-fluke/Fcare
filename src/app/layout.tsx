import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Thai } from "next/font/google";
import "./globals.css";

const ibmPlexThai = IBM_Plex_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-thai",
});

export const metadata: Metadata = {
  title: "Fcare | คู่มือดูแลรถของฉัน",
  description:
    "เว็บแอปบันทึกเลขไมล์ ติดตามรอบซ่อมบำรุง และประวัติการซ่อมที่อู่สำหรับรถยนต์และมอเตอร์ไซค์",
  appleWebApp: {
    capable: true,
    title: "Fcare",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f97316",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className={`${ibmPlexThai.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#fffaf5] text-slate-900 font-sans">
        {children}
      </body>
    </html>
  );
}
