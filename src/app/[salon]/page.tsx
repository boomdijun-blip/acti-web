import { notFound, redirect } from "next/navigation";
import { getSalon, getAllSalonIds, findSalonForDesigner } from "@/lib/salons";
import { getAllDesignerSlugs } from "@/lib/designers";
import SalonPageClient from "./SalonPageClient";

export function generateStaticParams() {
  const salonParams = getAllSalonIds().map(id => ({ salon: id }));
  // Also generate for legacy designer slugs so they get pre-rendered as redirects
  const designerParams = getAllDesignerSlugs().map(slug => ({ salon: slug }));
  return [...salonParams, ...designerParams];
}

export default async function SalonOrLegacyPage({
  params,
  searchParams,
}: {
  params: Promise<{ salon: string }>;
  searchParams?: Promise<Record<string, string>>;
}) {
  const { salon: segment } = await params;

  // Check if it's a salon ID
  const salon = getSalon(segment);
  if (salon) {
    return <SalonPageClient salon={salon} />;
  }

  // Check if it's a legacy designer slug → redirect to /{salonId}/{designer}
  const salonId = findSalonForDesigner(segment);
  if (salonId) {
    const sp = searchParams ? await searchParams : {};
    const qs = Object.keys(sp).length ? "?" + new URLSearchParams(sp).toString() : "";
    redirect(`/${salonId}/${segment}${qs}`);
  }

  notFound();
}
