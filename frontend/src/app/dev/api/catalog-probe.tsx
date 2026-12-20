"use client";

import { useQueryClient } from "@tanstack/react-query";

import { ErrorState } from "@/components/patterns/error-state";
import { Skeleton } from "@/components/patterns/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { errors } from "@/content/strings/errors";
import { queryKeys } from "@/lib/api/query/keys";
import { useCatalog } from "@/lib/api/query/use-catalog";
import { useMe } from "@/lib/api/query/use-me";
import { useShownError } from "@/lib/api/query/use-shown-error";

function Catalog() {
  const catalog = useCatalog();
  const error = useShownError(catalog);
  const { data, isFetching, refetch } = catalog;

  if (data) {
    return (
      <ul aria-label="Catalog" className="border-t border-line-strong">
        {data.map((entry) => (
          <li key={entry.id} className="grid gap-2 border-b border-line py-4">
            <h2 className="type-heading-md">{entry.title}</h2>
            <p>{entry.description}</p>
            <div className="flex flex-wrap gap-2">
              <Badge>{entry.businessDomain}</Badge>
              <Badge>{entry.difficulty}</Badge>
              {entry.tracks.map(({ track }) => (
                <Badge key={track}>{track}</Badge>
              ))}
            </div>
          </li>
        ))}
      </ul>
    );
  }
  if (error) {
    const [cause = "", ...rest] = errors[error.code].split(/(?<=\.) /);
    return (
      <ErrorState
        cause={cause}
        remedy={rest.join(" ")}
        status={error.status}
        reference={error.reference}
        retrying={isFetching}
        onRetry={() => void refetch()}
      />
    );
  }
  return <Skeleton variant="card" />;
}

export function CatalogProbe() {
  const { data: me } = useMe();
  const client = useQueryClient();
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p>Signed in as {me?.fullName ?? "…"}</p>
        <Button
          variant="secondary"
          onClick={() =>
            void client.resetQueries({ queryKey: queryKeys.enrollment.all })
          }
        >
          Load again
        </Button>
      </div>
      <Catalog />
    </div>
  );
}
