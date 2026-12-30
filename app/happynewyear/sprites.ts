// ภาพเล็ก ๆ ที่วาดเตรียมไว้ครั้งเดียว แล้วแปะซ้ำทุกเฟรม
// ความเบลอของระยะชัดลึกก็คำนวณไว้ที่นี่ ตอนเล่นจริงจึงไม่เสียแรงเพิ่ม

import { TAU } from "./shapes";

export type Rgb = readonly [number, number, number];
export const rgba = ([r, g, b]: Rgb, alpha: number) =>
  `rgba(${r},${g},${b},${alpha})`;

export interface Sprite {
  image: HTMLCanvasElement;
  /** ตำแหน่งและขนาดของช่องในแผ่นรวม */
  x: number;
  y: number;
  size: number;
  /** ขนาดภาพรวมขอบเบลอ เทียบกับขนาดอีโมจิ 1 หน่วย */
  extent: number;
}

const EMOJI_FONT =
  '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

export function newCanvas(width: number, height = width) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(width));
  canvas.height = Math.max(1, Math.ceil(height));
  return canvas;
}

/**
 * เบลอแบบเลนส์กล้อง: วางภาพซ้อนกันเป็นวง แสงจึงบานเป็นดวง (bokeh)
 * ทำสองรอบ รอบละ 7 ภาพ สีเพี้ยนจากการปัดเศษน้อยกว่าซ้อน 49 ภาพรวดเดียว
 * ไม่ใช้ ctx.filter เพราะ Safari บางรุ่นไม่รองรับ
 */
export function lensBlur(source: HTMLCanvasElement, radius: number) {
  if (radius < 0.5) return source;
  return spread(spread(source, radius * 0.62, 0), radius * 0.38, Math.PI / 6);
}

function spread(source: HTMLCanvasElement, radius: number, turn: number) {
  const output = newCanvas(source.width, source.height);
  const ctx = output.getContext("2d");
  if (!ctx) return source;
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 1 / 7;
  ctx.drawImage(source, 0, 0);
  for (let i = 0; i < 6; i++) {
    const angle = turn + (i / 6) * TAU;
    ctx.drawImage(source, Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  return output;
}

/** blur = รัศมีความเบลอ เทียบกับขนาดอีโมจิ (0 = คมชัด) */
function emojiImage(emoji: string, pixels: number, blur: number) {
  // เผื่อขอบไว้ บางระบบวาดอีโมจิกว้างกว่าขนาดฟอนต์ และความเบลอต้องมีที่บาน
  const extent = 1.3 + blur * 2;
  const image = newCanvas(pixels * extent);
  const ctx = image.getContext("2d");
  if (!ctx) return { image, extent };

  ctx.font = `${pixels}px ${EMOJI_FONT}`;
  ctx.textAlign = "center";
  const metrics = ctx.measureText(emoji);
  ctx.fillText(
    emoji,
    image.width / 2,
    (image.height +
      metrics.actualBoundingBoxAscent -
      metrics.actualBoundingBoxDescent) /
      2,
  );
  return { image: lensBlur(image, blur * pixels), extent };
}

/**
 * รวมภาพเล็กทุกภาพไว้ในแผ่นเดียว การ์ดจอจึงวาดอีโมจิทั้งฉากรวดเดียวได้
 * ไม่ต้องสลับภาพไปมาหลายร้อยครั้งต่อเฟรม ซึ่งช้ามากบนมือถือ
 */
export class SpriteSheet {
  private readonly image: HTMLCanvasElement;
  private readonly columns: number;
  private readonly cell: number;
  private used = 0;

  /** dpr = ความละเอียดของอีโมจิคมชัด, count = จำนวนช่อง */
  constructor(
    private readonly dpr: number,
    count: number,
  ) {
    this.cell = Math.ceil(Math.max(44 * dpr * 1.3, 40 * 1.7)) + 2;
    this.columns = Math.ceil(Math.sqrt(count));
    const rows = Math.ceil(count / this.columns);
    this.image = newCanvas(this.columns * this.cell, rows * this.cell);
  }

  addEmoji(emoji: string, blur: number): Sprite {
    // ภาพเบลอไม่ต้องละเอียดมาก ใช้พิกเซลน้อยลงได้
    const { image, extent } = emojiImage(emoji, blur ? 40 : 44 * this.dpr, blur);
    const at = this.nextCell();
    this.image.getContext("2d")?.drawImage(image, at.x, at.y);
    return { image: this.image, ...at, size: image.width, extent };
  }

  /** แถบสีสำหรับหางแสง ขอบบนล่างนุ่ม */
  addStreak(color: Rgb): Sprite {
    const at = this.nextCell();
    const ctx = this.image.getContext("2d");
    if (ctx) {
      ctx.fillStyle = rgba(color, 1);
      ctx.fillRect(at.x, at.y + 2, 12, 8);
    }
    return { image: this.image, ...at, size: 12, extent: 1 };
  }

  private nextCell() {
    const index = this.used++;
    return {
      x: (index % this.columns) * this.cell,
      y: Math.floor(index / this.columns) * this.cell,
    };
  }
}

/** ดวงไฟเล็กขอบคม ใช้เรียงเป็นตัวเลขปี */
export function dotSprite(color: Rgb) {
  const image = newCanvas(16);
  const ctx = image.getContext("2d");
  if (ctx) {
    ctx.fillStyle = rgba(color, 1);
    ctx.arc(8, 8, 7, 0, TAU);
    ctx.fill();
  }
  return image;
}

/** แสงวาบนุ่ม ๆ ตอนพลุแตก */
export function glowSprite(color: Rgb) {
  const image = newCanvas(256);
  const ctx = image.getContext("2d");
  if (ctx) {
    const fill = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    fill.addColorStop(0, rgba(color, 1));
    fill.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, 256, 256);
  }
  return image;
}
