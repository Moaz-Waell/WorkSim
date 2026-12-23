"use client";

import { useEffect, useState, type ComponentType } from "react";

/**
 * A component whose code loads when it is first shown, or earlier through `preload` (FU-022).
 * Nothing shows until then. React's `lazy` is not used here: it finishes a load with its
 * lowest priority, and on a busy page a toast or a tooltip could wait for seconds. When the
 * code cannot be loaded, the next time it is shown tries again.
 */
export function onDemand<Props extends object>(
  load: () => Promise<{ default: ComponentType<Props> }>,
) {
  let Loaded: ComponentType<Props> | undefined;

  const preload = () =>
    load().then((module) => {
      Loaded = module.default;
    });

  function OnDemand(props: Props) {
    const [, setReady] = useState(false);
    useEffect(() => {
      if (Loaded) return;
      let gone = false;
      preload().then(
        () => {
          if (!gone) setReady(true);
        },
        () => {},
      );
      return () => {
        gone = true;
      };
    }, []);
    return Loaded ? <Loaded {...props} /> : null;
  }

  return Object.assign(OnDemand, { preload });
}
