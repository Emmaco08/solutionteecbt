"use client";
import { useEffect, useRef, useState } from "react";
import { PartnerDialog } from "./partner-dialog";
import { DownloadSimple, Copy, ShareNetwork } from "@phosphor-icons/react";
import { toast } from "sonner";

type Details = { partnerName: string; orgName: string | null; referralCode: string; discountPct: number | null };
export function invitation(code: string, discount: number | null) {
  return `Getting ready for JAMB, WAEC or NECO? Try a timed mock on SolutionTee CBT. Practise past questions, check the answers you missed and ask the AI tutor for help.\n\nDownload free for Android or Windows 👇\nhttps://cbt.solutiontee.com/\n\nEnter my referral code ${code} when you sign up${discount ? ` to get ${discount}% off Premium` : ""}.`;
}

async function asset(src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

function draw(
  canvas: HTMLCanvasElement,
  portrait: HTMLImageElement,
  logo: HTMLImageElement,
  details: Details,
  teacher: boolean,
  status: boolean,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Canvas unavailable");
  const font = getComputedStyle(canvas).fontFamily;
  const h = canvas.height,
    navy = "#071d42",
    blue = "#165bce",
    gold = "#ffc03d",
    ink = teacher ? navy : "#fff";
  const paper = ctx.createLinearGradient(0, 0, 940, h);
  paper.addColorStop(0, teacher ? "#f9fcff" : "#051933");
  paper.addColorStop(1, teacher ? "#a8ceff" : "#124da9");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 1080, h);
  function box(x: number, y: number, w: number, height: number, r: number, color: string) {
    if (!ctx) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, height, r);
    ctx.fill();
  }
  function text(
    label: string,
    x: number,
    y: number,
    size: number,
    color: string,
    w = 964,
    align: CanvasTextAlign = "center",
    weight = 700,
  ) {
    if (!ctx) return;
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.textAlign = align;
    ctx.fillText(label, x, y, w);
  }
  const top = status ? 145 : 37;
  box(58, top, 76, 76, 18, "white");
  ctx.drawImage(logo, 61, top + 3, 70, 70);
  text("SolutionTee CBT", 149, top + 54, 43, ink, 394, "left");
  text("JAMB   •   WAEC   •   NECO", 1020, top + 50, 30, ink, 431, "right");
  const y = top + (status ? 211 : 190);
  ctx.letterSpacing = "-4px";
  text(teacher ? "Turn past questions" : "Beat the clock.", 540, y, 94, ink);
  text(teacher ? "into better answers." : "Know your gaps.", 540, y + 104, 96, teacher ? blue : gold);
  ctx.letterSpacing = "0px";
  const cut = status ? 1230 : 853;
  const side = status ? 710 : 458;
  for (let i = 2; i >= 0; i--) {
    ctx.beginPath();
    ctx.arc(540, cut - side * 0.16, side * 0.72 + i * 28, 0, Math.PI * 2);
    if (i === 0) {
      ctx.fillStyle = teacher ? "#a0cbff" : "#1a62d4";
      ctx.fill();
    } else {
      ctx.lineWidth = 3;
      ctx.strokeStyle = teacher ? "#89b9f880" : "#b0daff40";
      ctx.stroke();
    }
  }
  ctx.drawImage(portrait, 540 - side / 2, cut - side + 10, side, side);
  function tag(label: string, x: number, y: number, tilt: number) {
    if (!ctx) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.shadowColor = "#09265626";
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 9;
    box(-156, -41, 312, 82, 22, "#fff");
    ctx.shadowColor = "transparent";
    text(label, 0, 12, 33, navy, 270);
    ctx.restore();
  }
  tag(teacher ? "Study notes" : "Timed mocks", 211, cut - side * 0.58, -0.095);
  tag(teacher ? "AI tutor" : "Past questions", 871, cut - side * 0.26, 0.081);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, cut, 1080, h - cut);
  const gap = status ? 65 : 0;
  text(
    details.discountPct
      ? `Get ${details.discountPct}% off Premium with this signup code`
      : "Enter this referral code when you sign up",
    540,
    cut + 63 + gap * 0.4,
    36,
    navy,
  );
  box(172, cut + 89 + gap * 0.5, 736, 112, 23, teacher ? "#e3eeff" : "#eff5ff");
  ctx.letterSpacing = "3px";
  text(details.referralCode, 540, cut + 171 + gap * 0.5, 75, blue, 690);
  ctx.letterSpacing = "0px";
  const name = details.orgName || details.partnerName;
  text(
    "Recommended by " + (name.length > 37 ? name.slice(0, 36).trimEnd() + "…" : name),
    540,
    cut + 251 + gap * 0.8,
    31,
    navy,
    946,
    "center",
    500,
  );
  const cta = cut + 282 + gap;
  box(57, cta, 966, 101, 24, gold);
  text("Download free  →  cbt.solutiontee.com", 540, cta + 65, 42, navy, 898);
  text(
    "Independent practice app. No affiliation with or endorsement by JAMB, WAEC or NECO.",
    540,
    cta + 164,
    23,
    navy,
    970,
    "center",
    500,
  );
}

