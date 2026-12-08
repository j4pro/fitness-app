import {
  lookupBarcode,
  parseProduct,
  searchCommon,
  searchFoods,
} from '../../src/fuel/openFoodFacts';

const product = {
  code: '737628064502',
  product_name: 'Greek Yogurt',
  brands: 'Fage, Other',
  serving_size: '170 g',
  serving_quantity: 170,
  nutriments: {
    'energy-kcal_100g': 97,
    proteins_100g: 9,
    carbohydrates_100g: 3.9,
    fat_100g: 5,
  },
};

afterEach(() => {
  (globalThis as any).fetch = undefined;
});

test('a product becomes a Food with per-100 g nutrients and a serving', () => {
  expect(parseProduct(product)).toEqual({
    id: 'off:737628064502',
    name: 'Greek Yogurt',
    brand: 'Fage',
    per100: { kcal: 97, protein: 9, carbs: 3.9, fat: 5 },
    servingG: 170,
    servingLabel: '170 g',
  });
});

test('energy in kJ only is converted to calories', () => {
  const f = parseProduct({
    ...product,
    nutriments: { energy_100g: 418.4, proteins_100g: 1 },
  });
  expect(f?.per100.kcal).toBe(100);
});

test('brands may come as a list with language prefixes', () => {
  expect(parseProduct({ ...product, brands: ['xx:Chobani'] })?.brand).toBe(
    'Chobani',
  );
});

test('products without a name or energy are skipped', () => {
  expect(parseProduct({ ...product, product_name: '' })).toBeNull();
  expect(parseProduct({ ...product, nutriments: {} })).toBeNull();
});

test('search sends a generic app name and no personal data', async () => {
  const fetch = jest.fn(async () => ({
    ok: true,
    json: async () => ({ hits: [product, { product_name: '' }] }),
  }));
  (globalThis as any).fetch = fetch;
  const foods = await searchFoods('greek yogurt');
  expect(foods.map(f => f.name)).toEqual(['Greek Yogurt']);
  const [url, init] = fetch.mock.calls[0] as unknown as [string, any];
  expect(url).toContain('search.openfoodfacts.org/search?q=greek%20yogurt');
  expect(init.headers['User-Agent']).toBe('Gainly/1.0 (fitness app)');
});

test('barcode lookup returns null when the product is unknown', async () => {
  (globalThis as any).fetch = jest.fn(async () => ({
    ok: true,
    json: async () => ({ status: 0 }),
  }));
  expect(await lookupBarcode('000')).toBeNull();
});

test('everyday foods are searchable offline', () => {
  expect(searchCommon('banana')[0].name).toBe('Banana');
  expect(searchCommon('chick').length).toBeGreaterThan(0);
});
