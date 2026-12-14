import "./hub.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "SolutionTee Partnering Hub", template: "%s · SolutionTee Partnering Hub" },
  description:
    "Partner with SolutionTee CBT to help JAMB, WAEC and NECO students practise smarter — and earn cash for every qualified student you bring.",
  openGraph: {
    title: "SolutionTee Partnering Hub",
    description:
      "Turn your school, tutorial class, JAMB centre or community into recurring income while giving students Nigeria's cleanest CBT practice app.",
    siteName: "SolutionTee Partnering Hub",
  },
};

export default function PartnerLayout({ children }: { children: React.ReactNode }) {
  return <div className="hub min-h-dvh bg-card selection:bg-[#F2B233]/30 selection:text-[#0B1F44]">{children}</div>;
}
