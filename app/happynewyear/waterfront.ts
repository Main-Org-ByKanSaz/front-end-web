// ชีวิตริมน้ำ: คนเดินเล่น โคมลอย และเรือ
// ทุกตัววาดเป็นภาพเตรียมไว้ครั้งเดียว ตอนเล่นจริงแค่แปะภาพ จึงไม่ถ่วงความเร็วของพลุ

import { clamp, pick, random, TAU } from "./shapes";
import { newCanvas } from "./sprites";

type Pen = CanvasRenderingContext2D;
type Dot = readonly [x: number, y: number];

export interface Scene {
  width: number;
  /** เส้นขอบน้ำ */
  horizon: number;
  /** ความสูงของแม่น้ำ */
  river: number;
  /** หน่วยวัดตามขนาดจอ */
  unit: number;
  dpr: number;
}

/** คนหนึ่งกลุ่มที่เดินไปด้วยกัน */
interface Walker {
  group: number;
  x: number;
  /** พิกเซลต่อวินาที ติดลบ = เดินไปทางซ้าย */
  speed: number;
  /** ระยะที่เดินมาแล้ว ใช้เลือกท่าก้าวขา */
  walked: number;
}

interface Lantern {
  x: number;
  y: number;
  size: number;
  rise: number;
  sway: number;
  /** รออีกกี่วินาทีถึงจะลอยขึ้นมา */
  wait: number;
}

interface Boat {
  x: number;
  /** 0 = ไกลสุดที่ริมฝั่ง, 1 = ใกล้สุด */
  near: number;
  /** พิกเซลต่อวินาที ติดลบ = ไปทางซ้าย */
  drift: number;
  sway: number;
}

/** ภาพที่เตรียมไว้ กับจุดยึดและขนาด เทียบกับความสูงของตัวแบบ 1 หน่วย */
interface Stamp {
  image: HTMLCanvasElement;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
}

const SKIN = "#dfa286";
const HAIR = "#4a1b42";
/** จำนวนท่าในหนึ่งรอบก้าว และระยะที่เดินได้ในหนึ่งรอบ (เท่าของความสูงคน) */
const POSES = 10;
const STRIDE = 0.8;

// ---------- วาดคน: ความสูง 1 หน่วย เท้าอยู่ที่ y = 0 หันไปทางขวา ----------

function line(pen: Pen, color: string, width: number, ...dots: Dot[]) {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.beginPath();
  for (const [x, y] of dots) pen.lineTo(x, y);
  pen.stroke();
}

function disc(pen: Pen, color: string, x: number, y: number, radius: number) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.arc(x, y, radius, 0, TAU);
  pen.fill();
}

interface Person {
  x: number;
  tall?: number;
  /** จังหวะก้าว 0 ถึง TAU */
  step: number;
  top: string;
  legs: string;
  /** ใส่กระโปรงและผมยาว */
  dress?: boolean;
  /** จุดที่มือหน้าเอื้อมไปจับ ไม่ใส่ = แกว่งแขนตามปกติ */
  reach?: Dot;
}

