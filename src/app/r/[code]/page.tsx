import { redirect } from "next/navigation";
import { findSalonForDesigner } from "@/lib/salons";

const CODE_MAP: Record<string, string> = {
  js: "junseo",
  dh: "dohee",
  mj: "minjae",
  ws: "woosung",
  dh2: "doha",
  // full slugs also pass through
  junseo: "junseo",
  dohee: "dohee",
  minjae: "minjae",
  woosung: "woosung",
  doha: "doha",
};

export default async function ReviewShortUrl({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { code } = await params;
  const slug = CODE_MAP[code.toLowerCase()];
  if (!slug) {
    redirect("/");
  }

  const salonId = findSalonForDesigner(slug) || "acti";

  const qp = await searchParams;
  const queryString = Object.keys(qp).length
    ? "?" + new URLSearchParams(qp).toString()
    : "";

  redirect(`/${salonId}/${slug}/review${queryString}`);
}
