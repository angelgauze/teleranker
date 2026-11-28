import areaData from "./areas.json";

/**
 * Areas a review can name: every province, the Metro Manila cities and
 * Pateros, and the cities that sit outside a province, from the PSA's
 * Philippine Standard Geographic Code (PSGC). Reviews store the PSGC code,
 * never typed text. To refresh, convert a newer PSGC "Provincial Summary"
 * into areas.json (see README, "Review areas").
 */

export type AreaKind = "province" | "city" | "municipality" | "special";

export interface Area {
  /** 10-digit PSGC code. */
  code: string;
  name: string;
  kind: AreaKind;
  region: string;
}

export const AREA_SOURCE: string = areaData.source;
export const AREAS: readonly Area[] = areaData.areas as Area[];

const BY_CODE = new Map(AREAS.map((area) => [area.code, area]));

export function findArea(code: string | null | undefined): Area | undefined {
  return code ? BY_CODE.get(code) : undefined;
}

export function isAreaCode(code: string): boolean {
  return BY_CODE.has(code);
}

/** Lower case without accents, so "las pinas" finds "Las Piñas". */
function fold(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/**
 * Areas for type-to-search: names that start with the query first, then names
 * that contain it, alphabetical within each group. "City of" is ignored when
 * matching the start, so "mak" finds "City of Makati".
 */
export function searchAreas(query: string, limit = 8): Area[] {
  const q = fold(query.trim());
  if (!q) return [];
  const starts: Area[] = [];
  const contains: Area[] = [];
  for (const area of AREAS) {
    const name = fold(area.name);
    const bare = name.replace(/^city of /, "");
    if (name.startsWith(q) || bare.startsWith(q)) starts.push(area);
    else if (name.includes(q)) contains.push(area);
  }
  return [...starts, ...contains].slice(0, limit);
}
