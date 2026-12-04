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
    address: string[];
  };
  skills: string[];
  education: Education[];
  experience: Experience[];
}

export const resume: Resume = {
  firstName: "กานต์",
  lastName: "ซึมเมฆ",
  title: "Backend Developer (NestJS / Microservices)",
  photo: { src: "/resume/profile.jpg", zoom: 1, focus: "50% 40%" },
  about: [
    "Backend Developer ที่มีประสบการณ์พัฒนาระบบ Production แบบ Microservices ด้วย NestJS + TypeScript สื่อสารผ่าน RabbitMQ ใช้ MongoDB และ Redis",
    "ปัจจุบันเป็น Programmer ดูแลและพัฒนาระบบ ERP ภายในองค์กร",
    "ทำงานเป็นทีมแบบ Git Flow / Pull Request และพร้อมเรียนรู้เทคโนโลยีใหม่",
  ],
  contact: {
    phone: "080-379-4541",
    email: "kanz.kingz@gmail.com",
    github: "github.com/kanzkingz",
    address: ["101 หมู่ที่ 11 ต.ปทุม", "อ.เมืองอุบลราชธานี", "จ.อุบลราชธานี 34000"],
  },
  skills: [
    "NestJS",
    "Node.js",
    "TypeScript",
    "REST API",
    "RabbitMQ",
    "MongoDB",
    "MySQL / MariaDB",
    "Redis",
    "Docker",
    "Kubernetes",
    "AWS",
    "Jest",
    "Git / GitHub",
    "HTML / CSS / JS",
  ],
  education: [
    {
      period: "2014 - 2016",
      school: "วิทยาลัยเทคนิคอุบลราชธานี",
      program: "ปวช. สาขาการจัดการเทคโนโลยีสารสนเทศ",
    },
    {
      period: "2017 - 2018",
      school: "วิทยาลัยอาชีวศึกษาอุบลราชธานี",
      program: "ปวส. สาขาคอมพิวเตอร์ธุรกิจ",
    },
    {
      period: "2019 - 2020",
      school: "มหาวิทยาลัยอุบลราชธานี",
      program: "วท.บ. สาขาเทคโนโลยีสารสนเทศ · GPA 2.83",
    },
  ],
  experience: [
    {
      period: "2019 - 2020",
      role: "เจ้าหน้าที่สนับสนุนด้านเทคโนโลยีสารสนเทศ",
      company: "Joint Space UBU",
      details: ["ดูแลอุปกรณ์ด้าน IT ในห้องประชุม และระบบจองห้องประชุม"],
    },
    {
      period: "ม.ค. - พ.ค. 2023",
      role: "IT Support",
      company: "บริษัท ครัวนภัส ผลิตภัณฑ์อาหาร จำกัด",
      details: [
        "จัดการดูแลอุปกรณ์ด้าน IT",
        "ดูแลการใช้งานด้าน IT ของทีมเซลส์ที่ออกปฏิบัติงานภาคสนาม",
        "ดูแลเว็บจัดการข้อมูลภายในองค์กร",
      ],
    },
    {
      period: "ต.ค. 2023 - พ.ค. 2025",
      role: "Backend Developer",
      company: "บริษัท เฮล แฟคตอรี่ จำกัด",
      details: [
        "ร่วมพัฒนาระบบ Backend แบบ Microservices 15 เซอร์วิส ด้วย NestJS + TypeScript สื่อสารผ่าน RabbitMQ / TCP ใช้ MongoDB และ Redis",
        "ทำ REST API ด้วย NestJS และดูแลฐานข้อมูล MongoDB",
        "พัฒนา API โอนรายได้ Affiliate พร้อมโควตาต่อวันและวงเงินที่ปรับได้จาก System Config",
        "พัฒนา Logic ตรวจสอบสิทธิ์และเงื่อนไขของโบนัสและคูปอง",
        "เขียน Unit Test ด้วย Jest, Docker และแก้ไข Bug บน Production",
        "ดูแลผู้ใต้บังคับบัญชา 2 คน ทำงานร่วมทีมผ่าน Git Flow, Pull Request, Code Review และ Support ลูกค้า",
      ],
    },
    {
      period: "ต.ค. 2026 - ปัจจุบัน",
      role: "Programmer",
      company: "บริษัท โฟลี่ส์ จำกัด (สมุทรสาคร)",
      details: [
        "ดูแลและพัฒนาระบบ ERP ภายในองค์กร",
        "ช่วยดูแลงานด้าน IT ภายในองค์กร",
      ],
    },
  ],
};
