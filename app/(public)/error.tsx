"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

/** Shown inside the normal header and footer when a page's content can't be loaded. */
export default function PublicError() {
  return (
    <main className="min-h-screen bg-background">
      <section className="py-24 sm:py-32">
        <Container className="flex flex-col items-start gap-6">
          <h1 className="max-w-3xl text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.05] font-light tracking-[-0.02em] text-foreground">
            This page could not be loaded.
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-muted-foreground">
            The problem is on our side. Please try again in a moment, or contact us directly.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" className="h-11" onClick={() => window.location.reload()}>
              Try again
            </Button>
            <Button size="lg" className="h-11" variant="secondary" asChild>
              <Link href="/contact">Contact us</Link>
            </Button>
          </div>
        </Container>
      </section>
    </main>
  );
}
