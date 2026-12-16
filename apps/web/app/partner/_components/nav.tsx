"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { motion, useScroll } from "motion/react";
import {
  ArrowRight,
  Calculator,
  CaretRight,
  GraduationCap,
  List,
  Path,
  Question,
  UsersThree,
  X,
} from "@phosphor-icons/react";
import { PARTNER_CMS_DEFAULTS, type PartnerCms } from "@/lib/partner-cms";
import { partnerPath } from "@/lib/partner-shared";
import { Brand } from "./brand";
import { ThemeToggle } from "./theme";

export function PartnerNav({
  isSubdomain,
  enabled,
  cms = PARTNER_CMS_DEFAULTS,
}: {
  isSubdomain: boolean;
  enabled: boolean;
  cms?: PartnerCms;
}) {
  const [open, setOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.dataset.scrollBehavior;
    root.dataset.scrollBehavior = "smooth";
    const wide = matchMedia("(min-width: 1200px)");
    const resize = () => {
      if (wide.matches) setOpen(false);
    };
    wide.addEventListener("change", resize);
    return () => {
      wide.removeEventListener("change", resize);
      if (previous === undefined) delete root.dataset.scrollBehavior;
      else root.dataset.scrollBehavior = previous;
    };
  }, []);

  const show = cms.sections;
  const payoutsHref = show.payouts ? "#payouts" : show.calculator ? "#calculator" : null;
  const rawLinks: Array<readonly [string, string, typeof Path] | null> = [
    show.how ? ["#how-it-works", cms.nav.howLabel, Path] : null,
    payoutsHref ? [payoutsHref, cms.nav.payoutsLabel, Calculator] : null,
    show.whoCanJoin ? ["#who-can-join", cms.nav.whoLabel, UsersThree] : null,
    show.studentBenefits ? ["#practice", cms.nav.benefitsLabel, GraduationCap] : null,
    show.faq ? ["#faq", cms.nav.faqLabel, Question] : null,
  ];
  const links = rawLinks.filter((x): x is readonly [string, string, typeof Path] => x !== null);

  const login = partnerPath("/login", isSubdomain);
  const cta = enabled && (
    <Link href={partnerPath("/signup", isSubdomain)} className="hub-btn" onClick={() => setOpen(false)}>
      {cms.nav.signupLabel} <ArrowRight weight="bold" size={17} />
    </Link>
  );
  return (
    <header className="hub-head sticky top-0 z-40 border-b border-border bg-card">
      <nav className="hub-wrap flex items-center justify-between" aria-label="Partner Hub">
        <Brand isSubdomain={isSubdomain} />
        <div className="hidden items-center gap-[clamp(16px,1.7vw,32px)] min-[1200px]:flex">
          {links.map(([href, label]) => (
            <a className="hub-navlink" key={href} href={href}>
              {label}
            </a>
          ))}
        </div>
        <div className="flex items-center gap-1 min-[1200px]:gap-5">
          <ThemeToggle />
          <Link href={login} className="hidden px-1 py-3 font-bold hover:underline sm:block">
            {cms.nav.loginLabel}
          </Link>
          <div className="hidden min-[1200px]:block">{cta}</div>
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger aria-label="Open menu" className="grid size-11 place-items-center min-[1200px]:hidden">
              <List size={25} weight="bold" />
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Backdrop className="fixed inset-0 z-50 bg-navy-deep/60 transition-opacity duration-300 data-starting-style:opacity-0 data-ending-style:opacity-0" />
              <Dialog.Popup className="hub hub-drawer">
                <Dialog.Title className="sr-only">Partner Hub menu</Dialog.Title>
                <div className="flex items-center justify-between border-b pb-5">
                  <Brand isSubdomain={isSubdomain} />
                  <Dialog.Close
                    aria-label="Close menu"
                    className="grid size-11 place-items-center rounded-full bg-muted"
                  >
                    <X size={20} weight="bold" />
                  </Dialog.Close>
                </div>
                <nav className="my-5" aria-label="Sections">
                  {links.map(([href, label, Icon], i) => (
                    <a
                      className="hub-enter flex items-center gap-4 rounded-2xl p-3 font-bold hover:bg-muted"
                      key={href}
                      style={{ animationDelay: `${60 + i * 55}ms` }}
                      href={href}
                      onClick={() => setOpen(false)}
                    >
                      <span className="grid size-11 place-items-center rounded-xl bg-info-soft text-on-info-soft">
                        <Icon weight="duotone" size={23} />
                      </span>
                      {label}
                      <CaretRight className="ml-auto text-subtle" />
                    </a>
                  ))}
                </nav>
                <div className="mt-auto grid gap-3 border-t pt-6">
                  {cta}
                  <Link className="hub-btn hub-outline" onClick={() => setOpen(false)} href={login}>
                    {cms.nav.loginLabel}
                  </Link>
                </div>
              </Dialog.Popup>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </nav>
      <motion.div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-[3px] origin-left bg-[var(--hub-blue)] motion-reduce:hidden"
        style={{ scaleX: scrollYProgress }}
      />
    </header>
  );
}
