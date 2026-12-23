"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  addCreativeToolAdmin,
  updateCreativeSettingsAdmin,
} from "@/actions/bhargav-workspace";
import {
  createCreativeProjectAdmin,
  setCreativeProjectPublicationStatus,
} from "@/actions/creative-admin";
import type { CreativeCategory } from "@/lib/creative/types";
import type { PublicationStatus } from "@/models/creative/shared";

interface CmsProps {
  data: {
    settings: {
      identity?: { availabilityConfirmed?: boolean; availabilityLabel?: { en?: string; te?: string } };
      contact?: { email?: string; youtubeUrl?: string };
      showreel?: { enabled?: boolean; videoSource?: "youtube" | "direct" | "none"; videoUrl?: string; duration?: string };
    } | null;
    projects: Array<{ _id: string; slug: string; title: string; category: string; publicationStatus: PublicationStatus }>;
    services: Array<{ _id: string; title: { en: string } }>;
    packages: Array<{ _id: string; name: { en: string }; pricingType: string }>;
    tools: Array<{ _id: string; name: string; category: string }>;
  };
}

export function CreativeCmsManager({ data }: CmsProps) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);

  // Settings form
  const [email, setEmail] = useState(data.settings?.contact?.email || "");
  const [youtubeUrl, setYoutubeUrl] = useState(data.settings?.contact?.youtubeUrl || "");
  const [availabilityConfirmed, setAvailabilityConfirmed] = useState(
    Boolean(data.settings?.identity?.availabilityConfirmed)
  );
  const [availabilityEn, setAvailabilityEn] = useState(
    data.settings?.identity?.availabilityLabel?.en || ""
  );
  const [showreelEnabled, setShowreelEnabled] = useState(
    Boolean(data.settings?.showreel?.enabled)
  );
  const [showreelSource, setShowreelSource] = useState<"youtube" | "direct" | "none">(
    data.settings?.showreel?.videoSource || "none"
  );
  const [showreelUrl, setShowreelUrl] = useState(data.settings?.showreel?.videoUrl || "");
  const [showreelDuration, setShowreelDuration] = useState(
    data.settings?.showreel?.duration || ""
  );

  // New project form
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [overview, setOverview] = useState("");
  const [category, setCategory] = useState<CreativeCategory>("short-form");
  const [videoUrl, setVideoUrl] = useState("");

  // Tool form
  const [toolName, setToolName] = useState("");
  const [toolCat, setToolCat] = useState("");

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await updateCreativeSettingsAdmin({
      email,
      youtubeUrl,
      availabilityConfirmed,
      availabilityEn,
      showreelEnabled,
      showreelSource,
      showreelUrl,
      showreelDuration,
    });
    setMsg(res.success ? "Creative settings updated." : res.error || "Failed to update settings.");
    router.refresh();
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await createCreativeProjectAdmin({
      slug,
      title,
      description,
      overview,
      category,
      videoSource: videoUrl ? "youtube" : "none",
      videoUrl: videoUrl || undefined,
      publicationStatus: "DRAFT",
    });
    if (res.success) {
      setSlug("");
      setTitle("");
      setDescription("");
      setOverview("");
      setVideoUrl("");
      setMsg("Creative project created as DRAFT.");
      router.refresh();
    } else {
      setMsg(res.error || "Failed to create project.");
    }
  };

  const handleAddTool = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await addCreativeToolAdmin({ name: toolName, category: toolCat });
    if (res.success) {
      setToolName("");
      setToolCat("");
      setMsg("Confirmed editing tool added.");
      router.refresh();
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-black">Creative Portfolio CMS</h1>
        <p className="text-xs text-muted-foreground">
          Manage public creative settings, showreel, portfolio projects (Draft/Published/Archived), and confirmed tools.
        </p>
      </div>

      {msg && (
        <div className="rounded-xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 p-3 text-xs font-semibold">
          {msg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Settings & Showreel */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Creative Settings &amp; Showreel</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveSettings} className="space-y-3 text-xs">
              <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Verified creative email" />
              <Input value={youtubeUrl} onChange={(e) => setYoutubeUrl(e.target.value)} placeholder="Verified YouTube channel URL" />
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={availabilityConfirmed} onChange={(e) => setAvailabilityConfirmed(e.target.checked)} />
                <span>Show Availability Status Publicly</span>
              </label>
              {availabilityConfirmed && (
                <Input value={availabilityEn} onChange={(e) => setAvailabilityEn(e.target.value)} placeholder="e.g. Available for Editing Projects" />
              )}
              <label className="flex items-center gap-2 pt-2">
                <input type="checkbox" checked={showreelEnabled} onChange={(e) => setShowreelEnabled(e.target.checked)} />
                <span>Enable Public Showreel</span>
              </label>
              <select
                value={showreelSource}
                onChange={(e) => setShowreelSource(e.target.value as "youtube" | "direct" | "none")}
                className="w-full rounded-md border bg-background px-2.5 py-1.5"
              >
                <option value="none">None</option>
                <option value="youtube">YouTube</option>
                <option value="direct">Direct HTTPS Video</option>
              </select>
              <Input value={showreelUrl} onChange={(e) => setShowreelUrl(e.target.value)} placeholder="Showreel Video URL" />
              <Input value={showreelDuration} onChange={(e) => setShowreelDuration(e.target.value)} placeholder="Duration (e.g. 01:20)" />
              <Button type="submit" size="sm">Save Settings</Button>
            </form>
          </CardContent>
        </Card>

        {/* Create Creative Project */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add Public Creative Project</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateProject} className="space-y-3 text-xs">
              <Input required value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="slug-like-this" />
              <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Project Title" />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CreativeCategory)}
                className="w-full rounded-md border bg-background px-2.5 py-1.5"
              >
                <option value="short-form">Short-form Videos</option>
                <option value="long-form">Long-form Videos</option>
                <option value="educational">Educational Videos</option>
                <option value="motion-graphics">Motion Graphics</option>
                <option value="thumbnails">Thumbnails</option>
                <option value="social-graphics">Social Media Graphics</option>
                <option value="promotional">Promotional Videos</option>
                <option value="before-after">Before &amp; After</option>
              </select>
              <Input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="Optional YouTube URL" />
              <Textarea required rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short description" />
              <Textarea required rows={2} value={overview} onChange={(e) => setOverview(e.target.value)} placeholder="Project overview" />
              <Button type="submit" size="sm">Create Draft Project</Button>
            </form>
          </CardContent>
        </Card>

        {/* Projects List */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Creative Projects ({data.projects.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {data.projects.length > 0 ? (
              data.projects.map((p) => (
                <div key={p._id} className="flex items-center justify-between border-b pb-2">
                  <div>
                    <strong>{p.title}</strong> <span className="text-muted-foreground">({p.category})</span>
                  </div>
                  <select
                    value={p.publicationStatus}
                    onChange={async (e) => {
                      await setCreativeProjectPublicationStatus(p._id, e.target.value as PublicationStatus);
                      router.refresh();
                    }}
                    className="rounded border bg-background px-2 py-1"
                  >
                    <option value="DRAFT">DRAFT</option>
                    <option value="PUBLISHED">PUBLISHED</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                </div>
              ))
            ) : (
              <p className="text-muted-foreground">No creative projects added yet.</p>
            )}
          </CardContent>
        </Card>

        {/* Confirmed Tools & Pricing Policy */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Confirmed Software Tools &amp; Packages</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <form onSubmit={handleAddTool} className="flex gap-2">
              <Input value={toolName} onChange={(e) => setToolName(e.target.value)} placeholder="Tool name" />
              <Input value={toolCat} onChange={(e) => setToolCat(e.target.value)} placeholder="Category" />
              <Button type="submit" size="sm">Add</Button>
            </form>
            <div className="flex flex-wrap gap-2">
              {data.tools.map((t) => (
                <span key={t._id} className="rounded-full border px-2.5 py-1">
                  {t.name} ({t.category})
                </span>
              ))}
            </div>
            <p className="text-muted-foreground pt-2 border-t">
              Packages remain configured as <strong>CUSTOM_QUOTE</strong> (unapproved video editing prices are not published).
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
