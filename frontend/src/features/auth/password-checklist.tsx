import { CheckCircleIcon } from "@phosphor-icons/react/dist/ssr/CheckCircle";
import { XCircleIcon } from "@phosphor-icons/react/dist/ssr/XCircle";

import { en } from "@/content/strings/en";
import { PASSWORD_RULES } from "@/lib/session/password-policy";

/** The policy point by point, live while the user types (UI-12). */
export function PasswordChecklist({
  id,
  password,
}: {
  id: string;
  password: string;
}) {
  return (
    <ul id={id} className="grid grid-cols-2 gap-x-4 gap-y-1 max-sm:grid-cols-1">
      {PASSWORD_RULES.map((rule) => {
        const met = rule.test(password);
        const RuleIcon = met ? CheckCircleIcon : XCircleIcon;
        return (
          <li
            key={rule.id}
            data-met={met}
            className={`flex items-center gap-1.5 ${met ? "text-success" : "text-ink-muted"}`}
          >
            <RuleIcon size={16} aria-hidden className="shrink-0" />
            <span className="sr-only">
              {en[met ? "auth.rule.met" : "auth.rule.unmet"]}{" "}
            </span>
            {en[`auth.rule.${rule.id}`]}
          </li>
        );
      })}
    </ul>
  );
}
