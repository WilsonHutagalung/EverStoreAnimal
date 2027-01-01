import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";

interface RegionItem {
  id: string;
  name: string;
}

const DATA_DIR = path.join(process.cwd(), "public", "data", "wilayah");

let localProvinces: RegionItem[] | null = null;
let localRegencies: Record<string, RegionItem[]> | null = null;
const remoteCache = new Map<string, RegionItem[]>();

async function loadLocalProvinces(): Promise<RegionItem[]> {
  if (localProvinces) return localProvinces;
  try {
    const raw = await readFile(path.join(DATA_DIR, "provinces.json"), "utf8");
    const parsed = JSON.parse(raw.replace(/^\uFEFF/, "")) as RegionItem[];
    localProvinces = Array.isArray(parsed) ? parsed : [];
    return localProvinces;
  } catch {
    return [];
  }
}

async function loadLocalRegencies(): Promise<Record<string, RegionItem[]>> {
  if (localRegencies) return localRegencies;
  try {
    const raw = await readFile(path.join(DATA_DIR, "regencies.json"), "utf8");
    const parsed = JSON.parse(raw.replace(/^\uFEFF/, "")) as Record<string, RegionItem[]>;
    localRegencies = parsed && typeof parsed === "object" ? parsed : {};
    return localRegencies;
  } catch {
    return {};
  }
}

async function fetchEmsifa(url: string): Promise<RegionItem[] | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(7000),
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as unknown;
    if (!Array.isArray(data) || data.length === 0) return null;
    return data
      .map((item: { id?: string | number; name?: string }) => ({
        id: String(item.id ?? "").replace(/\D/g, ""),
        name: String(item.name ?? "").trim(),
      }))
      .filter((x) => x.id && x.name);
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const type = searchParams.get("type") || "provinces";
  const parentId = (searchParams.get("parentId") || "").replace(/[^0-9]/g, "");

  // 1. Provinsi & Kota/Kabupaten dibaca langsung dari file lokal (instan & aman)
  if (type === "provinces") {
    const data = await loadLocalProvinces();
    return NextResponse.json(data);
  }

  if (type === "regencies" && parentId) {
    const map = await loadLocalRegencies();
    const list = map[parentId] ?? [];
    if (list.length > 0) {
      return NextResponse.json(list);
    }
  }

  // 2. Kecamatan & Kelurahan/Desa di-cache di memori server setelah diambil
  const cacheKey = `${type}:${parentId}`;
  const cached = remoteCache.get(cacheKey);
  if (cached) {
    return NextResponse.json(cached);
  }

  const emsifaPath = `${type}/${parentId}.json`;
  for (const base of [
    "https://www.emsifa.com/api-wilayah-indonesia/api",
    "https://emsifa.github.io/api-wilayah-indonesia/api",
  ]) {
    const data = await fetchEmsifa(`${base}/${emsifaPath}`);
    if (data && data.length > 0) {
      remoteCache.set(cacheKey, data);
      return NextResponse.json(data);
    }
  }

  return NextResponse.json([]);
}
