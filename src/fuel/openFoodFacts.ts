import type { Food } from './log';

// A generic client name; never personal details (see the spec).
const HEADERS = { 'User-Agent': 'Gainly/1.0 (fitness app)' };
const FIELDS =
  'code,product_name,brands,nutriments,serving_size,serving_quantity';
const BASE = 'https://world.openfoodfacts.org';

const n = (v: unknown) => {
  const x = typeof v === 'string' ? parseFloat(v) : (v as number);
  return typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : 0;
};

/** Open Food Facts product -> Food, or null when it can't be logged. */
export function parseProduct(p: any): Food | null {
  const name = String(p?.product_name ?? '').trim();
  const nu = p?.nutriments ?? {};
  let kcal = n(nu['energy-kcal_100g']);
  if (!kcal && n(nu.energy_100g)) {
    kcal = Math.round(n(nu.energy_100g) / 4.184);
  }
  if (!name || !kcal) {
    return null;
  }
  const rawBrand = Array.isArray(p?.brands)
    ? p.brands[0]
    : String(p?.brands ?? '').split(',')[0];
  // The search service tags brands with a language, e.g. "xx:Chobani".
  const brand =
    String(rawBrand ?? '')
      .replace(/^[a-z]{2}:/, '')
      .trim() || undefined;
  const servingG = n(p?.serving_quantity) || undefined;
  return {
    id: `off:${p.code ?? name}`,
    name,
    brand,
    per100: {
      kcal: Math.round(kcal),
      protein: n(nu.proteins_100g),
      carbs: n(nu.carbohydrates_100g),
      fat: n(nu.fat_100g),
    },
    servingG,
    servingLabel: servingG
      ? String(p.serving_size ?? `${servingG} g`)
      : undefined,
  };
}

/** Search the Open Food Facts database (needs internet). */
export async function searchFoods(query: string): Promise<Food[]> {
  const q = encodeURIComponent(query.trim());
  const res = await fetch(
    `https://search.openfoodfacts.org/search?q=${q}&page_size=25&fields=${FIELDS}`,
    { headers: HEADERS },
  );
  if (!res.ok) {
    throw new Error(`Search failed (${res.status})`);
  }
  const body = await res.json();
  return (body.hits ?? body.products ?? [])
    .map(parseProduct)
    .filter((f: Food | null): f is Food => !!f);
}

/** Look up a scanned barcode; null when the product isn't known. */
export async function lookupBarcode(code: string): Promise<Food | null> {
  const res = await fetch(
    `${BASE}/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`,
    { headers: HEADERS },
  );
  if (!res.ok) {
    return null;
  }
  const body = await res.json();
  return body?.status === 1 || body?.product
    ? parseProduct({ ...body.product, code })
    : null;
}

const c = (
  name: string,
  kcal: number,
  protein: number,
  carbs: number,
  fat: number,
  servingG?: number,
  servingLabel?: string,
): Food => ({
  id: `common:${name.toLowerCase().replace(/\W+/g, '-')}`,
  name,
  per100: { kcal, protein, carbs, fat },
  servingG,
  servingLabel,
});

/** Everyday foods, available offline (typical values per 100 g). */
export const COMMON_FOODS: Food[] = [
  c('Chicken breast, cooked', 165, 31, 0, 3.6, 150, '1 breast'),
  c('Egg, boiled', 155, 13, 1.1, 11, 50, '1 egg'),
  c('White rice, cooked', 130, 2.7, 28, 0.3, 160, '1 cup'),
  c('Brown rice, cooked', 123, 2.7, 26, 1, 160, '1 cup'),
  c('Oats, dry', 389, 17, 66, 7, 40, '1/2 cup'),
  c('Banana', 89, 1.1, 23, 0.3, 120, '1 medium'),
  c('Apple', 52, 0.3, 14, 0.2, 180, '1 medium'),
  c('Milk, whole', 61, 3.2, 4.8, 3.3, 250, '1 glass'),
  c('Greek yogurt, plain', 97, 9, 3.9, 5, 170, '1 pot'),
  c('Bread, whole wheat', 247, 13, 41, 3.4, 35, '1 slice'),
  c('Whey protein powder', 400, 80, 8, 6, 30, '1 scoop'),
  c('Salmon, cooked', 206, 22, 0, 12, 150, '1 fillet'),
  c('Beef, lean, cooked', 217, 26, 0, 12, 150, '1 portion'),
  c('Lentils, cooked', 116, 9, 20, 0.4, 200, '1 cup'),
  c('Chickpeas, cooked', 164, 8.9, 27, 2.6, 160, '1 cup'),
  c('Potato, boiled', 87, 1.9, 20, 0.1, 170, '1 medium'),
  c('Pasta, cooked', 158, 5.8, 31, 0.9, 200, '1 plate'),
  c('Peanut butter', 588, 25, 20, 50, 16, '1 tbsp'),
  c('Almonds', 579, 21, 22, 50, 28, '1 handful'),
  c('Olive oil', 884, 0, 0, 100, 14, '1 tbsp'),
  c('Avocado', 160, 2, 9, 15, 150, '1 avocado'),
  c('Broccoli', 34, 2.8, 7, 0.4, 90, '1 cup'),
  c('Cheddar cheese', 403, 25, 1.3, 33, 30, '1 slice'),
  c('Orange', 47, 0.9, 12, 0.1, 130, '1 medium'),
  c('Roti / chapati', 297, 9.6, 46, 7.5, 40, '1 roti'),
  c('Dal, cooked', 116, 7, 18, 2, 200, '1 bowl'),
];

export function searchCommon(query: string): Food[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return [];
  }
  return COMMON_FOODS.filter(f => f.name.toLowerCase().includes(q));
}
