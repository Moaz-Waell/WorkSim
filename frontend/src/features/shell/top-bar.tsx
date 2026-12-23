import { QuestionIcon } from "@phosphor-icons/react/dist/ssr/Question";

import { ThemeToggle } from "@/components/patterns/theme-toggle";
import { Wordmark } from "@/design/glyphs/brand";

import { BarFrame } from "./bar-frame";
import { HelpMenu, HomeLink, UserMenu } from "./top-bar-menus";

/** Of every page behind sign-in (§3.2). Search, notifications and the enrollment join later. */
export function TopBar() {
  return (
    <BarFrame
      logo={
        <HomeLink>
          <Wordmark />
        </HomeLink>
      }
    >
      <ThemeToggle />
      <HelpMenu icon={<QuestionIcon />} />
      <UserMenu />
    </BarFrame>
  );
}
