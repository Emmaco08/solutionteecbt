import { naira } from "./money";
import { QUALIFY_LABEL, type PartnerPublicConfig } from "./partner-shared";

/**
 * Partner Hub landing page CMS (partnerhub.solutiontee.com), managed from admin → Partner Hub CMS.
 * Stored in app_settings.partner_cms (is_public = true). Anything missing or invalid safely falls
 * back to PARTNER_CMS_DEFAULTS so partnerhub.solutiontee.com never breaks.
 */
export const PARTNER_SECTION_KEYS = [
  "hero",
  "trust",
  "how",
  "payouts",
  "calculator",
  "bonus",
  "whoCanJoin",
  "studentBenefits",
  "sharingTools",
  "faq",
  "finalCta",
] as const;

export type PartnerSectionKey = (typeof PARTNER_SECTION_KEYS)[number];

export const PARTNER_SECTION_LABELS: Record<PartnerSectionKey, { title: string; hint: string }> = {
  hero: { title: "Hero banner (top of page)", hint: "Main headline, value statement, buttons, and educator visual" },
  trust: { title: "Exams & platform stats strip", hint: "JAMB / WAEC / NECO strip and live question counts" },
  how: { title: "How it works (3 steps)", hint: "Get your code → Invite students → Get paid to bank" },
  payouts: { title: "How payouts work (3 principles + 100-student example)", hint: "Explains activation rewards, Premium commissions, and the teacher example" },
  calculator: { title: "Interactive earnings calculator", hint: "Live slider calculator synced with your Admin rates" },
  bonus: { title: "Active bonus perks banner", hint: "Gold highlight bar (appears when Premium bonus or student discount is ON)" },
  whoCanJoin: { title: "Who can join (3 audience cards)", hint: "Interactive photo cards for teachers, centres, and creators" },
  studentBenefits: { title: "For your students + sample CBT question", hint: "Student value props with an interactive practice question" },
  sharingTools: { title: "Your partner toolkit (flyers & WhatsApp)", hint: "Showcases printable flyers and WhatsApp Status templates" },
  faq: { title: "Frequently asked questions (FAQ)", hint: "Expandable answers and contact email" },
  finalCta: { title: "Bottom call-to-action banner", hint: "Dark navy banner above the footer" },
};

export type PartnerFaqItem = { q: string; a: string };
export type PartnerStepItem = { title: string; body: string };
export type PartnerPrincipleItem = { title: string; lead: string; detail: string };
export type PartnerAudienceItem = { title: string; body: string; tip: string };

