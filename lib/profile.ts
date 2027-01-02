import { STATS, type CanonicalStat } from "@/lib/stats";

/* ─────────────────────────────────────────────────────────────────────────────
   PROFILE — the shared content layer every theme reads from.

   WHY THIS EXISTS. On 2026-08-29 a provenance pass found seven published claims
   that no primary source supported. Correcting them meant editing eight hero
   files, `lib/resume.ts`, `lib/themes.ts`, `app/layout.tsx`, and `llms.txt`,
   because each theme had inlined its own paraphrase of the same fact. That is
   not eight bugs. It is one fact stored eight times, which is a data model
   problem wearing a copywriting costume. `lib/stats.ts` already solved it for
   numbers. This file does the same for the sentences around them.

   THE PART THAT ACTUALLY MATTERS: THE LENGTH LADDER.
   A single string per fact does not work, and pretending otherwise is why the
   copy drifted in the first place. Briefing needs roughly fifty characters in a
   table cell; Aethera needs four hundred in a feature panel. Given one string,
   a theme author writes a second one, and the second one is where the overclaim
   creeps back in. So every piece of prose here ships at three lengths, written
   together, saying the same thing:

     short   a label. Table cell, card subtitle, chip.
     medium  a card body. Project tile, station description, list item.
     full    a paragraph. Feature panel, expanded section.

   Writing them together is the whole mechanism. A correction lands on one
   object and all three tiers move, because they are in the same edit.

   THE BUDGETS ARE ENFORCED, NOT SUGGESTED. `assertProse` runs at module load in
   development and throws on an over-length tier. A comment asking for fifty
   characters gets a hundred and twenty the first time someone is in a hurry,
   and the layout breaks somewhere nobody is looking. A throw does not.

   WHAT DOES NOT LIVE HERE. Numbers stay in `lib/stats.ts`, which is imported
   rather than duplicated: a project cites its figure by reference, so the stat
   table stays the only place a number is written down. Resume bullets stay in
   `lib/resume.ts`, which is a different document with different length rules and
   one consumer. Theme-specific framing (an RFC's requirements language, an IDE's
   syntax tokens) stays in its theme, because it is voice, not fact.

   PROVENANCE. Every claim below traces to koushik-docs/extraction/, which is the
   ceiling on what may be said, not a starting point to build on.
───────────────────────────────────────────────────────────────────────────── */

/** One fact at three lengths, written together so a correction cannot land on
 *  only one of them. */
export interface Prose {
  /** ≤ 64 chars. A label: table cell, card subtitle, chip. */
  short: string;
  /** ≤ 220 chars. A card body: project tile, station description. */
  medium: string;
  /** ≤ 480 chars. A paragraph: feature panel, expanded section. */
  full: string;
}

const BUDGET = { short: 64, medium: 220, full: 480 } as const;

/* Dev-only, and deliberately a throw rather than a warning. An over-length tier
   does not fail visibly: it wraps to a fourth line, pushes a grid row, and looks
   like a CSS bug three themes away from the string that caused it. */
function assertProse(where: string, p: Prose): Prose {
  if (process.env.NODE_ENV !== "production") {
    for (const tier of ["short", "medium", "full"] as const) {
      const n = p[tier].length;
      if (n > BUDGET[tier]) {
        throw new Error(
          `profile.ts — ${where}.${tier} is ${n} chars, over the ${BUDGET[tier]} budget. ` +
            `Tighten it rather than raising the budget: the budget is what keeps the ` +
            `three tiers genuinely different lengths instead of three copies of the same ` +
            `paragraph.`
        );
      }
    }
  }
  return p;
}

/* ── Identity ────────────────────────────────────────────────────────────── */

/* The wording the owner approved on 2027-01-01 after a council review: trade names
   for systems, one fact per sentence, no mottos. Every sentence restates a bullet or
   summary of master v11. */
