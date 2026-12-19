"use client";

import { useState } from "react";

import type { ApiError } from "../contracts";

interface QueryResult {
  data: unknown;
  error: ApiError | null;
  isFetching: boolean;
  errorUpdateCount: number;
}

/**
 * The error to show. A query forgets its error when a retry starts; this keeps it until the
 * answer is there, so that the error state and the focus on "Try again" stay in place.
 */
export function useShownError(query: QueryResult): ApiError | null {
  const { data, error, isFetching, errorUpdateCount } = query;
  const [last, setLast] = useState<ApiError | null>(null);
  if (error && error !== last) setLast(error);
  if (data !== undefined) return null;
  return error ?? (isFetching && errorUpdateCount > 0 ? last : null);
}