export type PartnerCms = {
  sections: Record<PartnerSectionKey, boolean>;
  announcement: {
    on: boolean;
    text: string;
    linkLabel: string;
    linkUrl: string;
  };
  nav: {
    howLabel: string;
    payoutsLabel: string;
    whoLabel: string;
    benefitsLabel: string;
    faqLabel: string;
    loginLabel: string;
    signupLabel: string;
  };
  hero: {
    badge: string;
    headline: string;
    highlightBefore: string;
    highlightWord: string;
    highlightAfter: string;
    subtitle: string;
    subtitleHiddenRates: string;
    primaryCta: string;
    secondaryCta: string;
    secondaryCtaHiddenRates: string;
    pausedNotice: string;
    checks: string[];
    portraitStudentsLabel: string;
    portraitStudentsCount: number;
    portraitRewardsLabel: string;
  };
  trust: {
    questionsLabel: string;
    subjectsLabel: string;
    studyItemsLabel: string;
  };
  how: {
    kicker: string;
    heading: string;
    headingAccent: string;
    sampleCodeLabel: string;
    sampleCode: string;
    chatQuestion: string;
    chatReplyLine1: string;
    chatReplyLine2: string;
    bankTitle: string;
    bankBadge: string;
    steps: [PartnerStepItem, PartnerStepItem, PartnerStepItem];
  };
  payouts: {
    kicker: string;
    heading: string;
    headingAccent: string;
    lead: string;
    principles: [PartnerPrincipleItem, PartnerPrincipleItem, PartnerPrincipleItem];
    workedShow: boolean;
    workedBadge: string;
    workedTitle: string;
    workedIntro: string;
    workedStep1Number: string;
    workedStep1Title: string;
    workedStep1Body: string;
    workedStep2Number: string;
    workedStep2Title: string;
    workedStep2Body: string;
    workedMathHeading: string;
    workedLine1Title: string;
    workedLine1Body: string;
    workedLine2Title: string;
    workedLine2Body: string;
    workedTotalLabel: string;
    workedFooterNote: string;
  };
  calculator: {
    kicker: string;
    heading: string;
    headingAccent: string;
    lead: string;
    studentsLabel: string;
    premiumLabel: string;
    rateHeading: string;
    resultLabel: string;
    ctaLabel: string;
    withdrawNote: string;
    hiddenTitle: string;
    hiddenText: string;
    pausedTitle: string;
    pausedText: string;
  };
  bonus: {
    premiumText: string;
    discountText: string;
  };
  whoCanJoin: {
    kicker: string;
    heading: string;
    headingAccent: string;
    lead: string;
    openTipLabel: string;
    closeTipLabel: string;
    cards: [PartnerAudienceItem, PartnerAudienceItem, PartnerAudienceItem];
  };
  studentBenefits: {
    kicker: string;
    heading: string;
    headingAccent: string;
    lead: string;
    bullets: string[];
    linkLabel: string;
    quizTitle: string;
    quizQuestion: string;
    quizOptions: [string, string, string, string];
    quizCorrectIndex: number;
    quizPrompt: string;
    quizCorrectFeedback: string;
    quizWrongFeedback: string;
  };
  sharingTools: {
    kicker: string;
    heading: string;
    headingAccent: string;
    lead: string;
    posterLine1: string;
    posterLine2: string;
    chip1: string;
    chip2: string;
    bullets: string[];
  };
  faq: {
    kicker: string;
    heading: string;
    headingAccent: string;
    lead: string;
    contactLabel: string;
    contactEmail: string;
    items: PartnerFaqItem[];
  };
  finalCta: {
    heading: string;
    body: string;
    buttonLabel: string;
  };
  footer: {
    cbtLabel: string;
    disclaimer: string;
    companyLine: string;
  };
};

