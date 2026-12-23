# DTO fields

**Wire casing: JSON keys are camelCase, in both directions, for REST and WebSocket.** Enumeration values keep the snake_case literals of CD-03 (`"in_progress"`). The frames of SDD_03e are already camelCase (`clientMsgId`); the Pydantic schemas get there with `alias_generator = to_camel`.

Status: provisional (G-UI-4), approved 2026-12-19. CD-28 names the types and not their fields.

## Rules

- A field that shows a column of SDD_04a has the name of that column in camelCase: `full_name` is `fullName`.
- A column that may be NULL is an optional field, and the key is left out when there is no value. In a `PATCH` body, `null` clears the field.
- `timestamptz` is an ISO 8601 string in UTC, `date` is `"2026-12-14"`, `time` is `"09:00"`, `numeric` is a JSON number (Pydantic sends a `Decimal` as a string by default).
- Columns in business time (`*_b`, `bigint`) never reach the UI. The server turns them into an instant or a date.

## Fields that are not a column

| Field                                                                     | Where it comes from                                                        |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `emailVerified`                                                           | `email_verified_at` is set                                                 |
| `uiTheme`                                                                 | `users.theme`; the plan (§2.2.4) and `AuthApi` call it `uiTheme`           |
| `avatarUrl`                                                               | A URL for `avatar_key`. Read only: an upload has no operation yet (G-UI-5) |
| `downloadUrl`                                                             | A URL for `export_key`                                                     |
| `shiftWindow`, `nextShiftWindow`                                          | The rows of `shift_window_versions` in force now and next                  |
| `enrollmentId`, `checkId`, `copyId`, `runId`, `attemptId`, `simulationId` | The id of another row, named after its table                               |
| `simulationTitle`, `ticketKey`, `byTicketKey`, `parentKey`                | Joined: `simulations.title`, `tickets.display_key`                         |
| `sprintCount`                                                             | `simulation_versions.estimated_sprints` of the pinned version (I-89)       |
| `genesisConfirmed`, `workspaceUnlocked`                                   | The rows of `genesis_confirmations` counted; the workspace gate (FR-17)    |
| `onShift`, `nextChangeAt`                                                 | The business clock (`ClockSvc`, I-92)                                      |
| `requiredPoints`, `donePoints`                                            | Sums of `tickets.story_points` in the sprint (I-90)                        |
| `knowledgeCheck`                                                          | `knowledge_checks` and attempt 1 in `quiz_attempts` (I-90)                 |
| `overdue`, `dueOn`                                                        | `overdue_since_b`, `soft_deadline_b`                                       |
| `blocked`                                                                 | `blocked_reason` and `blocked_by_ticket_id`                                |
| `assignee`                                                                | The `squad_members` row behind `assignee_member_id`                        |
| `resolved`, `replies`                                                     | `comment_resolutions`, `comment_replies`                                   |
| `verdict`                                                                 | `review_rounds.recorded_verdict`                                           |
| `baseRevision`, `mainRevision`                                            | `main_revisions.seq`                                                       |
| `expectedRevision`                                                        | The `revision` that the editor had when it saved (FR-38)                   |
| `allowedMoves`                                                            | Appendix A (G-UI-2)                                                        |

## Open against SDD_04a

Nothing in the schema holds these. The backend decides (G-UI-4).

| Field                                           | Question                                                                                               |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `CatalogEntry.description`, `TrackView.summary` | No text for the catalog card or the tracks in `simulations`, `simulation_versions` or `version_tracks` |
| `TrackView.testTools`                           | Only `version_tracks.image` is stored; the tools follow from FR-35                                     |
| `ArtifactView.author`, `revision`               | `genesis_artifacts` has neither                                                                        |
| `WorkspaceView.channels[].name`                 | `channels` has `kind` and, for a direct message, the member                                            |
| `CollaborationEntry`                            | Mixes `messages` and `review_comments`; the shape is proposed                                          |
| `ShiftWindow.workdays`                          | `smallint[]` from 0 to 6 without saying which day is 0. The UI takes 0 as Sunday                       |
| `TicketView` order                              | `tickets.position` is not sent; the list is expected in that order                                     |
