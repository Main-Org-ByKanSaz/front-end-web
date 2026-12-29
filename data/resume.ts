// ข้อมูลเรซูเม่ทั้งหมดอยู่ในไฟล์นี้ แก้ไขที่นี่ที่เดียว หน้าเว็บจะเปลี่ยนตาม
// เพิ่มหรือลบรายการในแต่ละ list ได้ตามต้องการ

export interface Education {
  period: string;
  school: string;
  program: string;
}

export interface Experience {
  period: string;
  role: string;
  company: string;
  details: string[];
}

export interface Resume {
  firstName: string;
  lastName: string;
  title: string;
  photo: {
    src: string;
    /** ขยายรูปในวงกลม (1 = ไม่ขยาย) */
    zoom?: number;
    /** จุดที่ต้องการให้อยู่กลางวงกลม เช่น "50% 70%" */
    focus?: string;
  };
  about: string[];
  contact: {
    phone: string;
    email: string;
    github: string;
    line?: string;
    /** พื้นที่ที่ต้องการทำงาน (ไม่ใส่ที่อยู่บ้านเต็ม) */
    location: string;
  };
  skills: string[];
  education: Education[];
  experience: Experience[];
}

export const resume: Resume = {
  firstName: "กานต์",
  lastName: "ซึมเมฆ",
  title: "Backend Developer | Node.js · TypeScript · NestJS",
  photo: { src: "/resume/profile.jpg", zoom: 1, focus: "50% 40%" },
  about: [
    "Backend Developer ประสบการณ์ 2 ปี เชี่ยวชาญ Node.js, TypeScript และ NestJS พัฒนาระบบ Production แบบ Microservices สำหรับแพลตฟอร์มธุรกรรมการเงิน ใช้ RabbitMQ, MongoDB, Redis, Docker และ CI/CD",
    "ปัจจุบันเป็น Programmer ดูแลและพัฒนาระบบ ERP ภายในองค์กร",
    "ทำงานเป็นทีมแบบ Git Flow / Code Review และพร้อมเรียนรู้เทคโนโลยีใหม่",
  ],
  contact: {
    phone: "080-379-4541",
    email: "kanz.kingz@gmail.com",
    github: "github.com/kanzkingz",
    line: "kanzkung",
    location: "กรุงเทพฯ / นนทบุรี",
  },
  skills: [
    "NestJS",
    "Node.js",
    "TypeScript",
    "JavaScript",
    "REST API",
    "Swagger",
    "RabbitMQ",
    "MongoDB",
    "MySQL / MariaDB",
    "Redis",
    "SQL",
    "Docker",
    "Kubernetes",
    "CI/CD",
    "AWS",
    "Jest",
    "Git / GitHub",
    "HTML / CSS / JS",
  ],
  education: [
    {
      period: "2016",
      school: "วิทยาลัยเทคนิคอุบลราชธานี",
      program: "ปวช. สาขาการจัดการเทคโนโลยีสารสนเทศ",
    },
    {
      period: "2018",
      school: "วิทยาลัยอาชีวศึกษาอุบลราชธานี",
      program: "ปวส. สาขาคอมพิวเตอร์ธุรกิจ",
    },
    {
      period: "2020",
      school: "มหาวิทยาลัยอุบลราชธานี",
      program: "วท.บ. สาขาเทคโนโลยีสารสนเทศ",
    },
  ],
  experience: [
    {
      period: "2019 - 2020",
      role: "IT Support",
      company: "Joint Space UBU (อุบลราชธานี)",
      details: ["ดูแลอุปกรณ์ด้าน IT ในห้องประชุม และระบบจองห้องประชุม"],
    },
    {
      period: "ม.ค. - พ.ค. 2023",
      role: "IT Support",
      company: "บริษัท ครัวนภัส ผลิตภัณฑ์อาหาร จำกัด (อุบลราชธานี)",
      details: [
        "ดูแลอุปกรณ์และการใช้งานด้าน IT ของทีมเซลส์ที่ปฏิบัติงานภาคสนาม",
        "ดูแลเว็บจัดการข้อมูลภายในองค์กร",
      ],
    },
    {
      period: "ต.ค. 2023 - พ.ค. 2025",
      role: "Backend Developer",
      company: "บริษัท เฮล แฟคตอรี่ จำกัด (อุบลราชธานี)",
      details: [
        "ร่วมพัฒนาระบบ Backend แบบ Microservices 15 เซอร์วิส สำหรับแพลตฟอร์มเกมออนไลน์และธุรกรรมการเงิน ด้วย NestJS + TypeScript สื่อสารผ่าน RabbitMQ / TCP ใช้ MongoDB และ Redis",
        "พัฒนา API โอนรายได้ Affiliate พร้อมโควตาต่อวันและวงเงินขั้นต่ำ/สูงสุดที่ปรับได้จาก System Config โดยไม่ต้อง Deploy ใหม่",
        "พัฒนา Logic ตรวจสอบสิทธิ์และเงื่อนไขของโบนัสและคูปอง",
        "Containerize เซอร์วิสด้วย Docker / Docker Compose และร่วมดูแล CI/CD Pipeline สำหรับ Build และ Deploy",
        "เขียน Unit Test ด้วย Jest และวิเคราะห์/แก้ไข Bug บน Production",
        "ดูแลและให้คำแนะนำทีมงาน 2 คน ทำงานร่วมทีมผ่าน Git Flow, Pull Request และ Code Review",
      ],
    },
    {
      period: "ต.ค. 2026 - ปัจจุบัน",
      role: "Programmer",
      company: "บริษัท โฟลี่ส์ จำกัด (สมุทรสาคร)",
      details: [
        "ดูแลและพัฒนาระบบ ERP ภายในองค์กร",
        "ดูแลงานด้าน IT ภายในองค์กร",
      ],
    },
  ],
};