export const PARTNER_CMS_DEFAULTS: PartnerCms = {
  sections: {
    hero: true,
    trust: true,
    how: true,
    payouts: true,
    calculator: true,
    bonus: true,
    whoCanJoin: true,
    studentBenefits: true,
    sharingTools: true,
    faq: true,
    finalCta: true,
  },
  announcement: {
    on: false,
    text: "",
    linkLabel: "",
    linkUrl: "",
  },
  nav: {
    howLabel: "How it works",
    payoutsLabel: "Payouts & earnings",
    whoLabel: "Who can join",
    benefitsLabel: "Student benefits",
    faqLabel: "FAQ",
    loginLabel: "Log in",
    signupLabel: "Become a partner",
  },
  hero: {
    badge: "SolutionTee Partner Programme",
    headline: "Help students prepare better for exams.",
    highlightBefore: "Earn",
    highlightWord: "rewards",
    highlightAfter: "as they learn.",
    subtitle:
      "Give your students JAMB, WAEC and NECO CBT practice they can take anywhere. Earn {rate} for every active student who qualifies with your code — plus extra commissions when they upgrade to Premium.",
    subtitleHiddenRates:
      "Give your students JAMB, WAEC and NECO CBT practice they can take anywhere. Earn activation rewards for every active student you bring, plus additional commissions when they purchase Premium.",
    primaryCta: "Become a partner",
    secondaryCta: "Estimate earnings",
    secondaryCtaHiddenRates: "View rewards",
    pausedNotice: "Partner registration is currently paused.",
    checks: ["Free to join", "Direct bank payouts"],
    portraitStudentsLabel: "Active students",
    portraitStudentsCount: 100,
    portraitRewardsLabel: "Activation rewards",
  },
  trust: {
    questionsLabel: "Past questions",
    subjectsLabel: "Subjects",
    studyItemsLabel: "Notes & videos",
  },
  how: {
    kicker: "How it works",
    heading: "One code.",
    headingAccent: "Three simple steps.",
    sampleCodeLabel: "Sample partner code",
    sampleCode: "STAR-7K4M",
    chatQuestion: "How can I practise for JAMB?",
    chatReplyLine1: "Try SolutionTee CBT!",
    chatReplyLine2: "Use my code",
    bankTitle: "Bank transfer",
    bankBadge: "Payment received",
    steps: [
      {
        title: "Get your own code",
        body: "Register for free with email or Google. Your unique referral code will be waiting on your dashboard.",
      },
      {
        title: "Invite your students",
        body: "Share on WhatsApp or print a classroom flyer. Students enter your code when they sign up for SolutionTee CBT.",
      },
      {
        title: "Get paid to your bank",
        body: "{qualifyDetail} Withdraw to a Nigerian bank account from {minWithdrawal}.",
      },
    ],
  },
  payouts: {
    kicker: "How payouts work",
    heading: "Two ways to earn,",
    headingAccent: "built on three principles.",
    lead: "Every active student you bring counts — and when students later upgrade to Premium, you earn again.",
    principles: [
      {
        title: "Active student rewards",
        lead: "Partners earn when they bring active students onto SolutionTee CBT.",
        detail: "Earn {rate} for each referred student who qualifies. {qualifyDetail}",
      },
      {
        title: "Additional Premium commissions",
        lead: "Partners earn additional commissions when those students purchase Premium.",
        detail:
          "Whenever a referred student upgrades to Premium, partners earn an extra commission on top of their activation reward.",
      },
      {
        title: "Built for everyone who reaches students",
        lead: "The programme welcomes teachers, schools, tutorial centres, CBT centres, educational creators and student leaders.",
        detail:
          "Free to join with no sales targets. Withdraw straight to any Nigerian bank once you reach {minWithdrawal}.",
      },
    ],
    workedShow: true,
    workedBadge: "Real-world payout example",
    workedTitle: "Suppose a teacher refers 100 students.",
    workedIntro: "Here is exactly how both payout streams work together for one class or tutorial group:",
    workedStep1Number: "100",
    workedStep1Title: "All 100 register and complete their first CBT.",
    workedStep1Body: "Every student enters the teacher’s code at sign-up and completes their first practice test.",
    workedStep2Number: "20",
    workedStep2Title: "20 subsequently purchase a Premium subscription.",
    workedStep2Body: "Those 20 students later decide to unlock full Premium access on SolutionTee CBT.",
    workedMathHeading: "What the teacher earns",
    workedLine1Title: "Activation reward for all 100 students",
    workedLine1Body: "The teacher earns the activation reward for all 100 active students.",
    workedLine2Title: "Premium commission for the 20 paying students",
    workedLine2Body: "The teacher also earns a Premium commission for the 20 paying students.",
    workedTotalLabel: "Combined payout",
    workedFooterNote:
      "Withdraw straight to any Nigerian bank account from {minWithdrawal} (up to {maxDailyWithdrawal}/day).",
  },
  calculator: {
    kicker: "Earnings calculator",
    heading: "What could your",
    headingAccent: "class earn you?",
    lead: "Start with one class or count your whole centre. Adjust the numbers to estimate your activation rewards and Premium commissions.",
    studentsLabel: "Active students",
    premiumLabel: "Students who purchase Premium",
    rateHeading: "{rate} activation reward per active student",
    resultLabel: "Estimated earnings",
    ctaLabel: "Get my referral code",
    withdrawNote: "Withdraw from {minWithdrawal}, up to {maxDailyWithdrawal} per day.",
    hiddenTitle: "Your partner rewards",
    hiddenText: "See current rates and track active students in your partner dashboard.",
    pausedTitle: "Registration is paused",
    pausedText: "Existing partners can still log in to check their accounts.",
  },
  bonus: {
    premiumText: "Earn {premiumRate} extra on {premiumScope} by a referred student.",
    discountText: "Your students get {discountPct}% off {discountScope} Premium payment through Paystack.",
  },
  whoCanJoin: {
    kicker: "Who can join",
    heading: "Who already turns to you",
    headingAccent: "for study advice?",
    lead: "The programme welcomes teachers, schools, tutorial centres, CBT centres, educational creators and student leaders. Choose a group for a sharing idea.",
    openTipLabel: "See sharing tip",
    closeTipLabel: "Close tip",
    cards: [
      {
        title: "Teachers & schools",
        body: "Give your class a way to practise between lessons.",
        tip: "Print your code on your next revision sheet. Ask students to take a timed mock and bring one tricky question to class.",
      },
      {
        title: "Tutorial & CBT centres",
        body: "Keep helping candidates long after registration day.",
        tip: "Put your flyer at the registration desk. If your school or centre uses shared computers, ask us about Trusted Centre mode.",
      },
      {
        title: "Educational creators & student leaders",
        body: "Turn your study group into a practice community.",
        tip: "Post a weekly past question. Add your code to the answer so classmates and followers can practise more questions on their own.",
      },
    ],
  },
  studentBenefits: {
    kicker: "For your students",
    heading: "A wrong answer can be a",
    headingAccent: "lesson that sticks.",
    lead: "Share more than a download link. Give your students a way to find the gaps in their knowledge before exam day.",
    bullets: [
      "Build speed with timed mock exams",
      "Learn why an answer is right with an AI tutor",
      "Revise tricky topics with notes and videos",
    ],
    linkLabel: "Explore SolutionTee CBT",
    quizTitle: "Try a sample question",
    quizQuestion: "A book costs ₦2,500. A student gets a 15% discount. How much do they pay?",
    quizOptions: ["₦2,000", "₦2,125", "₦2,250", "₦2,350"],
    quizCorrectIndex: 1,
    quizPrompt: "Select an answer to get feedback.",
    quizCorrectFeedback: "Correct! 15% of ₦2,500 is ₦375. Subtract ₦375 to get ₦2,125.",
    quizWrongFeedback: "Try again. Find 10% and 5% of the price, add them together, then subtract that discount.",
  },
  sharingTools: {
    kicker: "Your partner toolkit",
    heading: "Your next post is",
    headingAccent: "already designed.",
    lead: "Pick a flyer, add it to your Status or print it for your noticeboard. Your referral code goes on the artwork automatically.",
    posterLine1: "Past questions.",
    posterLine2: "Real exam prep.",
    chip1: "Share on WhatsApp",
    chip2: "Print a flyer",
    bullets: [
      "Portrait flyers for print and social feeds",
      "Full-screen stories for WhatsApp Status",
      "A ready-to-send invite with the app link",
    ],
  },
  faq: {
    kicker: "FAQ",
    heading: "Questions before",
    headingAccent: "you join?",
    lead: "Can’t find your answer here?",
    contactLabel: "Ask our team",
    contactEmail: "support@mail.solutiontee.com",
    items: [
      {
        q: "Do my students need to buy Premium?",
        a: "No. You earn the activation reward as soon as each student qualifies — even if they practise for free. If any of those students later purchase Premium, you also earn an additional Premium commission on top.",
      },
      {
        q: "How do I know who has qualified?",
        a: "Open Students in your dashboard. Each referral shows a status, the date they joined and what you earned. Pending students still have a step to complete.",
      },
      {
        q: "Does it cost anything to join?",
        a: "No. Creating a partner account, getting a code and sharing it with students are all free.",
      },
      {
        q: "When does a student qualify?",
        a: "{qualifyDetail} You can check each referral’s status on your dashboard.",
      },
      {
        q: "Can students use shared school computers?",
        a: "If your school or CBT centre uses shared devices, contact support@mail.solutiontee.com to ask about Trusted Centre mode. Otherwise, each student should use their own phone.",
      },
      {
        q: "How do I withdraw my earnings?",
        a: "Once you have {minWithdrawal}, select Withdraw on your dashboard. Verify your Nigerian bank account and choose an amount up to your daily limit of {maxDailyWithdrawal}.",
      },
      {
        q: "Where can students use my code?",
        a: "Students can enter your code during sign-up on the SolutionTee CBT app for Android or Windows.",
      },
    ],
  },
  finalCta: {
    heading: "Think of one student taking an exam this year.",
    body: "Start with them. Get your free code and send your first invitation today.",
    buttonLabel: "Become a partner",
  },
  footer: {
    cbtLabel: "SolutionTee CBT",
    disclaimer:
      "SolutionTee CBT is an independent exam-practice platform and is not affiliated with or endorsed by JAMB, WAEC or NECO.",
    companyLine: "SOLUTIONTEE EDUTECH AND ICT SERVICES (RC 9123561), Lagos, Nigeria.",
  },
};

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const str = (v: unknown, max: number, d: string) => (typeof v === "string" ? v.slice(0, max) : d);
const nonEmpty = (v: unknown, max: number, d: string) =>
  typeof v === "string" && v.trim() ? v.slice(0, max) : d;
