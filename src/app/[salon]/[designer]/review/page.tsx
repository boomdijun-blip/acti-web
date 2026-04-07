import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getDesignerWithSalon, getAllSalonIds, getSalon } from "@/lib/salons";
import ReviewForm from "@/components/ReviewForm";

export function generateStaticParams() {
  const params: { salon: string; designer: string }[] = [];
  for (const salonId of getAllSalonIds()) {
    const salon = getSalon(salonId);
    if (!salon) continue;
    for (const designerSlug of Object.keys(salon.designers)) {
      params.push({ salon: salonId, designer: designerSlug });
    }
  }
  return params;
}

export default async function SalonDesignerReviewPage({
  params,
}: {
  params: Promise<{ salon: string; designer: string }>;
}) {
  const { salon: salonId, designer: designerSlug } = await params;
  const result = getDesignerWithSalon(salonId, designerSlug);
  if (!result) notFound();

  const { salon, designer } = result;

  return (
    <Suspense>
      <ReviewForm designer={designer} salonId={salon.id} />
    </Suspense>
  );
}
