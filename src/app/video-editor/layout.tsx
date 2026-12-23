import React from "react";
import "./creative.css";
import { CreativeLanguageProvider } from "@/components/creative/CreativeLanguageProvider";
import { CreativePublicChrome } from "@/components/creative/CreativePublicChrome";

export default function VideoEditorLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <CreativeLanguageProvider>
      <CreativePublicChrome>{children}</CreativePublicChrome>
    </CreativeLanguageProvider>
  );
}
