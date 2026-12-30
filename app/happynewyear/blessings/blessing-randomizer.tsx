"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { type Blessing, BLESSINGS, CATEGORY_LABELS } from "./blessings";
import styles from "./blessings.module.css";
import { ConfettiCanvas } from "./confetti-canvas";

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300";
const BADGE =
  "rounded-full border border-amber-300/40 bg-amber-300/15 px-3 py-1 text-sm font-medium text-amber-100";

export function BlessingRandomizer({ recipientName }: { recipientName: string }) {
  const [currentBlessing, setCurrentBlessing] = useState<Blessing | null>(null);
  const [drawCount, setDrawCount] = useState(0);
  const [isShaking, setIsShaking] = useState(false);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">("idle");
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    };
  }, []);

  const trimmedName = recipientName.trim();
  const recipientHeading = trimmedName ? `แด่ ${trimmedName}` : "สวัสดีปีใหม่ 2027";

  const handleDraw = () => {
    // ไม่สุ่มซ้ำใบเดิมติดกัน
    const candidates = BLESSINGS.filter((item) => item.id !== currentBlessing?.id);
    setCurrentBlessing(candidates[Math.floor(Math.random() * candidates.length)]);
    setDrawCount((prev) => prev + 1);
    setCopyStatus("idle");

    // เอาคลาสออกหนึ่งเฟรมก่อน การ์ดจึงเขย่าใหม่ได้แม้กดรัว ๆ
    setIsShaking(false);
    if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    requestAnimationFrame(() => {
      setIsShaking(true);
      shakeTimerRef.current = setTimeout(() => setIsShaking(false), 500);
    });
  };

  const handleCopy = async () => {
    if (!currentBlessing) return;
    const textToCopy = `${recipientHeading}\n${currentBlessing.text}\n(คีย์เวิร์ดนำโชคปี 2027: ${currentBlessing.keyword})`;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("error");
    }
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopyStatus("idle"), 2000);
  };

  return (
    <>
      <ConfettiCanvas burstKey={drawCount} />

      <div className="relative z-10 mx-auto flex min-h-dvh max-w-[720px] flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
        <header className="pt-2 text-center">
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-300/10 px-3 py-1 text-xs font-semibold tracking-wide text-amber-200">
            ✨ HAPPY NEW YEAR 2027 ✨
          </div>
          <h1 className="mb-2 text-3xl leading-snug font-bold text-white sm:text-4xl">
            สุ่มคำอวยพรปีใหม่ 2027
          </h1>
          <p className="text-base text-slate-200 sm:text-lg">
            กดปุ่มเดียว รับคำอวยพรต้อนรับปีใหม่
          </p>
        </header>

        <main className="flex flex-1 flex-col justify-center gap-4">
          <article
            aria-live="polite"
            className={`relative overflow-hidden rounded-2xl border-2 border-amber-300/70 bg-[#18213f] px-5 py-7 text-center shadow-2xl shadow-black/40 sm:px-10 sm:py-10 ${
              isShaking ? styles.shake : ""
            }`}
          >
            {!currentBlessing ? (
              <div className="flex flex-col items-center gap-3 py-6">
                <div
                  aria-hidden="true"
                  className="grid h-16 w-16 place-items-center rounded-full border border-amber-300/25 bg-amber-300/10 text-3xl"
                >
                  🧧
                </div>
                <h2 className="text-xl leading-relaxed font-semibold text-balance text-white sm:text-2xl">
                  พร้อมรับคำอวยพรแรกของปี 2027 แล้วหรือยัง?
                </h2>
                <p className="max-w-md text-base text-slate-200">
                  มีคีย์เวิร์ดนำโชคประจำปีให้ด้วย
                </p>
              </div>
            ) : (
              <div
                key={drawCount}
                className={`${styles.fadeUp} flex flex-col items-center gap-4 py-2`}
              >
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <span className={BADGE}>{CATEGORY_LABELS[currentBlessing.category]}</span>
                  <span className={BADGE}>
                    คำอวยพรใบที่ {String(currentBlessing.id).padStart(2, "0")}
                  </span>
                </div>
                <p className="max-w-full text-xl font-bold break-words text-amber-300 sm:text-2xl">
                  {recipientHeading}
                </p>
                <blockquote className="max-w-[560px] text-[1.375rem] leading-[1.75] font-medium text-balance text-white sm:text-2xl sm:leading-[1.75]">
                  “{currentBlessing.text}”
                </blockquote>
                <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-xl bg-[#0b1020] px-4 py-2.5 text-base text-slate-200">
                  <span>คีย์เวิร์ดนำโชคปี 2027:</span>
                  <strong className="text-lg font-bold text-amber-300">
                    {currentBlessing.keyword}
                  </strong>
                </div>
              </div>
            )}
          </article>

          <div className="mt-1 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={handleDraw}
              className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 px-6 py-3 text-base font-bold text-slate-900 shadow-lg shadow-amber-500/20 transition hover:brightness-110 active:scale-[0.98] ${FOCUS}`}
            >
              <span aria-hidden="true">🎲</span>
              <span>{currentBlessing ? "สุ่มคำอวยพรใหม่" : "สุ่มคำอวยพรปีใหม่ 2027"}</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              disabled={!currentBlessing}
              className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/30 bg-[#18213f] px-5 py-3 text-base font-semibold text-white transition hover:border-amber-400/40 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-white/30 ${FOCUS}`}
            >
              <span aria-hidden="true">📋</span>
              <span aria-live="polite">
                {copyStatus === "copied"
                  ? "คัดลอกแล้ว!"
                  : copyStatus === "error"
                    ? "คัดลอกไม่สำเร็จ"
                    : "คัดลอกคำอวยพร"}
              </span>
            </button>
          </div>
        </main>

        <footer className="pt-2 text-center text-sm text-balance text-slate-300">
          <Link
            href="/happynewyear"
            className={`mb-2 inline-block rounded px-3 py-2 text-base text-amber-200 underline-offset-4 hover:underline ${FOCUS}`}
          >
            🎆 กลับไปดูพลุ
          </Link>
          <p>สวัสดีปีใหม่ พ.ศ. 2570 / ค.ศ. 2027 • ขอให้เป็นปีที่สดใสและเต็มไปด้วยเรื่องราวดีๆ</p>
        </footer>
      </div>
    </>
  );
}
