import Link from "next/link";
import { ArrowRight } from "lucide-react";
import AuthShell from "@/components/layout/AuthShell";
import { Button } from "@/components/ui/button";

export default function WelcomePage() {
  return (
    <AuthShell painting="candle" title="Welcome home." note="Your email is confirmed. Here is a quick look around before you sit down.">
      <video
        autoPlay
        loop
        muted
        playsInline
        className="w-full aspect-video object-cover rounded-xl border-4 border-card shadow-lg mb-8"
      >
        <source src="/novel_nest.mp4" type="video/mp4" />
      </video>
      <Button size="lg" asChild>
        <Link href="/login">Sign in <ArrowRight aria-hidden /></Link>
      </Button>
    </AuthShell>
  );
}
