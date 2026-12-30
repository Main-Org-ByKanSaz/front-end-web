"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Fireworks, type Point } from "./fireworks";
import { Melody } from "./melody";
import styles from "./new-year.module.css";

// จดหมายลับมีรูปอยู่ข้างใน จึงโหลดเฉพาะลิงก์ ?best=1
const loadSecretLetter = () => import("./secret-letter").then((module) => module.SecretLetter);
const SecretLetter = dynamic(loadSecretLetter, { ssr: false });

const GREETING = "Happy New Year";

/** ส่องแสงสีของพลุลงบนตัวหนังสือทุกชิ้น จากทิศที่พลุแตก แล้วค่อย ๆ จางลง */
function lightText(stage: HTMLElement, color: string, at: Point) {
  const tints = [...stage.querySelectorAll<HTMLElement>("[data-tint]")];
  const boxes = tints.map((tint) => tint.getBoundingClientRect());
  tints.forEach((tint, i) => {
    tint.style.setProperty("--lit", color);
    tint.style.setProperty("--light-x", `${at.x - boxes[i].left}px`);
    tint.style.setProperty("--light-y", `${at.y - boxes[i].top}px`);
    tint.getAnimations().forEach((old) => old.cancel());
    tint.animate({ opacity: [1, 0] }, { duration: 1500, easing: "ease-out" });
  });
}

/** ประกายทองวิ่งผ่านตัวหนังสือหนึ่งครั้ง */
function sweepShine(stage: HTMLElement) {
  const timing = { duration: 1700, easing: "ease-in-out" };
  const [left, right] = ["translateX(-100%)", "translateX(100%)"];
  for (const shine of stage.querySelectorAll("[data-shine]")) {
    // ปกติชั้นนี้ซ่อนด้วย opacity 0 การ์ดจอจึงข้ามไปได้เลยตอนไม่มีประกาย
    shine.animate({ transform: [left, right], opacity: [1, 1] }, timing);
    shine.animate(
      { transform: [right, left] },
      { ...timing, pseudoElement: "::before" },
    );
  }
}

/** มือถือ: ตัวหนังสือเรืองทองพร้อมพลุชุดใหญ่ เปลี่ยนแค่ opacity จึงไม่ต้องวาดใหม่ */
function glowGold(stage: HTMLElement) {
  for (const tint of stage.querySelectorAll("[data-tint]")) {
    tint.animate(
      { opacity: [0, 0.8, 0] },
      { duration: 1500, easing: "ease-in-out" },
    );
  }
}

/**
 * ตัวหนังสือหนึ่งชิ้นกับชั้นแสงของมัน (ดูใน new-year.module.css)
 * ชั้นแสงใช้ข้อความจาก data-text เพื่อให้ textContent มีข้อความแค่ชุดเดียว
 * เพราะพลุลูกแรกอ่าน textContent ไปเรียงเป็นตัวเลขปี
 */
function LitText({ children }: { children: string }) {
  return (
    <span className={styles.lit} data-text={children}>
      <span className={styles.fill}>{children}</span>
      <span className={styles.tint} data-text={children} data-tint="" />
      <span className={styles.shine} data-text={children} data-shine="" />
    </span>
  );
}

function SpeakerIcon({ on }: { on: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" />
      <path d={on ? "M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12" : "m16 9 6 6M22 9l-6 6"} />
    </svg>
  );
}

