import Link from "next/link";
import AuthShell from "@/components/layout/AuthShell";
import { Button } from "@/components/ui/button";

export default function ConfirmEmail() {
  return (
    <AuthShell
      painting="astronomer"
      title="You're on the list."
      note="Your email has been confirmed. You can sign in now."
    >
      <Button size="lg" asChild><Link href="/login">Go to sign in</Link></Button>
    </AuthShell>
  );
}
