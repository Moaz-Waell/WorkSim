/** UI strings of the "landing" area. Only the task that builds this area adds keys. */
export const landing = {
  "landing.label": "WorkSim · Virtual work experience",
  "landing.headline":
    "Ship real tickets with an AI squad before your first job.",
  "landing.sub":
    "Pull tickets, write and test code, pass code review and QA, and leave with a portfolio recruiters can verify.",
  "landing.nav.story": "How it works",
  "landing.nav.recruiters": "For recruiters",
  "landing.nav.metrics": "Metrics",

  "landing.story.title": "One ticket, start to merge",
  "landing.story.intro":
    "Follow {ticket} through the six columns of the board. The panels are parts of the workspace, filled with sample data.",
  "landing.story.skip": "Skip story",
  "landing.story.backlog":
    "The Product Owner keeps the backlog. Each ticket has acceptance criteria and a size in points.",
  "landing.story.to_do":
    "The Scrum Master plans the sprint and moves the ticket to To Do with a due date. A teammate works on the other track at the same time.",
  "landing.story.in_progress":
    "You write the code in the browser and run the tests until they pass.",
  "landing.story.code_review":
    "The Tech Lead reviews your pull request line by line. Resolve every Blocking comment, then submit the next revision.",
  "landing.story.in_qa":
    "A hidden test suite checks what the visible tests don't. You see names and categories, never the test code.",
  "landing.story.done":
    "Your change is merged into main, and the pull request joins your portfolio.",

  "landing.squad.title": "Your squad",
  "landing.squad.note": "Every teammate is an AI agent and is labelled as one.",
  "landing.squad.project_manager":
    "Keeps the dates, announces incidents and asks about overdue tickets.",
  "landing.squad.product_owner":
    "Owns the backlog and explains user stories and business rules.",
  "landing.squad.scrum_master":
    "Plans the sprint, runs standups and helps when you are blocked.",
  "landing.squad.tech_lead":
    "Reviews your pull requests line by line and gives the verdict.",
  "landing.squad.peer_developer":
    "Builds the other track of the product while you build yours.",
  "landing.squad.qa_automation":
    "Runs the hidden tests, files bugs and signs off finished work.",
  "landing.squad.technical_mentor":
    "Answers with hints, questions and links to the docs, never with the full solution.",

  "landing.shift.title": "Work like a real shift",
  "landing.shift.intro":
    "You choose a time zone, your workdays and when your 8 hours start. Deadlines, reviews and your teammates' work count only that time.",
  "landing.shift.off": "Write at any hour",
  "landing.shift.offText":
    "Messages sent off shift wait in a queue. When your next shift starts, each teammate you wrote to answers once per channel.",
  "landing.shift.pause": "Take a break without falling behind",
  "landing.shift.pauseText":
    "After 3 business days without activity, the simulation pauses. It resumes when you sign in again, and the deadlines have moved with it.",

  "landing.events.title": "Disruptions happen",
  "landing.events.intro":
    "From the second sprint on, something can go wrong: at most twice a sprint, and never two at once. Each one brings a ticket that has to be solved before the sprint can close.",
  "landing.events.yours": "What you do",
  "landing.event.external_service_outage":
    "Handle the failure in your code, with a timeout and a retry.",
  "landing.event.upstream_dependency_delay":
    "Flag the ticket that has to wait as Blocked, and go on with other work.",
  "landing.event.scope_adjustment":
    "Read the new acceptance criteria and adapt your code before you submit it.",

  "landing.evidence.title": "Evidence recruiters can check",
  "landing.evidence.intro":
    "WorkSim records merged code, reviews and test results while the work happens. The metrics are calculated from those records with fixed formulas.",
  "landing.evidence.metrics": "Competency metrics, out of 100",
  "landing.evidence.sample": "Sample portfolio. {name} is not a real person.",

  "landing.footer":
    "WorkSim is a graduation project at the Arab Academy for Science, Technology & Maritime Transport (AASTMT).",
} as const satisfies Record<string, string>;
