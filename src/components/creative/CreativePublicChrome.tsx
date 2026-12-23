"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { CreativeNavbar } from "./CreativeNavbar";
import { CreativeFooter } from "./CreativeFooter";

export function CreativePublicChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isClientPortal = pathname.startsWith("/video-editor/client-portal");

  if (isClientPortal) {
    return <>{children}</>;
  }

  return (
    <>
      <CreativeNavbar />
      <main className="relative z-10 flex-1">{children}</main>
      <CreativeFooter />
    </>
  );
}
