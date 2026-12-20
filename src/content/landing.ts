import type { AgentRole, KanbanColumn } from "@/lib/api/contracts";

/** Facts of the SRS that the landing page lists in a fixed order. The words are in en.ts. */

export const STORY_STEPS = [
  "backlog",
  "to_do",
  "in_progress",
  "code_review",
  "in_qa",
  "done",
] as const satisfies readonly KanbanColumn[];

/** FR-65 */
export const SQUAD: {
  role: AgentRole;
  availability: "shift" | "always";
}[] = [
  { role: "project_manager", availability: "shift" },
  { role: "product_owner", availability: "shift" },
  { role: "scrum_master", availability: "shift" },
  { role: "tech_lead", availability: "shift" },
  { role: "peer_developer", availability: "shift" },
  { role: "qa_automation", availability: "always" },
  { role: "technical_mentor", availability: "always" },
];

/** FR-47: the Tech Lead reviews a pull request at most three times. */
export const REVIEW_ROUNDS = 3;

/** The targets of the links inside the page. */
export const ANCHORS = {
  story: "how-it-works",
  squad: "squad",
  evidence: "for-recruiters",
  metrics: "metrics",
} as const;
