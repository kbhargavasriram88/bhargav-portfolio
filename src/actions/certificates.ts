"use server";

import { requireAdmin } from "@/lib/require-admin";
import dbConnect from "@/lib/mongodb";
import Certificate, { type ICertificate } from "@/models/Certificate";
import { revalidatePath } from "next/cache";

export async function getCertificates() {
  await dbConnect();
  const certs = await Certificate.find().sort({ issueDate: -1 }).lean();
  return JSON.parse(JSON.stringify(certs)) as (Pick<ICertificate, "title" | "issuer" | "imageUrl" | "certificateUrl" | "order"> & { _id: string; date: string })[];
}

export async function createCertificate(data: any) {
  await requireAdmin();
  await dbConnect();
  await Certificate.create(data);
  revalidatePath("/admin/certificates");
  revalidatePath("/", "layout");
  return { success: true };
}

export async function updateCertificate(id: string, data: any) {
  await requireAdmin();
  await dbConnect();
  await Certificate.findByIdAndUpdate(id, data);
  revalidatePath("/admin/certificates");
  revalidatePath("/", "layout");
  return { success: true };
}

export async function deleteCertificate(id: string) {
  await requireAdmin();
  await dbConnect();
  await Certificate.findByIdAndDelete(id);
  revalidatePath("/admin/certificates");
  revalidatePath("/", "layout");
  return { success: true };
}
