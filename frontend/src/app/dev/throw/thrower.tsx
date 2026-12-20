"use client";

/** Throws until a test or a developer sets `worksim.throw` to "off" in sessionStorage. */
export function Thrower() {
  if (
    typeof window !== "undefined" &&
    sessionStorage.getItem("worksim.throw") !== "off"
  ) {
    throw new Error("Thrown by /dev/throw");
  }
  return <p>Nothing was thrown.</p>;
}