function drawPerson(pen: Pen, person: Person) {
  const { x, tall = 1, step, top, legs, dress, reach } = person;
  pen.save();
  pen.translate(x, 0);
  pen.scale(tall, tall);

  const leg = (phase: number) => {
    // เท้าที่กำลังก้าวไปข้างหน้ายกขึ้น เท้าที่ถอยหลังติดพื้น
    const foot = 0.2 * Math.sin(phase);
    const lift = 0.07 * Math.max(0, Math.cos(phase));
    const knee: Dot = [foot * 0.5 + 0.03 + lift * 0.6, -0.25 - lift * 0.5];
    line(pen, legs, 0.085, [0, -0.46], knee, [foot, -0.04 - lift], [foot + 0.05, -0.04 - lift]);
  };
  const arm = (phase: number) => {
    const swing = -Math.sin(phase);
    line(pen, top, 0.06, [0, -0.75], [swing * 0.07 - 0.02, -0.6], [swing * 0.16 + 0.03, -0.47]);
  };

  arm(step + Math.PI);
  leg(step + Math.PI);
  leg(step);
  if (dress) {
    line(pen, HAIR, 0.11, [-0.045, -0.9], [-0.06, -0.72]);
    pen.fillStyle = top;
    pen.beginPath();
    pen.moveTo(-0.07, -0.8);
    pen.lineTo(0.07, -0.8);
    pen.lineTo(0.15, -0.3);
    pen.lineTo(-0.15, -0.3);
    pen.fill();
  } else {
    line(pen, top, 0.18, [0, -0.5], [0, -0.72]);
  }
  disc(pen, HAIR, -0.012, -0.925, 0.092);
  disc(pen, SKIN, 0.02, -0.905, 0.074);
  if (reach) line(pen, top, 0.06, [0, -0.75], reach);
  else arm(step);
  pen.restore();
}

function drawDog(pen: Pen, x: number, step: number) {
  const coat = "#d8a27c";
  for (const [hip, phase] of [[-0.1, 0], [-0.07, Math.PI], [0.08, Math.PI], [0.11, 0]]) {
    line(pen, coat, 0.035, [x + hip, -0.17], [x + hip + Math.sin(step * 2 + phase) * 0.05, -0.02]);
  }
  line(pen, coat, 0.11, [x - 0.09, -0.2], [x + 0.1, -0.21]);
  line(pen, coat, 0.03, [x - 0.13, -0.23], [x - 0.2, -0.34 + Math.sin(step * 2) * 0.03]);
  disc(pen, coat, x + 0.18, -0.3, 0.06);
  line(pen, coat, 0.045, [x + 0.19, -0.29], [x + 0.25, -0.28]);
  line(pen, "#8a5a4a", 0.035, [x + 0.15, -0.34], [x + 0.13, -0.28]);
}

function drawHeart(pen: Pen, color: string, x: number, y: number, size: number) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.moveTo(x, y + size);
  pen.bezierCurveTo(x - size * 1.5, y, x - size * 0.8, y - size * 1.1, x, y - size * 0.35);
  pen.bezierCurveTo(x + size * 0.8, y - size * 1.1, x + size * 1.5, y, x, y + size);
  pen.fill();
}

/** กลุ่มคนแบบต่าง ๆ เพิ่มหรือแก้ได้ที่นี่ */
const GROUPS: readonly ((pen: Pen, step: number) => void)[] = [
  // คู่รักจูงมือ
  (pen, step) => {
    drawPerson(pen, { x: 0.2, step: step + 0.5, top: "#ef7fa6", legs: SKIN, dress: true });
    drawPerson(pen, { x: -0.2, step, top: "#d9a06f", legs: "#83507c", reach: [0.2, -0.47] });
  },
  // พ่อแม่กับลูกที่ถือลูกโป่งหัวใจ
  (pen, step) => {
    const sway = Math.sin(step) * 0.02;
    line(pen, "rgb(255 230 225 / 0.6)", 0.016, [0.34, -0.36], [0.4 + sway, -1.12]);
    drawHeart(pen, "#ff4f6f", 0.4 + sway, -1.25, 0.13);
    drawPerson(pen, { x: 0.2, tall: 0.6, step: step * 2, top: "#f3c06b", legs: "#83507c", reach: [0.23, -0.6] });
    drawPerson(pen, { x: -0.18, step, top: "#a184d8", legs: "#6f3f6d", reach: [0.32, -0.42] });
  },
  // คนจูงหมา
  (pen, step) => {
    line(pen, "rgb(255 230 225 / 0.6)", 0.016, [0, -0.52], [0.52, -0.3]);
    drawDog(pen, 0.36, step);
    drawPerson(pen, { x: -0.22, step, top: "#e2506a", legs: "#83507c", reach: [0.21, -0.53] });
  },
  // คนเดินเล่นคนเดียว
  (pen, step) => drawPerson(pen, { x: 0, step, top: "#e6cfc6", legs: "#83507c" }),
  (pen, step) => drawPerson(pen, { x: 0, step, top: "#b48ee6", legs: SKIN, dress: true }),
];
const CELL = { width: 1.5, height: 1.6, anchorX: 0.72, anchorY: 1.54 };

