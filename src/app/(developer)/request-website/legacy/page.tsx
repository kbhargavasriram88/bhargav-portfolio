import type { Metadata } from "next";
import { WebsiteRequestForm } from "@/components/request-form/WebsiteRequestForm";

export const metadata: Metadata = {
  title: "Legacy Website Request Form | Bhargava Sri Ram",
  robots: { index: false, follow: false },
};

export default function LegacyRequestWebsitePage() {
  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 bg-[#FAFAFA] dark:bg-[#0B0F17]">
      <div className="max-w-5xl mx-auto">
        <WebsiteRequestForm />
      </div>
    </div>
  );
}
