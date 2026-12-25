"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AuthShell from "@/components/layout/AuthShell";
import { useAuth } from "@/lib/hooks/useAuth";
import Link from "next/link";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { login, isLoginLoading } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    
    try {
      await login({ email, password });
      router.push("/");
    } catch (err: any) {
      setError(err.message || "Login failed");
    }
  };

  return (
    <AuthShell painting="girl" title="Your chair is still warm." note="Sign in and pick up where you stopped.">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-12"
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-12"
            required
          />
        </div>
        {error && (
          <p role="alert" className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm font-medium">{error}</p>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={isLoginLoading}>
          {isLoginLoading ? "Signing in..." : "Sign in"}
        </Button>
      </form>
      <p className="mt-8 text-muted-foreground">
        New here?{" "}
        <Link href="/register" className="font-semibold text-primary hover:underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
