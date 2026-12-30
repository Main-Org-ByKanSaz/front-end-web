// รูปทรงของพลุแต่ละแบบ คืนตำแหน่งปลายทางของอีโมจิแต่ละตัว เทียบกับรัศมี 1 หน่วย

export interface Point {
  x: number;
  y: number;
}

/** inner = ใช้อีโมจิตัวที่สองของชุด (แกนกลางหรือวงใน) */
export type ShapePoint = Point & { inner: boolean };

export const TAU = Math.PI * 2;
export const random = (min: number, max: number) =>
  min + Math.random() * (max - min);
export const pick = <T>(list: readonly T[]) =>
  list[Math.floor(Math.random() * list.length)];
export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** วางจุดบนเส้นโค้งให้ห่างเท่า ๆ กัน อีโมจิจึงไม่กองรวมกัน */
function along(
  count: number,
  curve: (t: number) => Point,
  { scale = 1, inner = false, closed = true } = {},
): ShapePoint[] {
  const steps = 480;
  const line: (Point & { length: number })[] = [];
  let length = 0;
  for (let i = 0; i <= steps; i++) {
    const { x, y } = curve(i / steps);
    const last = line[line.length - 1];
    if (last) length += Math.hypot(x - last.x, y - last.y);
    line.push({ x, y, length });
  }

  const gaps = closed ? count : count - 1;
  let at = 0;
  return Array.from({ length: count }, (_, i) => {
    const target = (i / gaps) * length;
    while (at < steps && line[at].length < target) at++;
    return { x: line[at].x * scale, y: line[at].y * scale, inner };
  });
}

/** วงกลมที่ไม่เป๊ะเกินไป ดูเป็นธรรมชาติเหมือนพลุจริง */
function circle(count: number, radius: number, inner = false): ShapePoint[] {
  const turn = random(0, TAU);
  return Array.from({ length: count }, (_, i) => {
    const angle = turn + (i / count) * TAU;
    const reach = radius * random(0.95, 1.05);
    return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, inner };
  });
}

/** บีบวงกลมให้แบนแล้วเอียง ดูเหมือนวงแหวนที่มองจากด้านข้าง */
function tilted(points: ShapePoint[], squash: number, tilt: number) {
  return points.map(({ x, y, inner }) => ({
    x: x * Math.cos(tilt) - y * squash * Math.sin(tilt),
    y: x * Math.sin(tilt) + y * squash * Math.cos(tilt),
    inner,
  }));
}

const heart = (t: number): Point => {
  const a = t * TAU;
  return {
    x: Math.sin(a) ** 3,
    y:
      -(
        13 * Math.cos(a) -
        5 * Math.cos(2 * a) -
        2 * Math.cos(3 * a) -
        Math.cos(4 * a)
      ) / 16,
  };
};

/** ดาวห้าแฉก เดินตามเส้นตรงระหว่างมุมทั้งสิบ */
const star = (t: number): Point => {
  const corner = (n: number): Point => {
    const reach = n % 2 === 0 ? 1.1 : 0.46;
    const angle = (n / 10) * TAU - Math.PI / 2;
    return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach };
  };
  const side = Math.min(Math.floor(t * 10), 9);
  const from = corner(side);
  const to = corner(side + 1);
  const part = t * 10 - side;
  return {
    x: from.x + (to.x - from.x) * part,
    y: from.y + (to.y - from.y) * part,
  };
};

/** ดอกไม้ห้ากลีบ */
const flower = (t: number): Point => {
  const angle = t * TAU - Math.PI / 2;
  const reach = 0.42 + 0.63 * Math.abs(Math.cos((angle + Math.PI / 2) * 2.5));
  return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach };
};

const spiral = (turn: number) => (t: number): Point => {
  const angle = turn + t * TAU * 0.8;
  const reach = 0.1 + t;
  return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach };
};

export const SHAPES = {
  /** หัวใจสองชั้น */
  heart: () => [
    ...along(28, heart),
    ...along(12, heart, { scale: 0.5, inner: true }),
  ],
  /** ทรงกลมฟู */
  peony: () => [
    ...circle(20, 1),
    ...circle(13, 0.68),
    ...circle(7, 0.36, true),
  ],
  /** วงแหวนเอียง */
  ring: () => tilted(circle(22, 1), random(0.4, 0.9), random(0, Math.PI)),
  /** ร่วงลงมาเหมือนกิ่งหลิว */
  willow: () => [...circle(16, 1), ...circle(12, 0.7), ...circle(6, 0.35)],
  star: () => [...along(30, star), ...circle(6, 0.24, true)],
  flower: () => [...along(35, flower), ...circle(7, 0.2, true)],
  /** เกลียวสองแขน คนละอีโมจิ */
  spiral: () => {
    const turn = random(0, TAU);
    return [0, 1].flatMap((arm) =>
      along(17, spiral(turn + arm * Math.PI), {
        closed: false,
        inner: arm === 1,
      }),
    );
  },
  /** ดาวเสาร์: ลูกกลมมีวงแหวนล้อม */
  saturn: () => [
    ...circle(13, 0.52, true),
    ...circle(6, 0.24, true),
    ...tilted(circle(24, 1.2), 0.3, random(-0.5, 0.5)),
  ],
  /** ลูกใหญ่ไม่กี่ลูก ที่จะแตกซ้ำอีกครั้งกลางอากาศ */
  split: () => circle(8, 0.85),
} satisfies Record<string, () => ShapePoint[]>;

export type BurstKind = keyof typeof SHAPES;
