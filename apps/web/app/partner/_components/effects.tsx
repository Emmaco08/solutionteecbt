"use client";
import { useEffect, useRef } from "react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { naira } from "@/lib/money";

export function Reveal({
  children,
  index = 0,
  className = "",
}: {
  children: React.ReactNode;
  index?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { once: true, margin: "0px 0px -5% 0px" });
  return (
    <div
      ref={ref}
      data-seen={visible}
      className={`hub-reveal ${className}`}
      style={{ animationDelay: `${index * 95}ms` }}
    >
      {children}
    </div>
  );
}

export function Count({ value, money = false }: { value: number; money?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true });
  const still = useReducedMotion();
  const current = useMotionValue(value);
  const initial = useRef(true);
  const format = (n: number) => (money ? naira(n) : Math.round(n).toLocaleString("en-NG"));
  const display = useTransform(current, format);
  useEffect(() => {
    if (!seen || still) {
      current.set(value);
      return;
    }
    const first = initial.current;
    if (first) current.set(0);
    initial.current = false;
    const animation = animate(current, value, { duration: first ? 1.1 : 0.38, ease: [0.22, 0.8, 0.28, 1] });
    return () => animation.stop();
  }, [current, value, seen, still]);
  return (
    <span ref={ref}>
      <span className="sr-only">{format(value)}</span>
      <motion.span aria-hidden>{display}</motion.span>
    </span>
  );
}

export function HeroMotion({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const depth = useTransform(scrollYProgress, [0, 1], ["0%", "22%"]);
  const x = useSpring(0, { stiffness: 80, damping: 18 });
  const y = useSpring(0, { stiffness: 80, damping: 18 });
  return (
    <motion.section
      ref={ref}
      className="hub-sky hub-hero-stage overflow-hidden"
      style={still ? {} : ({ "--hub-depth": depth, "--hub-x": x, "--hub-y": y } as React.CSSProperties)}
      onPointerMove={(e) => {
        if (still || e.pointerType !== "mouse") return;
        const box = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - box.left) / box.width - 0.5);
        y.set((e.clientY - box.top) / box.height - 0.5);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.section>
  );
}
