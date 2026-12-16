"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowSquareOut,
  ArrowUp,
  CheckCircle,
  Eye,
  EyeSlash,
  Plus,
  Trash,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Panel } from "@/components/admin/ui";
import {
  PARTNER_CMS_DEFAULTS,
  PARTNER_SECTION_KEYS,
  PARTNER_SECTION_LABELS,
  type PartnerCms,
  type PartnerSectionKey,
} from "@/lib/partner-cms";
import { savePartnerCms } from "./actions";

const field =
  "block w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

type TabId = "sections_hero" | "steps_payouts" | "calc_audience" | "benefits_toolkit" | "faq_footer";

const SECTION_TAB: Record<PartnerSectionKey, TabId> = {
  hero: "sections_hero",
  trust: "steps_payouts",
  how: "steps_payouts",
  payouts: "steps_payouts",
  calculator: "calc_audience",
  bonus: "calc_audience",
  whoCanJoin: "calc_audience",
  studentBenefits: "benefits_toolkit",
  sharingTools: "benefits_toolkit",
  faq: "faq_footer",
  finalCta: "faq_footer",
};

function Text({
  label,
  value,
  onChange,
  rows,
  hint,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  hint?: string;
  placeholder?: string;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-bold text-foreground">{label}</span>
      {rows ? (
        <textarea
          className={field}
          rows={rows}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          className={field}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {hint ? <span className="block text-xs text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

function BulletList({
  label,
  value,
  max,
  onChange,
}: {
  label: string;
  value: string[];
  max: number;
  onChange: (v: string[]) => void;
}) {
  return (
    <div className="space-y-2">
      <span className="text-xs font-bold text-foreground">
        {label} (up to {max})
      </span>
      {value.map((item, i) => (
        <div key={i} className="flex gap-2">
          <input
            className={field}
            value={item}
            onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))}
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Remove item"
            onClick={() => onChange(value.filter((_, j) => j !== i))}
          >
            <Trash size={16} />
          </Button>
        </div>
      ))}
      {value.length < max ? (
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...value, ""])}>
          <Plus size={15} /> Add item
        </Button>
      ) : null}
    </div>
  );
}

