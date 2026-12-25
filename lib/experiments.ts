import { THEME_SLUGS } from "@/lib/themes";

/* The builds on /experiments/. Public repositories only, and only what has run.
   Every figure was read from the linked source on CHECKED. Re-check the link
   before you change a sentence, and write "Not measured" where no result
   exists. Kept apart from lib/profile.ts so the themes' copy budgets are not
   touched by this page. */

export const CHECKED = "December 24, 2026";

export interface Source {
  label: string;
  href: string;
}

export interface Note {
  text: string;
  sources?: ReadonlyArray<Source>;
}

export interface Experiment {
  id: string;
  name: string;
  repo: string;
  does: string;
  evidence: Note;
  limit: Note;
  speed: Note;
  cost: Note;
}

const GH = "https://github.com/koushik1610";

export const EXPERIMENTS: ReadonlyArray<Experiment> = [
  {
    id: "ascend",
    name: "Ascend",
    repo: `${GH}/ascend`,
    does: "A job search pipeline that runs inside Claude Code. From a LinkedIn export and a résumé it builds a ranked job queue, tailored résumés and interview prep. A linter blocks invented numbers.",
    evidence: {
      text: "The CI run on main from December 24, 2026 passed. Its log marks more than 600 checks as passing.",
      sources: [
        { label: "CI run", href: `${GH}/ascend/actions/runs/51724945789` },
        { label: "Smoke tests", href: `${GH}/ascend/blob/main/tests/smoke.py` },
      ],
    },
    limit: {
      text: "The first real run counted only as partial. It reused a locked master résumé, built no interview packet and never tested an interrupted run. The two remaining validation runs are still open.",
      sources: [{ label: "Sign-off log", href: `${GH}/ascend/blob/main/docs/roadmap.md#path-to-v10` }],
    },
    speed: {
      text: "The README puts a full run at 1 to 3 hours of agent time.",
      sources: [{ label: "Status and costs", href: `${GH}/ascend#status-and-costs` }],
    },
    cost: { text: "A large share of one Claude Pro session. Dollar cost: not measured." },
  },
  {
    id: "ai-toolkit",
    name: "ai-toolkit",
    repo: `${GH}/ai-toolkit`,
    does: "My Claude Code setup as a repository: review councils, a hook that blocks destructive commands, a status line and project scaffolding. An install script links it into place.",
    evidence: {
      text: "18 shell tests cover the installer, the hook and the status line. They passed in CI, and passed again on December 24, 2026.",
      sources: [
        { label: "CI test job", href: `${GH}/ai-toolkit/actions/runs/28306296532/job/83862905635` },
        { label: "Tests", href: `${GH}/ai-toolkit/tree/main/tests` },
      ],
    },
    limit: {
      text: "The latest CI run on main, from June 28, 2026, is red because the shellcheck job fails. The same command passes locally with ShellCheck 0.12.0, and that difference is not fixed yet. How often the councils are right: not measured.",
      sources: [{ label: "Failing job", href: `${GH}/ai-toolkit/actions/runs/28306296532/job/83862905642` }],
    },
    speed: { text: "Not measured." },
    cost: { text: "Not measured. It runs on the tokens of the Claude Code session it is part of." },
  },
  {
    id: "portfolio",
    name: "This site",
    repo: `${GH}/portfolio`,
    does: `A static portfolio with ${THEME_SLUGS.length} themes, built with AI coding agents. Scripts check the themes for leaking styles, known signs of generated design and pages that render blank.`,
    evidence: {
      text: "Every push to main runs the unit tests and the static build before it deploys. The run for December 24, 2026 passed.",
      sources: [
        { label: "Deploy run", href: `${GH}/portfolio/actions/runs/51722144392` },
        { label: "Theme check", href: `${GH}/portfolio/blob/main/scripts/check-themes.mjs` },
        { label: "Render test", href: `${GH}/portfolio/blob/main/scripts/smoke.mjs` },
      ],
    },
    limit: {
      text: "My AI review council scored all eleven themes then live at about 90, and they still looked unpolished. The score is now only a floor. The theme check and the render test run by hand, not in CI.",
      sources: [{ label: "Workflow notes", href: `${GH}/portfolio/blob/main/docs/theme-workflow.md` }],
    },
    speed: { text: "The build job in that deploy run took 1 minute 21 seconds. Time to build a theme: not measured." },
    cost: { text: "Hosting on GitHub Pages is free. Token cost of building it: not measured." },
  },
];
