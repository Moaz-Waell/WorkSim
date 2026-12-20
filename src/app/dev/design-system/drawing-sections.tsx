"use client";

import { useState, type ReactNode } from "react";

import { AiBadge } from "@/components/patterns/ai-badge";
import { StatusChip } from "@/components/patterns/status-chip";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { en } from "@/content/strings/en";
import { CornerTicks } from "@/design/drafting/corner-ticks";
import { DimensionLine } from "@/design/drafting/dimension-line";
import { GridPaper } from "@/design/drafting/grid-paper";
import { HazardStripe } from "@/design/drafting/hazard-stripe";
import { RevisionTag } from "@/design/drafting/revision-tag";
import { Stamp, type StampKind } from "@/design/drafting/stamp";
import { BrandMark, Wordmark } from "@/design/glyphs/brand";
import { COLUMN_GLYPHS } from "@/design/glyphs/columns";
import type { Glyph } from "@/design/glyphs/glyph";
import { ROLE_GLYPHS } from "@/design/glyphs/roles";
import { TICKET_GLYPHS } from "@/design/glyphs/tickets";
import { DeskAtNight } from "@/design/illustrations/desk-at-night";
import { EmptyTable } from "@/design/illustrations/empty-table";
import { JammedPlotter } from "@/design/illustrations/jammed-plotter";
import { MisplacedSheet } from "@/design/illustrations/misplaced-sheet";
import { SquadTable } from "@/design/illustrations/squad-table";
import { ViewportSheet } from "@/design/illustrations/viewport-sheet";
import { STATUS, type StatusKey } from "@/design/status";
import type { AgentRole } from "@/lib/api/contracts";

import { Group, Section, ThemePair } from "./frame";

const keysOf = <K extends string>(map: Record<K, unknown>) =>
  Object.keys(map) as K[];

function StatusSection() {
  return (
    <Section id="status" title="Status chips">
      <ThemePair>
        {() => (
          <>
            <Group title="every value of plan §2.2.5">
              <div className="flex flex-wrap gap-2">
                {keysOf<StatusKey>(STATUS).map((key) => (
                  <StatusChip key={key} status={key} />
                ))}
              </div>
            </Group>
            <Group title="with a queue position, with a missed date">
              <div className="flex flex-wrap gap-2">
                <StatusChip status="run.queued" position={3} />
                <StatusChip status="ticket.overdue" missed="14 Dec" />
              </div>
            </Group>
          </>
        )}
      </ThemePair>
    </Section>
  );
}

function AgentSection() {
  return (
    <Section id="agents" title="Agents">
      <ThemePair>
        {() => (
          <>
            <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {keysOf<AgentRole>(ROLE_GLYPHS).map((role) => (
                <li key={role} className="flex items-center gap-2.5">
                  <Avatar agent={role} decorative />
                  <span className="type-body-strong">{en[`role.${role}`]}</span>
                  <AiBadge />
                </li>
              ))}
            </ul>
            <Group title="sizes: 24, 32, 40">
              <div className="flex items-center gap-3">
                {(["sm", "md", "lg"] as const).map((size) => (
                  <Avatar key={size} agent="tech_lead" size={size} />
                ))}
              </div>
            </Group>
          </>
        )}
      </ThemePair>
    </Section>
  );
}

function GlyphSheet<K extends string>({
  glyphs,
  label,
}: {
  glyphs: Record<K, Glyph>;
  label: (key: K) => string;
}) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-x-3 gap-y-3">
      {keysOf<K>(glyphs).map((key) => {
        const Drawing: Glyph = glyphs[key];
        return (
          <li key={key} className="flex items-center gap-2">
            <Drawing size={32} className="shrink-0" />
            <Drawing size={20} className="shrink-0 text-ink-muted" />
            <span className="min-w-0">{label(key)}</span>
          </li>
        );
      })}
    </ul>
  );
}

