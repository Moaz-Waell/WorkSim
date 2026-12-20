/** Which adapter serves the API ports. Selected by NEXT_PUBLIC_API_MODE (ADR-034). */
export type ApiMode = "mock" | "http";

export type * from "./common";
export type * from "./enums";
export type * from "./dto/auth";
export type * from "./dto/enrollment";
export type * from "./dto/kanban";
export type * from "./dto/metrics";
export type * from "./dto/notification";
export type * from "./dto/quiz";
export type * from "./dto/review";
export type * from "./dto/workspace";
export * from "./errors";
export * from "./realtime";
