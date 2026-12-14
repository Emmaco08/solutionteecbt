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
import { Reveal } from "./effects";

const options = ["₦2,000", "₦2,125", "₦2,250", "₦2,350"];
export function StudentBenefits() {
  const [answer, setAnswer] = useState<number | null>(null);
  return (
    <section id="practice" className="hub-practice st-sec">
      <div className="hub-wrap hub-split">
        <Reveal>
          <p className="hub-kicker">For your students</p>
          <h2 className="hub-heading">
            A wrong answer can be a <em>lesson that sticks.</em>
          </h2>
          <p className="hub-lead">
            Share more than a download link. Give your students a way to find the gaps in their knowledge before exam
            day.
          </p>
          <ul className="my-7 grid gap-4">
            {(
              [
                [Clock, "Build speed with timed mock exams"],
                [Lightbulb, "Learn why an answer is right with an AI tutor"],
                [PlayCircle, "Revise tricky topics with notes and videos"],
              ] as const
            ).map(([Icon, label]) => (
              <li key={String(label)} className="flex items-center gap-3 font-bold text-[15px]">
                <Icon size={24} weight="duotone" className="shrink-0 text-[var(--hub-blue)]" />
                {String(label)}
              </li>
            ))}
          </ul>
          <a
            href="https://cbt.solutiontee.com"
            className="inline-flex items-center gap-2 font-bold text-[var(--hub-blue)] hover:underline"
          >
            Explore SolutionTee CBT <ArrowUpRight weight="bold" />
          </a>
        </Reveal>
        <Reveal index={1} className="hub-quiz hub-panel">
          <div className="flex items-center gap-3 text-sm font-bold">
            <Image width={32} height={32} src="/brand/favicon.svg" alt="" />
            Try a sample question
          </div>
          <p className="my-5 text-lg leading-relaxed font-bold">
            A book costs ₦2,500. A student gets a 15% discount. How much do they pay?
          </p>
          <div className="grid gap-2">
            {options.map((option, i) => (
              <button key={i} onClick={() => setAnswer(i)} aria-pressed={answer === i} data-correct={i === 1}>
                <b>{String.fromCharCode(65 + i)}</b>
                {option}
                {answer === i && (i === 1 ? <Check size={18} weight="bold" /> : <X size={18} weight="bold" />)}
              </button>
            ))}
          </div>
          <div aria-live="polite" className="mt-4 text-sm text-muted-foreground">
            {answer === null ? (
              "Select an answer to get feedback."
            ) : (
              <p key={answer} className="hub-enter">
                {answer === 1
                  ? "Correct! 15% of ₦2,500 is ₦375. Subtract ₦375 to get ₦2,125."
                  : "Try again. Find 10% and 5% of the price, add them together, then subtract that discount."}
              </p>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function SharingTools() {
  return (
    <section className="hub-wrap st-sec hub-split">
      <Reveal className="hub-posters">
        <div className="hub-ad">
          <div className="flex items-center gap-2">
            <Image src="/brand/favicon.svg" alt="" width={28} height={28} />
            SolutionTee CBT
          </div>
          <strong>
            Past questions.
            <br />
            <span>Real exam prep.</span>
          </strong>
          <Image alt="" src="/cbt-student.webp" width={570} height={570} unoptimized />
        </div>
        <span>
          <WhatsappLogo weight="fill" size={26} /> Share on WhatsApp
        </span>
        <span>
          <Printer weight="duotone" size={23} /> Print a flyer
        </span>
      </Reveal>
      <Reveal index={1}>
        <p className="hub-kicker">Your partner toolkit</p>
        <h2 className="hub-heading">
          Your next post is <em>already designed.</em>
        </h2>
        <p className="hub-lead">
          Pick a flyer, add it to your Status or print it for your noticeboard. Your referral code goes on the artwork
          automatically.
        </p>
        <ul className="mt-6 grid gap-4 font-bold text-[15px]">
          {[
            "Portrait flyers for print and social feeds",
            "Full-screen stories for WhatsApp Status",
            "A ready-to-send invite with the app link",
          ].map((item) => (
            <li key={item} className="flex items-center gap-3">
              <CheckCircle size={21} className="shrink-0 text-success" weight="fill" />
              {item}
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
