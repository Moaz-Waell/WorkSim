import { TitleBlock } from "@/components/patterns/title-block";

/** A screen that a later task builds: its name and nothing invented. */
export function ScreenTitle({ name }: { name: string }) {
  return <TitleBlock title={<h1 className="type-heading-xl">{name}</h1>} />;
}
