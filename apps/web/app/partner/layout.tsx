import "./hub.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "SolutionTee Partner Hub", template: "%s · SolutionTee Partner Hub" },
  description:
    "Partner with SolutionTee CBT to help JAMB, WAEC and NECO students practise smarter — and earn cash for every qualified student you bring.",
  openGraph: {
    title: "SolutionTee Partner Hub",
    description:
      "Give students a way to practise for JAMB, WAEC and NECO. Get a personal referral code and earn rewards when they qualify.",
    siteName: "SolutionTee Partner Hub",
  },
};

export default function PartnerLayout({ children }: { children: React.ReactNode }) {
  return <div className="hub min-h-dvh bg-card selection:bg-[#F2B233]/30 selection:text-[#0B1F44]">{children}</div>;
}
