"use client";

import { useEffect, useState } from "react";

import { en } from "@/content/strings/en";

const STEPS = [
  "enroll.step.repository",
  "enroll.step.backlog",
  "enroll.step.squad",
] as const;
const STEP_MS = 900;

/**
 * What enrolling does (FR-13), for a call that takes a while. It is shown only while the call
 * runs, and nothing waits for it. Hidden from screen readers: the dialog tells them once.
 */
export function EnrollProgress() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (step === STEPS.length - 1) return;
    const timer = setTimeout(() => setStep(step + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [step]);
  return (
    <p aria-hidden className="text-ink-muted">
      {en[STEPS[step]!]}
    </p>
  );
}
