// พลุทั้งหมดเป็นอีโมจิที่วาดด้วย Canvas ล้วน ๆ ไม่ใช้ไลบรารีหรือรูปภาพ
// ท้องฟ้าอยู่ใน CSS ส่วนไฟล์นี้วาดพลุ ตึกริมน้ำ และเงาสะท้อนในแม่น้ำ

import {
  type BurstKind,
  clamp,
  pick,
  type Point,
  random,
  SHAPES,
  TAU,
} from "./shapes";
import {
  dotSprite,
  glowSprite,
  lensBlur,
  type Rgb,
  rgba,
  type Sprite,
  SpriteSheet,
} from "./sprites";
import { Waterfront } from "./waterfront";

export type { Point };

/** ระยะจากกล้อง: far = หลังโฟกัส, focus = ชัด, near = จ่อหน้าเลนส์ */
type Depth = "far" | "focus" | "near";

const DEPTHS: Record<Depth, { scale: number; blur: number; alpha: number }> = {
  far: { scale: 0.55, blur: 0.09, alpha: 0.8 },
  focus: { scale: 1, blur: 0, alpha: 1 },
  near: { scale: 2, blur: 0.17, alpha: 0.62 },
};

/** จรวดที่กำลังพุ่งขึ้นไป */
interface Shell {
  from: Point;
  to: Point;
  color: Rgb;
  /** ติดลบ = ยังรอยิงอยู่ */
  age: number;
  duration: number;
  onBurst: () => void;
}

/** อีโมจิหนึ่งตัวที่กระจายออกมาหลังพลุแตก */
interface Spark {
  emoji: string;
  depth: Depth;
  x: number;
  y: number;
  vx: number;
  vy: number;
  drag: number;
  gravity: number;
  /** ติดลบ = ยังรอพุ่งออกมา */
  age: number;
  life: number;
  size: number;
  angle: number;
  spin: number;
  /** สีของหางแสง */
  color: Rgb;
  /** มีค่า = แตกซ้ำเป็นอีโมจิตัวนี้กลางอากาศ */
  splitInto?: string;
}

/** อีโมจิดวงใหญ่เบลอ ๆ ที่ลอยผ่านหน้ากล้องช้า ๆ */
interface Petal {
  emoji: string;
  x: number;
  y: number;
  size: number;
  fall: number;
  sway: number;
  angle: number;
}

/** จุดไฟที่บินไปเรียงเป็นตัวเลขปี */
interface Glyph {
  from: Point;
  to: Point;
  delay: number;
  age: number;
  color: Rgb;
}

interface Glow extends Point {
  color: Rgb;
  age: number;
  radius: number;
}

/** ภาพตึกริมน้ำ เก็บเฉพาะแถบที่มีตึก */
interface Skyline {
  image: HTMLCanvasElement;
  /** ขอบบนของแถบบนหน้าจอ */
  top: number;
  /** ความสูงถึงเส้นขอบน้ำ เป็นพิกเซลของภาพ */
  rows: number;
}

export interface FireworksOptions {
  canvas: HTMLCanvasElement;
  reducedMotion: boolean;
  /** เรียกทุกครั้งที่พลุแตก ใช้ส่องแสงลงบนตัวหนังสือจากจุดที่แตก */
  onLight: (color: string, at: Point) => void;
  /** เรียกตอนเริ่มยิงชุดใหญ่ */
  onFinale: () => void;
}

// ธีม poppy love: แดงป๊อปปี้ ชมพู พีช และม่วงอ่อน
const PINK: Rgb = [255, 120, 176];
const PEACH: Rgb = [255, 190, 140];
const WHITE: Rgb = [255, 243, 238];
const RED: Rgb = [255, 82, 78];
const BLUSH: Rgb = [255, 176, 208];
const LILAC: Rgb = [205, 160, 255];

/** ชุดอีโมจิของพลุแต่ละลูก กับสีแสงที่เข้ากัน */
interface Style {
  outer: string;
  inner: string;
  color: Rgb;
}
const FIRST: Style = { outer: "💖", inner: "✨", color: PINK };

// เปลี่ยนหรือเพิ่มอีโมจิของพลุแต่ละแบบได้ที่นี่ แต่ละครั้งจะสุ่มมาหนึ่งชุด
const STYLES: Record<BurstKind | "fountain", readonly Style[]> = {
  heart: [
    FIRST,
    { outer: "❤️", inner: "💖", color: RED },
    { outer: "🌸", inner: "💗", color: BLUSH },
    { outer: "💗", inner: "⭐", color: PINK },
    { outer: "🌹", inner: "❤️", color: RED },
  ],
  peony: [
    { outer: "🌺", inner: "✨", color: RED },
    { outer: "🦋", inner: "💜", color: LILAC },
    { outer: "💕", inner: "✨", color: PINK },
  ],
  ring: [
    { outer: "🌺", inner: "✨", color: RED },
    { outer: "💞", inner: "✨", color: PINK },
  ],
  willow: [{ outer: "✨", inner: "⭐", color: PEACH }],
  star: [
    { outer: "⭐", inner: "💖", color: PEACH },
    { outer: "🌟", inner: "✨", color: PEACH },
  ],
  flower: [
    { outer: "🌸", inner: "⭐", color: BLUSH },
    { outer: "🌷", inner: "🌼", color: PINK },
  ],
  spiral: [
    { outer: "💫", inner: "💗", color: PEACH },
    { outer: "💜", inner: "✨", color: LILAC },
  ],
  saturn: [
    { outer: "✨", inner: "💜", color: LILAC },
    { outer: "⭐", inner: "💗", color: PINK },
  ],
  split: [
    { outer: "💌", inner: "❤️", color: RED },
    { outer: "💐", inner: "🌸", color: BLUSH },
    { outer: "🎁", inner: "✨", color: PEACH },
  ],
  fountain: [
    { outer: "🎉", inner: "✨", color: PEACH },
    { outer: "💖", inner: "✨", color: PINK },
  ],
};

