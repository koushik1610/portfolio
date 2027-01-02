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
   summary of master v10. */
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
        "I own the AWS controls and the 200+ detections that check them across 1,400+ accounts. I designed the enforcement program: high-severity findings become tickets, with deadlines based on what an attacker would gain. Exceptions are written and expire.",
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
        "I proposed and built MCP tools that serve 600+ cloud security controls to coding agents. In production tests, lookups went from 0 of 24 sessions to 32 of 33 with the team's final design.",
      full:
        "MCP tools that serve 600+ AWS, GCP, Kubernetes and Docker controls to coding agents. I proposed them and wrote the production version. In production tests, agents went from looking them up in 0 of 24 sessions to 32 of 33 with the team's final design.",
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
        "Joins AWS findings that are exploitable together, such as IMDSv1 on an instance with an over-privileged role, where an SSRF exposes the role's credentials. Covers 20+ combinations, some from Datadog's public pathfinding.cloud catalog. Validated, not rolled out yet.",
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
        "I've led 100+ architecture reviews since February 2022. I built the workspace I run them in: it pulls live evidence, walks the control checklist and drafts the questions. I approve anything that goes out.",
      full:
        "I've led 100+ architecture reviews since February 2022. I built the workspace I run them in: it pulls live evidence, walks the control checklist and drafts the questions. I approve anything that goes out.",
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
        "An LLM pipeline that reads about two dozen security feeds a day and drafts AWS, GCP, Kubernetes and Docker controls for human review. A partner detection team adopted the design for their own workflow.",
      full:
        "An LLM pipeline that reads about two dozen security feeds a day and drafts AWS, GCP, Kubernetes and Docker controls for human review. A partner detection team adopted the design for their own workflow.",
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
export const CONTENT_REVISION = { label: "Rev. Jan 2027", master: "Master v10, January 2027" } as const;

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

/* Matches the `work` block of the master. CYR3CON is one entry from Dec 2017 with the
   intern period noted, as the master sets it. */
