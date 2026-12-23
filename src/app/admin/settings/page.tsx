"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSettings, updateSettings } from "@/actions/settings";
import type { PortfolioSettings } from "@/lib/portfolio-content";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Save, Plus, Trash2, Award } from "lucide-react";

export default function SettingsPage() {
  const router = useRouter();
  const [settings, setSettings] = useState<PortfolioSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    let active = true;
    getSettings().then((result) => {
      if (!active) return;
      if (result.success) setSettings(result.data);
      else setError(result.error);
    }).catch(() => {
      if (active) setError("An error occurred while fetching settings");
    }).finally(() => {
      if (active) setIsLoading(false);
    });
    return () => { active = false; };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setIsSaving(true);
    setError("");
    setSuccessMsg("");

    try {
      const res = await updateSettings(settings);
      if (!res.success) {
        setError(res.error || "Failed to save settings");
      } else {
        setSuccessMsg("Settings updated successfully!");
        router.refresh();
      }
    } catch {
      setError("An error occurred while saving settings");
    } finally {
      setIsSaving(false);
    }
  };

  function updateSection<K extends keyof PortfolioSettings>(section: K, values: Partial<PortfolioSettings[K]>) {
    setSettings((current) => current && { ...current, [section]: { ...current[section], ...values } });
  }

  function handleEducationChange(index: number, field: "title" | "status", value: string) {
    if (!settings) return;
    updateSection("about", {
      education: settings.about.education.map((entry, position) => position === index ? { ...entry, [field]: value } : entry),
    });
  }

  if (isLoading) return <div className="flex items-center justify-center h-64">Loading settings...</div>;
  if (!settings) return <div className="text-destructive text-center p-4">{error || "Error loading settings."}</div>;

  return (
    <div className="max-w-4xl space-y-6 pb-12">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Settings</h2>
        <p className="text-muted-foreground mt-2">Manage your Hero, About, and Social Links data.</p>
      </div>

      {error && <div className="p-4 bg-destructive/10 text-destructive rounded-md border border-destructive/20">{error}</div>}
      {successMsg && <div className="p-4 bg-emerald-500/10 text-emerald-500 rounded-md border border-emerald-500/20">{successMsg}</div>}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* HERO SECTION */}
        <Card>
          <CardHeader>
            <CardTitle>Hero Section</CardTitle>
            <CardDescription>The main landing section of your portfolio.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="hero-heading">Heading</Label>
              <Input id="hero-heading" value={settings.hero.heading} onChange={(e) => updateSection("hero", { heading: e.target.value })} required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="hero-subheading">Subheading</Label>
              <Input id="hero-subheading" value={settings.hero.subheading} onChange={(e) => updateSection("hero", { subheading: e.target.value })} required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="hero-description">Description</Label>
              <Textarea id="hero-description" rows={3} value={settings.hero.description} onChange={(e) => updateSection("hero", { description: e.target.value })} required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="hero-resume">Resume URL</Label>
              <Input id="hero-resume" placeholder="Optional URL for your resume document" value={settings.hero.resumeUrl} onChange={(e) => updateSection("hero", { resumeUrl: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="hero-profile-image">Profile Image URL</Label>
              <Input id="hero-profile-image" value={settings.hero.profileImageUrl} onChange={(e) => updateSection("hero", { profileImageUrl: e.target.value })} placeholder="/placeholder-profile.svg or https://..." />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <Label className="text-base">Available for Hire</Label>
                <p className="text-sm text-muted-foreground">Show an indicator that you are currently open to opportunities.</p>
              </div>
              <Switch checked={settings.hero.availableForHire} onCheckedChange={(checked) => updateSection("hero", { availableForHire: checked })} />
            </div>
          </CardContent>
        </Card>

        {/* ABOUT SECTION */}
        <Card>
          <CardHeader>
            <CardTitle>About Section</CardTitle>
            <CardDescription>Your journey, goals, and education timeline.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-2">
              <Label htmlFor="about-journey">My Journey</Label>
              <Textarea id="about-journey" rows={4} value={settings.about.journey} onChange={(e) => updateSection("about", { journey: e.target.value })} required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="about-goals">Career Goals</Label>
              <Textarea id="about-goals" rows={4} value={settings.about.careerGoals} onChange={(e) => updateSection("about", { careerGoals: e.target.value })} required />
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-base">Education Timeline</Label>
                <Button type="button" variant="outline" size="sm" onClick={() => updateSection("about", { education: [...settings.about.education, { title: "", status: "" }] })}>
                  <Plus className="w-4 h-4 mr-2" /> Add Item
                </Button>
              </div>
              {settings.about.education.map((edu, index) => (
                <div key={index} className="flex items-start gap-4 p-4 border rounded-md relative group">
                  <div className="grid grid-cols-2 gap-4 flex-1">
                    <div className="space-y-2">
                      <Label>Degree / Title</Label>
                      <Input value={edu.title} onChange={(e) => handleEducationChange(index, "title", e.target.value)} placeholder="e.g. B.Tech CSE" required />
                    </div>
                    <div className="space-y-2">
                      <Label>Status</Label>
                      <Input value={edu.status} onChange={(e) => handleEducationChange(index, "status", e.target.value)} placeholder="e.g. Present, Completed" required />
                    </div>
                  </div>
                  <Button type="button" variant="destructive" size="icon" onClick={() => updateSection("about", { education: settings.about.education.filter((_, position) => position !== index) })}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* SOCIAL LINKS */}
        <Card>
          <CardHeader>
            <CardTitle>Social Links</CardTitle>
            <CardDescription>Links for footer and contact buttons.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="social-github">GitHub URL</Label>
              <Input id="social-github" value={settings.socialLinks.github} onChange={(e) => updateSection("socialLinks", { github: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="social-linkedin">LinkedIn URL</Label>
              <Input id="social-linkedin" value={settings.socialLinks.linkedin} onChange={(e) => updateSection("socialLinks", { linkedin: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="social-email">Email Address</Label>
              <Input id="social-email" type="email" value={settings.socialLinks.email} onChange={(e) => updateSection("socialLinks", { email: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="social-whatsapp">WhatsApp URL</Label>
              <Input id="social-whatsapp" value={settings.socialLinks.whatsapp} onChange={(e) => updateSection("socialLinks", { whatsapp: e.target.value })} placeholder="https://wa.me/..." />
            </div>
          </CardContent>
        </Card>

        {/* Certificates Page & Section Visibility Control */}
        <Card className="border-emerald-500/20 shadow-md">
          <CardHeader>
            <CardTitle className="text-emerald-400 flex items-center gap-2">
              <Award className="w-5 h-5 text-emerald-400" />
              Certifications Section & Page Visibility
            </CardTitle>
            <CardDescription>
              Control whether the Certifications section appears on the homepage, in the navigation menu, and as a public route.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border p-4 bg-muted/20">
              <div className="space-y-0.5">
                <Label className="text-base font-semibold">Enable Certifications Section</Label>
                <p className="text-sm text-muted-foreground">
                  When enabled, visitors can see your certifications on the portfolio and access the certifications link.
                </p>
              </div>
              <Switch
                checked={settings.certificates?.enabled !== false}
                onCheckedChange={(checked) => updateSection("certificates", { enabled: checked })}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="cert-title">Section Heading</Label>
                <Input
                  id="cert-title"
                  value={settings.certificates?.title || ""}
                  onChange={(e) => updateSection("certificates", { title: e.target.value })}
                  placeholder="Certifications"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="cert-desc">Section Subtitle / Description</Label>
                <Input
                  id="cert-desc"
                  value={settings.certificates?.description || ""}
                  onChange={(e) => updateSection("certificates", { description: e.target.value })}
                  placeholder="Continuous learning and professional accreditations."
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" size="lg" disabled={isSaving} className="w-full sm:w-auto">
            <Save className="w-4 h-4 mr-2" />
            {isSaving ? "Saving Changes..." : "Save All Settings"}
          </Button>
        </div>
      </form>
    </div>
  );
}
