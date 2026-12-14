"use client";
import { useRef } from "react";
import { PartnerDialog } from "./partner-dialog";
import { DownloadSimple } from "@phosphor-icons/react";
import { toast } from "sonner";

export function PartnerFlyerModal({
  open,
  onClose,
  partnerName,
  orgName,
  referralCode,
  discountPct,
}: {
  open: boolean;
  onClose: () => void;
  partnerName: string;
  orgName: string | null;
  referralCode: string;
  discountPct: number | null;
}) {
  const preview = useRef<HTMLCanvasElement>(null);

  function draw(canvas: HTMLCanvasElement | null) {
    if (!canvas) return;
    canvas.width = 1080;
    canvas.height = 1350;
    const font = getComputedStyle(canvas).fontFamily;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Deep navy background
    ctx.fillStyle = "#06132B";
    ctx.fillRect(0, 0, 1080, 1350);

    // Subtle radial highlight
    const g1 = ctx.createRadialGradient(220, 180, 20, 220, 180, 560);
    g1.addColorStop(0, "rgba(37, 99, 179, 0.35)");
    g1.addColorStop(1, "rgba(6, 19, 43, 0)");
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, 1080, 1350);

    const g2 = ctx.createRadialGradient(900, 1120, 20, 900, 1120, 500);
    g2.addColorStop(0, "rgba(242, 178, 51, 0.22)");
    g2.addColorStop(1, "rgba(6, 19, 43, 0)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, 1080, 1350);

    // Outer frame
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(56, 56, 968, 1238, 42);
    ctx.stroke();

    // Brand heading
    ctx.fillStyle = "#F2B233";
    ctx.font = "700 32px " + font;
    ctx.textAlign = "center";
    ctx.fillText("SOLUTIONTEE CBT", 540, 155);

    ctx.fillStyle = "#C9D5EA";
    ctx.font = "500 24px " + font;
    ctx.fillText("JAMB UTME · WAEC WASSCE · NECO SSCE", 540, 202);

    // Main title
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 64px " + font;
    ctx.fillText("Practise Like It's", 540, 325);
    ctx.fillStyle = "#F2B233";
    ctx.fillText("The Real Exam", 540, 405);

    // Subtitle
    ctx.fillStyle = "#DCE4F2";
    ctx.font = "500 28px " + font;
    ctx.fillText("33,000+ past questions · AI Tutor · Video Lessons · Offline CBT", 540, 480, 920);

    // Recommended by badge
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.roundRect(140, 540, 800, 74, 20);
    ctx.fill();
    ctx.fillStyle = "#98B6DB";
    ctx.font = "600 24px " + font;
    ctx.fillText(`Recommended by ${(orgName || partnerName).slice(0, 40)}`, 540, 586, 750);

    // Gold referral code box
    ctx.fillStyle = "#F2B233";
    ctx.beginPath();
    ctx.roundRect(140, 670, 800, 250, 32);
    ctx.fill();

    ctx.fillStyle = "#0B1F44";
    ctx.font = "700 26px " + font;
    ctx.fillText("USE THIS REFERRAL CODE WHEN SIGNING UP", 540, 742);

    ctx.font = "700 84px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(referralCode, 540, 845, 750);

    if (discountPct && discountPct > 0) {
      ctx.fillStyle = "#13284F";
      ctx.font = "700 24px " + font;
      ctx.fillText(`Includes ${discountPct}% OFF SolutionTee Premium`, 540, 895);
    }

    // Download instructions
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 30px " + font;
    ctx.fillText("Download Free on Android & Windows:", 540, 1020);
    ctx.fillStyle = "#7AA0D1";
    ctx.font = "700 40px " + font;
    ctx.fillText("cbt.solutiontee.com", 540, 1082);

    ctx.fillStyle = "#98B6DB";
    ctx.font = "500 24px " + font;
    ctx.fillText("1. Download app   2. Tap Create Account   3. Enter code above", 540, 1148);

    // Disclaimer
    ctx.fillStyle = "#6F84A9";
    ctx.font = "500 18px " + font;
    ctx.fillText(
      "Independent exam-practice platform — not affiliated with or endorsed by JAMB, WAEC or NECO.",
      540,
      1245,
    );
  }

  function downloadFlyerPng() {
    const canvas = preview.current;
    if (!canvas) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `solutiontee-partner-${referralCode.toLowerCase()}.png`;
    a.click();
    toast.success("Flyer downloaded! Share it on WhatsApp Status or print for your noticeboard.");
  }

  return (
    <PartnerDialog
      open={open}
      onClose={onClose}
      title="Your referral flyer"
      description="Print this flyer or share it on WhatsApp."
    >
      <canvas
        ref={(node) => {
          preview.current = node;
          draw(node);
        }}
        aria-label={`Flyer for ${orgName || partnerName} with referral code ${referralCode}`}
        className="mx-auto max-h-[55dvh] max-w-full rounded-2xl"
      />
      <button type="button" onClick={downloadFlyerPng} className="hub-btn mt-5 w-full">
        <DownloadSimple size={19} weight="bold" /> Download flyer (PNG)
      </button>
    </PartnerDialog>
  );
}
