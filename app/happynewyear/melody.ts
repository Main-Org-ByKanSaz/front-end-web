// เพลง Auld Lang Syne เสียงกล่องดนตรี เป็นเพลงพื้นบ้านเก่าที่ไม่มีลิขสิทธิ์แล้ว
// สร้างเสียงด้วย Web Audio ล้วน ๆ ไม่ใช้ไฟล์เสียง
// ทั้งเพลงคำนวณเก็บไว้ครั้งเดียวแล้วเล่นวน ระหว่างจุดพลุจึงแทบไม่กินแรงเครื่อง

/** ความเร็วเพลง: วินาทีต่อหนึ่งจังหวะ (น้อยลง = เร็วขึ้น) */
const BEAT = 0.5;
/** ความดัง 0 ถึง 1 */
const VOLUME = 0.5;

const SAMPLE_RATE = 44_100;
const BEATS_PER_BAR = 4;
/** เนื้อเพลง 16 ห้อง กับห้องว่างให้เสียงจางหมดก่อนวนซ้ำ */
const BARS = 17;

/** โน้ตหนึ่งตัว: [ชื่อ, กี่จังหวะ] */
type Note = readonly [keyof typeof PITCH, number];

/** เลขโน้ต MIDI สูงกว่าต้นฉบับหนึ่งช่วงเสียง ให้ใสแบบกล่องดนตรี */
const PITCH = { C: 72, D: 74, F: 77, G: 79, A: 81, c: 84, d: 86 };

const ENDING: readonly Note[] = [
  ["c", 1.5], ["A", 0.5], ["A", 1], ["F", 1],
  ["G", 1.5], ["F", 0.5], ["G", 1], ["A", 1],
  ["F", 1.5], ["D", 0.5], ["D", 1], ["C", 1],
];
const TUNE: readonly Note[] = [
  // ท่อนแรก
  ["C", 1],
  ["F", 1.5], ["F", 0.5], ["F", 1], ["A", 1],
  ["G", 1.5], ["F", 0.5], ["G", 1], ["A", 1],
  ["F", 1.5], ["F", 0.5], ["A", 1], ["c", 1],
  ["d", 3], ["d", 1],
  ...ENDING,
  ["F", 3], ["d", 1],
  // ท่อนฮุก
  ["c", 1.5], ["A", 0.5], ["A", 1], ["F", 1],
  ["G", 1.5], ["F", 0.5], ["G", 1], ["d", 1],
  ["c", 1.5], ["A", 0.5], ["A", 1], ["c", 1],
  ["d", 3], ["d", 1],
  ...ENDING,
  ["F", 3],
];

/** คอร์ดคลอ ไล่จากเสียงต่ำไปสูง */
const F = [53, 60, 65, 69];
const C7 = [48, 55, 64, 70];
const BB = [46, 53, 62, 65];
/** คอร์ดละครึ่งห้อง ทั้งสองท่อนใช้ชุดเดียวกัน */
const CHORDS = [F, F, C7, C7, F, F, BB, BB, F, F, C7, C7, BB, C7, F, F];

/** ส่วนประกอบของเสียง: [ความถี่กี่เท่า, ความดัง, จางหมดในกี่วินาที] */
const CHIME = [
  [1, 1, 1.9],
  [2, 0.32, 0.9],
  [4, 0.1, 0.3],
] as const;
const PLUCK = [
  [1, 1, 1.1],
  [2, 0.25, 0.5],
] as const;

const frequency = (note: number) => 440 * 2 ** ((note - 69) / 12);

/** ดีดเสียงหนึ่งครั้ง ดังขึ้นทันทีแล้วค่อย ๆ จาง */
function strike(
  output: AudioNode,
  voice: typeof CHIME | typeof PLUCK,
  note: number,
  time: number,
  loudness: number,
) {
  const { context } = output;
  for (const [ratio, level, ring] of voice) {
    const tone = context.createOscillator();
    const fade = context.createGain();
    tone.frequency.value = frequency(note) * ratio;
    fade.gain.setValueAtTime(0, time);
    fade.gain.linearRampToValueAtTime(loudness * level, time + 0.005);
    fade.gain.exponentialRampToValueAtTime(0.0001, time + ring);
    tone.connect(fade).connect(output);
    tone.start(time);
    tone.stop(time + ring);
  }
}

/** คำนวณทั้งเพลงเก็บไว้เป็นเสียงพร้อมเล่น */
async function renderTune() {
  const seconds = BARS * BEATS_PER_BAR * BEAT;
  const studio = new OfflineAudioContext(1, seconds * SAMPLE_RATE, SAMPLE_RATE);

  // เสียงก้องเบา ๆ ให้ฟังดูกว้าง
  const mix = studio.createGain();
  const echo = studio.createDelay(1);
  const repeat = studio.createGain();
  echo.delayTime.value = BEAT * 0.75;
  repeat.gain.value = 0.26;
  mix.connect(studio.destination);
  mix.connect(echo).connect(repeat).connect(echo);
  repeat.connect(studio.destination);

  let beat = 0;
  for (const [name, beats] of TUNE) {
    strike(mix, CHIME, PITCH[name], beat * BEAT, 0.42);
    beat += beats;
  }

  // คอร์ดเริ่มหลังโน้ตนำหนึ่งจังหวะ ไล่ทีละเสียงทุกครึ่งจังหวะ
  [...CHORDS, ...CHORDS].forEach((chord, half) => {
    chord.forEach((note, i) => {
      const at = 1 + half * 2 + i * 0.5;
      strike(mix, PLUCK, note, at * BEAT, i === 0 ? 0.17 : 0.11);
    });
  });

  return studio.startRendering();
}

export class Melody {
  // เครื่องที่ไม่รองรับก็แค่ไม่มีเพลง พลุยังเล่นได้ตามปกติ
  private readonly tune = renderTune().catch(() => null);
  private player: AudioContext | null = null;
  private on = true;

  /** ต้องเรียกตอนผู้ใช้กดปุ่ม ไม่อย่างนั้นเบราว์เซอร์จะไม่ยอมให้มีเสียง */
  start() {
    if (this.player || !window.AudioContext) return;
    const player = new AudioContext();
    this.player = player;
    this.update();
    document.addEventListener("visibilitychange", this.update);

    void this.tune.then((buffer) => {
      if (!buffer || player.state === "closed") return;
      const source = player.createBufferSource();
      const volume = player.createGain();
      source.buffer = buffer;
      source.loop = true;
      volume.gain.value = VOLUME;
      source.connect(volume).connect(player.destination);
      // โน้ตนำหนึ่งจังหวะ แล้วห้องแรกลงพร้อมพลุลูกแรกแตก
      source.start(player.currentTime + 0.4);
    });
  }

  setOn(on: boolean) {
    this.on = on;
    this.update();
  }

  destroy() {
    document.removeEventListener("visibilitychange", this.update);
    void this.player?.close();
    this.player = null;
  }

  /** หยุดเพลงเมื่อปิดเสียงหรือสลับไปแอปอื่น กลับมาแล้วเล่นต่อจากเดิม */
  private readonly update = () => {
    if (this.on && !document.hidden) void this.player?.resume();
    else void this.player?.suspend();
  };
}
