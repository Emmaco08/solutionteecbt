"use client";
import { DownloadSimple, X } from "@phosphor-icons/react";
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
  if (!open) return null;

  function downloadFlyerPng() {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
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
    ctx.font = "700 32px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SOLUTIONTEE CBT", 540, 155);

    ctx.fillStyle = "#C9D5EA";
    ctx.font = "500 24px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("JAMB UTME · WAEC WASSCE · NECO SSCE", 540, 202);

    // Main title
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 64px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("Practise Like It's", 540, 325);
    ctx.fillStyle = "#F2B233";
    ctx.fillText("The Real Exam", 540, 405);

    // Subtitle
    ctx.fillStyle = "#DCE4F2";
    ctx.font = "500 28px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("33,000+ past questions · AI Tutor · Video Lessons · Offline CBT", 540, 480);

    // Recommended by badge
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.roundRect(140, 540, 800, 74, 20);
    ctx.fill();
    ctx.fillStyle = "#98B6DB";
    ctx.font = "600 24px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(`Recommended by ${(orgName || partnerName).slice(0, 40)}`, 540, 586);

    // Gold referral code box
    ctx.fillStyle = "#F2B233";
    ctx.beginPath();
    ctx.roundRect(140, 670, 800, 250, 32);
    ctx.fill();

    ctx.fillStyle = "#0B1F44";
    ctx.font = "700 26px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("USE THIS REFERRAL CODE WHEN SIGNING UP", 540, 742);

    ctx.font = "700 84px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(referralCode, 540, 845);

    if (discountPct && discountPct > 0) {
      ctx.fillStyle = "#13284F";
      ctx.font = "700 24px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(`Includes ${discountPct}% OFF SolutionTee Premium`, 540, 895);
    }

    // Download instructions
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 30px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("Download Free on Android & Windows:", 540, 1020);
    ctx.fillStyle = "#7AA0D1";
    ctx.font = "700 40px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("cbt.solutiontee.com", 540, 1082);

    ctx.fillStyle = "#98B6DB";
    ctx.font = "500 24px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("1. Download app   2. Tap Create Account   3. Enter code above", 540, 1148);

    // Disclaimer
    ctx.fillStyle = "#6F84A9";
    ctx.font = "500 18px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("Independent exam-practice platform — not affiliated with or endorsed by JAMB, WAEC or NECO.", 540, 1245);

    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `solutiontee-partner-${referralCode.toLowerCase()}.png`;
    a.click();
    toast.success("Flyer downloaded! Share it on WhatsApp Status or print for your noticeboard.");
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06132B]/70 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-3xl border border-[#DCE2EB] bg-white p-6 text-[#06132B] shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-[#0B1F44]">Printable & WhatsApp Flyer</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close flyer preview"
            className="grid size-9 place-items-center rounded-xl text-[#4F5B70] hover:bg-[#F4F6FA]"
          >
            <X size={20} />
          </button>
        </div>

        {/* Live visual preview */}
        <div className="mt-4 rounded-2xl bg-[#06132B] p-6 text-center text-white">
          <p className="text-xs font-bold tracking-wider text-[#F2B233]">SOLUTIONTEE CBT</p>
          <p className="mt-0.5 text-[11px] text-[#C9D5EA]">JAMB UTME · WAEC WASSCE · NECO SSCE</p>
          <p className="mt-4 text-xl font-bold leading-tight">
            Practise Like It&apos;s <span className="text-[#F2B233]">The Real Exam</span>
          </p>
          <p className="mt-2 text-xs text-[#98B6DB]">Recommended by {orgName || partnerName}</p>
          <div className="mt-4 rounded-2xl bg-[#F2B233] px-4 py-4 text-[#0B1F44]">
            <p className="text-[10px] font-bold tracking-wide">USE THIS REFERRAL CODE WHEN SIGNING UP</p>
            <p className="mt-1 font-mono text-2xl font-bold tracking-wider">{referralCode}</p>
            {discountPct && discountPct > 0 ? (
              <p className="mt-1 text-xs font-bold text-[#13284F]">Includes {discountPct}% OFF SolutionTee Premium</p>
            ) : null}
          </div>
          <p className="mt-4 text-xs text-[#C9D5EA]">
            Download free at <strong className="text-white">cbt.solutiontee.com</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={downloadFlyerPng}
          className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#0B1F44] px-5 text-sm font-bold text-white hover:bg-[#13284F]"
        >
          <DownloadSimple size={18} weight="bold" />
          Download Flyer Image (PNG)
        </button>
      </div>
    </div>
  );
}
