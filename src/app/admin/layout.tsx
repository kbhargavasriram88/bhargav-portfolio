import type { Metadata } from "next";
import { getServerSession } from "next-auth/next";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { BhargavWorkspaceShell } from "@/components/admin/BhargavWorkspaceShell";

export const metadata: Metadata = {
  title: "Bhargav Workspace | Admin",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string } | undefined)?.role;

  if (!session || role !== "admin") {
    redirect("/login");
  }

  return (
    <>
      <style>{`#fl-root { display: none !important; visibility: hidden !important; opacity: 0 !important; pointer-events: none !important; }`}</style>
      <BhargavWorkspaceShell>{children}</BhargavWorkspaceShell>
    </>
  );
}
