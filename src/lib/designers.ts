import type { Designer } from "./types";
export type { Designer };
import { salons } from "./salons";

export const designers: Record<string, Designer> = (() => {
  const result: Record<string, Designer> = {};
  for (const salon of Object.values(salons)) {
    Object.assign(result, salon.designers);
  }
  return result;
})();

export function getDesigner(slug: string): Designer | undefined { return designers[slug]; }
export function getAllDesignerSlugs(): string[] { return Object.keys(designers); }
