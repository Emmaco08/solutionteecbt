"use client";
import { MotionConfig } from "motion/react";

export default function PartnerTemplate({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="hub-route">{children}</div>
    </MotionConfig>
  );
}
