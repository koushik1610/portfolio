// Canonical public stat table for koushik.io.
//
// This file previously also carried `statSets` / `getCurrentStats()` — four
// rotating StatItem sets with a second, uncanonical stat vocabulary. It had
// ZERO consumers (fully tree-shaken, never rendered) and sat above the
// canonical table, so anyone opening this file read the wrong one first.
// Deleted 2026-08. Its one figure not represented below, the 50+
// baselines line, was carried over as `baselines`.

/* ─────────────────────────────────────────────────────────────────────────────
   CANONICAL STAT TABLE — single source of truth
   Added 2026-08 during the hero rework. Before this, the only place these
   strings lived in shipped code was inside individual theme components, and
   the three themes carrying the fullest set (route, coverage, ide) are being
   retired. Four net-new themes authored from a gitignored planning doc, with
   nothing checking them against public/llms.txt, is how a scrubbed internal
   figure gets reintroduced by accident.

   Every value here is a PUBLIC figure and matches public/llms.txt. Values obey
   the 2026-07-01 number policy: GOAT is stated as a COUNT (32), never as a
   recall percentage; 1,400+ AWS accounts is the public CSPM detection scope,
   distinct from the 2,800+ AWS+GCP total.

   PROVENANCE PASS, 2026-08-29. Every figure below was re-checked against the
   primary sources on the work machine. Four did not survive unchanged, and each
   correction is recorded on the stat it belongs to. The rule that produced them:
   a number is publishable only if a reference or a reader could check it and
   find the same thing. `securityReviews`, `costPerRun`, `escalationPaths`, and
   `toxicCombinations` all failed that test as previously written.

   Themes MUST read stat strings from here rather than inlining them.
───────────────────────────────────────────────────────────────────────────── */

export interface CanonicalStat {
  /** The figure exactly as it must render. Safe to pass to <CountUp value=…>. */
  value: string;
  /** Short unit label. Stays VISIBLE beside a CountUp, never aria-hidden. */
  label: string;
  /** One sentence of context. Required: a bare number is not credible alone. */
  context: string;
}

export const STATS = {
  /* REFRESHED 2026-10-31 against Ascend master v7 (locked 2026-10-31). Removed:
     cloudAccounts "2,800+" (the master never states it), knowledgeNodes "1,700+"
     (the review corpus it describes is a never-ship item), and baselines "50+"
     (on the master's never_ship list as unsourced). Added: the AWS toxic-combination count, the
     CYR3CON team of up to 7, and the engineering / cloud-security year split. */
  awsDetectionScope: {
    value: "1,400+",
    label: "AWS accounts",
    context: "Covered by the AWS security baseline I own.",
  },
  signatures: {
    value: "200+",
    label: "cloud detections",
    context: "Python checks on AWS configuration. Each finding names the resource and the fix.",
  },
  agentControls: {
    value: "16",
    label: "AI-agent controls",
    context: "For an AI-agent runtime: identity, memory, tools and logging.",
  },
  awsToxicCombinations: {
    /* 2026-12-24, owner: 20+ in total. Not all of them come from pathfinding.cloud,
       so no sentence may say they do. */
    value: "20+",
    label: "AWS toxic combinations",
    context: "Separate AWS findings that form one attack path together, with documented paths from Datadog's public pathfinding.cloud catalog included.",
  },
  securityReviews: {
    /* 100+ is the honest tier from the 2026-08-29 counting rule. Never 150+. No start
       year since 2026-12-10: "since 2021" came before the Yahoo role, February 2022. */
    value: "100+",
    label: "architecture reviews",
    context: "Cloud security architecture reviews since February 2022, covering every business unit.",
  },
  mcpBaselines: {
    /* 2026-12-09, owner's work profile: 600+ controls live in production since November
       2026. "Every trial" is withdrawn: the first production test was 0 of 24. */
    value: "600+",
    label: "controls for coding agents",
    context: "AWS, GCP, Kubernetes, and Docker, live in production since November 2026. In production tests, coding agents looked them up unprompted in 0 of 24 sessions at first, and in 32 of 33 with the team's final design.",
  },
  severityTiers: {
    value: "3",
    label: "severity tiers",
    context: "The enforcement program's tiers, based on attacker gain. Each exception is written down with an expiry date.",
  },
  teamLed: {
    value: "7",
    label: "engineers led, at peak",
    context: "Team lead for the infrastructure and security teams at CYR3CON: sprint planning, project scoping, and mentoring.",
  },
  experience: {
    value: "10 years",
    label: "in engineering",
    context: "Nine of them in cloud security on AWS, from CYR3CON to Yahoo.",
  },
  cloudYears: {
    value: "9 years",
    label: "in cloud security",
    context: "Infrastructure and security at a threat-intelligence startup, then the AWS baseline at Yahoo.",
  },
} as const satisfies Record<string, CanonicalStat>;

export type StatKey = keyof typeof STATS;

/**
 * The theme-independent extractable floor. Every theme renders this once in a
 * visually hidden element inside <main>, so an agent or AI browsing extension
 * reading the DOM without llms.txt still gets the full story regardless of
 * which theme the week's rotation happens to serve.
 */
const S = STATS;
export const SR_SUMMARY =
  "Koushik Kotamraju is a Principal Technical Security Engineer at Yahoo, on the cloud security team (the Paranoids). " +
  `${S.experience.value} in engineering, ${S.cloudYears.value} of them in cloud security on AWS. ` +
  `He owns the AWS security baseline, ${S.signatures.value} detections across ${S.awsDetectionScope.value} AWS accounts, and designed its enforcement program for high-severity findings. ` +
  `He proposed and built MCP tools that serve ${S.mcpBaselines.value} AWS, GCP, Kubernetes, and Docker controls to AI coding agents, and wrote ${S.agentControls.value} controls for an AI-agent runtime. ` +
  `He built a correlation engine that joins AWS findings into attack paths, ${S.awsToxicCombinations.value} combinations (validated, not rolled out yet), and a pipeline that drafts controls from new attack research for human review. ` +
  `He has led ${S.securityReviews.value} cloud security architecture reviews, and earlier led infrastructure and security teams of up to ${S.teamLed.value} engineers at CYR3CON. ` +
  "He is open to Principal and Staff security engineering roles and to cloud security management.";

/** The home page meta description. Other routes set their own in app/. */
export const SITE_DESCRIPTION =
  `Principal security engineer at Yahoo. Owns the AWS security baseline, with ${S.signatures.value} detections across ${S.awsDetectionScope.value} accounts, and builds security controls for AI agents.`;
