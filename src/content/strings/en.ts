/** UI strings, keyed by the dictionary in UI_FRONTEND_PLAN.md §2.10. Filled as screens are built. */
export const en = {
  "app.name": "WorkSim",
  "a11y.skipToMain": "Skip to main content",
  "theme.system": "Theme: System",
  "theme.light": "Theme: Light",
  "theme.dark": "Theme: Dark",
  "action.close": "Close",
  "action.tryAgain": "Try again",
  "state.loading": "Loading…",
  "state.on": "On",
  "state.off": "Off",
  "field.optional": "Optional",
  "field.counterMin": "{count} of at least {min} characters",
  "field.counterMax": "{count} of {max} characters",
  "combobox.search": "Search",
  "combobox.empty": "No matches. Try a shorter search.",
  "key.command": "Command",
  "key.option": "Option",
  "key.shift": "Shift",
  "key.ctrl": "Ctrl",
  "key.alt": "Alt",

  "action.cancel": "Cancel",
  "action.dismiss": "Dismiss",
  "action.resumeNow": "Resume now",
  "action.updateFromMain": "Update from main",
  "action.resendLink": "Resend link",

  "toast.region": "Messages",
  "toast.success": "Success",
  "toast.error": "Error",
  "toast.info": "Information",
  "toast.warning": "Warning",

  "banner.reconnecting":
    "Reconnecting… Messages will send when the connection is back.",
  "banner.paused":
    "This simulation is paused after 3 inactive business days. Any action resumes the timers.",
  "banner.offShift":
    "You're off shift. Shift-bound teammates will reply at {time}.",
  "banner.mainAdvanced":
    "main moved to r{revision} (merge of {ticket}). Update your working copy to stay current.",
  "banner.unverifiedEmail": "Verify your email to enroll in simulations.",

  "error.reference": "Reference: {id}",

  "typedConfirm.word": "DELETE",
  "typedConfirm.label": "Type DELETE to confirm",
  "typedConfirm.helper": "Use capital letters.",

  "ai.badge": "AI",

  "role.project_manager": "Project Manager",
  "role.product_owner": "Product Owner",
  "role.scrum_master": "Scrum Master",
  "role.tech_lead": "Tech Lead",
  "role.peer_developer": "Peer Developer",
  "role.qa_automation": "QA Automation",
  "role.technical_mentor": "Technical Mentor",

  "ticketType.story": "Story",
  "ticketType.bug": "Bug",
  "ticketType.incident": "Incident",
  "ticketType.buffer": "Buffer",

  "column.backlog": "Backlog",
  "column.to_do": "To Do",
  "column.in_progress": "In Progress",
  "column.code_review": "Code Review",
  "column.in_qa": "In QA",
  "column.done": "Done",

  "status.run.queued": "Queued",
  "status.run.queuedAt": "Queued (#{position})",
  "status.run.running": "Running",
  "status.run.passed": "Passed",
  "status.run.failed": "Failed",
  "status.run.time_limit_exceeded": "Time Limit Exceeded",
  "status.run.out_of_memory": "Out of Memory",
  "status.run.process_limit": "Process Limit",
  "status.run.output_truncated": "Output Truncated",
  "status.verdict.approve": "Approved",
  "status.verdict.request_changes": "Changes Requested",
  "status.verdict.changes_requested_final": "Changes Requested (Final)",
  "status.severity.blocking": "Blocking",
  "status.severity.non_blocking": "Non-blocking",
  "status.ticket.blocked": "Blocked",
  "status.ticket.overdue": "Overdue",
  "status.ticket.overdueSince": "Overdue · missed {date}",
  "status.ticket.incident": "Incident",
  "status.enrollment.paused": "Paused",
  "status.shift.off": "Off Shift",
  "status.message.queued": "Queued",
  "status.pr.merged": "Merged",
  "status.revision.needs_update": "Needs Update",

  "stamp.approved": "Approved",
  "stamp.changes": "Changes Requested",
  "stamp.merged": "Merged",
  "stamp.void": "Void",
  "stamp.recorded": "System-recorded",
  "revision.tag": "Rev {revision}",

  "illustration.sheetNotFound": "Sheet not found",
  "illustration.viewportMinimum": "1280 × 720 min",
} as const satisfies Record<string, string>;

export type StringKey = keyof typeof en;
