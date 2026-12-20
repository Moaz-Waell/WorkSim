"use client";

import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { createContext, useContext, useState, type ReactNode } from "react";

import { api } from "../client";
import type { ApiError } from "../contracts";
import type { Api } from "../ports";

import { onApiError } from "./session-errors";

declare module "@tanstack/react-query" {
  interface Register {
    /** Every port rejects with it (FE-R4). */
    defaultError: ApiError;
  }
}

const ApiContext = createContext<Api>(api);

/** For the hooks of this folder. Components use those hooks. */
export const useApi = () => useContext(ApiContext);

const createQueryClient = () =>
  new QueryClient({
    queryCache: new QueryCache({ onError: onApiError }),
    mutationCache: new MutationCache({ onError: (error) => onApiError(error) }),
    defaultOptions: {
      queries: {
        // A failure shows at once, with "Try again" (UI-58), instead of after silent retries.
        retry: false,
        staleTime: 30_000,
      },
      // A second attempt could do the work twice (§4.5).
      mutations: { retry: false },
    },
  });

interface QueryProviderProps {
  children: ReactNode;
  /** Tests pass their own. */
  api?: Api;
}

/** Once in the layout of the pages that ask for data. */
export function QueryProvider({
  children,
  api: ports = api,
}: QueryProviderProps) {
  const [client] = useState(createQueryClient);
  return (
    <ApiContext value={ports}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </ApiContext>
  );
}