export const CAREER: ReadonlyArray<Role> = [
  {
    id: "yahoo-principal",
    org: "Yahoo, Cloud Security",
    title: "Principal Technical Security Engineer",
    period: "Oct 2026 – now",
    note: "Own the AWS security baseline and its 200+ detections. Released the MCP tools that serve our security controls to AI coding agents.",
    current: true,
  },
  {
    id: "yahoo-senior",
    org: "Yahoo, Cloud Security",
    title: "Senior Technical Security Engineer",
    period: "Feb 2022 – Sep 2026",
    note: "Took over the AWS baseline at month three. Designed the enforcement program for high-severity findings and led cloud architecture reviews for every business unit.",
  },
  {
    id: "cyr3con",
    org: "CYR3CON",
    title: "Cyber Security Architect, Team Lead",
    period: "Dec 2017 – Jan 2022",
    note: "Led infrastructure and security teams of up to 7 engineers. Designed the multi-account AWS foundation as code and ran the on-prem servers. Intern until April 2019.",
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

/* WHY THESE ARE IN THE SHARED LAYER RATHER THAN IN ONE THEME.
   PRODUCT.md says Staff hiring assesses scope, influence and judgment; that this
   site demonstrates scope well, asserts influence, and shows almost no judgment;
   and that judgment is the one of the three a portfolio is actually good at
   demonstrating. Twelve decision records existed and appeared on zero surfaces.

   The first-principles seat made the argument that settled where they live: if
   the judgment evidence sits in one theme, then five weeks out of seven
   `getThemeIndex` decides whether a stranger sees the single thing the site most
   needs to prove. So this is a rotation-wide requirement, not a theme feature.
   EVERY theme renders at least one decision record with its rejected
   alternative, the way every theme already carries the above-fold Email and
   Resume CTA.

   PROVENANCE. Every string below was parsed out of
   koushik-docs/extraction/extract-2026-08-29.md by script, not retyped, and each
   record carries the source id it came from. That file is the ceiling on what
   may be claimed. Do not edit these strings to read better: edit the extraction,
   re-run the parse, and keep the two in step.

   CLEARANCE. The extraction marks each record with the surfaces it is cleared
   for, and ten of the twelve were interview-and-post only. The owner reviewed
   the held records against CLAUDE.md section 7 on 2026-08-29 and cleared five
   more plus the miss. ITEM-2, 6, 7, 8 and 9 remain HELD: they render as title
   and problem, and nothing else. A held record is not a teaser. It is the
   sanitization policy being visible instead of pretended away, which is the
   honest presentation of a real constraint. */

export interface Decision {
  id: string;
  /** Source record in the extraction. Traceability, and it renders nowhere. */
  source: string;
  title: string;
  /** Held records render title and problem only. Never silently promote one. */
  published: boolean;
  problem: string;
  decided?: string;
  rejected?: string;
  /** The rejected option argued in its own favour. The hardest field to fake,
   *  and the reason the equal-weight presentation is honest rather than a
   *  rhetorical device. */
  whyTempting?: string;
  cost?: string;
  limitation?: string;
  /** Present only where it went worse than expected. */
  outcome?: string;
  wouldRedo?: string;
  /** Only text Koushik actually typed. Five survived verification across the
   *  whole extraction; four of them are here. Absent means restated, and a
   *  restated line must never be rendered inside quotation marks. */
  quote?: { text: string; fidelity: "verbatim" | "trimmed" };
}

export const DECISIONS: ReadonlyArray<Decision> = [
  {
    id: "d-01",
    source: "ITEM-1",
    title: "Freeze the tree before the run",
    published: true,
    problem: "A long serialized experiment was going to run out of a working directory that was still being edited. Any mid-run change would have split early sessions from late ones with nothing in the record to show it.",
    decided: "Copy the tree to a frozen snapshot first and run the arm out of the copy, leaving the working directory free.",
    rejected: "Snapshot after the run finished, which is what had been proposed and what the schedule assumed.",
    whyTempting: "A post-run snapshot captures the same files with one less step, and if nobody touches the tree during the run it is identical.",
    cost: "Two frozen trees now exist and have to be kept, and a bug found mid-run cannot be fixed in the arm that is running. The run either finishes with the bug in it or gets thrown away.",
    limitation: "The snapshot proves the code was constant. It proves nothing about the environment around it: model versions, upstream services, and network conditions are still free to move under a run that takes hours.",
    quote: { text: "Take it before, and run the arm from it.", fidelity: "trimmed" },
  },
  {
    id: "d-02",
    source: "ITEM-2",
    title: "Three verdicts, not two",
    published: false,
    problem: "A replication was going to be judged on whether one arm's confidence interval contained the other's point estimate. At that sample size the intervals were wide enough that almost any result would land inside one.",
  },
  {
    id: "d-03",
    source: "ITEM-3",
    title: "Deterministic scoring for suppression advice",
    published: true,
    problem: "Reviewers were approving and denying exception requests by cross-referencing a ticket system, a data warehouse, and a spreadsheet. The judgement was consistent only because the same small group made it.",
    decided: "Score each request with a deterministic engine over four signals, clamp the confidence so it can never read as certain in either direction, and hard-gate a set of control categories where an exception is never appropriate.",
    rejected: "Send the request and its history to a model and use the model's recommendation, which was the obvious build given every other pipeline in the same codebase already called one.",
    whyTempting: "The rules had to be derived by hand from a large corpus of historical tickets. A model would have absorbed that corpus directly and shipped in a fraction of the time.",
    cost: "The rule set is now a maintained artifact. Every time the control registry changes, the rules drift and have to be re-derived against the corpus by hand. Nothing about that is automatic.",
    limitation: "The engine only reproduces judgements that were already being made. It cannot recognize a request shape that has no precedent in the corpus, and on those it returns a low-confidence score rather than an abstention, which reads as weak evidence instead of no evidence.",
  },
  {
    id: "d-04",
    source: "ITEM-4",
    title: "Model as one source among five",
    published: true,
    problem: "A tool that reasons about relationships between identity objects cannot be built from pattern matching alone, and a tool built entirely on model output cannot be trusted with an access decision.",
    decided: "Treat the model as one of five detection sources, tag every finding with the source that produced it, and let the deterministic sources carry the findings that gate action.",
    rejected: "A single semantic pass over the whole configuration, which is simpler to build and reads better in a demonstration.",
    whyTempting: "One pass over everything catches cross-object relationships that per-object rules structurally cannot see, and that gap is the entire reason the tool exists.",
    cost: "Five sources have to be kept in agreement. The same finding can arrive from two of them and has to be reconciled, and the source-attribution field has to be maintained on every finding for the life of the tool.",
    limitation: "Findings from the deterministic sources reproduce exactly. The semantic source does not, so the tool as a whole is not reproducible run to run, and its own validation report says so.",
  },
  {
    id: "d-05",
    source: "ITEM-5",
    title: "Benchmark before trusting the tool",
    published: true,
    problem: "A security tool that reports findings has no way to tell a user whether an empty result means the environment is clean or the tool is broken.",
    decided: "Write the fixtures and the ground-truth file first, then measure the tool against them, and publish the blind spots alongside the result.",
    rejected: "Validate by running against real environments and having an engineer confirm the findings, which is how the adjacent tooling was validated.",
    whyTempting: "Real environments are free, already available, and produce findings that are obviously real. Synthetic fixtures have to be written, and someone has to decide what counts as a finding.",
    cost: "The fixtures are a second codebase. Every change to the detection path means re-running the benchmark and re-arguing the ground truth, and the ground-truth file is now a thing that can be wrong.",
    limitation: "The result measures coverage of the taxonomy that was encoded. It says nothing about classes that were never enumerated, and nothing about how the tool behaves on a real environment, which the validation report lists as untested.",
  },
  {
    id: "d-06",
    source: "ITEM-6",
    title: "Rotation under a hard platform cap",
    published: false,
    problem: "The platform's attack-path simulation only evaluates a bounded set of designated high-value resources, and the bound is a hard product limit. Above that size, most resources are never simulated at all.",
  },
  {
    id: "d-07",
    source: "ITEM-7",
    title: "Build the layer, do not wait",
    published: false,
    problem: "The platform generated the highest-signal data available and exposed it only through a console. No structured export, no cross-finding correlation, no history beyond the retention window.",
  },
  {
    id: "d-08",
    source: "ITEM-8",
    title: "Delete the first pipeline instead of hardening it",
    published: false,
    problem: "A security review of my own pipeline surfaced findings against a first-generation implementation that had already been superseded but was still in the repository, still deployable, and still carried embedded copies of control documents.",
  },
  {
    id: "d-09",
    source: "ITEM-9",
    title: "Unmasking a suppressed detection path",
    published: false,
    problem: "A shared policy-evaluation helper had a cleanup step that discarded one class of evaluation result when another matched. Under the platform's own evaluation semantics, that discard was wrong, and it was hiding real access.",
  },
  {
    id: "d-10",
    source: "ITEM-10",
    title: "Rewriting the experiment after bad rounds",
    published: true,
    problem: "An experiment testing whether a coding assistant would pull the right security control into context at the right moment produced rounds whose conclusions rested on assumptions that had not actually held during the runs.",
    decided: "Throw out the methodology document, rewrite it from what the failed rounds had shown, and re-run the experiment against simulated developer behaviour rather than against the tasks that had been convenient to script.",
    rejected: "Keep the existing runs, annotate the assumptions that did not hold, and report the result with caveats.",
    whyTempting: "The runs were already paid for. A caveated result is still a result, and the direction it pointed was the direction that had been expected.",
    cost: "Every round completed to that point stopped being usable evidence. The re-run cost the full compute again and pushed the report out by rounds, not days.",
    limitation: "Simulated developer behaviour is still simulated. The measure is how often the assistant retrieved the right control under prompts written to provoke it, which is an upper bound on what real developers, writing their own prompts, would trigger.",
    outcome: "The first methodology was wrong in a way that invalidated the conclusions rather than weakening them. Rounds that looked like progress were measuring conditions that had not occurred.",
    wouldRedo: "Write down, before the first round, the specific things that must be true during a run for the result to mean anything, and check those during the run instead of inferring them afterwards. This is the same lesson as ITEM-1 and ITEM-2, learned in the wrong order.",
    quote: { text: "based on what we learned, we made a lot of mistakes and assumed things that didnt happen", fidelity: "verbatim" },
  },
  {
    id: "d-11",
    source: "ITEM-11",
    title: "Keep the signal, narrow the check",
    published: true,
    problem: "A certificate-expiry control fired constantly on one class of certificate whose lifetime is shorter than the window the control measures. Those certificates are rotated automatically and sit inside the window permanently, by design.",
    decided: "Split the check by certificate class. The affected class passes only while renewal is demonstrably still running, and alerts if renewal has stalled.",
    rejected: "Exclude that certificate class from the control, which is what the noise was pushing everyone toward and what a suppression would have done in one line.",
    whyTempting: "The alerts were all false. Excluding the class removes every one of them immediately and nobody has to think about the control again.",
    cost: "A class-specific branch now lives in the detector permanently. It has to be understood by anyone who touches that control, and it depends on a property of the issuing system that could change without notice.",
    limitation: "The branch detects that renewal stopped. It does not detect that renewal is running but producing certificates that are wrong in some other way.",
    quote: { text: "This keeps the broken-renewal signal instead of blanket-suppressing.", fidelity: "verbatim" },
  },
  {
    id: "d-12",
    source: "ITEM-12",
    title: "One file per review",
    published: true,
    problem: "Each review was spread across several files in a folder. The authoritative state of a review was whichever file had been updated most recently, and nothing enforced that they agreed.",
    decided: "Collapse each review to a single authoritative file with fixed sections, and add placeholder sections for an integration that does not exist yet so the template does not need restructuring when it arrives.",
    rejected: "Keep the folder layout and add an index that tracks which file is current.",
    whyTempting: "The folder layout separates concerns cleanly, and an index is a smaller change than migrating every open review.",
    cost: "Every open review had to be migrated by hand. The single file also grows without bound over a long review, and the sections that were added for a future integration are dead weight until that integration exists, if it ever does.",
    limitation: "A single authoritative file makes the state consistent. It does not make it correct, and nothing validates that the evidence section still matches the ticket it was captured from.",
    quote: { text: "Add Slack integration placeholders now so future Slack MCP support can be incorporated without restructuring the template.", fidelity: "verbatim" },
  },
] as const;

export const publishedDecisions = () => DECISIONS.filter((d) => d.published);

/** A published record by id. Throws at module load on a missing or held id, so
 *  a theme that names a record cannot silently render a different one, and a
 *  record that is later held cannot leak its unpublished fields. */
export const decisionById = (id: string): Decision & Required<Pick<Decision, "decided" | "rejected">> => {
  const d = DECISIONS.find((x) => x.id === id);
  if (!d) throw new Error(`profile.ts: no decision "${id}". Ids: ${DECISIONS.map((x) => x.id).join(", ")}`);
  if (!d.published || !d.decided || !d.rejected) throw new Error(`profile.ts: decision "${id}" is held; only published records render.`);
  return d as Decision & Required<Pick<Decision, "decided" | "rejected">>;
};
export const heldDecisions = () => DECISIONS.filter((d) => !d.published);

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
