"use client";

import { useEffect, useRef, useState } from "react";

import { Fireworks, type Point } from "./fireworks";
import styles from "./new-year.module.css";

const GREETING = "Happy New Year";

/** ส่องแสงสีของพลุลงบนตัวหนังสือทุกชิ้น จากทิศที่พลุแตก แล้วค่อย ๆ จางลง */
function lightText(stage: HTMLElement, color: string, at: Point, fade: boolean) {
  stage.style.setProperty("--lit", color);
  if (!fade) return;

  const fills = [...stage.querySelectorAll<HTMLElement>("[data-fill]")];
  const boxes = fills.map((fill) => fill.getBoundingClientRect());
  fills.forEach((fill, i) => {
    fill.style.setProperty("--light-x", `${at.x - boxes[i].left}px`);
    fill.style.setProperty("--light-y", `${at.y - boxes[i].top}px`);
    fill
      .getAnimations()
      .find((old) => old.id === "light")
      ?.cancel();
    fill.animate([{ "--power": "1" }, { "--power": "0" }] as Keyframe[], {
      id: "light",
      duration: 1500,
      easing: "ease-out",
    });
  });
}

/** ตัวหนังสือสองชั้น: แสงเรืองด้านหลัง และเนื้อตัวอักษรที่รับแสงด้านหน้า */
function LitText({ children }: { children: string }) {
  return (
    <span className={styles.lit} data-text={children}>
      <span className={styles.fill} data-fill="">
        {children}
      </span>
    </span>
  );
}

export function NewYear({ className }: { className: string }) {
  const [started, setStarted] = useState(false);
  const stageRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const yearRef = useRef<HTMLSpanElement>(null);
  const showRef = useRef<Fireworks | null>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!canvasRef.current || !stage) return;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const show = new Fireworks({
      canvas: canvasRef.current,
      reducedMotion,
      onLight: (color, at) => lightText(stage, color, at, !reducedMotion),
    });
    showRef.current = show;
    return () => {
      show.destroy();
      showRef.current = null;
    };
  }, []);

  // ปุ่มหายไปหลังกด จึงย้ายโฟกัสไปที่คำอวยพร โปรแกรมอ่านหน้าจอจะอ่านต่อได้
  useEffect(() => {
    if (started) headingRef.current?.focus({ preventScroll: true });
  }, [started]);

  const start = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (started || !yearRef.current) return;
    showRef.current?.begin(yearRef.current);
    setStarted(true);
  };

  // หลังเริ่มแล้ว แตะตรงไหนก็ยิงพลุไปตรงนั้น
  const launch = (event: React.MouseEvent) => {
    if (started) showRef.current?.launchAt({ x: event.clientX, y: event.clientY });
  };

  return (
    <main
      ref={stageRef}
      className={`${className} ${styles.stage}`}
      data-started={started}
      onClick={launch}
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
    </main>
  );
}
