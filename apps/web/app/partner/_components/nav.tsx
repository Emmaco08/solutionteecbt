"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, List, X } from "@phosphor-icons/react";
import { partnerPath } from "@/lib/partner-shared";
import { Brand } from "./brand";

const links = [
  ["#how-it-works", "How it works"],
  ["#calculator", "Earnings"],
  ["#who-can-join", "Who can join"],
  ["#faq", "FAQ"],
];

export function PartnerNav({ isSubdomain, enabled }: { isSubdomain: boolean; enabled: boolean }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  // Let Next disable in-page smooth scrolling while it restores scroll on navigation.
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.dataset.scrollBehavior;
    root.dataset.scrollBehavior = "smooth";
    return () => {
      if (previous === undefined) delete root.dataset.scrollBehavior;
      else root.dataset.scrollBehavior = previous;
    };
  }, []);
  return (
    <header
      className="sticky top-0 z-40 border-b border-border bg-card"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <nav className="hub-wrap flex h-[70px] items-center justify-between lg:h-20" aria-label="Partner Hub">
        <Brand isSubdomain={isSubdomain} />
        <button
          ref={toggle}
          className="grid size-12 place-items-center lg:hidden"
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={24} /> : <List size={26} />}
        </button>
        <div data-open={open} className="hub-nav">
          <div className="flex flex-col lg:flex-row lg:items-center lg:gap-8">
            {links.map(([href, label]) => (
              <a className="hub-navlink" key={href} href={href} onClick={() => setOpen(false)}>
                {label}
              </a>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-5 max-lg:mt-3 lg:gap-7">
            <Link className="py-3 font-bold hover:underline" href={partnerPath("/login", isSubdomain)}>
              Log in
            </Link>
            {enabled && (
              <Link className="hub-btn" href={partnerPath("/signup", isSubdomain)}>
                Become a partner <ArrowRight weight="bold" size={17} />
              </Link>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}
