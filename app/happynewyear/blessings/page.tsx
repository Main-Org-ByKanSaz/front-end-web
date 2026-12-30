import type { Metadata } from "next";
import { Noto_Sans_Thai } from "next/font/google";

import { BlessingRandomizer } from "./blessing-randomizer";

const notoSansThai = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "สุ่มคำอวยพรปีใหม่ 2027",
  description: "สุ่มคำอวยพรมงคลและคีย์เวิร์ดนำโชคต้อนรับปีใหม่ 2027",
};

/** ใส่ชื่อผู้รับมากับลิงก์ได้ เช่น /happynewyear/blessings?name=คุณพลอย */
export default async function BlessingsPage({
  searchParams,
}: {
  searchParams: Promise<{ name?: string | string[] }>;
}) {
  const { name } = await searchParams;
  const recipientName = typeof name === "string" ? name.slice(0, 40) : "";

  return (
    <div
      lang="th"
      className={`${notoSansThai.className} min-h-dvh overflow-x-clip bg-[#0b1020] bg-[radial-gradient(circle_at_50%_0%,#1f2a52_0%,#0b1020_60%)] text-slate-50`}
    >
      <BlessingRandomizer recipientName={recipientName} />
    </div>
  );
}