function GlyphSection() {
  return (
    <Section id="glyphs" title="Glyphs">
      <ThemePair>
        {() => (
          <>
            <Group title="agent roles, 32 and 20 px">
              <GlyphSheet
                glyphs={ROLE_GLYPHS}
                label={(role) => en[`role.${role}`]}
              />
            </Group>
            <Group title="ticket types">
              <GlyphSheet
                glyphs={TICKET_GLYPHS}
                label={(type) => en[`ticketType.${type}`]}
              />
            </Group>
            <Group title="board columns">
              <GlyphSheet
                glyphs={COLUMN_GLYPHS}
                label={(column) => en[`column.${column}`]}
              />
            </Group>
            <Group title="brand">
              <div className="flex flex-wrap items-center gap-8">
                <BrandMark size={48} />
                <Wordmark />
              </div>
            </Group>
          </>
        )}
      </ThemePair>
    </Section>
  );
}

const STAMPS: StampKind[] = [
  "approved",
  "changes",
  "merged",
  "void",
  "recorded",
];

/** A new key mounts the content again, which plays its arrival once more. */
function Replay({
  label,
  children,
}: {
  label: string;
  children: (played: boolean) => ReactNode;
}) {
  const [round, setRound] = useState(0);
  return (
    <div className="grid justify-items-start gap-4">
      <Button variant="secondary" onClick={() => setRound(round + 1)}>
        {label}
      </Button>
      <div key={round}>{children(round > 0)}</div>
    </div>
  );
}

function DraftingSection() {
  return (
    <Section id="drafting" title="Drafting motifs">
      <ThemePair>
        {() => (
          <>
            <Group title="grid paper, density 5 and 10, with corner ticks">
              <div className="grid grid-cols-2 gap-3">
                {([5, 10] as const).map((density) => (
                  <div
                    key={density}
                    className="relative h-36 border border-line-strong bg-surface"
                  >
                    <GridPaper density={density} />
                    <CornerTicks />
                  </div>
                ))}
              </div>
            </Group>
            <Group title="dimension line">
              <DimensionLine
                from="14 Dec"
                to="25 Dec"
                label="10 business days"
              />
            </Group>
            <Group title="revision tags">
              <div className="flex gap-2">
                <RevisionTag rev={1} />
                <RevisionTag rev={2} />
              </div>
            </Group>
            <Group title="stamps">
              <div className="flex flex-wrap gap-x-5 gap-y-4 py-2">
                {STAMPS.map((kind) => (
                  <Stamp key={kind} kind={kind} />
                ))}
              </div>
            </Group>
            <Group title="hazard stripe">
              <HazardStripe />
            </Group>
          </>
        )}
      </ThemePair>
      <Replay label="Replay the stamp">
        {(played) => (
          <div data-replay-stamp className="py-2">
            <Stamp kind="approved" arriving={played} />
          </div>
        )}
      </Replay>
    </Section>
  );
}

const ILLUSTRATIONS = [
  { id: "IL-01", use: "empty board", Drawing: EmptyTable },
  { id: "IL-05", use: "404", Drawing: MisplacedSheet },
  { id: "IL-06", use: "500", Drawing: JammedPlotter },
  { id: "IL-09", use: "off shift", Drawing: DeskAtNight },
  { id: "IL-13", use: "viewport guard", Drawing: ViewportSheet },
  { id: "IL-14", use: "the squad", Drawing: SquadTable },
];

function IllustrationSection() {
  return (
    <Section id="illustrations" title="Illustrations">
      <ThemePair>
        {() => (
          <div className="grid gap-x-4 gap-y-6 sm:grid-cols-2">
            {ILLUSTRATIONS.map(({ id, use, Drawing }) => (
              <Group key={id} title={`${id}, ${use}`}>
                <Drawing draw={false} />
              </Group>
            ))}
          </div>
        )}
      </ThemePair>
      <Replay label="Replay the drawing">
        {(played) => (
          <div data-replay-drawing>
            <MisplacedSheet draw={played} />
          </div>
        )}
      </Replay>
    </Section>
  );
}

export function DrawingSections() {
  return (
    <>
      <StatusSection />
      <AgentSection />
      <GlyphSection />
      <DraftingSection />
      <IllustrationSection />
    </>
  );
}
