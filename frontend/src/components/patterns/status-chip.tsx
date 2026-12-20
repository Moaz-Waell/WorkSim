import { Badge } from "@/components/ui/badge";
import { en } from "@/content/strings/en";
import { format } from "@/content/strings/format";
import { HazardStripe } from "@/design/drafting/hazard-stripe";
import { STATUS, type StatusKey } from "@/design/status";

type StatusChipProps =
  | { status: StatusKey }
  /** The place in the queue. */
  | { status: "run.queued"; position: number }
  /** The date that passed, already formatted. */
  | { status: "ticket.overdue"; missed: string };

function labelOf(props: StatusChipProps): string {
  if ("position" in props) {
    return format(en["status.run.queuedAt"], { position: props.position });
  }
  if ("missed" in props) {
    return format(en["status.ticket.overdueSince"], { date: props.missed });
  }
  return en[STATUS[props.status].label];
}

/** A domain status as icon + word (§2.1). The label always comes from the dictionary. */
export function StatusChip(props: StatusChipProps) {
  const { tone, icon: Icon, spins, hazard } = STATUS[props.status];
  return (
    <Badge
      tone={tone}
      icon={<Icon className={spins && "motion-safe:animate-spin"} />}
      edge={hazard && <HazardStripe className="h-full w-2" />}
    >
      {labelOf(props)}
    </Badge>
  );
}
