import type { Metadata } from "next";
import { Noto_Sans_Thai } from "next/font/google";

import { ResumeView } from "@/components/resume/resume-view";
import { resume } from "@/data/resume";

const font = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "600", "700"],
});

export const metadata: Metadata = {
  title: `เรซูเม่ ${resume.firstName} ${resume.lastName}`,
  description: resume.title,
};

export default function ResumePage() {
  return (
    <div
      className={`${font.className} min-h-dvh print:min-h-0 print:bg-white`}
    >
      {/* Prints as one A4 page with the background colours. */}
      <style>{`@page { size: A4; margin: 0; } @media print { html { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }`}</style>
      <ResumeView data={resume} />
    </div>
  );
}
