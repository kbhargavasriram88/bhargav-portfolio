"use server";

import { requireAdmin } from "@/lib/require-admin";
import dbConnect from "@/lib/mongodb";
import Experience, { type IExperience } from "@/models/Experience";
import { normalizeExperience } from "@/lib/portfolio-content";
import { revalidatePath } from "next/cache";

export async function getExperience() {
  await dbConnect();
  const exp = await Experience.find().sort({ startDate: -1 }).lean();
  return JSON.parse(JSON.stringify(exp.map(normalizeExperience))) as (Pick<IExperience, "title" | "organization" | "description" | "type" | "current" | "order"> & { _id: string; startDate: string; endDate?: string })[];
}

export async function createExperience(data: any) {
  await requireAdmin();
  await dbConnect();
  await Experience.create(normalizeExperience(data));
  revalidatePath("/admin/experience");
  revalidatePath("/", "layout");
  return { success: true };
}

export async function updateExperience(id: string, data: any) {
  await requireAdmin();
  await dbConnect();
  await Experience.findByIdAndUpdate(id, normalizeExperience(data));
  revalidatePath("/admin/experience");
  revalidatePath("/", "layout");
  return { success: true };
}

export async function deleteExperience(id: string) {
  await requireAdmin();
  await dbConnect();
  await Experience.findByIdAndDelete(id);
  revalidatePath("/admin/experience");
  revalidatePath("/", "layout");
  return { success: true };
}