/** ภาพท่าเดินทุกท่าของหนึ่งกลุ่ม เรียงต่อกันเป็นแถบเดียว */
function walkStrip(draw: (typeof GROUPS)[number], pixels: number): Stamp {
  const cell = Math.ceil(CELL.width * pixels);
  const image = newCanvas(cell * POSES, CELL.height * pixels);
  const pen = image.getContext("2d");
  if (pen) {
    pen.lineCap = "round";
    pen.lineJoin = "round";
    for (let i = 0; i < POSES; i++) {
      pen.setTransform(pixels, 0, 0, pixels, cell * i + CELL.anchorX * pixels, CELL.anchorY * pixels);
      draw(pen, (i / POSES) * TAU);
    }
  }
  return { image, ...CELL };
}

// ---------- ของลอย ----------

function warmGlow(pen: Pen, x: number, y: number, radius: number, strength: number) {
  const glow = pen.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, `rgb(255 196 120 / ${strength})`);
  glow.addColorStop(1, "rgb(255 160 100 / 0)");
  pen.fillStyle = glow;
  pen.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

/** โคมลอย สูง 1 หน่วย จุดยึดอยู่กลางโคม */
function lanternStamp(pixels: number): Stamp {
  const size = 3;
  const image = newCanvas(size * pixels);
  const pen = image.getContext("2d");
  if (pen) {
    pen.setTransform(pixels, 0, 0, pixels, (size / 2) * pixels, (size / 2) * pixels);
    warmGlow(pen, 0, 0.15, 1.35, 0.42);
    const paper = pen.createLinearGradient(0, -0.5, 0, 0.5);
    paper.addColorStop(0, "#e0703f");
    paper.addColorStop(0.55, "#ffb765");
    paper.addColorStop(1, "#fff0c4");
    pen.fillStyle = paper;
    pen.beginPath();
    pen.moveTo(-0.26, 0.5);
    pen.lineTo(-0.38, -0.25);
    pen.quadraticCurveTo(-0.36, -0.5, 0, -0.5);
    pen.quadraticCurveTo(0.36, -0.5, 0.38, -0.25);
    pen.lineTo(0.26, 0.5);
    pen.fill();
  }
  return { image, width: size, height: size, anchorX: size / 2, anchorY: size / 2 };
}

