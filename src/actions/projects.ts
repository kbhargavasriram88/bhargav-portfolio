"use server";

import { requireAdmin } from "@/lib/require-admin";
import dbConnect from "@/lib/mongodb";
import Project, { IProject } from "@/models/Project";
import { revalidatePath } from "next/cache";

export async function getProjects() {
  await dbConnect();
  const projects = await Project.find().sort({ order: 1, createdAt: -1 }).lean();
  return JSON.parse(JSON.stringify(projects)) as (Pick<IProject, "title" | "category" | "description" | "technologies" | "imageUrl" | "liveUrl" | "githubUrl" | "featured" | "order"> & { _id: string })[];
}

export async function createProject(data: Partial<IProject>) {
  await requireAdmin();
  try {
    await dbConnect();
    await Project.create(data);
    revalidatePath("/admin/projects");
    revalidatePath("/", "layout");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to create project:", error);
    throw new Error(error.message || "Failed to create project");
  }
}

export async function updateProject(id: string, data: Partial<IProject>) {
  await requireAdmin();
  try {
    await dbConnect();
    await Project.findByIdAndUpdate(id, data);
    revalidatePath("/admin/projects");
    revalidatePath("/", "layout");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to update project:", error);
    throw new Error(error.message || "Failed to update project");
  }
}

export async function deleteProject(id: string) {
  await requireAdmin();
  try {
    await dbConnect();
    await Project.findByIdAndDelete(id);
    revalidatePath("/admin/projects");
    revalidatePath("/", "layout");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete project:", error);
    throw new Error(error.message || "Failed to delete project");
  }
}