export function PartnerCmsEditor({
  initial,
  live,
}: {
  initial: PartnerCms;
  live: {
    rate: string;
    minWithdrawal: string;
    maxDailyWithdrawal: string;
    premiumRate: string;
    discountPct: string;
  };
}) {
  const router = useRouter();
  const [c, setC] = useState<PartnerCms>(initial);
  const [tab, setTab] = useState<TabId>("sections_hero");
  const [pending, start] = useTransition();

  const set = <K extends keyof PartnerCms>(k: K, v: PartnerCms[K]) => setC((prev) => ({ ...prev, [k]: v }));
  const dirty = JSON.stringify(c) !== JSON.stringify(initial);
  const activeCount = PARTNER_SECTION_KEYS.filter((k) => c.sections[k]).length;

  function save() {
    start(async () => {
      const r = await savePartnerCms(c);
      if (r.ok) {
        toast.success(r.message ?? "Saved!");
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  function moveFaq(index: number, delta: -1 | 1) {
    const next = index + delta;
    if (next < 0 || next >= c.faq.items.length) return;
    const copy = [...c.faq.items];
    const tmp = copy[index]!;
    copy[index] = copy[next]!;
    copy[next] = tmp;
    set("faq", { ...c.faq, items: copy });
  }

  return (
    <div className="space-y-5 pb-28">
      {/* Live Placeholders Cheat-Sheet */}
      <div className="rounded-2xl border bg-card p-4 text-xs leading-relaxed text-muted-foreground">
        <p className="font-bold text-foreground">Live tokens you can type inside any text box:</p>
        <p className="mt-1">
          <code>{"{rate}"}</code> (now <b>{live.rate}</b>) · <code>{"{minWithdrawal}"}</code> (now{" "}
          <b>{live.minWithdrawal}</b>) · <code>{"{maxDailyWithdrawal}"}</code> (now <b>{live.maxDailyWithdrawal}</b>) ·{" "}
          <code>{"{qualifyDetail}"}</code> · <code>{"{premiumRate}"}</code> (now <b>{live.premiumRate}</b>) ·{" "}
          <code>{"{premiumScope}"}</code> · <code>{"{discountPct}"}</code> (now <b>{live.discountPct}</b>) ·{" "}
          <code>{"{discountScope}"}</code> · <code>{"{questions}"}</code>
        </p>
      </div>

      {/* Editor Tabs */}
      <div className="flex flex-wrap gap-2 border-b pb-3">
        {(
          [
            ["sections_hero", `Sections (${activeCount}/${PARTNER_SECTION_KEYS.length}) & Hero`],
            ["steps_payouts", "Steps & Payouts"],
            ["calc_audience", "Calculator & Audience"],
            ["benefits_toolkit", "Benefits & Toolkit"],
            ["faq_footer", "FAQ, Nav & Footer"],
          ] as [TabId, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
              tab === id
                ? "bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: SECTIONS & HERO */}
      {tab === "sections_hero" && (
        <div className="grid gap-5 xl:grid-cols-2">
          <Panel
            title="Turn Landing Page Sections On / Off"
            actions={
              <div className="flex gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    set(
                      "sections",
                      Object.fromEntries(PARTNER_SECTION_KEYS.map((k) => [k, true])) as PartnerCms["sections"],
                    )
                  }
                >
                  All on
                </Button>
              </div>
            }
            bodyClassName="divide-y py-1"
          >
            {PARTNER_SECTION_KEYS.map((k) => {
              const on = c.sections[k];
              return (
                <div key={k} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 grow">
                    <p className="flex items-center gap-2 text-sm font-bold">
                      {on ? (
                        <Eye size={15} className="shrink-0 text-success" weight="bold" />
                      ) : (
                        <EyeSlash size={15} className="shrink-0 text-muted-foreground" />
                      )}
                      <span className={!on ? "text-muted-foreground line-through" : ""}>
                        {PARTNER_SECTION_LABELS[k].title}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">{PARTNER_SECTION_LABELS[k].hint}</p>
                  </div>
                  {SECTION_TAB[k] !== "sections_hero" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setTab(SECTION_TAB[k])}
                    >
                      Edit text
                    </Button>
                  ) : null}
                  <Switch
                    checked={on}
                    aria-label={PARTNER_SECTION_LABELS[k].title}
                    onCheckedChange={(v) => set("sections", { ...c.sections, [k]: v })}
                  />
                </div>
              );
            })}
          </Panel>

          <div className="space-y-5">
            <Panel
              title="Top Announcement Bar (Optional)"
              actions={
                <Switch
                  checked={c.announcement.on}
                  aria-label="Show top announcement bar"
                  onCheckedChange={(v) => set("announcement", { ...c.announcement, on: v })}
                />
              }
            >
              <div className={`space-y-3 ${!c.announcement.on ? "opacity-60" : ""}`}>
                <Text
                  label="Announcement text"
                  value={c.announcement.text}
                  onChange={(v) => set("announcement", { ...c.announcement, text: v })}
                  placeholder="e.g. JAMB 2027 season is live — earn {rate} per active student!"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Text
                    label="Button / link label (optional)"
                    value={c.announcement.linkLabel}
                    onChange={(v) => set("announcement", { ...c.announcement, linkLabel: v })}
                    placeholder="e.g. Join now"
                  />
                  <Text
                    label="Link URL (optional)"
                    value={c.announcement.linkUrl}
                    onChange={(v) => set("announcement", { ...c.announcement, linkUrl: v })}
                    placeholder="/signup or #payouts or https://..."
                  />
                </div>
              </div>
            </Panel>

            <Panel
              title="Hero Banner"
              actions={
                <Switch
                  checked={c.sections.hero}
                  aria-label="Toggle Hero Banner"
                  onCheckedChange={(v) => set("sections", { ...c.sections, hero: v })}
                />
              }
            >
              <div className="space-y-3">
                <Text
                  label="Top badge pill"
                  value={c.hero.badge}
                  onChange={(v) => set("hero", { ...c.hero, badge: v })}
                />
                <Text
                  label="Main headline (line 1)"
                  value={c.hero.headline}
                  onChange={(v) => set("hero", { ...c.hero, headline: v })}
                />
                <div className="grid gap-3 sm:grid-cols-3">
                  <Text
                    label="Blue line — before"
                    value={c.hero.highlightBefore}
                    onChange={(v) => set("hero", { ...c.hero, highlightBefore: v })}
                  />
                  <Text
                    label="Gold-underlined word"
                    value={c.hero.highlightWord}
                    onChange={(v) => set("hero", { ...c.hero, highlightWord: v })}
                  />
                  <Text
                    label="Blue line — after"
                    value={c.hero.highlightAfter}
                    onChange={(v) => set("hero", { ...c.hero, highlightAfter: v })}
                  />
                </div>
                <Text
                  label="Subtitle (when public rates are ON)"
                  rows={3}
                  value={c.hero.subtitle}
                  onChange={(v) => set("hero", { ...c.hero, subtitle: v })}
                  hint="Supports {rate} to show your live per-student reward automatically."
                />
                <Text
                  label="Subtitle (when public rates are OFF)"
                  rows={2}
                  value={c.hero.subtitleHiddenRates}
                  onChange={(v) => set("hero", { ...c.hero, subtitleHiddenRates: v })}
                />
                <div className="grid gap-3 sm:grid-cols-3">
                  <Text
                    label="Primary button"
                    value={c.hero.primaryCta}
                    onChange={(v) => set("hero", { ...c.hero, primaryCta: v })}
                  />
                  <Text
                    label="Secondary button"
                    value={c.hero.secondaryCta}
                    onChange={(v) => set("hero", { ...c.hero, secondaryCta: v })}
                  />
                  <Text
                    label="Paused notice"
                    value={c.hero.pausedNotice}
                    onChange={(v) => set("hero", { ...c.hero, pausedNotice: v })}
                  />
                </div>
                <BulletList
                  label="Checkmark highlights under buttons"
                  value={c.hero.checks}
                  max={4}
                  onChange={(v) => set("hero", { ...c.hero, checks: v })}
                />
                <div className="grid gap-3 border-t pt-3 sm:grid-cols-3">
                  <Text
                    label="Photo card 1 label"
                    value={c.hero.portraitStudentsLabel}
                    onChange={(v) => set("hero", { ...c.hero, portraitStudentsLabel: v })}
                  />
                  <label className="block space-y-1.5">
                    <span className="text-xs font-bold text-foreground">Sample student count</span>
                    <input
                      type="number"
                      min={1}
                      max={10000}
                      className={field}
                      value={c.hero.portraitStudentsCount}
                      onChange={(e) =>
                        set("hero", { ...c.hero, portraitStudentsCount: Number(e.target.value) || 100 })
                      }
                    />
                  </label>
                  <Text
                    label="Photo card 2 label"
                    value={c.hero.portraitRewardsLabel}
                    onChange={(v) => set("hero", { ...c.hero, portraitRewardsLabel: v })}
                  />
                </div>
              </div>
            </Panel>
          </div>
        </div>
      )}

      {/* TAB 2: STEPS & PAYOUTS */}
      {tab === "steps_payouts" && (
        <div className="space-y-5">
          <Panel
            title="Exams & Platform Stats Strip"
            actions={
              <Switch
                checked={c.sections.trust}
                aria-label="Toggle Trust Strip"
                onCheckedChange={(v) => set("sections", { ...c.sections, trust: v })}
              />
            }
          >
            <div className="grid gap-3 sm:grid-cols-3">
              <Text
                label="Questions stat label"
                value={c.trust.questionsLabel}
                onChange={(v) => set("trust", { ...c.trust, questionsLabel: v })}
              />
              <Text
                label="Subjects stat label"
                value={c.trust.subjectsLabel}
                onChange={(v) => set("trust", { ...c.trust, subjectsLabel: v })}
              />
              <Text
                label="Study items stat label"
                value={c.trust.studyItemsLabel}
                onChange={(v) => set("trust", { ...c.trust, studyItemsLabel: v })}
              />
            </div>
          </Panel>

          <Panel
            title="How It Works (3 Steps)"
            actions={
              <Switch
                checked={c.sections.how}
                aria-label="Toggle How It Works"
                onCheckedChange={(v) => set("sections", { ...c.sections, how: v })}
              />
            }
          >
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <Text
                  label="Small kicker"
                  value={c.how.kicker}
                  onChange={(v) => set("how", { ...c.how, kicker: v })}
                />
                <Text
                  label="Heading"
                  value={c.how.heading}
                  onChange={(v) => set("how", { ...c.how, heading: v })}
                />
                <Text
                  label="Blue accent ending"
                  value={c.how.headingAccent}
                  onChange={(v) => set("how", { ...c.how, headingAccent: v })}
                />
              </div>

              <div className="grid gap-3 lg:grid-cols-3">
                {c.how.steps.map((st, i) => (
                  <div key={i} className="space-y-2.5 rounded-xl border bg-muted/20 p-3.5">
                    <p className="text-xs font-bold text-secondary">Step 0{i + 1}</p>
                    <Text
                      label="Title"
                      value={st.title}
                      onChange={(v) => {
                        const steps = [...c.how.steps] as PartnerCms["how"]["steps"];
                        steps[i] = { ...steps[i]!, title: v };
                        set("how", { ...c.how, steps });
                      }}
                    />
                    <Text
                      label="Description"
                      rows={3}
                      value={st.body}
                      onChange={(v) => {
                        const steps = [...c.how.steps] as PartnerCms["how"]["steps"];
                        steps[i] = { ...steps[i]!, body: v };
                        set("how", { ...c.how, steps });
                      }}
                    />
                  </div>
                ))}
              </div>

              <div className="grid gap-3 border-t pt-4 sm:grid-cols-2 lg:grid-cols-4">
                <Text
                  label="Sample code label"
                  value={c.how.sampleCodeLabel}
                  onChange={(v) => set("how", { ...c.how, sampleCodeLabel: v })}
                />
                <Text
                  label="Sample code text"
                  value={c.how.sampleCode}
                  onChange={(v) => set("how", { ...c.how, sampleCode: v })}
                />
                <Text
                  label="Chat bubble question"
                  value={c.how.chatQuestion}
                  onChange={(v) => set("how", { ...c.how, chatQuestion: v })}
                />
                <Text
                  label="Chat bubble reply (line 1)"
                  value={c.how.chatReplyLine1}
                  onChange={(v) => set("how", { ...c.how, chatReplyLine1: v })}
                />
                <Text
                  label="Chat bubble reply (line 2)"
                  value={c.how.chatReplyLine2}
                  onChange={(v) => set("how", { ...c.how, chatReplyLine2: v })}
                />
                <Text
                  label="Bank card title"
                  value={c.how.bankTitle}
                  onChange={(v) => set("how", { ...c.how, bankTitle: v })}
                />
                <Text
                  label="Bank card badge"
                  value={c.how.bankBadge}
                  onChange={(v) => set("how", { ...c.how, bankBadge: v })}
                />
              </div>
            </div>
          </Panel>

          <Panel
            title="How Payouts Work (3 Principles + Worked 100-Student Example)"
            actions={
              <Switch
                checked={c.sections.payouts}
                aria-label="Toggle How Payouts Work"
                onCheckedChange={(v) => set("sections", { ...c.sections, payouts: v })}
              />
            }
          >
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-3">
                <Text
                  label="Small kicker"
                  value={c.payouts.kicker}
                  onChange={(v) => set("payouts", { ...c.payouts, kicker: v })}
                />
                <Text
                  label="Heading"
                  value={c.payouts.heading}
                  onChange={(v) => set("payouts", { ...c.payouts, heading: v })}
                />
                <Text
                  label="Blue accent ending"
                  value={c.payouts.headingAccent}
                  onChange={(v) => set("payouts", { ...c.payouts, headingAccent: v })}
                />
              </div>
              <Text
                label="Section intro paragraph"
                rows={2}
                value={c.payouts.lead}
                onChange={(v) => set("payouts", { ...c.payouts, lead: v })}
              />

              <div className="grid gap-3 lg:grid-cols-3">
                {c.payouts.principles.map((pr, i) => (
                  <div key={i} className="space-y-2.5 rounded-xl border bg-muted/20 p-3.5">
                    <p className="text-xs font-bold text-secondary">Principle 0{i + 1}</p>
                    <Text
                      label="Card title"
                      value={pr.title}
                      onChange={(v) => {
                        const principles = [...c.payouts.principles] as PartnerCms["payouts"]["principles"];
                        principles[i] = { ...principles[i]!, title: v };
                        set("payouts", { ...c.payouts, principles });
                      }}
                    />
                    <Text
                      label="Bold principle statement"
                      rows={2}
                      value={pr.lead}
                      onChange={(v) => {
                        const principles = [...c.payouts.principles] as PartnerCms["payouts"]["principles"];
                        principles[i] = { ...principles[i]!, lead: v };
                        set("payouts", { ...c.payouts, principles });
                      }}
                    />
                    <Text
                      label="Supporting detail"
                      rows={3}
                      value={pr.detail}
                      onChange={(v) => {
                        const principles = [...c.payouts.principles] as PartnerCms["payouts"]["principles"];
                        principles[i] = { ...principles[i]!, detail: v };
                        set("payouts", { ...c.payouts, principles });
                      }}
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-4 rounded-2xl border p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold">Worked Example Card (100-Student Teacher Scenario)</p>
                    <p className="text-xs text-muted-foreground">
                      Numbers automatically calculate using your live per-student rate and Premium commission.
                    </p>
                  </div>
                  <Switch
                    checked={c.payouts.workedShow}
                    aria-label="Show worked example card"
                    onCheckedChange={(v) => set("payouts", { ...c.payouts, workedShow: v })}
                  />
                </div>
                <div className={`grid gap-3 sm:grid-cols-2 ${!c.payouts.workedShow ? "opacity-50" : ""}`}>
                  <Text
                    label="Example badge"
                    value={c.payouts.workedBadge}
                    onChange={(v) => set("payouts", { ...c.payouts, workedBadge: v })}
                  />
                  <Text
                    label="Example title"
                    value={c.payouts.workedTitle}
                    onChange={(v) => set("payouts", { ...c.payouts, workedTitle: v })}
                  />
                  <Text
                    label="Intro sentence"
                    value={c.payouts.workedIntro}
                    onChange={(v) => set("payouts", { ...c.payouts, workedIntro: v })}
                  />
                  <Text
                    label="Right-panel header"
                    value={c.payouts.workedMathHeading}
                    onChange={(v) => set("payouts", { ...c.payouts, workedMathHeading: v })}
                  />
                  <Text
                    label="Step 1 number (used in math)"
                    value={c.payouts.workedStep1Number}
                    onChange={(v) => set("payouts", { ...c.payouts, workedStep1Number: v })}
                  />
                  <Text
                    label="Step 1 headline"
                    value={c.payouts.workedStep1Title}
                    onChange={(v) => set("payouts", { ...c.payouts, workedStep1Title: v })}
                  />
                  <Text
                    label="Step 1 detail"
                    value={c.payouts.workedStep1Body}
                    onChange={(v) => set("payouts", { ...c.payouts, workedStep1Body: v })}
                  />
                  <Text
                    label="Step 2 number (used in math)"
                    value={c.payouts.workedStep2Number}
                    onChange={(v) => set("payouts", { ...c.payouts, workedStep2Number: v })}
                  />
                  <Text
                    label="Step 2 headline"
                    value={c.payouts.workedStep2Title}
                    onChange={(v) => set("payouts", { ...c.payouts, workedStep2Title: v })}
                  />
                  <Text
                    label="Step 2 detail"
                    value={c.payouts.workedStep2Body}
                    onChange={(v) => set("payouts", { ...c.payouts, workedStep2Body: v })}
                  />
                  <Text
                    label="Payout line 1 title"
                    value={c.payouts.workedLine1Title}
                    onChange={(v) => set("payouts", { ...c.payouts, workedLine1Title: v })}
                  />
                  <Text
                    label="Payout line 1 explanation"
                    value={c.payouts.workedLine1Body}
                    onChange={(v) => set("payouts", { ...c.payouts, workedLine1Body: v })}
                  />
                  <Text
                    label="Payout line 2 title"
                    value={c.payouts.workedLine2Title}
                    onChange={(v) => set("payouts", { ...c.payouts, workedLine2Title: v })}
                  />
                  <Text
                    label="Payout line 2 explanation"
                    value={c.payouts.workedLine2Body}
                    onChange={(v) => set("payouts", { ...c.payouts, workedLine2Body: v })}
                  />
                  <Text
                    label="Total row label"
                    value={c.payouts.workedTotalLabel}
                    onChange={(v) => set("payouts", { ...c.payouts, workedTotalLabel: v })}
                  />
                  <Text
                    label="Withdrawal footer line"
                    value={c.payouts.workedFooterNote}
                    onChange={(v) => set("payouts", { ...c.payouts, workedFooterNote: v })}
                  />
                </div>
              </div>
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 3: CALCULATOR & AUDIENCE */}
      {tab === "calc_audience" && (
        <div className="space-y-5">
          <Panel
            title="Interactive Earnings Calculator"
            actions={
              <Switch
                checked={c.sections.calculator}
                aria-label="Toggle Earnings Calculator"
                onCheckedChange={(v) => set("sections", { ...c.sections, calculator: v })}
              />
            }
          >
            <div className="grid gap-3 sm:grid-cols-3">
              <Text
                label="Small kicker"
                value={c.calculator.kicker}
                onChange={(v) => set("calculator", { ...c.calculator, kicker: v })}
              />
              <Text
                label="Heading"
                value={c.calculator.heading}
                onChange={(v) => set("calculator", { ...c.calculator, heading: v })}
              />
              <Text
                label="Blue accent ending"
                value={c.calculator.headingAccent}
                onChange={(v) => set("calculator", { ...c.calculator, headingAccent: v })}
              />
            </div>
            <div className="mt-3 space-y-3">
              <Text
                label="Subtitle"
                rows={2}
                value={c.calculator.lead}
                onChange={(v) => set("calculator", { ...c.calculator, lead: v })}
              />
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Text
                  label="Students slider label"
                  value={c.calculator.studentsLabel}
                  onChange={(v) => set("calculator", { ...c.calculator, studentsLabel: v })}
                />
                <Text
                  label="Premium slider label"
                  value={c.calculator.premiumLabel}
                  onChange={(v) => set("calculator", { ...c.calculator, premiumLabel: v })}
                />
                <Text
                  label="Per-student rate heading"
                  value={c.calculator.rateHeading}
                  onChange={(v) => set("calculator", { ...c.calculator, rateHeading: v })}
                />
                <Text
                  label="Result card label"
                  value={c.calculator.resultLabel}
                  onChange={(v) => set("calculator", { ...c.calculator, resultLabel: v })}
                />
                <Text
                  label="Gold CTA button"
                  value={c.calculator.ctaLabel}
                  onChange={(v) => set("calculator", { ...c.calculator, ctaLabel: v })}
                />
                <Text
                  label="Withdrawal note"
                  value={c.calculator.withdrawNote}
                  onChange={(v) => set("calculator", { ...c.calculator, withdrawNote: v })}
                />
                <Text
                  label="Hidden-rates banner title"
                  value={c.calculator.hiddenTitle}
                  onChange={(v) => set("calculator", { ...c.calculator, hiddenTitle: v })}
                />
                <Text
                  label="Hidden-rates banner text"
                  value={c.calculator.hiddenText}
                  onChange={(v) => set("calculator", { ...c.calculator, hiddenText: v })}
                />
                <Text
                  label="Paused banner title"
                  value={c.calculator.pausedTitle}
                  onChange={(v) => set("calculator", { ...c.calculator, pausedTitle: v })}
                />
              </div>
              <Text
                label="Paused banner text"
                value={c.calculator.pausedText}
                onChange={(v) => set("calculator", { ...c.calculator, pausedText: v })}
              />
            </div>
          </Panel>

          <Panel
            title="Active Bonus Perks Banner"
            actions={
              <Switch
                checked={c.sections.bonus}
                aria-label="Toggle Bonus Perks Banner"
                onCheckedChange={(v) => set("sections", { ...c.sections, bonus: v })}
              />
            }
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Text
                label="Premium commission line"
                rows={2}
                value={c.bonus.premiumText}
                onChange={(v) => set("bonus", { ...c.bonus, premiumText: v })}
                hint="Shown when Mini-Feature 1 is ON. Supports {premiumRate} and {premiumScope}."
              />
              <Text
                label="Student discount line"
                rows={2}
                value={c.bonus.discountText}
                onChange={(v) => set("bonus", { ...c.bonus, discountText: v })}
                hint="Shown when Mini-Feature 2 is ON. Supports {discountPct} and {discountScope}."
              />
            </div>
          </Panel>

          <Panel
            title="Who Can Join (3 Interactive Photo Cards)"
            actions={
              <Switch
                checked={c.sections.whoCanJoin}
                aria-label="Toggle Who Can Join"
                onCheckedChange={(v) => set("sections", { ...c.sections, whoCanJoin: v })}
              />
            }
          >
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <Text
                  label="Small kicker"
                  value={c.whoCanJoin.kicker}
                  onChange={(v) => set("whoCanJoin", { ...c.whoCanJoin, kicker: v })}
                />
                <Text
                  label="Heading"
                  value={c.whoCanJoin.heading}
                  onChange={(v) => set("whoCanJoin", { ...c.whoCanJoin, heading: v })}
                />
                <Text
                  label="Blue accent ending"
                  value={c.whoCanJoin.headingAccent}
                  onChange={(v) => set("whoCanJoin", { ...c.whoCanJoin, headingAccent: v })}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <Text
                    label="Intro paragraph"
                    rows={2}
                    value={c.whoCanJoin.lead}
                    onChange={(v) => set("whoCanJoin", { ...c.whoCanJoin, lead: v })}
                  />
                </div>
                <div className="space-y-2">
                  <Text
                    label="Open tip label"
                    value={c.whoCanJoin.openTipLabel}
                    onChange={(v) => set("whoCanJoin", { ...c.whoCanJoin, openTipLabel: v })}
                  />
                  <Text
                    label="Close tip label"
                    value={c.whoCanJoin.closeTipLabel}
                    onChange={(v) => set("whoCanJoin", { ...c.whoCanJoin, closeTipLabel: v })}
                  />
                </div>
              </div>
              <div className="grid gap-3 lg:grid-cols-3">
                {c.whoCanJoin.cards.map((card, i) => (
                  <div key={i} className="space-y-2.5 rounded-xl border bg-muted/20 p-3.5">
                    <p className="text-xs font-bold text-secondary">Card {i + 1}</p>
                    <Text
                      label="Title"
                      value={card.title}
                      onChange={(v) => {
                        const cards = [...c.whoCanJoin.cards] as PartnerCms["whoCanJoin"]["cards"];
                        cards[i] = { ...cards[i]!, title: v };
                        set("whoCanJoin", { ...c.whoCanJoin, cards });
                      }}
                    />
                    <Text
                      label="Front text"
                      rows={2}
                      value={card.body}
                      onChange={(v) => {
                        const cards = [...c.whoCanJoin.cards] as PartnerCms["whoCanJoin"]["cards"];
                        cards[i] = { ...cards[i]!, body: v };
                        set("whoCanJoin", { ...c.whoCanJoin, cards });
                      }}
                    />
                    <Text
                      label="Sharing tip (shown on click)"
                      rows={3}
                      value={card.tip}
                      onChange={(v) => {
                        const cards = [...c.whoCanJoin.cards] as PartnerCms["whoCanJoin"]["cards"];
                        cards[i] = { ...cards[i]!, tip: v };
                        set("whoCanJoin", { ...c.whoCanJoin, cards });
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 4: BENEFITS & TOOLKIT */}
      {tab === "benefits_toolkit" && (
        <div className="space-y-5">
          <Panel
            title="For Your Students & Interactive Sample Question"
            actions={
              <Switch
                checked={c.sections.studentBenefits}
                aria-label="Toggle Student Benefits"
                onCheckedChange={(v) => set("sections", { ...c.sections, studentBenefits: v })}
              />
            }
          >
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Text
                    label="Small kicker"
                    value={c.studentBenefits.kicker}
                    onChange={(v) => set("studentBenefits", { ...c.studentBenefits, kicker: v })}
                  />
                  <Text
                    label="Heading"
                    value={c.studentBenefits.heading}
                    onChange={(v) => set("studentBenefits", { ...c.studentBenefits, heading: v })}
                  />
                  <Text
                    label="Blue accent ending"
                    value={c.studentBenefits.headingAccent}
                    onChange={(v) => set("studentBenefits", { ...c.studentBenefits, headingAccent: v })}
                  />
                </div>
                <Text
                  label="Intro paragraph"
                  rows={2}
                  value={c.studentBenefits.lead}
                  onChange={(v) => set("studentBenefits", { ...c.studentBenefits, lead: v })}
                />
                <BulletList
                  label="Student benefit points"
                  value={c.studentBenefits.bullets}
                  max={6}
                  onChange={(v) => set("studentBenefits", { ...c.studentBenefits, bullets: v })}
                />
                <Text
                  label="Link text (to cbt.solutiontee.com)"
                  value={c.studentBenefits.linkLabel}
                  onChange={(v) => set("studentBenefits", { ...c.studentBenefits, linkLabel: v })}
                />
              </div>

              <div className="space-y-3 rounded-2xl border bg-muted/20 p-4">
                <p className="text-xs font-bold text-secondary">Interactive Sample CBT Question</p>
                <Text
                  label="Quiz card title"
                  value={c.studentBenefits.quizTitle}
                  onChange={(v) => set("studentBenefits", { ...c.studentBenefits, quizTitle: v })}
                />
                <Text
                  label="Question text"
                  rows={2}
                  value={c.studentBenefits.quizQuestion}
                  onChange={(v) => set("studentBenefits", { ...c.studentBenefits, quizQuestion: v })}
                />
                <div className="grid gap-2 sm:grid-cols-2">
                  {c.studentBenefits.quizOptions.map((opt, i) => (
                    <Text
                      key={i}
                      label={`Option ${String.fromCharCode(65 + i)}${c.studentBenefits.quizCorrectIndex === i ? " ✓ (Correct)" : ""}`}
                      value={opt}
                      onChange={(v) => {
                        const quizOptions = [...c.studentBenefits.quizOptions] as [string, string, string, string];
                        quizOptions[i] = v;
                        set("studentBenefits", { ...c.studentBenefits, quizOptions });
                      }}
                    />
                  ))}
                </div>
                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-foreground">Correct option</span>
                  <select
                    className={field}
                    value={c.studentBenefits.quizCorrectIndex}
                    onChange={(e) =>
                      set("studentBenefits", { ...c.studentBenefits, quizCorrectIndex: Number(e.target.value) })
                    }
                  >
                    {[0, 1, 2, 3].map((i) => (
                      <option key={i} value={i}>
                        Option {String.fromCharCode(65 + i)} ({c.studentBenefits.quizOptions[i]})
                      </option>
                    ))}
                  </select>
                </label>
                <Text
                  label="Prompt before clicking"
                  value={c.studentBenefits.quizPrompt}
                  onChange={(v) => set("studentBenefits", { ...c.studentBenefits, quizPrompt: v })}
                />
                <Text
                  label="Feedback when correct"
                  rows={2}
                  value={c.studentBenefits.quizCorrectFeedback}
                  onChange={(v) => set("studentBenefits", { ...c.studentBenefits, quizCorrectFeedback: v })}
                />
                <Text
                  label="Feedback when wrong"
                  rows={2}
                  value={c.studentBenefits.quizWrongFeedback}
                  onChange={(v) => set("studentBenefits", { ...c.studentBenefits, quizWrongFeedback: v })}
                />
              </div>
            </div>
          </Panel>

          <Panel
            title="Your Partner Toolkit (Flyers & WhatsApp)"
            actions={
              <Switch
                checked={c.sections.sharingTools}
                aria-label="Toggle Partner Toolkit"
                onCheckedChange={(v) => set("sections", { ...c.sections, sharingTools: v })}
              />
            }
          >
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <Text
                  label="Small kicker"
                  value={c.sharingTools.kicker}
                  onChange={(v) => set("sharingTools", { ...c.sharingTools, kicker: v })}
                />
                <Text
                  label="Heading"
                  value={c.sharingTools.heading}
                  onChange={(v) => set("sharingTools", { ...c.sharingTools, heading: v })}
                />
                <Text
                  label="Blue accent ending"
                  value={c.sharingTools.headingAccent}
                  onChange={(v) => set("sharingTools", { ...c.sharingTools, headingAccent: v })}
                />
              </div>
              <Text
                label="Intro paragraph"
                rows={2}
                value={c.sharingTools.lead}
                onChange={(v) => set("sharingTools", { ...c.sharingTools, lead: v })}
              />
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Text
                  label="Flyer preview line 1"
                  value={c.sharingTools.posterLine1}
                  onChange={(v) => set("sharingTools", { ...c.sharingTools, posterLine1: v })}
                />
                <Text
                  label="Flyer preview line 2 (gold)"
                  value={c.sharingTools.posterLine2}
                  onChange={(v) => set("sharingTools", { ...c.sharingTools, posterLine2: v })}
                />
                <Text
                  label="Floating badge 1"
                  value={c.sharingTools.chip1}
                  onChange={(v) => set("sharingTools", { ...c.sharingTools, chip1: v })}
                />
                <Text
                  label="Floating badge 2"
                  value={c.sharingTools.chip2}
                  onChange={(v) => set("sharingTools", { ...c.sharingTools, chip2: v })}
                />
              </div>
              <BulletList
                label="Toolkit feature bullets"
                value={c.sharingTools.bullets}
                max={6}
                onChange={(v) => set("sharingTools", { ...c.sharingTools, bullets: v })}
              />
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 5: FAQ, NAV & FOOTER */}
      {tab === "faq_footer" && (
        <div className="space-y-5">
          <Panel
            title="Frequently Asked Questions (FAQ)"
            actions={
              <Switch
                checked={c.sections.faq}
                aria-label="Toggle FAQ section"
                onCheckedChange={(v) => set("sections", { ...c.sections, faq: v })}
              />
            }
          >
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <Text
                  label="Small kicker"
                  value={c.faq.kicker}
                  onChange={(v) => set("faq", { ...c.faq, kicker: v })}
                />
                <Text
                  label="Heading"
                  value={c.faq.heading}
                  onChange={(v) => set("faq", { ...c.faq, heading: v })}
                />
                <Text
                  label="Blue accent ending"
                  value={c.faq.headingAccent}
                  onChange={(v) => set("faq", { ...c.faq, headingAccent: v })}
                />
                <Text
                  label="Contact prompt"
                  value={c.faq.lead}
                  onChange={(v) => set("faq", { ...c.faq, lead: v })}
                />
                <Text
                  label="Contact button text"
                  value={c.faq.contactLabel}
                  onChange={(v) => set("faq", { ...c.faq, contactLabel: v })}
                />
                <Text
                  label="Support email address"
                  value={c.faq.contactEmail}
                  onChange={(v) => set("faq", { ...c.faq, contactEmail: v })}
                />
              </div>

              <div className="space-y-3 border-t pt-4">
                {c.faq.items.map((it, i) => (
                  <div
                    key={i}
                    className="grid gap-2.5 rounded-xl border bg-muted/20 p-3.5 md:grid-cols-[1fr_1.8fr_auto] md:items-end"
                  >
                    <Text
                      label={`Question ${i + 1}`}
                      value={it.q}
                      onChange={(v) =>
                        set("faq", {
                          ...c.faq,
                          items: c.faq.items.map((x, j) => (j === i ? { ...x, q: v } : x)),
                        })
                      }
                    />
                    <Text
                      label="Answer"
                      rows={2}
                      value={it.a}
                      onChange={(v) =>
                        set("faq", {
                          ...c.faq,
                          items: c.faq.items.map((x, j) => (j === i ? { ...x, a: v } : x)),
                        })
                      }
                    />
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={i === 0}
                        aria-label="Move question up"
                        onClick={() => moveFaq(i, -1)}
                      >
                        <ArrowUp size={15} />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={i === c.faq.items.length - 1}
                        aria-label="Move question down"
                        onClick={() => moveFaq(i, 1)}
                      >
                        <ArrowDown size={15} />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label="Remove question"
                        onClick={() =>
                          set("faq", { ...c.faq, items: c.faq.items.filter((_, j) => j !== i) })
                        }
                      >
                        <Trash size={15} />
                      </Button>
                    </div>
                  </div>
                ))}
                {c.faq.items.length < 15 ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => set("faq", { ...c.faq, items: [...c.faq.items, { q: "", a: "" }] })}
                  >
                    <Plus size={15} /> Add a question
                  </Button>
                ) : null}
              </div>
            </div>
          </Panel>

          <div className="grid gap-5 lg:grid-cols-2">
            <Panel
              title="Bottom Call-to-Action Banner"
              actions={
                <Switch
                  checked={c.sections.finalCta}
                  aria-label="Toggle Bottom CTA Banner"
                  onCheckedChange={(v) => set("sections", { ...c.sections, finalCta: v })}
                />
              }
            >
              <div className="space-y-3">
                <Text
                  label="Heading"
                  value={c.finalCta.heading}
                  onChange={(v) => set("finalCta", { ...c.finalCta, heading: v })}
                />
                <Text
                  label="Supporting sentence"
                  rows={2}
                  value={c.finalCta.body}
                  onChange={(v) => set("finalCta", { ...c.finalCta, body: v })}
                />
                <Text
                  label="Gold button label"
                  value={c.finalCta.buttonLabel}
                  onChange={(v) => set("finalCta", { ...c.finalCta, buttonLabel: v })}
                />
              </div>
            </Panel>

            <Panel title="Navigation & Footer">
              <div className="space-y-3">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <Text
                    label="Nav: How it works"
                    value={c.nav.howLabel}
                    onChange={(v) => set("nav", { ...c.nav, howLabel: v })}
                  />
                  <Text
                    label="Nav: Payouts & earnings"
                    value={c.nav.payoutsLabel}
                    onChange={(v) => set("nav", { ...c.nav, payoutsLabel: v })}
                  />
                  <Text
                    label="Nav: Who can join"
                    value={c.nav.whoLabel}
                    onChange={(v) => set("nav", { ...c.nav, whoLabel: v })}
                  />
                  <Text
                    label="Nav: Student benefits"
                    value={c.nav.benefitsLabel}
                    onChange={(v) => set("nav", { ...c.nav, benefitsLabel: v })}
                  />
                  <Text
                    label="Nav: FAQ"
                    value={c.nav.faqLabel}
                    onChange={(v) => set("nav", { ...c.nav, faqLabel: v })}
                  />
                  <Text
                    label="Nav: Log in button"
                    value={c.nav.loginLabel}
                    onChange={(v) => set("nav", { ...c.nav, loginLabel: v })}
                  />
                  <Text
                    label="Nav: Sign up button"
                    value={c.nav.signupLabel}
                    onChange={(v) => set("nav", { ...c.nav, signupLabel: v })}
                  />
                  <Text
                    label="Footer: CBT link label"
                    value={c.footer.cbtLabel}
                    onChange={(v) => set("footer", { ...c.footer, cbtLabel: v })}
                  />
                </div>
                <Text
                  label="Footer disclaimer (JAMB/WAEC/NECO independence)"
                  rows={2}
                  value={c.footer.disclaimer}
                  onChange={(v) => set("footer", { ...c.footer, disclaimer: v })}
                />
                <Text
                  label="Company registration line"
                  value={c.footer.companyLine}
                  onChange={(v) => set("footer", { ...c.footer, companyLine: v })}
                />
              </div>
            </Panel>
          </div>
        </div>
      )}

      {/* Sticky Save Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 backdrop-blur lg:left-[var(--sidebar-w,0px)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-end gap-2 px-4 py-3">
          <a
            href="https://partnerhub.solutiontee.com"
            target="_blank"
            rel="noopener noreferrer"
            className="mr-auto inline-flex items-center gap-1.5 text-sm font-bold text-secondary hover:underline"
          >
            Open partnerhub.solutiontee.com <ArrowSquareOut size={16} />
          </a>
          {dirty ? (
            <span className="text-xs font-semibold text-warning">Unsaved changes</span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-success">
              <CheckCircle size={15} weight="fill" /> Live &amp; up to date
            </span>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (
                window.confirm(
                  "Reset every text back to the default Partner Hub copy? Your section on/off toggles will stay as they are. Click Save to apply.",
                )
              ) {
                setC({ ...PARTNER_CMS_DEFAULTS, sections: c.sections });
              }
            }}
          >
            Original words
          </Button>
          <Button type="button" variant="outline" disabled={!dirty || pending} onClick={() => setC(initial)}>
            Undo
          </Button>
          <Button type="button" disabled={!dirty || pending} onClick={save}>
            {pending ? "Saving…" : "Save Partner Hub"}
          </Button>
        </div>
      </div>
    </div>
  );
}