/** เรือกว้าง 1 หน่วย หัวเรืออยู่ทางขวา ผิวน้ำอยู่ที่ y = 0 */
function drawBoat(pen: Pen) {
  const shape = (color: string, ...dots: Dot[]) => {
    pen.fillStyle = color;
    pen.beginPath();
    for (const [x, y] of dots) pen.lineTo(x, y);
    pen.fill();
  };
  // คู่รักยืนชมพลุบนดาดฟ้า
  for (const [x, top, dress] of [[-0.2, "#d9a06f", false], [-0.15, "#ef7fa6", true]] as const) {
    pen.save();
    pen.translate(x, -0.225);
    drawPerson(pen, { x: 0, tall: 0.17, step: 0.3, top, legs: dress ? SKIN : "#83507c", dress });
    pen.restore();
  }
  // ราวกันตกและไฟประดับ
  line(pen, "#f3dfe6", 0.008, [-0.36, -0.29], [0.04, -0.29]);
  for (let i = 0; i < 6; i++) {
    const x = -0.36 + i * 0.08;
    line(pen, "#f3dfe6", 0.007, [x, -0.225], [x, -0.29]);
    warmGlow(pen, x, -0.29, 0.05, 0.6);
    disc(pen, "#ffe7a8", x, -0.29, 0.01);
  }
  // ห้องคนขับและเสาสัญญาณ
  line(pen, "#f3dfe6", 0.01, [0.1, -0.33], [0.08, -0.43]);
  disc(pen, "#ff4f6f", 0.08, -0.43, 0.014);
  shape("#f3dfe6", [0.04, -0.22], [0.05, -0.34], [0.16, -0.34], [0.22, -0.22]);
  shape("#5a3a78", [0.1, -0.245], [0.1, -0.315], [0.15, -0.315], [0.185, -0.245]);
  // ห้องโดยสาร หน้าต่างสว่าง
  shape("#fff1f3", [-0.4, -0.07], [-0.4, -0.225], [0.23, -0.225], [0.33, -0.07]);
  warmGlow(pen, -0.07, -0.15, 0.3, 0.3);
  for (let i = 0; i < 6; i++) {
    pen.fillStyle = "#ffc878";
    pen.fillRect(-0.365 + i * 0.095, -0.19, 0.07, 0.07);
  }
  // ตัวเรือ
  const hull = pen.createLinearGradient(0, -0.1, 0, 0.04);
  hull.addColorStop(0, "#fff1f3");
  hull.addColorStop(1, "#b98bb0");
  pen.fillStyle = hull;
  pen.beginPath();
  pen.moveTo(-0.46, -0.08);
  pen.lineTo(0.5, -0.115);
  pen.quadraticCurveTo(0.42, 0.01, 0.31, 0.035);
  pen.lineTo(-0.42, 0.035);
  pen.fill();
  line(pen, "#e2305c", 0.02, [-0.445, -0.035], [0.43, -0.05]);
  warmGlow(pen, 0.48, -0.13, 0.12, 0.7);
  disc(pen, "#ffe7a8", 0.48, -0.13, 0.016);
}

const BOAT_CELL = { width: 1.4, height: 1, anchorX: 0.7, anchorY: 0.62 };

function boatStamp(pixels: number): Stamp {
  const image = newCanvas(BOAT_CELL.width * pixels, BOAT_CELL.height * pixels);
  const pen = image.getContext("2d");
  if (pen) {
    pen.setTransform(pixels, 0, 0, pixels, BOAT_CELL.anchorX * pixels, BOAT_CELL.anchorY * pixels);
    pen.lineCap = "round";
    pen.lineJoin = "round";
    // เงาในน้ำ: เรือลำเดิมกลับหัวแบบเตี้ยและจาง
    pen.save();
    pen.globalAlpha = 0.22;
    pen.scale(1, -0.6);
    drawBoat(pen);
    pen.restore();
    // ริ้วน้ำรอบลำเรือ
    line(pen, "rgb(255 215 225 / 0.35)", 0.008, [-0.62, 0.045], [0.3, 0.045]);
    line(pen, "rgb(255 215 225 / 0.2)", 0.008, [-0.5, 0.085], [0.1, 0.085]);
    drawBoat(pen);
  }
  return { image, ...BOAT_CELL };
}

export class Waterfront {
  private scene: Scene = { width: 0, horizon: 0, river: 0, unit: 0, dpr: 1 };
  private clock = 0;
  private strips: Stamp[] = [];
  private lantern: Stamp | null = null;
  private boat: Stamp | null = null;
  private walkers: Walker[] = [];
  private lanterns: Lantern[] = [];
  /** เรียงจากไกลมาใกล้ */
  private boats: Boat[] = [];

  /** ความสูงของคนเป็นพิกเซล */
  private get tall() {
    return clamp(this.scene.unit * 0.051, 22, 43);
  }

  private get walkway() {
    return this.tall * 0.3;
  }

  private get boatWidth() {
    return clamp(this.scene.unit * 0.21, 84, 190);
  }

