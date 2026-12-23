import { describe, expect, it } from "vitest";

import { errors } from "@/content/strings/errors";
import {
  ApiError,
  CLIENT_ERROR_STATUS,
  ERROR_STATUS,
  NotImplementedError,
} from "@/lib/api/contracts";
import * as contracts from "@/lib/api/contracts";

import { readText } from "../support/files";

/** Code → status, from the table of SDD_04b9 §5. Codes are the capitalised names in backticks. */
const catalogue = Object.fromEntries(
  readText("docs/spec/SDD_04b9_Spec_API_Layer.md")
    .split("## 5. Error mapping")[1]!
    .split("## 6.")[0]!
    .split("\n")
    .filter((line) => line.startsWith("| `"))
    .flatMap((line) => {
      const [, codes = "", status = ""] = line.split("|");
      return [...codes.matchAll(/`([A-Z][A-Za-z]+)`/g)].map((match) => [
        match[1],
        Number.parseInt(status, 10),
      ]);
    }),
);

describe("error catalogue against SDD_04b9 §5", () => {
  it("has every code with the same status, and no other", () => {
    expect(Object.keys(catalogue).length).toBeGreaterThan(25);
    expect({ ...ERROR_STATUS }).toEqual(catalogue);
  });

  it("includes the I-85 codes", () => {
    expect(ERROR_STATUS).toMatchObject({
      EmailTaken: 409,
      AlreadyAnswered: 409,
      UnresolvedConflicts: 409,
    });
  });

  it("includes the I-93 codes", () => {
    expect(ERROR_STATUS).toMatchObject({
      FederatedFlowInvalid: 401,
      IllegalEnrollmentTransition: 409,
      ProviderAlreadyLinked: 409,
      IdpUnavailable: 503,
    });
  });

  it("has a message for every code: what happened, then what to do", () => {
    expect(Object.keys(errors).toSorted()).toEqual(
      [
        ...Object.keys(ERROR_STATUS),
        ...Object.keys(CLIENT_ERROR_STATUS),
      ].toSorted(),
    );
    for (const [code, message] of Object.entries(errors)) {
      expect(message, code).toMatch(/^[a-zA-Z].+\. .+\.$/);
    }
  });
});

describe("ApiError", () => {
  it("takes its status from the code and carries the details", () => {
    const error = new ApiError("RuleViolation", { rule: "T2" });
    expect(error).toBeInstanceOf(Error);
    expect(error).toMatchObject({
      name: "ApiError",
      code: "RuleViolation",
      status: 409,
      rule: "T2",
    });
    expect(error.retryAfter).toBeUndefined();
    expect(new ApiError("RateLimited", { retryAfter: 30 })).toMatchObject({
      status: 429,
      retryAfter: 30,
    });
  });

  it("names the operation that has no implementation", () => {
    const error = new NotImplementedError("review.submit");
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: "NotImplemented",
      operation: "review.submit",
    });
    expect(error.message).toContain("review.submit");
  });
});

describe("realtime frames against SEQ-05 and SDD_03e (G-UI-3)", () => {
  const sequences =
    readText("docs/spec/SDD_03a_Phase0_Foundations.md") +
    readText("docs/spec/SDD_03e_Phase6_Squad_Chat.md");
  const source = readText("src/lib/api/contracts/realtime.ts");

  it("declares every dotted frame name that the diagrams use", () => {
    const names = new Set(
      [
        ...sequences.matchAll(
          /\b((?:chat|message|messages|stream|agent|mentor|card|test_run|notification)\.[a-z_]+)\b/g,
        ),
      ]
        .map((match) => match[1]!)
        // A module path, not a frame.
        .filter((name) => !name.endsWith(".py") && name !== "chat.py"),
    );
    expect(names.size).toBeGreaterThan(8);
    for (const name of names) expect(source, name).toContain(`"${name}"`);
  });

  it("uses no name that the diagrams do not have", () => {
    const declared = [...source.matchAll(/^ {2}"?([\w.]+)"?: \{/gm)].map(
      (match) => match[1]!,
    );
    expect(declared.length).toBeGreaterThan(15);
    for (const name of declared) expect(sequences, name).toContain(name);
  });

  it("closes a revoked session with 4401 and pings every 25 s", () => {
    expect(sequences).toContain(`${contracts.SESSION_REVOKED_CLOSE_CODE}`);
    expect(sequences).toContain(`${contracts.HEARTBEAT_SECONDS} s`);
  });
});
