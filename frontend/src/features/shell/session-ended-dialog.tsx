"use client";

import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { en } from "@/content/strings/en";
import { currentPath, signInPath } from "@/lib/session/roles";

/** M-14. The page stays behind it, and signing in leads back to the same address. */
export default function SessionEndedDialog() {
  const router = useRouter();
  return (
    <Dialog open>
      <DialogContent
        kind="confirm"
        title={en["session.endedTitle"]}
        description={en["session.ended"]}
        dismissible={false}
        footer={
          <Button onClick={() => router.push(signInPath(currentPath()))}>
            {en["action.signIn"]}
          </Button>
        }
      />
    </Dialog>
  );
}
