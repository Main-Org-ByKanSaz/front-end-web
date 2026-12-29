import type { Metadata } from "next";
import { Kanit } from "next/font/google";

import { NewYear } from "./new-year";

const kanit = Kanit({
  subsets: ["thai", "latin"],
  weight: ["600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Happy New Year 2027",
  description: "สวัสดีปีใหม่ 2027 กดปุ่มแล้วดูพลุด้วยกัน",
};

export default function HappyNewYearPage() {
  return <NewYear className={kanit.className} />;
}
