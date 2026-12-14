"use client";
import Link from "next/link";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { useState } from "react";
import { ArrowRight, List, X } from "@phosphor-icons/react";
import { partnerPath } from "@/lib/partner-shared";

const NAV_LINKS: [string, string][] = [
  ["#how-it-works", "How it works"],
  ["#calculator", "Earnings"],
  ["#who-can-join", "Who can join"],
  ["#faq", "FAQ"],
];

export function PartnerNav({ isSubdomain }: { isSubdomain: boolean }) {
  const { scrollY } = useScroll();
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setSolid(y > 24));

  const loginHref = partnerPath("/login", isSubdomain);
  const signupHref = partnerPath("/signup", isSubdomain);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        solid || open
          ? "bg-[#06132B]/95 shadow-[0_1px_0_rgba(255,255,255,.08)] lg:bg-[#06132B]/88 lg:backdrop-blur-md"
          : "bg-transparent"
      }`}
    >
      <nav className="st-wrap flex h-16 items-center justify-between gap-4" aria-label="Partnering Hub">
        <Link href={partnerPath("/", isSubdomain)} className="flex items-center gap-2.5 text-white">
          {/* Real brand mark from /brand */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/favicon.svg" alt="" className="size-9 rounded-xl" />
          <span className="flex items-baseline gap-1.5 whitespace-nowrap text-[16px] font-bold tracking-tight sm:text-[17px]">
            <span>SolutionTee</span>
            <span className="text-[#F2B233]">Partnering Hub</span>
          </span>
        </Link>

        <div className="hidden items-center gap-6 lg:flex">
          {NAV_LINKS.map(([href, label]) => (
            <a key={href} href={href} className="text-sm font-medium text-[#C9D5EA] transition-colors hover:text-white">
              {label}
            </a>
          ))}
          <div className="flex items-center gap-2.5 pl-2">
            <Link
              href={loginHref}
              className="inline-flex h-10 items-center rounded-xl border border-white/15 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              Log in
            </Link>
            <Link
              href={signupHref}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#F2B233] px-4 text-sm font-bold text-[#0B1F44] transition-transform hover:-translate-y-0.5"
            >
              Become a Partner
              <ArrowRight size={15} weight="bold" />
            </Link>
          </div>
        </div>

        <button
          type="button"
          className="grid size-11 place-items-center rounded-xl text-white lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={24} /> : <List size={24} />}
        </button>
      </nav>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-white/10 bg-[#06132B] lg:hidden"
          >
            <div className="flex flex-col gap-1 px-4 pb-5 pt-2">
              {NAV_LINKS.map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-3 py-3 text-base font-medium text-[#DCE4F2] hover:bg-white/5 hover:text-white"
                >
                  {label}
                </a>
              ))}
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <Link
                  href={loginHref}
                  onClick={() => setOpen(false)}
                  className="inline-flex h-12 items-center justify-center rounded-xl border border-white/20 font-semibold text-white"
                >
                  Log in
                </Link>
                <Link
                  href={signupHref}
                  onClick={() => setOpen(false)}
                  className="inline-flex h-12 items-center justify-center rounded-xl bg-[#F2B233] font-bold text-[#0B1F44]"
                >
                  Sign up free
                </Link>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
