"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function LandingHero() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="max-w-2xl text-center">
        <h1 className="text-5xl font-bold tracking-tight">Humanizer</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Paste AI-generated text, get natural-sounding writing back. See your
          AI detection score drop in real time.
        </p>
        <div className="mt-8 flex gap-4 justify-center">
          <Link href="/sign-in" className={cn(buttonVariants({ size: "lg" }))}>
            Sign In
          </Link>
          <Link
            href="/sign-up"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
          >
            Get Started
          </Link>
        </div>
      </div>
    </div>
  );
}
