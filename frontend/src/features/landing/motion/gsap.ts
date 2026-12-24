/** GSAP and the plugins of the landing page. Import it only from parts that load on demand. */
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

import { ease } from "@/design/motion";

gsap.registerPlugin(useGSAP, CustomEase, ScrollTrigger, SplitText);

/** The curves of §2.7.1 under the names that GSAP uses. */
CustomEase.create("standard", ease.standard.join(","));
CustomEase.create("draft", ease.draft.join(","));

export { gsap, ScrollTrigger, SplitText, useGSAP };
