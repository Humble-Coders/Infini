"use client";

import { Button } from "@/components/ui/button";

/** Shown under the admin menu when a screen's content can't be loaded, instead of an empty or sample list. */
export default function AdminError() {
  return (
    <div className="flex flex-col items-start gap-4 rounded-2xl border border-border/80 bg-card/60 p-6">
      <h1 className="text-xl font-bold tracking-tight text-foreground">This screen could not be loaded</h1>
      <p className="max-w-xl text-sm text-muted-foreground">
        The database did not answer. Nothing was changed or lost. Please try again in a moment.
      </p>
      <Button onClick={() => window.location.reload()}>Try again</Button>
    </div>
  );
}