const num = (v: unknown, min: number, max: number, d: number) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : d;
};
const strList = (v: unknown, maxItems: number, maxLen: number, d: string[]) =>
  Array.isArray(v)
    ? v
        .filter((x): x is string => typeof x === "string" && x.trim() !== "")
        .slice(0, maxItems)
        .map((x) => x.slice(0, maxLen))
    : d;

/** Safely merges arbitrary stored JSON with PARTNER_CMS_DEFAULTS (clamps lengths & validates links). */
export function mergePartnerCms(raw: unknown): PartnerCms {
  const r = obj(raw);
  const D = PARTNER_CMS_DEFAULTS;
  const sec = obj(r.sections);
  const ann = obj(r.announcement);
  const nav = obj(r.nav);
  const hero = obj(r.hero);
  const trust = obj(r.trust);
  const how = obj(r.how);
  const pay = obj(r.payouts);
  const calc = obj(r.calculator);
  const bon = obj(r.bonus);
  const who = obj(r.whoCanJoin);
  const ben = obj(r.studentBenefits);
  const shr = obj(r.sharingTools);
  const faq = obj(r.faq);
  const fin = obj(r.finalCta);
  const ft = obj(r.footer);

  const rawLink = str(ann.linkUrl, 300, "").trim();
  const safeLink = /^(https:\/\/|\/(?!\/)|#)/.test(rawLink) ? rawLink : "";

  const rawSteps = Array.isArray(how.steps) ? how.steps.map(obj) : [];
  const rawPrinciples = Array.isArray(pay.principles) ? pay.principles.map(obj) : [];
  const rawCards = Array.isArray(who.cards) ? who.cards.map(obj) : [];
  const rawQuizOpts = Array.isArray(ben.quizOptions) ? ben.quizOptions : [];
  const rawFaqItems = Array.isArray(faq.items)
    ? faq.items
        .map(obj)
        .filter((x) => typeof x.q === "string" && x.q.trim() !== "" && typeof x.a === "string")
        .slice(0, 15)
        .map((x) => ({ q: String(x.q).slice(0, 180), a: String(x.a).slice(0, 900) }))
    : null;

  const rawEmail = str(faq.contactEmail, 120, D.faq.contactEmail).trim();
  const safeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawEmail) ? rawEmail : D.faq.contactEmail;

  return {
    sections: Object.fromEntries(
      PARTNER_SECTION_KEYS.map((k) => [k, typeof sec[k] === "boolean" ? (sec[k] as boolean) : D.sections[k]]),
    ) as PartnerCms["sections"],
    announcement: {
      on: ann.on === true,
      text: str(ann.text, 220, D.announcement.text),
      linkLabel: str(ann.linkLabel, 40, D.announcement.linkLabel),
      linkUrl: safeLink,
    },
    nav: {
      howLabel: nonEmpty(nav.howLabel, 40, D.nav.howLabel),
      payoutsLabel: nonEmpty(nav.payoutsLabel, 40, D.nav.payoutsLabel),
      whoLabel: nonEmpty(nav.whoLabel, 40, D.nav.whoLabel),
      benefitsLabel: nonEmpty(nav.benefitsLabel, 40, D.nav.benefitsLabel),
      faqLabel: nonEmpty(nav.faqLabel, 40, D.nav.faqLabel),
      loginLabel: nonEmpty(nav.loginLabel, 30, D.nav.loginLabel),
      signupLabel: nonEmpty(nav.signupLabel, 40, D.nav.signupLabel),
    },
    hero: {
      badge: str(hero.badge, 80, D.hero.badge),
      headline: nonEmpty(hero.headline, 140, D.hero.headline),
      highlightBefore: str(hero.highlightBefore, 40, D.hero.highlightBefore),
      highlightWord: str(hero.highlightWord, 40, D.hero.highlightWord),
      highlightAfter: str(hero.highlightAfter, 60, D.hero.highlightAfter),
      subtitle: str(hero.subtitle, 450, D.hero.subtitle),
      subtitleHiddenRates: str(hero.subtitleHiddenRates, 450, D.hero.subtitleHiddenRates),
      primaryCta: nonEmpty(hero.primaryCta, 40, D.hero.primaryCta),
      secondaryCta: nonEmpty(hero.secondaryCta, 40, D.hero.secondaryCta),
      secondaryCtaHiddenRates: nonEmpty(hero.secondaryCtaHiddenRates, 40, D.hero.secondaryCtaHiddenRates),
      pausedNotice: str(hero.pausedNotice, 140, D.hero.pausedNotice),
      checks: strList(hero.checks, 4, 60, D.hero.checks),
      portraitStudentsLabel: nonEmpty(hero.portraitStudentsLabel, 40, D.hero.portraitStudentsLabel),
      portraitStudentsCount: num(hero.portraitStudentsCount, 1, 10000, D.hero.portraitStudentsCount),
      portraitRewardsLabel: nonEmpty(hero.portraitRewardsLabel, 40, D.hero.portraitRewardsLabel),
    },
    trust: {
      questionsLabel: nonEmpty(trust.questionsLabel, 40, D.trust.questionsLabel),
      subjectsLabel: nonEmpty(trust.subjectsLabel, 40, D.trust.subjectsLabel),
      studyItemsLabel: nonEmpty(trust.studyItemsLabel, 40, D.trust.studyItemsLabel),
    },
    how: {
      kicker: str(how.kicker, 50, D.how.kicker),
      heading: str(how.heading, 80, D.how.heading),
      headingAccent: str(how.headingAccent, 80, D.how.headingAccent),
      sampleCodeLabel: str(how.sampleCodeLabel, 40, D.how.sampleCodeLabel),
      sampleCode: nonEmpty(how.sampleCode, 20, D.how.sampleCode),
      chatQuestion: str(how.chatQuestion, 80, D.how.chatQuestion),
      chatReplyLine1: str(how.chatReplyLine1, 80, D.how.chatReplyLine1),
      chatReplyLine2: str(how.chatReplyLine2, 40, D.how.chatReplyLine2),
      bankTitle: str(how.bankTitle, 40, D.how.bankTitle),
      bankBadge: str(how.bankBadge, 40, D.how.bankBadge),
      steps: [0, 1, 2].map((i) => ({
        title: nonEmpty(rawSteps[i]?.title, 80, D.how.steps[i]!.title),
        body: str(rawSteps[i]?.body, 320, D.how.steps[i]!.body),
      })) as [PartnerStepItem, PartnerStepItem, PartnerStepItem],
    },
    payouts: {
      kicker: str(pay.kicker, 50, D.payouts.kicker),
      heading: str(pay.heading, 80, D.payouts.heading),
      headingAccent: str(pay.headingAccent, 80, D.payouts.headingAccent),
      lead: str(pay.lead, 300, D.payouts.lead),
      principles: [0, 1, 2].map((i) => ({
        title: nonEmpty(rawPrinciples[i]?.title, 80, D.payouts.principles[i]!.title),
        lead: str(rawPrinciples[i]?.lead, 240, D.payouts.principles[i]!.lead),
        detail: str(rawPrinciples[i]?.detail, 320, D.payouts.principles[i]!.detail),
      })) as [PartnerPrincipleItem, PartnerPrincipleItem, PartnerPrincipleItem],
      workedShow: typeof pay.workedShow === "boolean" ? pay.workedShow : D.payouts.workedShow,
      workedBadge: str(pay.workedBadge, 60, D.payouts.workedBadge),
      workedTitle: str(pay.workedTitle, 120, D.payouts.workedTitle),
      workedIntro: str(pay.workedIntro, 240, D.payouts.workedIntro),
      workedStep1Number: nonEmpty(pay.workedStep1Number, 12, D.payouts.workedStep1Number),
      workedStep1Title: str(pay.workedStep1Title, 120, D.payouts.workedStep1Title),
      workedStep1Body: str(pay.workedStep1Body, 240, D.payouts.workedStep1Body),
      workedStep2Number: nonEmpty(pay.workedStep2Number, 12, D.payouts.workedStep2Number),
      workedStep2Title: str(pay.workedStep2Title, 120, D.payouts.workedStep2Title),
      workedStep2Body: str(pay.workedStep2Body, 240, D.payouts.workedStep2Body),
      workedMathHeading: str(pay.workedMathHeading, 60, D.payouts.workedMathHeading),
      workedLine1Title: str(pay.workedLine1Title, 100, D.payouts.workedLine1Title),
      workedLine1Body: str(pay.workedLine1Body, 200, D.payouts.workedLine1Body),
      workedLine2Title: str(pay.workedLine2Title, 100, D.payouts.workedLine2Title),
      workedLine2Body: str(pay.workedLine2Body, 200, D.payouts.workedLine2Body),
      workedTotalLabel: str(pay.workedTotalLabel, 60, D.payouts.workedTotalLabel),
      workedFooterNote: str(pay.workedFooterNote, 240, D.payouts.workedFooterNote),
    },
    calculator: {
      kicker: str(calc.kicker, 50, D.calculator.kicker),
      heading: str(calc.heading, 80, D.calculator.heading),
      headingAccent: str(calc.headingAccent, 80, D.calculator.headingAccent),
      lead: str(calc.lead, 300, D.calculator.lead),
      studentsLabel: nonEmpty(calc.studentsLabel, 60, D.calculator.studentsLabel),
      premiumLabel: nonEmpty(calc.premiumLabel, 80, D.calculator.premiumLabel),
      rateHeading: str(calc.rateHeading, 120, D.calculator.rateHeading),
      resultLabel: nonEmpty(calc.resultLabel, 60, D.calculator.resultLabel),
      ctaLabel: nonEmpty(calc.ctaLabel, 50, D.calculator.ctaLabel),
      withdrawNote: str(calc.withdrawNote, 200, D.calculator.withdrawNote),
      hiddenTitle: str(calc.hiddenTitle, 80, D.calculator.hiddenTitle),
      hiddenText: str(calc.hiddenText, 240, D.calculator.hiddenText),
      pausedTitle: str(calc.pausedTitle, 80, D.calculator.pausedTitle),
      pausedText: str(calc.pausedText, 240, D.calculator.pausedText),
    },
    bonus: {
      premiumText: str(bon.premiumText, 240, D.bonus.premiumText),
      discountText: str(bon.discountText, 240, D.bonus.discountText),
    },
    whoCanJoin: {
      kicker: str(who.kicker, 50, D.whoCanJoin.kicker),
      heading: str(who.heading, 80, D.whoCanJoin.heading),
      headingAccent: str(who.headingAccent, 80, D.whoCanJoin.headingAccent),
      lead: str(who.lead, 320, D.whoCanJoin.lead),
      openTipLabel: nonEmpty(who.openTipLabel, 40, D.whoCanJoin.openTipLabel),
      closeTipLabel: nonEmpty(who.closeTipLabel, 40, D.whoCanJoin.closeTipLabel),
      cards: [0, 1, 2].map((i) => ({
        title: nonEmpty(rawCards[i]?.title, 80, D.whoCanJoin.cards[i]!.title),
        body: str(rawCards[i]?.body, 220, D.whoCanJoin.cards[i]!.body),
        tip: str(rawCards[i]?.tip, 320, D.whoCanJoin.cards[i]!.tip),
      })) as [PartnerAudienceItem, PartnerAudienceItem, PartnerAudienceItem],
    },
    studentBenefits: {
      kicker: str(ben.kicker, 50, D.studentBenefits.kicker),
      heading: str(ben.heading, 80, D.studentBenefits.heading),
      headingAccent: str(ben.headingAccent, 80, D.studentBenefits.headingAccent),
      lead: str(ben.lead, 300, D.studentBenefits.lead),
      bullets: strList(ben.bullets, 6, 120, D.studentBenefits.bullets),
      linkLabel: nonEmpty(ben.linkLabel, 60, D.studentBenefits.linkLabel),
      quizTitle: nonEmpty(ben.quizTitle, 60, D.studentBenefits.quizTitle),
      quizQuestion: nonEmpty(ben.quizQuestion, 260, D.studentBenefits.quizQuestion),
      quizOptions: [0, 1, 2, 3].map((i) =>
        nonEmpty(rawQuizOpts[i], 80, D.studentBenefits.quizOptions[i]!),
      ) as [string, string, string, string],
      quizCorrectIndex: num(ben.quizCorrectIndex, 0, 3, D.studentBenefits.quizCorrectIndex),
      quizPrompt: str(ben.quizPrompt, 120, D.studentBenefits.quizPrompt),
      quizCorrectFeedback: str(ben.quizCorrectFeedback, 260, D.studentBenefits.quizCorrectFeedback),
      quizWrongFeedback: str(ben.quizWrongFeedback, 260, D.studentBenefits.quizWrongFeedback),
    },
    sharingTools: {
      kicker: str(shr.kicker, 50, D.sharingTools.kicker),
      heading: str(shr.heading, 80, D.sharingTools.heading),
      headingAccent: str(shr.headingAccent, 80, D.sharingTools.headingAccent),
      lead: str(shr.lead, 300, D.sharingTools.lead),
      posterLine1: str(shr.posterLine1, 50, D.sharingTools.posterLine1),
      posterLine2: str(shr.posterLine2, 50, D.sharingTools.posterLine2),
      chip1: str(shr.chip1, 40, D.sharingTools.chip1),
      chip2: str(shr.chip2, 40, D.sharingTools.chip2),
      bullets: strList(shr.bullets, 6, 120, D.sharingTools.bullets),
    },
    faq: {
      kicker: str(faq.kicker, 40, D.faq.kicker),
      heading: str(faq.heading, 80, D.faq.heading),
      headingAccent: str(faq.headingAccent, 80, D.faq.headingAccent),
      lead: str(faq.lead, 160, D.faq.lead),
      contactLabel: nonEmpty(faq.contactLabel, 50, D.faq.contactLabel),
      contactEmail: safeEmail,
      items: rawFaqItems ?? D.faq.items,
    },
    finalCta: {
      heading: str(fin.heading, 140, D.finalCta.heading),
      body: str(fin.body, 260, D.finalCta.body),
      buttonLabel: nonEmpty(fin.buttonLabel, 40, D.finalCta.buttonLabel),
    },
    footer: {
      cbtLabel: nonEmpty(ft.cbtLabel, 40, D.footer.cbtLabel),
      disclaimer: str(ft.disclaimer, 320, D.footer.disclaimer),
      companyLine: str(ft.companyLine, 180, D.footer.companyLine),
    },
  };
}

