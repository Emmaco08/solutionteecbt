"use client";
import { MoonStars, Sun } from "@phosphor-icons/react";
import { useSyncExternalStore } from "react";

function subscribe(update: () => void) {
  window.addEventListener("st-theme", update);
  return () => window.removeEventListener("st-theme", update);
}

export function ThemeToggle() {
  const dark = useSyncExternalStore(
    subscribe,
    () => document.documentElement.classList.contains("dark"),
    () => false,
  );
  function toggle(e: React.MouseEvent<HTMLButtonElement>) {
    const root = document.documentElement;
    const next = root.classList.contains("dark") ? "light" : "dark";
    function apply() {
      root.classList.toggle("dark", next === "dark");
      root.classList.toggle("light", next === "light");
      try {
        localStorage.setItem("st-theme", next);
      } catch {
        /* private storage */
      }
      window.dispatchEvent(new Event("st-theme"));
    }
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
    const { x, y, width, height } = e.currentTarget.getBoundingClientRect();
    root.style.setProperty("--hub-origin", `${x + width / 2}px ${y + height / 2}px`);
    root.classList.add("hub-theme-change");
    const transition = document.startViewTransition(apply);
    void transition.finished.finally(() => {
      root.classList.remove("hub-theme-change");
      root.style.removeProperty("--hub-origin");
    });
  }
  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  return (
    <button type="button" className="hub-theme" aria-label={label} title={label} onClick={toggle}>
      <Sun size={22} weight="fill" />
      <MoonStars size={21} weight="duotone" />
    </button>
  );
}