function Designer({ details, teacher, status }: { details: Details; teacher: boolean; status: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [file, setFile] = useState<File>();
  const [failed, setFailed] = useState(false);
  const caption = invitation(details.referralCode, details.discountPct);
  useEffect(() => {
    let active = true;
    const canvas = ref.current!;
    async function render() {
      try {
        const [portrait, logo] = await Promise.all([
          asset(teacher ? "/partner-educator.webp" : "/cbt-student.webp"),
          asset("/brand/favicon.svg"),
          document.fonts.ready,
        ]);
        if (!active) return;
        draw(canvas, portrait, logo, details, teacher, status);
        canvas.toBlob((blob) => {
          if (!active) return;
          if (!blob) {
            setFailed(true);
            return;
          }
          setFile(
            new File(
              [blob],
              `SolutionTee-${details.referralCode}-${teacher ? "study" : "mocks"}-${status ? "status" : "post"}.png`,
              { type: "image/png" },
            ),
          );
        }, "image/png");
      } catch {
        if (active) setFailed(true);
      }
    }
    void render();
    return () => {
      active = false;
    };
  }, [details, teacher, status]);
  function download() {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  async function share() {
    if (!file) return;
    try {
      await navigator.share({ files: [file], text: caption });
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError"))
        toast.error("Try downloading your flyer and attaching it to a message.");
    }
  }
  return (
    <div className="hub-enter">
      <div className="my-4 grid min-h-40 place-items-center rounded-2xl bg-muted p-3">
        {failed ? (
          <p role="alert" className="text-sm">
            Couldn’t load the artwork. Check your connection and reopen the designer.
          </p>
        ) : (
          <canvas
            ref={ref}
            width={1080}
            height={status ? 1920 : 1350}
            className="max-h-[44dvh] w-auto max-w-full rounded-lg shadow-lg"
            aria-label={`SolutionTee CBT flyer with code ${details.referralCode}`}
          />
        )}
      </div>
      <div className="flex gap-2">
        <button className="hub-btn min-w-0 flex-1" onClick={download} disabled={!file}>
          <DownloadSimple size={20} weight="bold" />
          Download PNG
        </button>
        {file && navigator.canShare?.({ files: [file] }) && (
          <button onClick={share} className="hub-btn hub-outline">
            <ShareNetwork size={20} />
            Share
          </button>
        )}
      </div>
      <button
        className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 text-sm font-bold text-[var(--hub-blue)]"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(caption);
            toast.success("Caption and download link copied");
          } catch {
            toast.error("Allow clipboard access to copy the caption.");
          }
        }}
      >
        <Copy size={18} />
        Copy caption and link
      </button>
    </div>
  );
}

export function PartnerFlyerModal({ open, onClose, ...details }: Details & { open: boolean; onClose: () => void }) {
  const [teacher, setTeacher] = useState(false);
  const [status, setStatus] = useState(false);
  function options(label: string, choices: string[], value: boolean, update: (choice: boolean) => void) {
    return (
      <div role="group" aria-label={label} className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
        {choices.map((choice, i) => (
          <button
            key={choice}
            aria-pressed={value === !!i}
            onClick={() => update(!!i)}
            className="min-h-10 rounded-lg text-[13px] font-bold text-muted-foreground aria-pressed:bg-card aria-pressed:text-[var(--hub-blue)] aria-pressed:shadow-sm"
          >
            {choice}
          </button>
        ))}
      </div>
    );
  }
  return (
    <PartnerDialog
      open={open}
      onClose={onClose}
      title="Create a flyer"
      description="Choose a design and size. Your referral code is already included."
    >
      {options("Design", ["Timed mocks", "Study support"], teacher, setTeacher)}
      {options("Size", ["Post / print", "WhatsApp Status"], status, setStatus)}
      <Designer
        key={[teacher, status, details.referralCode, details.discountPct, details.partnerName, details.orgName].join(
          ":",
        )}
        {...{ teacher, status, details }}
      />
    </PartnerDialog>
  );
}
