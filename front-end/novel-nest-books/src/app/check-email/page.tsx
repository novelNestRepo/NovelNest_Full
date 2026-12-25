import Link from "next/link";
import AuthShell from "@/components/layout/AuthShell";
import { Button } from "@/components/ui/button";

export default function CheckEmail() {
  return (
    <AuthShell
      painting="astronomer"
      title="A letter is on its way."
      note="We sent you a confirmation email. Open it and follow the link to activate your account."
    >
      <div className="flex flex-col sm:flex-row gap-3">
        <Button size="lg" asChild><Link href="/login">Go to sign in</Link></Button>
        <Button size="lg" variant="outline" asChild><Link href="/register">Use another email</Link></Button>
      </div>
    </AuthShell>
  );
}
