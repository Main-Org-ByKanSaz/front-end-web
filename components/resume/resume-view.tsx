import { Fragment, type ReactNode } from "react";

import type { Resume } from "@/data/resume";

// Colours taken from the PDF résumé.
const SIDE = "bg-[#1d2b3e]";
const SIDE_TEXT = "text-[#dbe3ee]";
const ACCENT = "text-[#1f5fa8]";
const INK = "text-[#1d2430]";
const MUTED = "text-[#5b6575]";

/** A résumé page that fills the window on screen and prints as one A4 page. */
export function ResumeView({ data }: { data: Resume }) {
  const { photo } = data;
  // Newest first, as in the PDF.
  const experience = [...data.experience].reverse();
  const education = [...data.education].reverse();

  return (
    // Centred on wide screens; the navy and white halves of the background
    // carry the two columns out to the edges of the window.
    <article
      className={`relative min-h-dvh w-full bg-white ${INK} sm:bg-[linear-gradient(to_right,#1d2b3e_50%,#ffffff_50%)] print:h-[330mm] print:min-h-0 print:w-[233.33mm] print:overflow-hidden print:[zoom:0.9] print:bg-none`}
    >
      <div className="mx-auto w-full max-w-6xl sm:flex sm:min-h-dvh print:flex print:h-full print:min-h-0 print:max-w-none">
        {/* Left column: photo, about, contact, skills */}
        <aside
          className={`${SIDE} ${SIDE_TEXT} px-7 pt-10 pb-8 sm:w-[240px] sm:shrink-0 sm:px-5 md:w-[300px] md:px-7 lg:w-[320px] print:w-[70mm] print:shrink-0 print:px-[7mm] print:pt-[12mm]`}
        >
          <div className="mx-auto mb-8 size-44 sm:size-36 md:size-44 print:size-44 overflow-hidden rounded-full border-[3px] border-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.src}
              alt={`${data.firstName} ${data.lastName}`}
              className="size-full object-cover"
              style={{
                transform: `scale(${photo.zoom ?? 1})`,
                transformOrigin: photo.focus ?? "50% 50%",
                objectPosition: photo.focus ?? "50% 50%",
              }}
            />
          </div>

          <SideSection title="เกี่ยวกับฉัน">
            <div className="space-y-1 text-sm leading-relaxed">
              {data.about.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </SideSection>

          <SideSection title="ติดต่อ">
            <dl className="space-y-1.5 text-sm">
              <ContactRow label="โทร">
                <a href={`tel:${data.contact.phone.replace(/-/g, "")}`}>{data.contact.phone}</a>
              </ContactRow>
              <ContactRow label="อีเมล">
                <a href={`mailto:${data.contact.email}`} className="break-all">
                  {data.contact.email}
                </a>
              </ContactRow>
              <ContactRow label="GitHub">
                <a
                  href={`https://${data.contact.github.replace(/^https?:\/\//, "")}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {/* A long link breaks after a slash, not in the middle of a word. */}
                  {data.contact.github.split("/").map((part, index) => (
                    <Fragment key={index}>
                      {index > 0 && (
                        <>
                          /<wbr />
                        </>
                      )}
                      <span className="whitespace-nowrap">{part}</span>
                    </Fragment>
                  ))}
                </a>
              </ContactRow>
              {data.contact.line && <ContactRow label="Line ID">{data.contact.line}</ContactRow>}
              <ContactRow label="พื้นที่ทำงานที่สนใจ">{data.contact.location}</ContactRow>
            </dl>
          </SideSection>

          <SideSection title="ทักษะ (Skills)">
            <ul className="flex flex-wrap gap-1.5 text-[13px]">
              {data.skills.map((skill) => (
                <li key={skill} className="rounded bg-[#2c3e57] px-2 py-0.5">
                  {skill}
                </li>
              ))}
            </ul>
          </SideSection>
        </aside>

        {/* Right column: name, experience, education */}
        <main className="min-w-0 flex-1 bg-white px-6 pt-10 pb-10 sm:px-7 md:px-10 lg:px-14 print:px-[10mm] print:pt-[12mm]">
          <div className="max-w-4xl">
            <header className="mb-8">
              <h1 className="text-4xl leading-tight font-bold sm:text-5xl print:text-[32pt]">
                {data.firstName} {data.lastName}
              </h1>
              <p className={`mt-1 text-lg font-semibold sm:text-xl ${ACCENT}`}>{data.title}</p>
            </header>

            <MainSection title="ประสบการณ์การทำงาน">
              {experience.map((item) => (
                <TimelineItem
                  key={`${item.period}-${item.company}`}
                  title={item.role}
                  period={item.period}
                  subtitle={item.company}
                >
                  {item.details.length > 0 && (
                    <ul className="mt-1 list-disc space-y-0.5 pl-5 marker:text-[#1f5fa8]">
                      {item.details.map((detail) => (
                        <li key={detail}>{detail}</li>
                      ))}
                    </ul>
                  )}
                </TimelineItem>
              ))}
            </MainSection>

            <MainSection title="การศึกษา">
              {education.map((item) => (
                <TimelineItem
                  key={`${item.period}-${item.school}`}
                  title={item.school}
                  period={item.period}
                  subtitle={item.program}
                />
              ))}
            </MainSection>
          </div>
        </main>
      </div>
    </article>
  );
}

function SideSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-7">
      <h2 className="mb-2.5 border-b border-[#3c4d66] pb-1 text-base font-bold tracking-wide text-white">
        {title}
      </h2>
      {children}
    </section>
  );
}

function ContactRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold text-white/70">{label}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  );
}

function MainSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className={`mb-3 border-b-2 border-[#d6dde6] pb-1 text-xl font-bold ${ACCENT}`}>
        {title}
      </h2>
      <ol>{children}</ol>
    </section>
  );
}

/** One entry with a blue dot and a thin line joining it to the next entry. */
function TimelineItem({
  title,
  period,
  subtitle,
  children,
}: {
  title: string;
  period: string;
  subtitle: string;
  children?: ReactNode;
}) {
  return (
    <li className="relative pb-4 pl-5 text-[15px] leading-relaxed last:pb-0 [&:last-child>.line]:hidden">
      <span className="absolute top-2 left-0 size-2 rounded-full bg-[#1f5fa8]" />
      <span className="line absolute top-5 bottom-0 left-[3.5px] w-px bg-[#d6dde6]" />
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h3 className="text-base font-bold">{title}</h3>
        <span className={`text-sm font-semibold whitespace-nowrap ${MUTED}`}>{period}</span>
      </div>
      <p className={`text-sm ${MUTED}`}>{subtitle}</p>
      {children}
    </li>
  );
}
