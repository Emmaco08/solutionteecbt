// Admin navigation (same groups as the approved prototype, design-spec §7).
// `soon` items belong to later phases and are shown greyed out so the map is honest about what exists.
export type NavItem = { href: string; label: string; icon: string; soon?: string; roles?: ("super_admin" | "admin" | "editor" | "teacher" | "tutor")[] };
export type NavGroup = { label: string; items: NavItem[] };

const ADMINS = ["super_admin", "admin"] as NavItem["roles"];

export const NAV: NavGroup[] = [
  { label: "Overview", items: [{ href: "/admin", label: "Dashboard", icon: "SquaresFour" }] },
  {
    label: "Content",
    items: [
      { href: "/admin/questions", label: "Question bank", icon: "Database" },
      { href: "/admin/import", label: "CSV import", icon: "FileCsv" },
      { href: "/admin/passages", label: "Passages", icon: "Article" },
      { href: "/admin/exams", label: "Exams & years", icon: "Exam" },
      { href: "/admin/blueprints", label: "Blueprints", icon: "Strategy", roles: ["super_admin", "admin", "editor"] },
      { href: "/admin/news", label: "News", icon: "Newspaper" },
      { href: "/admin/notifications", label: "Notifications", icon: "BellRinging", roles: ["super_admin", "admin", "editor"] },
      { href: "/admin/study", label: "Study content", icon: "Books" },
      { href: "/admin/qotd", label: "Question of the day", icon: "Lightbulb", roles: ["super_admin", "admin", "editor"] },
      { href: "/admin/classes", label: "Online classes", icon: "ChalkboardTeacher", roles: ["super_admin", "admin", "editor"] },
      { href: "/admin/careers", label: "Careers", icon: "Briefcase", roles: ["super_admin", "admin", "editor"] },
      { href: "/admin/motivation", label: "Daily motivation", icon: "Quotes", roles: ["super_admin", "admin", "editor"] },
      { href: "/admin/challenges", label: "Challenges & events", icon: "Trophy", roles: ["super_admin", "admin", "editor"] },
      { href: "/admin/games", label: "Games", icon: "GameController", roles: ["super_admin", "admin", "editor"] },
    ],
  },
  {
    label: "Students",
    items: [
      { href: "/admin/users", label: "Users", icon: "Users", roles: ADMINS },
      { href: "/admin/leaderboard", label: "Leaderboard", icon: "Ranking", roles: ADMINS },
      { href: "/admin/badges", label: "Badges", icon: "Medal", roles: ADMINS },
      { href: "/admin/xp", label: "XP & streaks", icon: "Coins", roles: ADMINS },
      { href: "/admin/referrals", label: "Referrals", icon: "Gift", roles: ADMINS },
      { href: "/admin/fraud", label: "Fraud & bans", icon: "ShieldWarning", roles: ADMINS },
      { href: "/admin/safety", label: "Safety checks", icon: "ShieldWarning", roles: ADMINS },
      { href: "/admin/ai-safety", label: "AI safety", icon: "Robot", roles: ADMINS },
      { href: "/admin/tutors", label: "Tutor requests", icon: "ChatsCircle", roles: ADMINS },
      { href: "/admin/community", label: "Community", icon: "ChatsTeardrop", roles: ADMINS },
      { href: "/admin/community/feed", label: "Community feed", icon: "Users", roles: ["super_admin", "admin", "editor", "teacher"] },
      { href: "/admin/ratings", label: "App ratings", icon: "Star", roles: ADMINS },
    ],
  },
  {
    label: "Money",
    items: [
      { href: "/admin/plans", label: "Plans & prices", icon: "SlidersHorizontal", roles: ADMINS },
      { href: "/admin/payments", label: "Payments", icon: "Receipt", roles: ADMINS },
      { href: "/admin/payments/settings", label: "Payment settings", icon: "ToggleRight", roles: ADMINS },
      { href: "/admin/ads", label: "Ads", icon: "Megaphone", roles: ADMINS },
      { href: "/admin/ads/campaigns", label: "Brand ads", icon: "Storefront", roles: ADMINS },
      { href: "/admin/codes", label: "Redeem codes", icon: "Ticket", roles: ADMINS },
      { href: "/admin/partners", label: "Partnering Hub", icon: "Handshake", roles: ADMINS },
      { href: "/admin/winners", label: "Winners & payouts", icon: "Trophy", roles: ADMINS },
    ],
  },
  {
    label: "App control",
    items: [
      { href: "/admin/access", label: "Free vs Premium", icon: "Scales", roles: ADMINS },
      { href: "/admin/content-access", label: "How content opens", icon: "Scales", roles: ADMINS },
      { href: "/admin/onboarding", label: "Onboarding", icon: "DeviceMobile", roles: ADMINS },
      { href: "/admin/tabs", label: "Tabs manager", icon: "Layout", roles: ADMINS },
      { href: "/admin/ai", label: "AI tutor", icon: "Sparkle", roles: ADMINS },
      { href: "/admin/website", label: "Website", icon: "Storefront", roles: ADMINS },
      { href: "/admin/partners/cms", label: "Partner Hub CMS", icon: "Layout", roles: ADMINS },
      { href: "/admin/settings", label: "Flags & settings", icon: "ToggleRight", roles: ADMINS },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/admin/staff", label: "Staff", icon: "IdentificationBadge", roles: ADMINS },
      { href: "/admin/emails", label: "Emails", icon: "EnvelopeSimple", roles: ADMINS },
      { href: "/admin/audit", label: "Audit log", icon: "ListChecks", roles: ADMINS },
    ],
  },
];

export const QUICK_ACTIONS = [
  { href: "/admin/questions/new", label: "New question", icon: "PlusCircle" },
  { href: "/admin/import", label: "Import questions from CSV", icon: "FileCsv" },
  { href: "/admin/news/new", label: "Post news", icon: "Newspaper" },
  { href: "/admin/exams", label: "Publish a year", icon: "Exam" },
  { href: "/admin/users", label: "Find a student", icon: "MagnifyingGlass" },
  { href: "/admin/settings", label: "Maintenance mode", icon: "Wrench" },
];

export function findNav(pathname: string) {
  let best: { group: string; item: NavItem } | null = null;
  for (const g of NAV)
    for (const it of g.items)
      if (!it.soon && (pathname === it.href || (it.href !== "/admin" && pathname.startsWith(it.href + "/")) || pathname === it.href))
        if (!best || it.href.length > best.item.href.length) best = { group: g.label, item: it };
  return best ?? { group: "Overview", item: NAV[0]!.items[0]! };
}
