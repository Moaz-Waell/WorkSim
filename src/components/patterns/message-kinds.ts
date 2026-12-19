import {
  CheckCircleIcon,
  InfoIcon,
  WarningIcon,
  XCircleIcon,
  type Icon,
} from "@phosphor-icons/react";

import type { MessageKind } from "@/lib/messages/recent-messages";

/** Icon and colour of a message, in its toast and in Recent messages. */
export const MESSAGE_KINDS: Record<MessageKind, { icon: Icon; ink: string }> = {
  success: { icon: CheckCircleIcon, ink: "text-success" },
  info: { icon: InfoIcon, ink: "text-primary" },
  warning: { icon: WarningIcon, ink: "text-warning" },
  error: { icon: XCircleIcon, ink: "text-danger" },
};
