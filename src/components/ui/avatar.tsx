import { Avatar as Radix } from "radix-ui";

import { en } from "@/content/strings/en";
import { ROLE_GLYPHS } from "@/design/glyphs/roles";
import type { AgentRole } from "@/lib/api/contracts";
import { cn } from "@/lib/utils";

const SIZES = { sm: "size-6", md: "size-8", lg: "size-10" };

const ROLE_TILES: Record<AgentRole, string> = {
  project_manager:
    "bg-role-project-manager-tint text-role-project-manager-glyph",
  product_owner: "bg-role-product-owner-tint text-role-product-owner-glyph",
  scrum_master: "bg-role-scrum-master-tint text-role-scrum-master-glyph",
  tech_lead: "bg-role-tech-lead-tint text-role-tech-lead-glyph",
  peer_developer: "bg-role-peer-developer-tint text-role-peer-developer-glyph",
  qa_automation: "bg-role-qa-automation-tint text-role-qa-automation-glyph",
  technical_mentor:
    "bg-role-technical-mentor-tint text-role-technical-mentor-glyph",
};

/** First letters of the first and last name. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0]!, words.at(-1)!] : words;
  return picked.map((word) => [...word][0]!.toLocaleUpperCase()).join("");
}

interface SharedProps {
  size?: keyof typeof SIZES;
  /** Set when the name is written next to it, so that it is not read twice. */
  decorative?: boolean;
}

interface PersonProps extends SharedProps {
  name: string;
  /** Initials show while the photo loads, and when there is none. */
  src?: string;
  agent?: undefined;
}

interface AgentProps extends SharedProps {
  /** Draws the glyph of the role on its tint (UI-06). The name defaults to the role. */
  agent: AgentRole;
  name?: string;
}

const naming = (name: string, decorative: boolean) =>
  decorative ? { "aria-hidden": true } : { role: "img", "aria-label": name };

/**
 * A person is a round photo or initials; an agent is a square tile, so the two never look
 * alike. There is no presence dot: presence is a text label (UI-39).
 */
export function Avatar(props: PersonProps | AgentProps) {
  const { size = "md", decorative = false } = props;

  if (props.agent) {
    const RoleGlyph = ROLE_GLYPHS[props.agent];
    return (
      <span
        {...naming(props.name ?? en[`role.${props.agent}`], decorative)}
        className={cn(
          "inline-grid shrink-0 place-items-center rounded-md",
          ROLE_TILES[props.agent],
          SIZES[size],
        )}
      >
        <RoleGlyph size="66%" />
      </span>
    );
  }

  const { name, src } = props;
  return (
    <Radix.Root
      {...naming(name, decorative)}
      className={cn(
        "inline-grid shrink-0 place-items-center overflow-hidden rounded-pill border border-line-strong bg-primary-soft text-primary-soft-fg",
        SIZES[size],
      )}
    >
      {src && (
        <Radix.Image src={src} alt="" className="size-full object-cover" />
      )}
      <Radix.Fallback
        className={size === "sm" ? "type-mono-sm" : "type-body-strong"}
      >
        {initialsOf(name)}
      </Radix.Fallback>
    </Radix.Root>
  );
}
