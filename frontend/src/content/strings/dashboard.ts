/** UI strings of the "dashboard" area. Only the task that builds this area adds keys. */
export const dashboard = {
  "dashboard.learner": "Learner",
  "dashboard.date": "Date",
  "dashboard.timeZone": "Time zone",

  "dashboard.enrollments": "Active enrollments",
  "dashboard.completed": "Completed simulations",
  "dashboard.empty": "You're not enrolled in a simulation yet.",
  "dashboard.noneOpen": "You have no open simulation.",
  "dashboard.verifyFirst": "Verify your email to enroll",
  "dashboard.browseCatalog": "Browse catalog",

  "enrollment.name": "{simulation} ({track})",
  "enrollment.onboarding": "Onboarding",
  "enrollment.active": "Active",
  "enrollment.sprint": "Sprint",
  "enrollment.sprintOf": "of {count}",
  "enrollment.goal": "Sprint goal",
  "enrollment.stages": "{done} of {count} stages confirmed",
  "enrollment.points": "{done} of {required} required points done",
  "enrollment.pausedNote": "Timers are stopped. They continue when you resume.",
  "enrollment.completedOn": "Completed {date}",
  "enrollment.moreActions": "More actions for {name}",
  "enrollment.resumed": "Your simulation has resumed.",

  "action.continueOnboarding": "Continue onboarding (stage {stage} of {count})",
  "action.setShiftWindow": "Set your shift window",
  "action.openWorkspace": "Open workspace",
  "action.viewCompletion": "View completion",
  "action.takeKnowledgeCheck": "Take Sprint {sprint} knowledge check",
  "action.withdrawEnrollment": "Withdraw from simulation",
  "action.withdraw": "Withdraw",

  "withdraw.title": "Withdraw from {name}?",
  "withdraw.consequence":
    "The enrollment is archived and removed from your public portfolio. This can't be undone.",
  "withdraw.later": "You can start a new enrollment later.",
  "withdraw.done": "You withdrew from {name}.",
  "withdraw.completed":
    "This simulation is already completed, so it stays in your portfolio. Close this dialog to go on.",

  "inbox.title": "Notifications",
  "inbox.unread": "Unread",
  "inbox.unreadCount": "{count} unread",
  "inbox.empty": "No notifications yet.",

  "shift.title": "Shift window",
  "shift.onUntil": "On shift until {time}",
  "shift.offUntil": "Off shift until {time}",
  "shift.none":
    "You set your shift window in the last step of Project Genesis.",

  "seals.title": "Sprint seals",
  "seals.empty": "Close a sprint to earn your first seal.",
  "seals.sprint": "Sprint {sprint}",

  "loadError.enrollments": "We couldn't load your simulations.",
  "loadError.sprint": "We couldn't load this sprint.",
  "loadError.inbox": "We couldn't load your notifications.",
  "loadError.shift": "We couldn't check your shift.",
  "loadError.seals": "We couldn't load all of your seals.",
  "loadError.remedy": "Check your connection, then try again.",
} as const satisfies Record<string, string>;