export const IDENTITY = {
  name: "Koushik Kotamraju",
  /* The HR title. The master's `label` is the short form for resume headers. */
  title: "Principal Technical Security Engineer",
  shortTitle: "Principal Security Engineer",
  employer: "Yahoo",
  team: "Paranoids",
  /* The hero sentence, then the line under it. Together they are the approved first
     line. A place with room for one sentence only uses `intro`. */
  lede: "Principal security engineer at Yahoo.",
  method: "I own the AWS security baseline across 1,400+ accounts and build security tooling for AI coding agents.",
  intro: "Principal security engineer at Yahoo. I\u00a0own the AWS security baseline across 1,400+ accounts and build security tooling for AI coding agents.",
  bio: assertProse("IDENTITY.bio", {
    short: "Cloud security: the AWS baseline, reviews and AI-agent controls.",
    medium:
      "I've spent ten years in engineering, nine of them in cloud security. I also review cloud architecture across the company. Since 2026 I've worked on AI agents too: runtime controls, and MCP tools for coding agents.",
    full:
      "I've spent ten years in engineering, nine of them in cloud security. At Yahoo I own the AWS security baseline: which detections ship, when they're enforced and when they retire. I also review cloud architecture across the company. Since 2026 I've worked on AI agents too: controls for their runtime, and MCP tools that give coding agents our security requirements.",
  }),
  openTo: "Principal and Staff security engineering roles, and cloud security management",
} as const;

/* The labels of the "In a hurry?" panel (components/HurryPanel.tsx). */
export const HURRY = {
  control: "In a hurry?",
  close: "Close",
  resume: "Résumé",
  projects: "Top projects",
  now: "Currently",
  before: "Previously",
} as const;

/* ── Contact ─────────────────────────────────────────────────────────────── */

export interface ContactLink {
  /** Short key. Themes render this as the label column. A closed set, so
   *  renaming one fails where its icon is mapped instead of losing the icon. */
  k: "Email" | "LinkedIn" | "GitHub";
  /** Display value. Never the raw URL where a handle reads better. */
  v: string;
  href: string;
  /** External links need rel/target; mailto does not. */
  ext: boolean;
}

export const CONTACT: ReadonlyArray<ContactLink> = [
  { k: "Email", v: "koushik.kotamraju1610@gmail.com", href: "mailto:koushik.kotamraju1610@gmail.com", ext: false },
  { k: "LinkedIn", v: "in/koushikkotamraju", href: "https://www.linkedin.com/in/koushikkotamraju/", ext: true },
  { k: "GitHub", v: "github.com/koushik1610", href: "https://github.com/koushik1610", ext: true },
] as const;

export const EMAIL = CONTACT[0].v;
export const EMAIL_HREF = CONTACT[0].href;

/** Canonical availability copy. Targets the role rather than stating a status. */
export const AVAILABILITY = "Open to Principal and Staff security roles, and security management";

/* ── Photographs ─────────────────────────────────────────────────────────── */

/* The real images of him. Themes that carry a portrait read it from here so
   alt text is written once. */
export const PORTRAITS = {
  photo: { src: "/profile.jpeg", alt: "Koushik Kotamraju", width: 724, height: 1086 },
  /* The same photograph with the background removed (macOS Vision person mask,
     made locally, 2026-11-20), cropped to the figure. Transparent WebP. */
  cutout: { src: "/profile-cutout.webp", alt: "Koushik Kotamraju", width: 658, height: 754 },
} as const;

/* ── Projects ────────────────────────────────────────────────────────────── */

/** How much of the thing exists. Never flatten `progress` into `shipped`. */
export type BuildStatus = "shipped" | "partial" | "progress";

export interface Project {
  id: string;
  name: string;
  shortName?: string;
  /** What it is, at three lengths. */
  prose: Prose;
  /** The canonical figure this project is known by, by reference. Absent when
   *  the project has no figure of its own: borrowing a neighbour's is how a
   *  number ends up describing the wrong system. */
  stat?: CanonicalStat;
  statLabel?: string;
  stack: ReadonlyArray<string>;
  status: BuildStatus;
  /** Where the honest answer is not "it works". Never silently dropped. */
  caveat?: string;
}

/* Ordered by what a hiring manager should meet first (council review, approved
   2027-01-01): what he owns, then the AI-agent work, then the engine, the reviews and
   the pipeline. `full` is the approved text. `medium` is cut from the same sentences
   where the text is over the budget. */
