export { default, metadata } from "../page";

/** The tabs of S-28. Every other address is a 404. */
export const dynamicParams = false;

export const generateStaticParams = () =>
  [
    "profile",
    "work-schedule",
    "appearance",
    "portfolio",
    "notifications",
    "enrollments",
    "data-privacy",
  ].map((tab) => ({ tab }));