/** ใส่ซ้ำ = เจอบ่อยขึ้น หัวใจเป็นพระเอกของธีมนี้ */
const MIX: readonly BurstKind[] = [
  "heart",
  "heart",
  "heart",
  "peony",
  "ring",
  "willow",
  "star",
  "flower",
  "spiral",
  "saturn",
  "split",
];

/** ชุดใหญ่ยิงทุกกี่วินาที */
const FINALE_EVERY = 4;
/** แบบพลุของชุดใหญ่ วนตามลำดับ จึงไม่ซ้ำกันสองครั้งติด */
const FINALE_KINDS: readonly BurstKind[] = [
  "heart",
  "star",
  "flower",
  "heart",
  "saturn",
];

/** เวลาก่อนแตกซ้ำของพลุแบบ split (วินาที) */
const SPLIT_AFTER = 0.75;

const PETALS = ["🌸", "💗", "🌺", "💖"];
/** ใกล้กล้องเบลอมากจนดูรูปทรงไม่ออก ใช้แค่แบบฟุ้ง ๆ */
const NEAR_KINDS: readonly BurstKind[] = ["peony", "willow"];

const emojisOf = (kinds: readonly (keyof typeof STYLES)[]) =>
  kinds.flatMap((kind) =>
    STYLES[kind].flatMap(({ outer, inner }) => [outer, inner]),
  );
/** อีโมจิที่ใช้ในแต่ละระยะ เตรียมภาพไว้ก่อน จะได้ไม่สะดุดตอนพลุแตกครั้งแรก */
const CAST: Record<Depth, ReadonlySet<string>> = {
  near: new Set([...emojisOf(NEAR_KINDS), ...PETALS]),
  far: new Set(emojisOf(MIX)),
  focus: new Set(emojisOf([...MIX, "fountain"])),
};

/** จำนวนพิกเซลสูงสุดของภาพ จอ 4K/5K จึงไม่หนักเกินไป */
const MAX_PIXELS = 4_500_000;
const MAX_SPARKS = 900;
/** มือถือวาดฉากที่ 1.5 เท่า (ตัวหนังสือยังคมเต็มจอ) และมีอีโมจิพร้อมกันน้อยลง */
const PHONE_DPR = 1.5;
const PHONE_SPARKS = 340;
/**
 * มือถือจอ 120 Hz วาดเฟรมเว้นเฟรม (60 fps) จังหวะสม่ำเสมอดูลื่นกว่าพยายามวาด 120 แล้วไม่ทัน
 * 10 ms = ข้ามเฉพาะจอที่เร็วกว่า 100 Hz จอ 60 และ 90 Hz ยังวาดทุกเฟรม
 */
const PHONE_FRAME_GAP = 10;
/** 30 fps สำหรับเครื่องที่วาดไม่ทันจริง ๆ */
const STEADY_FRAME_GAP = 28;

