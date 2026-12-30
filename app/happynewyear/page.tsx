import type { Metadata } from "next";
import { Great_Vibes, Kanit } from "next/font/google";

import { NewYear } from "./new-year";

const kanit = Kanit({
  subsets: ["thai", "latin"],
  weight: ["400", "600", "700", "800"],
});

// ลายมือบนซองลับ ใช้เฉพาะตอนเปิดซอง จึงไม่โหลดล่วงหน้า
const script = Great_Vibes({
  subsets: ["latin"],
  weight: "400",
  preload: false,
  variable: "--font-script",
});

export const metadata: Metadata = {
  title: "Happy New Year 2027",
  description: "สวัสดีปีใหม่ 2027 กดปุ่มแล้วดูพลุด้วยกัน",
};

export default function HappyNewYearPage() {
  return <NewYear className={`${kanit.className} ${script.variable}`} />;
}