export const PROJECTS: ReadonlyArray<Project> = [
  {
    id: "baseline", // PR1, Y4
    name: "AWS security baseline and enforcement",
    shortName: "AWS baseline",
    prose: assertProse("PROJECTS.baseline", {
      short: "200+ detections across 1,400+ AWS accounts.",
      medium:
        "I own the AWS controls and the 200+ detections that check them. I designed the enforcement program: high-severity findings become tickets, with deadlines based on what an attacker would gain. Exceptions expire.",
      full:
        "I own the AWS controls and the 200+ detections that check them across 1,400+ accounts. I designed the enforcement program: high-severity findings become tickets, with deadlines based on what an attacker would gain. Each exception is written down with an expiry date.",
    }),
    stat: STATS.awsDetectionScope,
    stack: ["AWS", "Python", "IAM", "CSPM"],
    status: "shipped",
  },
  {
    id: "security-mcp", // PR8
    name: "Security controls for AI coding agents",
    shortName: "Controls for coding agents",
    prose: assertProse("PROJECTS.security-mcp", {
      short: "MCP tools serving 600+ security controls to coding agents.",
      medium:
        "I proposed and built MCP tools that serve 600+ security controls to coding agents. In production tests, agents looked them up unprompted in 0 of 24 sessions at first, and in 32 of 33 with the team's final design.",
      full:
        "MCP tools that serve 600+ AWS, GCP, Kubernetes and Docker controls to coding agents. I proposed them and wrote the production version. They're on by default for everyone on the company's MCP gateway. In production tests, agents looked them up unprompted in 0 of 24 sessions at first, and in 32 of 33 with the team's final design.",
    }),
    stat: STATS.mcpBaselines,
    stack: ["MCP", "Claude", "Evals", "Terraform"],
    status: "shipped",
  },
  {
    id: "agent-controls", // PR11
    name: "Security controls for an AI-agent runtime",
    shortName: "AI-agent runtime controls",
    prose: assertProse("PROJECTS.agent-controls", {
      short: "16 controls for identity, memory, tools and logging.",
      medium:
        "I wrote 16 AWS controls for an AI-agent runtime, covering identity, memory, tools and logging. I also ran a security workshop on the runtime with the cloud provider's engineers.",
      full:
        "I wrote 16 AWS controls for an AI-agent runtime, covering identity, memory, tools and logging. I also ran a security workshop on the runtime with the cloud provider's engineers.",
    }),
    stat: STATS.agentControls,
    stack: ["AWS", "AI agents", "Identity", "Logging"],
    status: "shipped",
  },
  {
    id: "toxic-combinations", // PR7
    name: "AWS attack path correlation",
    shortName: "Attack path correlation",
    prose: assertProse("PROJECTS.toxic-combinations", {
      short: "Joins AWS findings into attack paths. Not rolled out yet.",
      medium:
        "Joins AWS findings that are exploitable together, such as IMDSv1 on an instance with an over-privileged role. 20+ combinations, some from Datadog's public pathfinding.cloud catalog. Validated, not rolled out yet.",
      full:
        "Joins AWS findings that are exploitable together, such as IMDSv1 on an instance with an over-privileged role, where an SSRF would expose the role's credentials. Covers 20+ combinations, some from Datadog's public pathfinding.cloud catalog. Validated, not rolled out yet.",
    }),
    stat: STATS.awsToxicCombinations,
    statLabel: "AWS combinations",
    stack: ["AWS", "IAM", "Attack paths"],
    status: "partial",
    caveat: "Validated, not rolled out yet.",
  },
  {
    id: "review-assistant", // Y6, PR3
    name: "Cloud security architecture reviews",
    shortName: "Architecture reviews",
    prose: assertProse("PROJECTS.review-assistant", {
      short: "100+ reviews since 2022, and the tooling I run them in.",
      medium:
        "I've led 100+ architecture reviews since February 2022. I now run them in a workspace I built: it pulls live evidence, walks the control checklist and drafts the questions. I approve anything that goes out.",
      full:
        "I've led 100+ architecture reviews since February 2022. I now run them in a workspace I built: it pulls live evidence, walks the control checklist and drafts the questions. I approve anything that goes out.",
    }),
    stat: STATS.securityReviews,
    stack: ["Claude Code", "Guardrails", "Human approval"],
    status: "shipped",
  },
  {
    id: "attack-research-pipeline", // PR2m
    name: "Draft controls from attack research",
    shortName: "Attack research",
    prose: assertProse("PROJECTS.attack-research-pipeline", {
      short: "Drafts cloud controls from new attack research.",
      medium:
        "I built an LLM pipeline that reads about two dozen security feeds a day and drafts AWS, GCP, Kubernetes and Docker controls for human review. A partner detection team adopted the design for their own workflow.",
      full:
        "I built an LLM pipeline that reads about two dozen security feeds a day and drafts AWS, GCP, Kubernetes and Docker controls for human review. A partner detection team adopted the design for their own workflow.",
    }),
    stack: ["Python", "LLM pipelines", "Human review"],
    status: "shipped",
  },
] as const;

