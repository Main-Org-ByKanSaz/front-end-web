import { redirect } from "next/navigation";

// หน้าแรกของเว็บคือหน้าสวัสดีปีใหม่ (หน้า Login อยู่ที่ /login)
export default function HomePage() {
  redirect("/happynewyear");
}