  /** เตรียมภาพและจัดตำแหน่งใหม่ให้พอดีจอ */
  resize(scene: Scene) {
    this.scene = scene;
    const { width, unit, dpr } = scene;
    this.strips = GROUPS.map((draw) => walkStrip(draw, this.tall * dpr));
    this.lantern = lanternStamp(unit * 0.045 * dpr);
    this.boat = boatStamp(this.boatWidth * dpr);

    const groups = clamp(Math.round(width / 100), 3, 9);
    this.walkers = Array.from({ length: groups }, (_, i) => ({
      ...this.newWalker(),
      // แบบไม่ซ้ำกันจนกว่าจะครบทุกแบบ และกระจายให้ทั่วทางเดิน
      group: i % GROUPS.length,
      x: ((i + random(0.2, 0.8)) / groups) * width,
    }));

    // จอกว้างมีสองลำสวนกัน อยู่คนละระยะจึงไม่ชนกัน
    this.boats = [{ x: width * 0.3, near: 0.42, drift: unit * 0.032, sway: 0 }];
    if (width > 900) {
      this.boats.unshift({ x: width * 0.8, near: 0.05, drift: unit * -0.025, sway: 2 });
    }

    if (this.lanterns.length) this.scatterLanterns();
  }

  /** ปล่อยโคมทีละลูกจากหลังเมือง */
  releaseLanterns() {
    const count = clamp(Math.round(this.scene.width / 75), 6, 14);
    this.lanterns = Array.from({ length: count }, (_, i) => ({
      ...this.newLantern(),
      wait: 1.5 + i * 1.8,
    }));
  }

  /** โคมลอยอยู่ทั่วฟ้าตั้งแต่แรก ใช้กับภาพนิ่งและตอนจอเปลี่ยนขนาด */
  scatterLanterns() {
    this.releaseLanterns();
    for (const lantern of this.lanterns) {
      lantern.wait = 0;
      lantern.y = random(0.05, 0.8) * this.scene.horizon;
    }
  }

  step(dt: number) {
    const { width } = this.scene;
    this.clock += dt;

    const edge = this.tall;
    this.walkers = this.walkers.map((walker) => {
      walker.x += walker.speed * dt;
      walker.walked += Math.abs(walker.speed) * dt;
      if (walker.x > -edge && walker.x < width + edge) return walker;
      // เดินพ้นจอแล้ว ให้กลุ่มใหม่เดินเข้ามาแทน
      const next = this.newWalker();
      return { ...next, x: next.speed > 0 ? -edge : width + edge };
    });

    this.lanterns = this.lanterns.map((lantern) => {
      lantern.wait -= dt;
      if (lantern.wait > 0) return lantern;
      lantern.sway += dt * 0.5;
      lantern.y -= lantern.rise * dt;
      lantern.x += Math.sin(lantern.sway) * lantern.rise * 0.35 * dt;
      return lantern.y < -lantern.size * 2 ? this.newLantern() : lantern;
    });

    const margin = this.boatWidth * 0.8;
    for (const boat of this.boats) {
      boat.sway += dt;
      boat.x += boat.drift * dt;
      // พ้นจอแล้วกลับลำแล่นกลับมา
      if (boat.x > width + margin) boat.drift = -Math.abs(boat.drift);
      if (boat.x < -margin) boat.drift = Math.abs(boat.drift);
    }
  }

  /** ทางเดินริมน้ำกับเสาไฟ วาดรวมไว้ในภาพเมืองครั้งเดียว */
  paintWalkway(pen: Pen) {
    const { width, horizon } = this.scene;
    const { tall, walkway } = this;
    const ground = horizon - walkway;
    pen.lineCap = "round";
    const gap = clamp(width / 5, 90, 190);
    for (let x = gap / 2; x < width; x += gap) {
      const bulb = ground - tall * 1.55;
      warmGlow(pen, x, bulb, tall * 1.5, 0.36);
      line(pen, "#7d3a6b", Math.max(1.5, tall * 0.06), [x, ground], [x, bulb + 2]);
      disc(pen, "#ffe7bd", x, bulb, Math.max(2, tall * 0.1));
    }
    // เผื่อใต้เส้นขอบน้ำไว้เท่ากับตัวตึก
    pen.fillStyle = "#571d4c";
    pen.fillRect(0, ground, width, walkway + 12);
    pen.fillStyle = "rgb(255 190 150 / 0.45)";
    pen.fillRect(0, ground, width, 1);
  }