/* The attack-research pipeline as its stages, restated from
   PROJECTS.attack-research-pipeline (PR2, PR2m) and nothing else. It has no cycle
   times and no rates on purpose: none are published, so a theme that animates
   it must say its timings are illustrative. */
export const PIPELINE_STAGES = [
  { id: "bulletins", plate: "Bulletins", title: "Bulletins come in", text: "Public bulletins and research blogs, read for new AWS, GCP, Docker, and Kubernetes attack techniques." },
  { id: "triage", plate: "Triage", title: "A cheap model triages", text: "It sorts what came in, so only new attack techniques move down the line." },
  { id: "analysis", plate: "Analysis", title: "A stronger model analyzes", text: "It turns each technique into a draft baseline control." },
  { id: "review", plate: "Human review", title: "Every draft waits for a human", text: "Nothing becomes a control until a person has reviewed it." },
  { id: "controls", plate: "Draft controls", title: "Draft controls come out", text: "A partner detection team adopted the staged design for their own workflow." },
] as const;

/** The revision every surface was written against. */
export const CONTENT_REVISION = { label: "Rev. Jan 2027", master: "Master v11, January 2027" } as const;

export const projectById = (id: string): Project => {
  const p = PROJECTS.find((x) => x.id === id);
  if (!p) throw new Error(`profile.ts: no project "${id}". Ids: ${PROJECTS.map((x) => x.id).join(", ")}`);
  return p;
};

/* ── Career ──────────────────────────────────────────────────────────────── */

export interface Role {
  id: string;
  org: string;
  title: string;
  /** En-dash range, matching lib/resume.ts. */
  period: string;
  note: string;
  current?: boolean;
}

/* Matches the `work` block of the master. CYR3CON is two entries, because the
   intern and architect titles have their own dates. */
export const CAREER: ReadonlyArray<Role> = [
  {
    id: "yahoo-principal",
    org: "Yahoo, Cloud Security",
    title: "Principal Technical Security Engineer",
    period: "Oct 2026 – now",
    note: "Own the AWS security baseline and its 200+ detections. Released the MCP tools that serve our security controls to AI coding agents, on by default for everyone on the company's MCP gateway.",
    current: true,
  },
  {
    id: "yahoo-senior",
    org: "Yahoo, Cloud Security",
    title: "Senior Technical Security Engineer",
    period: "Feb 2022 – Sep 2026",
    note: "Took over the AWS baseline three months after joining. Designed the enforcement program for high-severity findings and led cloud architecture reviews for every business unit.",
  },
  {
    id: "cyr3con",
    org: "CYR3CON",
    title: "Cyber Security Architect, Team Lead",
    period: "May 2019 – Jan 2022",
    note: "Led infrastructure and security teams of up to 7 engineers. Designed the multi-account AWS foundation as code and ran the on-prem servers.",
  },
  {
    id: "cyr3con-intern",
    org: "CYR3CON",
    title: "Cloud Infrastructure and Security Intern",
    period: "Dec 2017 – Apr 2019",
    note: "Worked there during my M.S. at Arizona State University, and stayed on as architect.",
  },
  {
    id: "infosys",
    org: "Infosys",
    title: "Systems Engineer",
    period: "Dec 2015 – May 2017",
    note: "Built partner data integrations on Dell Boomi for a US logistics client.",
  },
] as const;

