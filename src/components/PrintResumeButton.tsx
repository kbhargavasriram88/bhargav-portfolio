"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintResumeButton() {
  return (
    <Button type="button" variant="outline" className="gap-2 print:hidden" onClick={() => window.print()}>
      <Printer className="size-4" aria-hidden="true" /> Print / Save as PDF
    </Button>
  );
}