/** มือที่แตะให้ดูเป็นตัวอย่าง onTap ถูกเรียกตอนปลายนิ้วกดลงพอดี */
function TapGuide({ onTap }: { onTap: (at: Point) => void }) {
  const tap = (event: React.AnimationEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    onTap({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
  };

  return (
    <div className={styles.guide} aria-hidden="true">
      <span className={styles.ripple} onAnimationStart={tap} onAnimationIteration={tap} />
      <svg className={styles.hand} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 15V4a2 2 0 0 1 4 0v5a2 2 0 0 1 4 .5 2 2 0 0 1 4 1 2 2 0 0 1 4 .8V14a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.3l-3.6-3.6a2 2 0 0 1 2.8-2.8z" />
        <path d="M10 9v3M14 9.5V12M18 10.5V12" />
      </svg>
    </div>
  );
}

export function NewYear({ className }: { className: string }) {
  const [started, setStarted] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [tapped, setTapped] = useState(false);
  /** เปิดด้วยลิงก์ /happynewyear?best=1 เท่านั้น */
  const [hasSecret, setHasSecret] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const stageRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const yearRef = useRef<HTMLSpanElement>(null);
  const showRef = useRef<Fireworks | null>(null);
  const melodyRef = useRef<Melody | null>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!canvasRef.current || !stage) return;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    // แสงบนตัวหนังสือแบบเต็มกินแรงมือถือพอ ๆ กับพลุทั้งฉาก มือถือจึงใช้แบบเบา
    const phone = window.matchMedia("(pointer: coarse)").matches;
    const show = new Fireworks({
      canvas: canvasRef.current,
      reducedMotion,
      onLight: (color, at) => {
        if (!phone) lightText(stage, color, at);
      },
      onFinale: () => (phone ? glowGold(stage) : sweepShine(stage)),
    });
    const melody = new Melody();
    showRef.current = show;
    melodyRef.current = melody;
    return () => {
      show.destroy();
      melody.destroy();
      showRef.current = null;
      melodyRef.current = null;
    };
  }, []);

  // ปุ่มหายไปหลังกด จึงย้ายโฟกัสไปที่คำอวยพร โปรแกรมอ่านหน้าจอจะอ่านต่อได้
  useEffect(() => {
    if (started) headingRef.current?.focus({ preventScroll: true });
  }, [started]);

  const start = () => {
    if (started || !yearRef.current) return;
    showRef.current?.begin(yearRef.current);
    melodyRef.current?.start();
    if (new URLSearchParams(window.location.search).get("best") === "1") {
      setHasSecret(true);
      void loadSecretLetter();
    }
    setStarted(true);
  };

  const toggleSound = () => {
    melodyRef.current?.setOn(!soundOn);
    setSoundOn(!soundOn);
  };

  // หลังเริ่มแล้ว แตะตรงไหนก็ยิงพลุไปตรงนั้น
  // ใช้ pointerdown เพราะตอบสนองทันทีที่นิ้วแตะ และแตะพร้อมกันหลายนิ้วได้
  const launch = (event: React.PointerEvent) => {
    if (!started || event.button !== 0) return;
    showRef.current?.tapAt({ x: event.clientX, y: event.clientY });
    setTapped(true);
  };

  return (
    <main
      ref={stageRef}
      className={`${className} ${styles.stage}`}
      data-started={started}
      onPointerDown={launch}
    >
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />

      <h1
        ref={headingRef}
        className={styles.greeting}
        tabIndex={-1}
        aria-label={`${GREETING} 2027`}
      >
        <span className={styles.words} aria-hidden="true">
          {GREETING.split(" ").map((word, i) => (
            <span key={word} style={{ "--i": i } as React.CSSProperties}>
              <LitText>{word}</LitText>
            </span>
          ))}
        </span>
        <span ref={yearRef} className={styles.year} aria-hidden="true">
          <LitText>2027</LitText>
        </span>
      </h1>

      <div className={styles.gate} inert={started}>
        <p>พร้อมต้อนรับปี 2027 หรือยัง?</p>
        <button type="button" onClick={start}>
          พร้อมแล้ว จุดพลุเลย
        </button>
      </div>

      {started && !tapped && (
        <>
          <TapGuide onTap={(at) => showRef.current?.tapAt(at)} />
          <p className={styles.hint}>แตะตรงไหนก็ได้ เพื่อจุดพลุ</p>
        </>
      )}

      {started && (
        <Link
          href="/happynewyear/blessings"
          className={styles.blessings}
          // ไม่ให้การกดปุ่มไปยิงพลุด้วย
          onPointerDown={(event) => event.stopPropagation()}
        >
          <span aria-hidden="true">🎲</span> สุ่มคำอวยพร
        </Link>
      )}

      {started && hasSecret && (
        <button
          type="button"
          className={styles.secret}
          onClick={() => setLetterOpen(true)}
          onPointerDown={(event) => event.stopPropagation()}
        >
          <span aria-hidden="true">💌</span> For someone special
        </button>
      )}
      {letterOpen && (
        <SecretLetter
          onClose={() => setLetterOpen(false)}
          onFinish={() => {
            // กลับเป็นลิงก์ปกติโดยไม่โหลดหน้าใหม่ พลุกับเพลงจึงเล่นต่อ
            setLetterOpen(false);
            setHasSecret(false);
            window.history.replaceState(null, "", window.location.pathname);
          }}
        />
      )}

      <p className={styles.credit}>Created by Kan</p>

      {started && (
        <button
          type="button"
          className={styles.sound}
          onClick={toggleSound}
          // ไม่ให้การกดปุ่มไปยิงพลุด้วย
          onPointerDown={(event) => event.stopPropagation()}
          aria-label={soundOn ? "ปิดเสียงเพลง" : "เปิดเสียงเพลง"}
        >
          <SpeakerIcon on={soundOn} />
        </button>
      )}
    </main>
  );
}