/* ── Decision records ────────────────────────────────────────────────────── */

/* Every theme shows one of these three. Hiring at staff level and above assesses
   judgment, and a choice with its rejected option and its cost is the evidence a
   portfolio can give. They live here so that the evidence does not depend on which
   theme the visitor gets. The owner approved the text on 2027-01-01. Do not reword a
   record in a theme. */

export interface Decision {
  id: "certificates" | "exceptions" | "experiment";
  title: string;
  problem: string;
  decided: string;
  rejected: string;
  cost: string;
}

export const DECISIONS: ReadonlyArray<Decision> = [
  {
    id: "certificates",
    title: "Narrowing a noisy certificate check",
    problem: "A certificate-expiry control fired constantly on certificates that rotate automatically and always sit inside its window.",
    decided: "I split the check by certificate class: that class passes only while renewal is running, and alerts if it stalls.",
    rejected: "Excluding the class was a one-line fix, and it would have hidden stalled renewals.",
    cost: "A permanent branch that depends on how the issuing system behaves.",
  },
  {
    id: "exceptions",
    title: "Fixed rules for exception requests",
    problem: "Reviewers judged exception requests by checking a ticket system, a data warehouse and a spreadsheet.",
    decided: "I built a rules engine that scores four signals and blocks exceptions for some control categories.",
    rejected: "Asking a model would have shipped much sooner.",
    cost: "When the control registry changes, the rules are re-derived by hand, and an unfamiliar request gets a low score when it should get none.",
  },
  {
    id: "experiment",
    title: "Throwing out a flawed experiment",
    problem: "I was testing whether a coding assistant looks up the right security control. The early rounds rested on assumptions that had not held.",
    decided: "I rewrote the method and ran it again with simulated developer behavior.",
    rejected: "Keeping the old runs with caveats was cheaper.",
    cost: "I lost every completed round and paid for the compute twice.",
  },
] as const;

/** A record by id. Throws at module load on an unknown id. */
export const decisionById = (id: Decision["id"]): Decision => {
  const d = DECISIONS.find((x) => x.id === id);
  if (!d) throw new Error(`profile.ts: no decision "${id}". Ids: ${DECISIONS.map((x) => x.id).join(", ")}`);
  return d;
};

/* ── Depth boundaries ────────────────────────────────────────────────────── */

/* The limits, in his own framing, said out loud rather than left for an
   interviewer to discover twenty minutes in. PRODUCT.md's rule is show, do not
   assert; this is the same rule applied to what he cannot do.

   Rendered WITHOUT a recovery sentence, and that is load-bearing. The
   extraction's note on D1 is explicit: a recovery sentence about how quickly he
   learns is what turns an honest limitation into an excuse. Do not add one, and
   do not soften "that is not me". */

export interface Boundary { id: string; source: string; text: string; }

export const BOUNDARIES: ReadonlyArray<Boundary> = [
  { id: "containers", source: "D1", text: "My container work is centred on the managed non-Kubernetes scheduler: control authorship, task-role escalation paths, registry hygiene, and admission control at the platform level. Kubernetes I have authored controls for and reviewed as an architecture, but I have not operated a cluster in production. If the role needs someone who has run Kubernetes at scale, that is not me, and I would rather say that now than in month two." },
  { id: "detection", source: "D2", text: "I build posture evaluation, not detection and response. My detections evaluate configuration state on a schedule and produce compliance findings, and my identity work reasons about effective permissions statically. Where I cross into behaviour it is retrospective and query-driven: correlating what a principal was granted against what it actually called, and validating whether an alert's claim is consistent with the trust relationships in the account. I have not built streaming detection, I have not carried a detection and response pager, and I do not claim time-to-detect as a metric I own. What I do own is the question of whether a control is enforceable, whether its detection is correct, and whether its findings reach anyone." },
] as const;
