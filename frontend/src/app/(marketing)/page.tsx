import type { Metadata } from "next";

import { en } from "@/content/strings/en";
import { Disruptions } from "@/features/landing/disruptions";
import { Evidence } from "@/features/landing/evidence";
import { Hero } from "@/features/landing/hero";
import { Shift } from "@/features/landing/shift";
import { Squad } from "@/features/landing/squad";
import { Story } from "@/features/landing/story";
import { readShowcase } from "@/lib/api/showcase";

export const metadata: Metadata = {
  title: { absolute: en["landing.label"] },
  description: en["landing.sub"],
};

/** S-01. Built once, with the demo records of the read-only engine (§4.3.4). */
export default async function LandingPage() {
  const showcase = await readShowcase();
  return (
    <main id="main" tabIndex={-1}>
      <Hero ticketKey={showcase.story.ticket.displayKey} />
      <Story showcase={showcase} />
      <Squad />
      <Shift shift={showcase.learner.shiftWindow!} />
      <Disruptions incidents={showcase.incidents} />
      <Evidence portfolio={showcase.portfolio} completed={showcase.completed} />
    </main>
  );
}
