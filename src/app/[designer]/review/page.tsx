import { redirect } from "next/navigation";
import { findSalonForDesigner } from "@/lib/salons";
import { getAllDesignerSlugs } from "@/lib/designers";

export function generateStaticParams() {
  return getAllDesignerSlugs().map(slug => ({ designer: slug }));
}

export default async function LegacyReviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ designer: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { designer } = await params;
  const salonId = findSalonForDesigner(designer);
  if (!salonId) redirect("/");
  const sp = await searchParams;
  const qs = Object.keys(sp).length ? "?" + new URLSearchParams(sp).toString() : "";
  redirect(`/${salonId}/${designer}/review${qs}`);
}
