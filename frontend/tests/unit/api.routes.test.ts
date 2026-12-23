import { readdirSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { NotImplementedError } from "@/lib/api/contracts";
import { createHttpAdapter } from "@/lib/api/adapters/http";
import { NAVIGATION_ROUTES, ROUTES } from "@/lib/api/adapters/http/routes";

import { fromRoot, readText } from "../support/files";

const spec = readText("docs/spec/SDD_04b9_Spec_API_Layer.md");

interface SpecRoute {
  method: string;
  path: string;
  query: string[];
}

const codes = (cell: string) =>
  [...cell.matchAll(/`([^`]+)`/g)].map((match) => match[1]!);

/**
 * The route table of §4. A row can hold two operations: "POST · DELETE `/a`" gives each its
 * method, and "POST `/x/a` · `/b`" replaces the last segment for the second one.
 */
function readRoutes(): Record<string, SpecRoute> {
  const rows = spec
    .split("## 4. Route catalogue")[1]!
    .split("## 5.")[0]!
    .split("\n")
    .filter((line) => /^\| `\w+Router\./.test(line));
  const routes: Record<string, SpecRoute> = {};
  for (const row of rows) {
    const [, names = "", where = ""] = row.split("|");
    const [first = "", ...others] = codes(names);
    const [router = "", operation = ""] = first.split(".");
    const methods = where.match(/\b(?:GET|POST|PUT|PATCH|DELETE)\b/g) ?? [];
    const paths = codes(where);
    [operation, ...others].forEach((name, index) => {
      const suffix = paths[index];
      const full =
        index > 0 && suffix ? paths[0]!.replace(/\/[^/]+$/, suffix) : paths[0]!;
      const [path = "", query = ""] = full.split("?");
      routes[`${router.replace("Router", "").toLowerCase()}.${name}`] = {
        method: methods[index] ?? methods[0]!,
        path,
        query: query
          .split("&")
          .filter(Boolean)
          .map((part) => part.replace("=", "")),
      };
    });
  }
  return routes;
}

/** Operation → parameter names, from the class diagrams CD-28a and CD-28b. */
function readOperations(): Record<string, string[]> {
  const operations: Record<string, string[]> = {};
  for (const [, router = "", body = ""] of spec.matchAll(
    /class (\w+)Router \{\s*<<boundary>>([^}]*)\}/g,
  )) {
    for (const [, name = "", params = ""] of body.matchAll(
      /\+(\w+)\(([^)]*)\)/g,
    )) {
      operations[`${router.toLowerCase()}.${name}`] = params
        .split(", ")
        .filter(Boolean)
        .map((param) => param.split(":")[0]!);
    }
  }
  return operations;
}

/** What the server takes from the cookie or the connection. */
const SERVER_SIDE = ["refreshCookie", "flowCookie", "linkCookie", "client"];

/** The port gives the address of a navigation, so its name differs from the router's (I-87). */
const ROUTER_NAME: Record<string, string> = {
  "auth.federatedStartUrl": "auth.federatedStart",
};
const routerName = (name: string) => ROUTER_NAME[name] ?? name;

/** Operation → parameter names, from the port interfaces. */
function readPorts(): Record<string, string[]> {
  const ports: Record<string, string[]> = {};
  for (const port of Object.keys(ROUTES)) {
    const source = readText(`src/lib/api/ports/${port}.ts`);
    const body = source.slice(source.indexOf("export interface"));
    for (const [, name = "", params = ""] of body.matchAll(
      /^ {2}(\w+)\(([^)]*)\): Promise</gm,
    )) {
      ports[routerName(`${port}.${name}`)] = params
        .split(/,\s*/)
        .map((param) => param.trim().split(/\??:/)[0]!)
        .filter(Boolean);
    }
  }
  return ports;
}

const portRoutes = Object.entries(ROUTES).flatMap(([port, operations]) =>
  Object.entries(operations).map(
    ([name, route]) => [`${port}.${name}`, route] as const,
  ),
);

const table = Object.fromEntries(
  [
    ...portRoutes.map(([name, route]) => [routerName(name), route] as const),
    ...Object.entries(NAVIGATION_ROUTES),
  ].map(([name, route]) => [name, { query: [], ...route }]),
);

describe("routes and ports against CD-28", () => {
  const routes = readRoutes();
  const operations = readOperations();

  it("reads the whole specification", () => {
    expect(Object.keys(routes)).toHaveLength(60);
    expect(Object.keys(operations).toSorted()).toEqual(
      Object.keys(routes).toSorted(),
    );
  });

  it("has the same operations, methods, paths and queries", () => {
    expect(table).toEqual(routes);
  });

  it("has ports with the same operations and parameters (FE-R4)", () => {
    const expected = Object.fromEntries(
      Object.entries(operations)
        .filter(([name]) => !(name in NAVIGATION_ROUTES))
        .map(([name, params]) => [
          name,
          params.filter((param) => !SERVER_SIDE.includes(param)),
        ]),
    );
    expect(readPorts()).toEqual(expected);
  });

  it("never takes a user id (FE-R5)", () => {
    for (const file of readdirSync(fromRoot("src/lib/api/ports"))) {
      expect(readText("src/lib/api/ports", file), file).not.toMatch(
        /user_?id|learner_?id/i,
      );
    }
  });
});

describe("HTTP adapter skeleton", () => {
  it("rejects every operation with a typed error that names it", async () => {
    const api = createHttpAdapter();
    for (const [name] of portRoutes) {
      const [port = "", operation = ""] = name.split(".");
      const call = (
        api as unknown as Record<string, Record<string, () => Promise<never>>>
      )[port]![operation]!;
      const error: unknown = await call().catch((reason: unknown) => reason);
      expect(error, name).toBeInstanceOf(NotImplementedError);
      expect(error).toMatchObject({ operation: name });
    }
  });
});
