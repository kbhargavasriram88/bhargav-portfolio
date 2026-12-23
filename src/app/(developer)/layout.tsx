import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { getSettings } from "@/actions/settings";

export default async function DeveloperLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settingsRes = await getSettings();
  const settings = settingsRes.success ? settingsRes.data : null;

  return (
    <>
      <Navbar
        offer={settings?.offer}
        requestForm={settings?.requestForm}
        certificatesEnabled={settings?.certificates?.enabled !== false}
      />
      <main className="flex-1 pt-16">{children}</main>
      <Footer />
    </>
  );
}