const GLYPH_FLIGHT = 0.95;
const GLYPH_HOLD = 0.9;
const GLYPH_FADE = 1.1;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export class Fireworks {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly reducedMotion: boolean;
  private readonly onLight: FireworksOptions["onLight"];
  private readonly onFinale: FireworksOptions["onFinale"];

  private width = 0;
  private height = 0;
  private dpr = 1;
  /** เส้นขอบน้ำ */
  private horizon = 0;
  private skyline: Skyline | null = null;
  /** คนเดิน โคมลอย และเรือ */
  private readonly waterfront = new Waterfront();
  /** ฉากเหนือน้ำแบบย่อ ใช้ทำเงาสะท้อน */
  private readonly mirror = document.createElement("canvas");
  private readonly sprites = new Map<string, Sprite>();
  private sheet = new SpriteSheet(1, 1);
  /** ภาพอีโมจิที่ยังไม่ได้เตรียม */
  private unmade: { emoji: string; depth: Depth }[] = [];
  private readonly dots = new Map<Rgb, HTMLCanvasElement>();
  private readonly flares = new Map<Rgb, HTMLCanvasElement>();

  private shells: Shell[] = [];
  private sparks: Spark[] = [];
  private glyphs: Glyph[] = [];
  private glows: Glow[] = [];
  private petals: Petal[] = [];

  private readonly phone = window.matchMedia("(pointer: coarse)").matches;
  /** เวลาอย่างน้อยระหว่างเฟรม (ms) */
  private frameGap = this.phone ? PHONE_FRAME_GAP : 0;
  private readonly maxSparks = this.phone ? PHONE_SPARKS : MAX_SPARKS;
  private frame = 0;
  private lastTime = 0;
  private clock = 0;
  private nextLaunch = Infinity;
  private nextFinale = Infinity;
  private finales = 0;
  private bag: BurstKind[] = [];

  /** ลดความละเอียดเองเมื่อเครื่องวาดไม่ทัน (1 = เต็ม) */
  private quality = 1;
  private watched = 0;
  private watchedTime = 0;
  /** true = ใช้ 30 fps คงที่แล้ว */
  private steady = false;
  private drawn = 0;

  constructor({ canvas, reducedMotion, onLight, onFinale }: FireworksOptions) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is not supported");
    this.canvas = canvas;
    this.ctx = ctx;
    this.reducedMotion = reducedMotion;
    this.onLight = onLight;
    this.onFinale = onFinale;

    this.resize();
    window.addEventListener("resize", this.resize);
    if (!reducedMotion) this.frame = requestAnimationFrame(this.tick);
  }

  destroy() {
    cancelAnimationFrame(this.frame);
    window.removeEventListener("resize", this.resize);
  }

  /** ยิงลูกแรกจากริมน้ำ ให้แตกเป็นตัวเลขใน year แล้วเริ่มการแสดง */
  begin(year: HTMLElement) {
    if (this.reducedMotion) {
      this.drawStill();
      return;
    }

    const box = year.getBoundingClientRect();
    const centre = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    this.shells.push({
      from: { x: centre.x, y: this.horizon },
      to: centre,
      color: PINK,
      age: 0,
      duration: 0.9,
      onBurst: () => {
        this.light(centre, PINK, this.unit * 0.7);
        this.glyphs = this.traceText(year).map((to) => ({
          from: centre,
          to,
          delay: Math.random() * 0.25,
          age: 0,
          color: Math.random() < 0.7 ? PINK : WHITE,
        }));
        this.burst(centre, FIRST, this.unit * 0.42, "heart");
      },
    });
    this.nextLaunch = this.clock + 2.6;
    this.nextFinale = this.clock + FINALE_EVERY;
    this.waterfront.releaseLanterns();
    this.petals = Array.from({ length: this.width < 640 ? 5 : 9 }, () =>
      this.newPetal(random(-0.6, 0) * this.height),
    );
  }

  /** คนแตะจอ: มีประกายใต้นิ้วทันที แล้วจรวดพุ่งเร็วไปแตกเป็นลูกใหญ่ตรงนั้น */
  tapAt(target: Point) {
    if (this.reducedMotion) return;
    const at = this.inSky(target);
    this.glows.push({ ...at, color: PINK, radius: this.unit * 0.16, age: 0 });
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * TAU;
      this.sparks.push({
        ...this.look(STYLES.willow[0], true),
        ...at,
        emoji: "✨",
        vx: Math.cos(angle) * this.unit * 0.16,
        vy: Math.sin(angle) * this.unit * 0.16,
        drag: 4,
        gravity: 0,
        age: 0,
        life: 0.6,
      });
    }
    this.launchAt(target, this.nextKind(), { tapped: true });
  }

  /** ยิงพลุไปแตกตรงจุดที่กำหนด */
  private launchAt(
    target: Point,
    kind = this.nextKind(),
    {
      delay = 0,
      depth = "focus",
      tapped = false,
    }: { delay?: number; depth?: Depth; tapped?: boolean } = {},
  ) {
    const to = this.inSky(target);
    const style = pick(STYLES[kind]);
    const from = {
      x: clamp(to.x + random(-0.08, 0.08) * this.width, 0, this.width),
      y: this.horizon,
    };
    const climb = (from.y - to.y) / this.height;

    this.shells.push({
      from,
      to,
      color: style.color,
      age: -delay,
      duration: (0.75 + climb * 0.7) * (tapped ? 0.45 : 1),
      onBurst: () => {
        const size = tapped ? random(0.3, 0.36) : random(0.22, 0.32);
        const radius = this.unit * size * DEPTHS[depth].scale;
        this.light(to, style.color, radius * 2.4);
        this.burst(to, style, radius, kind, depth);
      },
    });
  }

  /** พลุต้องแตกเหนือเมืองเสมอ แม้แตะที่ตึกหรือแม่น้ำ */
  private inSky({ x, y }: Point): Point {
    return { x, y: clamp(y, this.height * 0.06, this.horizon * 0.82) };
  }

  /** หยิบแบบพลุจากถุงที่สับแล้วจนหมด ค่อยสับใหม่ จึงได้เห็นครบทุกแบบ */
  private nextKind(): BurstKind {
    if (!this.bag.length) {
      this.bag = [...MIX];
      for (let i = this.bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
      }
    }
    return this.bag.pop()!;
  }

  /** ชุดใหญ่: น้ำพุสองฝั่ง แล้วไล่ยิงเป็นรูปโค้งข้ามท้องฟ้า */
  private finale() {
    const kind = FINALE_KINDS[this.finales % FINALE_KINDS.length];
    // สลับทิศ: ซ้ายไปขวา, ขวาไปซ้าย, จากกลางออกสองข้าง
    const direction = this.finales % 3;
    this.finales++;
    this.onFinale();
    this.fountain(this.width * 0.1);
    this.fountain(this.width * 0.9);
    // จอแคบยิงน้อยลง จะได้ไม่ซ้อนกันจนดูไม่ออก
    const count = this.width < 640 ? 3 : 5;
    for (let i = 0; i < count; i++) {
      const across = i / (count - 1);
      const turn = [i, count - 1 - i, Math.abs(i - (count - 1) / 2)][direction];
      this.launchAt(
        {
          x: (0.14 + across * 0.72) * this.width,
          y: (0.3 - Math.sin(across * Math.PI) * 0.18) * this.height,
        },
        kind,
        { delay: 0.3 + turn * 0.22 },
      );
    }
  }

  /** สุ่มว่าลูกนี้อยู่ไกล อยู่ในโฟกัส หรืออยู่ใกล้กล้อง */
  private launchRandom() {
    const roll = Math.random();
    const x = random(0.1, 0.9) * this.width;
    if (roll < 0.32) {
      // ไกล = เล็ก เบลอ และอยู่ใกล้เส้นขอบฟ้า
      const y = random(0.34, 0.6) * this.height;
      this.launchAt({ x, y }, this.nextKind(), { depth: "far" });
    } else if (roll < 0.42) {
      const y = random(0.15, 0.45) * this.height;
      this.launchAt({ x, y }, pick(NEAR_KINDS), { depth: "near" });
    } else {
      this.launchAt({ x, y: random(0.1, 0.5) * this.height });
    }
  }

  private newPetal(y: number): Petal {
    return {
      emoji: pick(PETALS),
      x: Math.random() * this.width,
      y,
      size: this.unit * random(0.05, 0.11),
      fall: this.unit * random(0.05, 0.1),
      sway: random(0, TAU),
      angle: random(0, TAU),
    };
  }

  /** อีโมจิพุ่งขึ้นจากริมน้ำต่อเนื่องราวหนึ่งวินาที แล้วร่วงกลับลงมา */
  private fountain(x: number) {
    const style = pick(STYLES.fountain);
    const count = this.phone ? 18 : 30;
    for (let i = 0; i < count; i++) {
      this.sparks.push({
        ...this.look(style, i % 3 === 0),
        x,
        y: this.horizon - 2,
        vx: random(-0.2, 0.2) * this.unit,
        vy: -random(0.85, 1.2) * this.unit,
        drag: 0.5,
        gravity: this.unit * 0.8,
        age: (-i / count) * 1.2,
        life: random(2.2, 2.8),
      });
    }
  }

  /** หน่วยวัดที่ปรับตามขนาดจอ */
  private get unit() {
    return clamp(Math.min(this.width * 1.25, this.height), 340, 1000);
  }

  private readonly resize = () => {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.fitCanvas();
    this.horizon = Math.round(this.height * 0.84);
    this.waterfront.resize({
      width: this.width,
      horizon: this.horizon,
      river: this.height - this.horizon,
      unit: this.unit,
      dpr: this.dpr,
    });
    this.skyline = this.drawSkyline();
    this.sprites.clear();
    this.unmade = (Object.keys(CAST) as Depth[]).flatMap((depth) =>
      [...CAST[depth]].map((emoji) => ({ emoji, depth })),
    );
    const colors = new Set(Object.values(STYLES).flat().map(({ color }) => color));
    this.sheet = new SpriteSheet(this.dpr, this.unmade.length + colors.size);
    this.mirror.width = Math.max(1, Math.round(this.width / 2));
    this.mirror.height = Math.max(1, this.height - this.horizon);
    // ตำแหน่งตัวเลขเดิมใช้ไม่ได้แล้วเมื่อขนาดจอเปลี่ยน
    this.glyphs = [];
    this.render();
  };

  /** ตั้งจำนวนพิกเซลของ canvas ตามจอและคุณภาพตอนนี้ */
  private fitCanvas() {
    this.dpr =
      Math.min(
        window.devicePixelRatio || 1,
        this.phone ? PHONE_DPR : 2,
        Math.sqrt(MAX_PIXELS / (this.width * this.height)),
      ) * this.quality;
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    // เปลี่ยนขนาด canvas แล้วค่านี้จะถูกล้าง
    this.ctx.lineCap = "round";
  }

  private readonly tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    const elapsed = now - (this.lastTime || now);
    if (this.lastTime && elapsed < this.frameGap) return;
    const dt = Math.min(elapsed / 1000, 1 / 30);
    this.lastTime = now;
    this.watchSpeed(elapsed);
    // เตรียมภาพอีโมจิเฟรมละตัว ระหว่างที่คนยังอ่านหน้าแรกอยู่
    const next = this.unmade.pop();
    if (next) this.sprite(next.emoji, next.depth);
    this.step(dt);
    this.render();
  };

  /**
   * ดูค่าเฉลี่ยทุก 45 เฟรม ถ้าช้ากว่า 50 fps ให้ลดความละเอียดลงทีละขั้น
   * ใช้ค่าเฉลี่ยเพราะเครื่องที่สะดุดเฟรมเว้นเฟรมก็ดูกระตุก แม้ไม่ได้ช้าทุกเฟรม
   */
  private watchSpeed(elapsed: number) {
    // ช่วงที่ค้างนานคือสลับแท็บกลับมา และตอนเตรียมภาพย่อมช้ากว่าปกติ
    if (elapsed > 250 || this.unmade.length || this.steady) return;
    this.watched++;
    this.watchedTime += elapsed;
    if (this.watched < 45) return;
    const average = this.watchedTime / this.watched;
    this.watched = 0;
    this.watchedTime = 0;
    if (average < 20) return;
    if (this.quality > 0.5) {
      this.quality -= 0.25;
      // ภาพเมืองกับอีโมจิใช้ของเดิมต่อได้ ไม่ต้องสร้างใหม่ให้สะดุด
      this.fitCanvas();
    } else {
      // ลดสุดแล้วยังไม่ทัน: 30 fps จังหวะสม่ำเสมอดูลื่นกว่า 40 ที่กระตุก
      this.steady = true;
      this.frameGap = STEADY_FRAME_GAP;
    }
  }

  private step(dt: number) {
    this.clock += dt;
    this.waterfront.step(dt);

    if (this.clock >= this.nextFinale) {
      this.finale();
      this.nextFinale = this.clock + FINALE_EVERY;
      // เว้นจังหวะให้ชุดใหญ่ได้เด่น แล้วค่อยมีลูกเดี่ยวคั่นก่อนชุดถัดไป
      this.nextLaunch = this.clock + FINALE_EVERY * 0.55;
    }

    if (this.clock >= this.nextLaunch) {
      // บางครั้งยิงพร้อมกันเป็นชุด
      const count = Math.random() < 0.18 ? 3 : 1;
      for (let i = 0; i < count; i++) {
        this.launchRandom();
      }
      this.nextLaunch = this.clock + random(0.55, 1.15) * (count > 1 ? 1.8 : 1);
    }

    const flying: Shell[] = [];
    for (const shell of this.shells) {
      shell.age += dt;
      if (shell.age >= shell.duration) shell.onBurst();
      else flying.push(shell);
    }
    this.shells = flying;

    const born: Spark[] = [];
    const alive = this.sparks.filter((spark) => {
      spark.age += dt;
      if (spark.age < 0) return true;
      if (spark.splitInto && spark.age >= SPLIT_AFTER) {
        born.push(...this.splitSpark(spark, spark.splitInto));
        return false;
      }
      const slow = Math.exp(-spark.drag * dt);
      spark.vx *= slow;
      spark.vy = spark.vy * slow + spark.gravity * dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.angle += spark.spin * dt;
      // พลุที่อยู่ใกล้กล้องอยู่หน้าแม่น้ำ จึงร่วงเลยเส้นขอบน้ำได้
      const floor = spark.depth === "near" ? this.height * 1.1 : this.horizon;
      return spark.age < spark.life && spark.y < floor;
    });
    this.sparks = alive.concat(born);

    this.petals = this.petals.map((petal) => {
      petal.y += petal.fall * dt;
      petal.sway += dt * 0.6;
      petal.x += Math.sin(petal.sway) * petal.fall * 0.6 * dt;
      petal.angle += Math.cos(petal.sway) * 0.35 * dt;
      return petal.y > this.height + petal.size ? this.newPetal(-petal.size) : petal;
    });

    this.glyphs = this.glyphs.filter((glyph) => {
      glyph.age += dt;
      return (
        glyph.age < glyph.delay + GLYPH_FLIGHT + GLYPH_HOLD + GLYPH_FADE
      );
    });

    this.glows = this.glows.filter((glow) => {
      glow.age += dt;
      return glow.age < 1.1;
    });
  }

  private burst(
    at: Point,
    style: Style,
    radius: number,
    kind: BurstKind,
    depth: Depth = "focus",
  ) {
    const drag = kind === "willow" ? 1.3 : 2.1;
    const speed = radius * drag;

    for (const { x, y, inner } of SHAPES[kind]()) {
      if (this.sparks.length >= this.maxSparks) return;
      const look = this.look(style, inner, depth);
      this.sparks.push({
        ...look,
        x: at.x,
        y: at.y,
        vx: x * speed,
        vy: y * speed,
        drag,
        gravity:
          this.unit *
          (kind === "willow" ? 0.13 : 0.08) *
          DEPTHS[depth].scale,
        age: 0,
        life: kind === "willow" ? random(2.2, 3) : random(1.6, 2.2),
        ...(kind === "split" && {
          size: look.size * 1.4,
          splitInto: style.inner,
        }),
      });
    }
  }

  /** หน้าตาของอีโมจิหนึ่งตัว: ตัวไหน ใหญ่แค่ไหน เอียงและหมุนเท่าไร */
  private look(style: Style, inner: boolean, depth: Depth = "focus") {
    const size = clamp(this.unit * 0.036, 15, 34) * DEPTHS[depth].scale;
    return {
      depth,
      emoji: inner ? style.inner : style.outer,
      size: size * random(0.85, 1.15) * (inner ? 0.8 : 1),
      angle: random(-0.35, 0.35),
      spin: random(-0.8, 0.8),
      color: style.color,
    };
  }

  private splitSpark(parent: Spark, emoji: string): Spark[] {
    const count = 7;
    const speed = this.unit * 0.24 * DEPTHS[parent.depth].scale;
    const turn = random(0, TAU);
    return Array.from({ length: count }, (_, i) => {
      const angle = turn + (i / count) * TAU;
      return {
        ...parent,
        emoji,
        splitInto: undefined,
        vx: parent.vx * 0.4 + Math.cos(angle) * speed,
        vy: parent.vy * 0.4 + Math.sin(angle) * speed,
        drag: 2.6,
        age: 0,
        life: random(1, 1.5),
        size: parent.size * 0.52,
        spin: random(-1, 1),
      };
    });
  }

  private light(at: Point, color: Rgb, radius: number) {
    this.glows.push({ ...at, color, radius, age: 0 });
    this.onLight(rgba(color, 1), at);
  }

  /** หาจุดบนตัวหนังสือ โดยวาดลง canvas ชั่วคราวให้ตรงกับตำแหน่งจริงบนหน้าเว็บ */
  private traceText(element: HTMLElement): Point[] {
    const box = element.getBoundingClientRect();
    const width = Math.ceil(box.width);
    const height = Math.ceil(box.height);
    if (!width || !height) return [];

    const scratch = document.createElement("canvas");
    scratch.width = width;
    scratch.height = height;
    const ctx = scratch.getContext("2d", { willReadFrequently: true });
    if (!ctx) return [];

    const style = getComputedStyle(element);
    ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ctx.textAlign = "center";
    const text = element.textContent ?? "";
    const metrics = ctx.measureText(text);
    const baseline =
      (height +
        metrics.fontBoundingBoxAscent -
        metrics.fontBoundingBoxDescent) /
      2;
    ctx.fillText(text, width / 2, baseline);

    const { data } = ctx.getImageData(0, 0, width, height);
    // จอเล็กใช้ระยะห่างน้อยลง ตัวเลขยังอ่านออก
    const gap = clamp(Math.sqrt((width * height) / 3600), 3, 9);
    const points: Point[] = [];
    for (let y = gap / 2; y < height; y += gap) {
      for (let x = gap / 2; x < width; x += gap) {
        const alpha = data[(Math.floor(y) * width + Math.floor(x)) * 4 + 3];
        if (alpha > 128) points.push({ x: box.left + x, y: box.top + y });
      }
    }
    return points;
  }

  /** สำหรับคนที่ตั้งค่าลดการเคลื่อนไหว: วาดพลุนิ่ง ๆ หนึ่งภาพ */
  private drawStill() {
    const spots: [number, number, Style, BurstKind][] = [
      [0.16, 0.24, STYLES.heart[0], "heart"],
      [0.84, 0.2, STYLES.star[0], "star"],
      [0.5, 0.13, STYLES.willow[0], "willow"],
      [0.3, 0.1, STYLES.flower[0], "flower"],
      [0.72, 0.42, STYLES.peony[1], "peony"],
    ];
    for (const [x, y, style, kind] of spots) {
      const at = { x: x * this.width, y: y * this.height };
      this.burst(at, style, this.unit * 0.24, kind);
    }
    this.burst(
      { x: this.width * 0.62, y: this.height * 0.5 },
      STYLES.ring[1],
      this.unit * 0.14,
      "heart",
      "far",
    );
    this.waterfront.scatterLanterns();
    for (let i = 0; i < 40; i++) this.step(1 / 60);
    this.render();
  }

  private render() {
    const { ctx, dpr } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // จากหลังมาหน้า: โคมลอย → พลุ → เมือง → คนเดิน → แม่น้ำ → เรือ → ใกล้กล้อง
    this.resetPen();
    this.waterfront.drawLanterns(ctx, dpr);
    this.resetPen("lighter");
    this.renderGlows();
    this.renderShells();
    this.renderTails();

    this.renderEmojis("far");
    this.renderEmojis("focus");
    this.renderGlyphs();

    if (this.skyline) {
      this.resetPen();
      const { image, top, rows } = this.skyline;
      ctx.drawImage(
        image,
        0,
        0,
        image.width,
        rows,
        0,
        top,
        this.width,
        this.horizon - top,
      );
    }
    this.waterfront.drawPeople(ctx, dpr);
    this.renderRiver();
    this.waterfront.drawBoats(ctx, dpr);

    this.renderEmojis("near");
    this.renderPetals();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /** กลับไปใช้พิกัดปกติ ถูกกว่า save/restore เพราะไม่ต้องจำค่าทั้งหมด */
  private resetPen(mode: GlobalCompositeOperation = "source-over") {
    const { ctx, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = mode;
    ctx.globalAlpha = 1;
  }

  private renderGlows() {
    const { ctx } = this;
    for (const { x, y, radius, age, color } of this.glows) {
      ctx.globalAlpha = Math.pow(1 - age / 1.1, 2) * 0.22;
      ctx.drawImage(
        remember(this.flares, color, () => glowSprite(color)),
        x - radius,
        y - radius,
        radius * 2,
        radius * 2,
      );
    }
    ctx.globalAlpha = 1;
  }

  private renderShells() {
    const { ctx } = this;
    for (const shell of this.shells) {
      if (shell.age < 0) continue;
      const at = (time: number) => {
        const t = easeOut(clamp(time / shell.duration, 0, 1));
        return {
          x: shell.from.x + (shell.to.x - shell.from.x) * t,
          y: shell.from.y + (shell.to.y - shell.from.y) * t,
        };
      };
      const head = at(shell.age);
      const tail = at(shell.age - 0.14);
      const trail = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
      trail.addColorStop(0, rgba(shell.color, 0));
      trail.addColorStop(1, rgba(WHITE, 0.95));
      ctx.strokeStyle = trail;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(tail.x, tail.y);
      ctx.lineTo(head.x, head.y);
      ctx.stroke();
    }
  }

  /** หางแสงจาง ๆ หลังอีโมจิ ทำให้ยังรู้สึกว่าเป็นพลุ */
  private renderTails() {
    const { ctx, dpr } = this;
    for (const spark of this.sparks) {
      if (spark.age < 0 || spark.depth !== "focus") continue;
      const alpha = (1 - spark.age / spark.life) ** 3 * 0.5;
      // จางจนมองไม่เห็นแล้ว ไม่ต้องวาด
      if (alpha < 0.03) continue;
      const { color, x, y, vx, vy } = spark;
      const streak = remember(this.sprites, rgba(color, 1), () =>
        this.sheet.addStreak(color),
      );
      const speed = Math.hypot(vx, vy);
      if (speed < 1) continue;
      const cos = (vx / speed) * dpr;
      const sin = (vy / speed) * dpr;
      const thick = spark.size * 0.1;
      ctx.setTransform(cos, sin, -sin, cos, x * dpr, y * dpr);
      ctx.globalAlpha = alpha;
      ctx.drawImage(
        streak.image,
        streak.x + 2,
        streak.y,
        8,
        streak.size,
        -speed * 0.22,
        -thick / 2,
        speed * 0.22,
        thick,
      );
    }
  }

  private renderEmojis(depth: Depth) {
    this.resetPen();
    for (const spark of this.sparks) {
      if (spark.age < 0 || spark.depth !== depth) continue;
      const left = 1 - spark.age / spark.life;
      // โตขึ้นตอนเพิ่งแตก แล้วหดและจางตอนใกล้ดับ
      const grow = easeOut(clamp(spark.age / 0.25, 0, 1));
      const shrink = clamp(left / 0.35, 0, 1);
      this.stamp(
        spark.emoji,
        depth,
        spark,
        spark.size * (0.35 + 0.65 * grow) * (0.6 + 0.4 * shrink),
        spark.angle,
        shrink * DEPTHS[depth].alpha,
      );
    }
  }

  private renderPetals() {
    this.resetPen();
    for (const petal of this.petals) {
      this.stamp(petal.emoji, "near", petal, petal.size, petal.angle, 0.5);
    }
  }

  private sprite(emoji: string, depth: Depth) {
    return remember(this.sprites, `${depth}${emoji}`, () =>
      this.sheet.addEmoji(emoji, DEPTHS[depth].blur),
    );
  }

  /** แปะอีโมจิที่เตรียมไว้หนึ่งตัว ความเบลอตามระยะอยู่ในภาพอยู่แล้ว */
  private stamp(
    emoji: string,
    depth: Depth,
    { x, y }: Point,
    size: number,
    angle: number,
    alpha: number,
  ) {
    const { ctx, dpr } = this;
    const { image, extent, x: left, y: top, size: side } = this.sprite(emoji, depth);
    const cos = Math.cos(angle) * dpr;
    const sin = Math.sin(angle) * dpr;
    // ขนาดเดิมนับรวมขอบของภาพ ตัวอีโมจิจริงเล็กกว่านั้นเล็กน้อย
    const full = size * 0.78 * extent;
    ctx.setTransform(cos, sin, -sin, cos, x * dpr, y * dpr);
    ctx.globalAlpha = alpha;
    ctx.drawImage(image, left, top, side, side, -full / 2, -full / 2, full, full);
  }

  private renderGlyphs() {
    if (!this.glyphs.length) return;
    this.resetPen();
    const { ctx } = this;
    for (const glyph of this.glyphs) {
      const time = glyph.age - glyph.delay;
      if (time < 0) continue;
      const t = easeOut(clamp(time / GLYPH_FLIGHT, 0, 1));
      const fade = clamp(
        (time - GLYPH_FLIGHT - GLYPH_HOLD) / GLYPH_FADE,
        0,
        1,
      );
      const x = glyph.from.x + (glyph.to.x - glyph.from.x) * t;
      const y = glyph.from.y + (glyph.to.y - glyph.from.y) * t;
      ctx.globalAlpha = (1 - fade) * random(0.6, 1);
      ctx.drawImage(
        remember(this.dots, glyph.color, () => dotSprite(glyph.color)),
        x - 2,
        y + fade * fade * 26 - 2,
        4,
        4,
      );
    }
  }

  /** ตึกริมน้ำ วาดครั้งเดียวต่อขนาดจอ แล้วนำมาแปะทุกเฟรม */
  private drawSkyline(): Skyline | null {
    // เผื่อใต้เส้นขอบน้ำไว้ ขอบล่างของตึกที่เบลอจะได้ไม่จาง
    const spare = 12;
    // ตึกที่สูงที่สุดรวมยอดแหลมไม่เกิน 25% ของจอ เหนือกว่านั้นว่างเปล่า ไม่ต้องเก็บ
    const top = Math.floor(this.horizon - this.height * 0.25 - 8);
    const newLayer = () => {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(this.width * this.dpr));
      canvas.height = Math.ceil((this.horizon + spare - top) * this.dpr);
      const ctx = canvas.getContext("2d");
      ctx?.setTransform(this.dpr, 0, 0, this.dpr, 0, -top * this.dpr);
      return { canvas, ctx };
    };
    const city = newLayer();
    city.ctx?.resetTransform();

    // เลขสุ่มแบบคงที่ เมืองจึงหน้าตาเดิมทุกครั้ง
    let seed = 2027;
    const next = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };

    const rows = [
      // แถวหลังอยู่ไกลกว่าจุดโฟกัส จึงเบลอ
      { color: "#66194c", min: 0.07, max: 0.19, lights: 0, blur: 3.5 },
      { color: "#2c0a2c", min: 0.03, max: 0.12, lights: 0.16, blur: 0 },
    ];
    for (const row of rows) {
      const { canvas, ctx } = newLayer();
      if (!ctx || !city.ctx) return null;
      let x = -10;
      while (x < this.width) {
        const w = 18 + next() * 40;
        const h = this.height * (row.min + next() * (row.max - row.min));
        const roof = this.horizon - h;
        ctx.fillStyle = row.color;
        ctx.fillRect(x, roof, w + 1, h + spare);
        // บางตึกมียอดแหลม
        if (next() < 0.2) ctx.fillRect(x + w / 2 - 1, roof - h * 0.28, 2, h * 0.28);

        ctx.fillStyle = "rgba(255, 205, 170, 0.65)";
        for (let wy = roof + 7; wy < this.horizon - 6; wy += 8) {
          for (let wx = x + 5; wx < x + w - 5; wx += 7) {
            if (next() < row.lights) ctx.fillRect(wx, wy, 2, 3);
          }
        }
        x += w + (next() < 0.25 ? 6 : 0);
      }
      city.ctx.drawImage(lensBlur(canvas, row.blur * this.dpr), 0, 0);
    }
    if (city.ctx) {
      city.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, -top * this.dpr);
      this.waterfront.paintWalkway(city.ctx);
    }
    return {
      image: city.canvas,
      top,
      rows: Math.round((this.horizon - top) * this.dpr),
    };
  }

  /**
   * วาดเมือง แสง และพลุแบบย่อกลับหัวไว้หนึ่งภาพ แล้วส่ายทีละแถบให้ดูเหมือนผิวน้ำ
   * อย่าก๊อปปี้ canvas หลักมาทำเงา การ์ดจอมือถือต้องคัดลอกทั้งจอทุกเฟรม ช้ามาก
   */
  private renderRiver() {
    const { ctx, mirror } = this;
    const reflection = mirror.getContext("2d");
    if (!reflection) return;
    const { width, height: depth } = mirror;
    // มือถือวาดเงาใหม่ทุก 3 เฟรม ผิวน้ำยังส่ายทุกเฟรมจึงมองไม่ออก
    if (!this.phone || this.drawn++ % 3 === 0) this.renderMirror(reflection);

    this.resetPen();
    const strip = this.phone ? 5 : 3;
    for (let y = 0; y < depth; y += strip) {
      const far = y / depth;
      const sway = Math.sin(y * 0.55 + this.clock * 2.4) * (1 + far * 7);
      const tall = Math.min(strip, depth - y);
      ctx.globalAlpha = 0.6 * (1 - far * 0.5);
      ctx.drawImage(
        mirror,
        0,
        y,
        width,
        tall,
        sway,
        this.horizon + y,
        this.width,
        tall,
      );
    }
  }

  private renderMirror(reflection: CanvasRenderingContext2D) {
    const { width, height: depth } = this.mirror;
    // บีบทั้งท้องฟ้าลงในแม่น้ำ พลุที่อยู่สูงจึงสะท้อนด้วย
    const squash = depth / this.horizon;
    reflection.setTransform(1, 0, 0, 1, 0, 0);
    reflection.globalAlpha = 1;
    reflection.clearRect(0, 0, width, depth);
    reflection.setTransform(width / this.width, 0, 0, -squash, 0, depth);
    for (const { x, y, radius, age, color } of this.glows) {
      const flare = this.flares.get(color);
      if (!flare) continue;
      reflection.globalAlpha = Math.pow(1 - age / 1.1, 2) * 0.3;
      reflection.drawImage(flare, x - radius, y - radius, radius * 2, radius * 2);
    }
    for (const { emoji, depth: range, x, y, size, age, life } of this.sparks) {
      if (age < 0 || range === "near") continue;
      const { image, x: left, y: top, size: side } = this.sprite(emoji, range);
      reflection.globalAlpha = clamp((1 - age / life) / 0.35, 0, 1);
      reflection.drawImage(image, left, top, side, side, x - size / 2, y - size / 2, size, size);
    }
    if (this.skyline) {
      const { image, top, rows } = this.skyline;
      reflection.globalAlpha = 1;
      reflection.drawImage(image, 0, 0, image.width, rows, 0, top, this.width, this.horizon - top);
    }
  }
}

/** คืนของที่เคยสร้างไว้ ถ้ายังไม่มีก็สร้างแล้วจำไว้ */
function remember<K, V>(store: Map<K, V>, key: K, create: () => V): V {
  let value = store.get(key);
  if (!value) {
    value = create();
    store.set(key, value);
  }
  return value;
}
