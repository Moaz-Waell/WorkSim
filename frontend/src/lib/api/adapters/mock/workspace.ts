import {
  ApiError,
  type FileView,
  type RunView,
  type WorkspaceView,
} from "../../contracts";
import type { WorkspaceApi } from "../../ports";

import type { SimEngine } from "./engine/sim-engine";
import { ownEnrollment } from "./ownership";

/** Reading only. Working copies, saving and runs come in P5.1 and P5.2. */
export function mockWorkspace(
  engine: SimEngine,
): Pick<WorkspaceApi, "workspace" | "file" | "runStatus"> {
  return {
    workspace: (enrollmentId) =>
      engine.read("workspace.workspace", (context): WorkspaceView => {
        const { id, status, mainRevision } = ownEnrollment(
          context,
          enrollmentId,
        );
        const shift = context.user.shiftVersions.findLast(
          ({ effectiveFrom }) => effectiveFrom <= context.now,
        );
        if (!shift) throw new ApiError("OnboardingIncomplete");
        const { timezone, shiftStart, workdays } = shift;
        return {
          enrollmentId: id,
          status,
          shiftWindow: { timezone, shiftStart, workdays },
          mainRevision,
          // The channels come with the chat (P6.1).
          channels: [],
        };
      }),

    file: (copyId, path) =>
      engine.read("workspace.file", (context): FileView => {
        const copy = context.tables.workingCopies[copyId];
        ownEnrollment(context, copy?.enrollmentId);
        const file = context.tables.files[`${copyId}:${path}`];
        if (!file) throw new ApiError("NotFound");
        return {
          path: file.path,
          content: file.content,
          revision: file.revision,
          readOnly: copy!.status === "archived",
        };
      }),

    runStatus: (runId) =>
      engine.read("workspace.runStatus", (context): RunView => {
        const run = context.tables.runs[runId];
        ownEnrollment(context, run?.enrollmentId);
        const { id, kind, status, startedAt, durationMs, outputTruncated } =
          run!;
        return {
          id,
          kind,
          status,
          startedAt,
          durationMs,
          outputTruncated,
          // Names and categories only for a hidden suite (NFR-22).
          results:
            kind === "qa"
              ? run!.results.map(({ name, outcome, category }) => ({
                  name,
                  outcome,
                  category,
                }))
              : run!.results,
        };
      }),
  };
}
