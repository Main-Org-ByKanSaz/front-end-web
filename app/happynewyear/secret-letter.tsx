"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";

import styles from "./secret-letter.module.css";
import { SECRET_PHOTO } from "./secret-photo";

/** ข้อความบนหน้าซองและหัวจดหมาย แก้ได้ที่นี่ */
const TITLE = "For someone special";
const TO = "ถึง คนที่ดีที่สุด";
const MESSAGE =
  "สวัสดีปีใหม่ 2027 นะครับ ขอให้ปี 2027 เป็นปีแห่งการเติบโตแบบก้าวกระโดด ไร้อุปสรรค คิดสิ่งใดก็ลงมือทำได้สำเร็จตามเป้าหมาย ทุกโปรเจกต์ที่ตั้งใจทำสำเร็จลุล่วงอย่างงดงาม ขอให้งานราบรื่น เงินทองไหลมาเทมาไม่ขาดสาย หยิบจับอะไรก็เป็นเงินเป็นทอง";
const CLOSING =
  "หวังว่าจะได้อ่านจดหมายฉบับนี้นะครับ ขอบคุณที่เข้ามาเป็นสิ่งดีๆ ในชีวิตผมนะครับ 😆";

/** หัวใจและกลีบดอกไม้ที่กระจายออกรอบจดหมาย */
const PETALS = Array.from({ length: 20 }, (_, i) => {
  const angle = (i / 20) * Math.PI * 2;
  const reach = 0.7 + (i % 3) * 0.2;
  return {
    emoji: ["💖", "🌸", "✨", "🌹"][i % 4],
    style: {
      "--x": `${Math.round(Math.cos(angle) * reach * 48)}vmin`,
      "--y": `${Math.round(Math.sin(angle) * reach * 46)}dvh`,
      "--turn": `${(i % 2 ? 1 : -1) * (90 + i * 9)}deg`,
      "--wait": `${2 + (i % 5) * 0.07}s`,
    } as CSSProperties,
  };
});

/** ซองจดหมายลับ: ซองพลิกกลับ ฝาเปิด แล้วจดหมายเลื่อนออกมา (จังหวะทั้งหมดอยู่ในไฟล์ CSS) */
export function SecretLetter({
  onClose,
  onFinish,
}: {
  /** ปิดชั่วคราว (แตะรอบ ๆ หรือกด Esc) ยังเปิดซองใหม่ได้ */
  onClose: () => void;
  /** กดปุ่ม "ปิดจดหมาย" */
  onFinish: () => void;
}) {
  const [opened, setOpened] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const letterRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  // ซองหายไปหลังเปิด จึงย้ายโฟกัสไปที่จดหมาย โปรแกรมอ่านหน้าจอจะอ่านต่อได้
  useEffect(() => {
    if (opened) letterRef.current?.focus({ preventScroll: true });
  }, [opened]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-label="ซองคำอวยพรลับ"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // แตะพื้นที่ว่างรอบ ๆ เพื่อปิด
        if (event.target === event.currentTarget) onClose();
      }}
      // ไม่ให้การแตะในจดหมายไปยิงพลุด้านหลัง
      onPointerDown={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        className={styles.envelope}
        data-opened={opened}
        disabled={opened}
        onClick={() => setOpened(true)}
      >
        <span className={styles.body}>
          <span className={styles.front}>
            <span className={styles.stamp} aria-hidden="true">
              🎆
            </span>
            <span className={styles.address}>
              <span className={styles.title} lang="en">
                {TITLE}
              </span>
              <span className={styles.to}>{TO}</span>
            </span>
            <span className={styles.sheen} aria-hidden="true" />
          </span>
          <span className={styles.back} aria-hidden="true">
            <span className={styles.inside} />
            <span className={styles.paper} />
            <span className={styles.pocket} />
            <span className={styles.flap} />
            <span className={styles.seal}>♥</span>
          </span>
        </span>
        <span className={styles.prompt}>แตะเพื่อเปิดซอง</span>
      </button>

      {opened && (
        <div className={styles.petals} aria-hidden="true">
          {PETALS.map(({ emoji, style }, i) => (
            <span key={i} style={style}>
              {emoji}
            </span>
          ))}
        </div>
      )}
      {opened && (
        <article ref={letterRef} className={styles.letter} tabIndex={-1}>
          <h2 className={styles.title} lang="en">
            {TITLE}
          </h2>
          <p className={styles.to}>{TO}</p>
          <span className={styles.divider} aria-hidden="true">
            ♥
          </span>
          <Image
            className={styles.photo}
            src={SECRET_PHOTO}
            alt="รูปของคนพิเศษ"
            width={480}
            height={640}
            unoptimized
          />
          <p>{MESSAGE}</p>
          <p className={styles.closing}>{CLOSING}</p>
          <button type="button" onClick={onFinish}>
            ปิดจดหมาย
          </button>
        </article>
      )}
    </dialog>
  );
}
