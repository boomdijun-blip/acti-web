import { notFound } from "next/navigation";
import { getDesigner, getAllDesignerSlugs } from "@/lib/designers";
import { findSalonForDesigner } from "@/lib/salons";
import AdminDashboard from "@/components/AdminDashboard";

export function generateStaticParams() {
  return getAllDesignerSlugs().map((slug) => ({ designer: slug }));
}

export default async function AdminPage({ params }: { params: Promise<{ designer: string }> }) {
  const { designer: slug } = await params;
  const designer = getDesigner(slug);
  if (!designer) notFound();

  const salonId = findSalonForDesigner(slug) || "acti";

  return <AdminDashboard designer={designer} salonId={salonId} />;
}
