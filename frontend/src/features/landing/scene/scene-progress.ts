import { STORY_STEPS } from "@/content/landing";
import { CURRENT } from "@/design/illustrations/sprint-machine";

/**
 * What the scene follows. Places on the way of the card are numbers: 0 is Backlog, 5 is
 * Done, and 2.5 is halfway between In Progress and Code Review.
 */
export type SlotName = "hero" | "story";

const LAST = STORY_STEPS.length - 1;

/** How many steps of scrolling the story takes. The last one needs no time to move on. */
export const STORY_LENGTH = LAST + 0.5;

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);

/** The step that is on the screen at a place in the story. */
export const stepAt = (position: number) =>
  Math.min(Math.max(Math.floor(position), 0), LAST);

/** The part of a step, at its end, in which the card moves on. */
const TRAVEL = 0.3;

const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;

/** The card rests at the station of a step, and arrives at the next as its text appears. */
export function storyPlace(position: number): number {
  const step = stepAt(position);
  if (step === LAST) return LAST;
  const travelled = clamp((position - step - (1 - TRAVEL)) / TRAVEL);
  return step + easeInOut(travelled);
}

/** The hero starts like the poster, at In Progress, and reaches Done before it leaves. */
export function heroPlace(scrolled: number, leavesAt: number): number {
  const share = leavesAt > 0 ? clamp(scrolled / (leavesAt * 0.85)) : 0;
  return CURRENT + (LAST - CURRENT) * share;
}

/** More than one fast wheel step, so that the canvas is back before the hero is. */
export const HANDOVER_MARGIN = 160;

interface OwnerFacts {
  /** The lower edge of the drawing in the hero, measured from the top of the window. */
  heroBottom: number;
  /** What the header covers. */
  header: number;
  pinned: boolean;
}

/** The story gets the canvas only after the hero has left the window completely. */
export const sceneOwner = ({
  heroBottom,
  header,
  pinned,
}: OwnerFacts): SlotName =>
  pinned && heroBottom + HANDOVER_MARGIN <= header ? "story" : "hero";

interface Story {
  pinned: boolean;
  position: number;
}

const slots = new Map<SlotName, HTMLElement>();
const listeners = new Set<() => void>();
let story: Story = { pinned: false, position: 0 };

const report = () => listeners.forEach((listener) => listener());

/** Joins the two slots and the scroll story with the scene. */
export const stage = {
  slot: (name: SlotName) => slots.get(name),
  addSlot(name: SlotName, element: HTMLElement) {
    slots.set(name, element);
    report();
    return () => {
      if (slots.get(name) === element) slots.delete(name);
      report();
    };
  },
  story: () => story,
  setStory(next: Story) {
    story = next;
    report();
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

/** Pixels of the picture above the sheet of the poster: the card at Done is higher than it. */
export const HEADROOM = 24;

/**
 * For the drawing in a slot. It fades out as the scene fades in, and is back at once when
 * the canvas leaves: the transition belongs to the state with a scene.
 */
export const drawingInSlot =
  "in-data-scene:opacity-0 in-data-[scene=fade]:[transition:opacity_var(--dur-moderate)_var(--ease-standard)]";
