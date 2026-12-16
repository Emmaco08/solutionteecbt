"use client";
import Image from "next/image";
import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  CheckCircle,
  Clock,
  Lightbulb,
  PlayCircle,
  Printer,
  WhatsappLogo,
  X,
} from "@phosphor-icons/react";
import { fillPartnerText } from "@/lib/partner-cms";
import type { PartnerPublicConfig } from "@/lib/partner-shared";
import { Reveal } from "./effects";

const BENEFIT_ICONS = [Clock, Lightbulb, PlayCircle, CheckCircle, CheckCircle, CheckCircle] as const;

export function StudentBenefits({ cfg }: { cfg: PartnerPublicConfig }) {
  const [answer, setAnswer] = useState<number | null>(null);
  const b = cfg.cms.studentBenefits;
  return (
    <section id="practice" className="hub-practice st-sec">
      <div className="hub-wrap hub-split">
        <Reveal>
          {b.kicker && <p className="hub-kicker">{fillPartnerText(b.kicker, cfg)}</p>}
          <h2 className="hub-heading">
            {fillPartnerText(b.heading, cfg)}{" "}
            {b.headingAccent && <em>{fillPartnerText(b.headingAccent, cfg)}</em>}
          </h2>
          <p className="hub-lead">{fillPartnerText(b.lead, cfg)}</p>
          <ul className="my-7 grid gap-4">
            {b.bullets.map((label, idx) => {
              const Icon = BENEFIT_ICONS[idx % BENEFIT_ICONS.length]!;
              return (
                <li key={`${idx}-${label}`} className="flex items-center gap-3 font-bold text-[15px]">
                  <Icon size={24} weight="duotone" className="shrink-0 text-[var(--hub-blue)]" />
                  {fillPartnerText(label, cfg)}
                </li>
              );
            })}
          </ul>
          <a
            href="https://cbt.solutiontee.com"
            className="inline-flex items-center gap-2 font-bold text-[var(--hub-blue)] hover:underline"
          >
            {fillPartnerText(b.linkLabel, cfg)} <ArrowUpRight weight="bold" />
          </a>
        </Reveal>
        <Reveal index={1} className="hub-quiz hub-panel">
          <div className="flex items-center gap-3 text-sm font-bold">
            <Image width={32} height={32} src="/brand/favicon.svg" alt="" />
            {fillPartnerText(b.quizTitle, cfg)}
          </div>
          <p className="my-5 text-lg leading-relaxed font-bold">{fillPartnerText(b.quizQuestion, cfg)}</p>
          <div className="grid gap-2">
            {b.quizOptions.map((option, i) => (
              <button
                key={i}
                onClick={() => setAnswer(i)}
                aria-pressed={answer === i}
                data-correct={i === b.quizCorrectIndex}
              >
                <b>{String.fromCharCode(65 + i)}</b>
                {option}
                {answer === i &&
                  (i === b.quizCorrectIndex ? <Check size={18} weight="bold" /> : <X size={18} weight="bold" />)}
              </button>
            ))}
          </div>
          <div aria-live="polite" className="mt-4 text-sm text-muted-foreground">
            {answer === null ? (
              fillPartnerText(b.quizPrompt, cfg)
            ) : (
              <p key={answer} className="hub-enter">
                {answer === b.quizCorrectIndex
                  ? fillPartnerText(b.quizCorrectFeedback, cfg)
                  : fillPartnerText(b.quizWrongFeedback, cfg)}
              </p>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function SharingTools({ cfg }: { cfg: PartnerPublicConfig }) {
  const s = cfg.cms.sharingTools;
  return (
    <section className="hub-wrap st-sec hub-split">
      <Reveal className="hub-posters">
        <div className="hub-ad">
          <div className="flex items-center gap-2">
            <Image src="/brand/favicon.svg" alt="" width={28} height={28} />
            SolutionTee CBT
          </div>
          <strong>
            {fillPartnerText(s.posterLine1, cfg)}
            <br />
            <span>{fillPartnerText(s.posterLine2, cfg)}</span>
          </strong>
          <Image alt="" src="/cbt-student.webp" width={570} height={570} unoptimized />
        </div>
        <span>
          <WhatsappLogo weight="fill" size={26} /> {fillPartnerText(s.chip1, cfg)}
        </span>
        <span>
          <Printer weight="duotone" size={23} /> {fillPartnerText(s.chip2, cfg)}
        </span>
      </Reveal>
      <Reveal index={1}>
        {s.kicker && <p className="hub-kicker">{fillPartnerText(s.kicker, cfg)}</p>}
        <h2 className="hub-heading">
          {fillPartnerText(s.heading, cfg)}{" "}
          {s.headingAccent && <em>{fillPartnerText(s.headingAccent, cfg)}</em>}
        </h2>
        <p className="hub-lead">{fillPartnerText(s.lead, cfg)}</p>
        <ul className="mt-6 grid gap-4 font-bold text-[15px]">
          {s.bullets.map((item, idx) => (
            <li key={`${idx}-${item}`} className="flex items-center gap-3">
              <CheckCircle size={21} className="shrink-0 text-success" weight="fill" />
              {fillPartnerText(item, cfg)}
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
