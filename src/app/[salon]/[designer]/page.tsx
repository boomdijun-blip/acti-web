import { notFound, redirect } from "next/navigation";
import { getDesignerWithSalon, getAllSalonIds, getSalon, findSalonForDesigner } from "@/lib/salons";
import { getAllDesignerSlugs } from "@/lib/designers";
import { Suspense } from "react";
import DesignerEntryClient from "./DesignerEntryClient";

export function generateStaticParams() {
  const params: { salon: string; designer: string }[] = [];
  for (const salonId of getAllSalonIds()) {
    const salon = getSalon(salonId);
    if (!salon) continue;
    for (const designerSlug of Object.keys(salon.designers)) {
      params.push({ salon: salonId, designer: designerSlug });
    }
  }
  // Also generate legacy designer/review patterns
  for (const slug of getAllDesignerSlugs()) {
    params.push({ salon: slug, designer: "review" });
  }
  return params;
}

export default async function SalonDesignerPage({
  params,
  searchParams,
}: {
  params: Promise<{ salon: string; designer: string }>;
  searchParams: Promise<{ type?: string; t?: string } & Record<string, string>>;
}) {
  const { salon: salonId, designer: designerSlug } = await params;

  // Handle legacy URL: /{designerSlug}/review → /{salonId}/{designerSlug}/review
  if (designerSlug === "review") {
    const legacySalonId = findSalonForDesigner(salonId);
    if (legacySalonId) {
      const sp = await searchParams;
      const qs = Object.keys(sp).length ? "?" + new URLSearchParams(sp).toString() : "";
      redirect(`/${legacySalonId}/${salonId}/review${qs}`);
    }
    notFound();
  }

  // Handle legacy URL: /{designerSlug}/{adminOrOther} — check if salon segment is actually a designer
  // Normal flow: check proper salon/designer combo
  const result = getDesignerWithSalon(salonId, designerSlug);
  if (result) {
    const { salon, designer } = result;
    const { type, t } = await searchParams;
    const resolvedType = type || t;

    return (
      <Suspense>
        <DesignerEntryClient designer={designer} salon={salon} initialType={resolvedType} />
      </Suspense>
    );
  }

  notFound();
}
