import type { Metadata } from "next";

import { SimulationScreen } from "@/features/catalog/simulation-screen";

export const metadata: Metadata = { title: "Simulation" };

/** S-22 */
export default async function SimulationPage({
  params,
}: PageProps<"/catalog/[simulationId]">) {
  const { simulationId } = await params;
  return <SimulationScreen simulationId={simulationId} />;
}