/** Replaces dynamic live tokens ({rate}, {minWithdrawal}, {qualifyDetail}, …) in any CMS text. */
export function fillPartnerText(text: string, cfg: Omit<PartnerPublicConfig, "cms">): string {
  const rateStr =
    cfg.show_rates_public && cfg.per_student_kobo ? naira(cfg.per_student_kobo) : "the active activation reward";
  const prem = cfg.premium_commission;
  const premRate =
    prem.enabled && prem.value
      ? prem.mode === "fixed"
        ? naira(prem.value)
        : `${prem.value}%`
      : "a bonus commission";
  const premScope = prem.scope === "every_payment" ? "every Premium payment" : "the first Premium purchase";
  const disc = cfg.student_discount;
  const discScope = disc.scope === "every_payment" ? "every" : "their first";

  const map: Record<string, string> = {
    rate: rateStr,
    minWithdrawal: naira(cfg.min_withdrawal_kobo),
    maxDailyWithdrawal: naira(cfg.max_daily_withdrawal_kobo),
    qualifyDetail: (QUALIFY_LABEL[cfg.qualify_on] ?? QUALIFY_LABEL.first_test).detail,
    qualifyShort: (QUALIFY_LABEL[cfg.qualify_on] ?? QUALIFY_LABEL.first_test).short,
    premiumRate: premRate,
    premiumScope: premScope,
    discountPct: String(disc.pct ?? 10),
    discountScope: discScope,
    questions: cfg.stats.questions.toLocaleString("en-NG"),
    subjects: cfg.stats.subjects.toLocaleString("en-NG"),
    studyItems: cfg.stats.study_items.toLocaleString("en-NG"),
  };

  return text.replace(/\{(\w+)\}/g, (match, k: string) => (k in map ? map[k]! : match));
}