  drawLanterns(pen: Pen, dpr: number) {
    const { horizon } = this.scene;
    for (const { x, y, size, sway, wait } of this.lanterns) {
      if (wait > 0) continue;
      // ค่อย ๆ สว่างตอนพ้นหลังตึก แล้วเปลวไฟกะพริบเบา ๆ
      const shown = clamp((horizon - y) / (size * 3), 0, 1);
      pen.globalAlpha = shown * (0.82 + 0.1 * Math.sin(this.clock * 4 + sway * 3));
      this.stamp(pen, dpr, this.lantern, x, y, size, Math.sin(sway) * 0.08);
    }
  }

  drawPeople(pen: Pen, dpr: number) {
    const { horizon } = this.scene;
    const { tall, walkway } = this;
    pen.globalAlpha = 1;
    // คนที่เดินไปทางซ้ายอยู่ด้านในของทางเดิน จึงวาดก่อน
    for (const left of [true, false]) {
      const feet = horizon - walkway * (left ? 0.75 : 0.3);
      for (const { group, x, speed, walked } of this.walkers) {
        if (speed < 0 !== left) continue;
        const pose = Math.floor((walked / (tall * STRIDE)) * POSES) % POSES;
        this.stamp(pen, dpr, this.strips[group], x, feet, tall, 0, left, pose, POSES);
      }
    }
  }

  drawBoats(pen: Pen, dpr: number) {
    const { horizon, river } = this.scene;
    pen.globalAlpha = 1;
    for (const { x, near, drift, sway } of this.boats) {
      const y = horizon + river * (0.15 + near * 0.17) + Math.sin(sway * 1.3) * 1.2;
      const rock = Math.sin(sway * 1.1) * 0.022;
      this.stamp(pen, dpr, this.boat, x, y, this.boatWidth, rock, drift < 0);
    }
  }

  private newWalker(): Walker {
    const speed = this.tall * random(0.5, 0.8);
    return {
      group: Math.floor(Math.random() * GROUPS.length),
      x: 0,
      speed: Math.random() < 0.5 ? speed : -speed,
      walked: random(0, 10) * this.tall,
    };
  }

  private newLantern(): Lantern {
    const { width, horizon, unit } = this.scene;
    // ลูกเล็กอยู่ไกลกว่า จึงดูลอยช้ากว่า
    const scale = pick([0.5, 0.65, 0.8, 1]);
    return {
      x: random(0.04, 0.96) * width,
      y: horizon - unit * 0.05,
      size: unit * 0.045 * scale,
      rise: unit * 0.05 * scale * random(0.85, 1.15),
      sway: random(0, TAU),
      wait: 0,
    };
  }

  /** แปะภาพโดยให้จุดยึดตรงกับ x, y (pose = เลือกช่องในแถบท่าเดิน) */
  private stamp(
    pen: Pen,
    dpr: number,
    stamp: Stamp | null,
    x: number,
    y: number,
    size: number,
    angle = 0,
    flip = false,
    pose = 0,
    poses = 1,
  ) {
    if (!stamp) return;
    const { image, width, height, anchorX, anchorY } = stamp;
    const cos = Math.cos(angle) * size * dpr;
    const sin = Math.sin(angle) * size * dpr;
    const cell = image.width / poses;
    pen.setTransform(flip ? -cos : cos, flip ? -sin : sin, -sin, cos, x * dpr, y * dpr);
    pen.drawImage(image, cell * pose, 0, cell, image.height, -anchorX, -anchorY, width, height);
  }
}
