/**
 * Protein foods, meal ideas and suggestion logic.
 * Values are typical per-portion amounts (rounded, from USDA-style nutrition data).
 * Brands vary, so the UI tells people to check labels.
 */

export type FoodCategory = 'dairy' | 'eggs' | 'meat' | 'fish' | 'plant' | 'snack';

export interface Food {
  id: string;
  name: string;
  portion: string;
  protein: number;
  category: FoodCategory;
  vegetarian: boolean;
}

export const FOODS: Food[] = [
  // Dairy
  { id: 'greek_yogurt', name: 'Greek yogurt, plain', portion: '¾ cup (170 g)', protein: 17, category: 'dairy', vegetarian: true },
  { id: 'skyr', name: 'Skyr', portion: '1 pot (150 g)', protein: 16, category: 'dairy', vegetarian: true },
  { id: 'cottage', name: 'Cottage cheese', portion: '½ cup (113 g)', protein: 13, category: 'dairy', vegetarian: true },
  { id: 'milk', name: 'Milk', portion: '1 cup (240 ml)', protein: 8, category: 'dairy', vegetarian: true },
  { id: 'kefir', name: 'Kefir', portion: '1 cup (240 ml)', protein: 9, category: 'dairy', vegetarian: true },
  { id: 'cheddar', name: 'Cheddar cheese', portion: '1 slice / 1 oz (28 g)', protein: 7, category: 'dairy', vegetarian: true },
  { id: 'string_cheese', name: 'String cheese', portion: '1 stick', protein: 7, category: 'dairy', vegetarian: true },
  { id: 'whey', name: 'Protein powder (whey)', portion: '1 scoop (30 g)', protein: 24, category: 'dairy', vegetarian: true },
  // Eggs
  { id: 'eggs', name: 'Eggs', portion: '2 large', protein: 12, category: 'eggs', vegetarian: true },
  { id: 'egg_whites', name: 'Liquid egg whites', portion: '½ cup (120 ml)', protein: 13, category: 'eggs', vegetarian: true },
  // Meat
  { id: 'chicken', name: 'Chicken breast, cooked', portion: '100 g (palm-size)', protein: 31, category: 'meat', vegetarian: false },
  { id: 'beef', name: 'Lean ground beef (90%), cooked', portion: '100 g', protein: 26, category: 'meat', vegetarian: false },
  { id: 'pork', name: 'Pork tenderloin, cooked', portion: '100 g', protein: 26, category: 'meat', vegetarian: false },
  { id: 'turkey_slices', name: 'Turkey slices (deli)', portion: '4 slices (60 g)', protein: 10, category: 'meat', vegetarian: false },
  // Fish
  { id: 'tuna', name: 'Canned tuna, drained', portion: '1 small can (100 g)', protein: 25, category: 'fish', vegetarian: false },
  { id: 'salmon', name: 'Salmon, cooked', portion: '100 g', protein: 22, category: 'fish', vegetarian: false },
  { id: 'cod', name: 'Cod / white fish, cooked', portion: '100 g', protein: 23, category: 'fish', vegetarian: false },
  { id: 'shrimp', name: 'Shrimp, cooked', portion: '100 g', protein: 24, category: 'fish', vegetarian: false },
  // Plant
  { id: 'tofu', name: 'Firm tofu', portion: '100 g', protein: 14, category: 'plant', vegetarian: true },
  { id: 'tempeh', name: 'Tempeh', portion: '100 g', protein: 19, category: 'plant', vegetarian: true },
  { id: 'edamame', name: 'Edamame, shelled', portion: '½ cup (75 g)', protein: 9, category: 'plant', vegetarian: true },
  { id: 'lentils', name: 'Lentils, cooked', portion: '½ cup (100 g)', protein: 9, category: 'plant', vegetarian: true },
  { id: 'chickpeas', name: 'Chickpeas, cooked', portion: '½ cup (85 g)', protein: 7, category: 'plant', vegetarian: true },
  { id: 'black_beans', name: 'Black beans, cooked', portion: '½ cup (85 g)', protein: 7, category: 'plant', vegetarian: true },
  { id: 'quinoa', name: 'Quinoa, cooked', portion: '1 cup (185 g)', protein: 8, category: 'plant', vegetarian: true },
  { id: 'oats', name: 'Oats, dry', portion: '½ cup (40 g)', protein: 5, category: 'plant', vegetarian: true },
  { id: 'bread', name: 'Whole-grain bread', portion: '1 slice', protein: 4, category: 'plant', vegetarian: true },
  // Snacks
  { id: 'jerky', name: 'Beef jerky', portion: '1 oz (28 g)', protein: 9, category: 'snack', vegetarian: false },
  { id: 'protein_bar', name: 'Protein bar', portion: '1 bar', protein: 20, category: 'snack', vegetarian: true },
  { id: 'pumpkin_seeds', name: 'Pumpkin seeds', portion: '¼ cup (28 g)', protein: 8, category: 'snack', vegetarian: true },
  { id: 'almonds', name: 'Almonds', portion: '23 nuts (28 g)', protein: 6, category: 'snack', vegetarian: true },
  { id: 'peanut_butter', name: 'Peanut butter', portion: '2 tbsp (32 g)', protein: 7, category: 'snack', vegetarian: true },
];

export const CATEGORY_LABEL: Record<FoodCategory, string> = {
  dairy: 'Dairy',
  eggs: 'Eggs',
  meat: 'Meat',
  fish: 'Fish & seafood',
  plant: 'Plant-based',
  snack: 'Snacks',
};

export const CATEGORY_EMOJI: Record<FoodCategory, string> = {
  dairy: '🥛',
  eggs: '🥚',
  meat: '🍗',
  fish: '🐟',
  plant: '🌱',
  snack: '🥜',
};

/** Picture for each food in the guide (closest emoji where none is exact). */
export const FOOD_EMOJI: Record<string, string> = {
  greek_yogurt: '🥣', skyr: '🥄', cottage: '🫙', milk: '🥛', kefir: '🥛', cheddar: '🧀', string_cheese: '🧀', whey: '🥤',
  eggs: '🥚', egg_whites: '🍳',
  chicken: '🍗', beef: '🥩', pork: '🍖', turkey_slices: '🥪',
  tuna: '🐟', salmon: '🍣', cod: '🐟', shrimp: '🍤',
  tofu: '🍱', tempeh: '🍘', edamame: '🫛', lentils: '🍲', chickpeas: '🧆', black_beans: '🫘', quinoa: '🌾', oats: '🥣', bread: '🍞',
  jerky: '🥓', protein_bar: '🍫', pumpkin_seeds: '🎃', almonds: '🌰', peanut_butter: '🥜',
};

export const MEAL_EMOJI: Record<string, string> = {
  yogurt_bowl: '🍓', egg_scramble: '🍳', protein_oats: '🥣', cottage_toast: '🍞', skyr_smoothie: '🥤',
  chicken_quinoa: '🥗', tuna_wrap: '🌯', tofu_stirfry: '🥢', egg_chickpea_salad: '🥗',
  salmon_traybake: '🐟', beef_chili: '🌶️', shrimp_tacos: '🌮', tempeh_curry: '🍛', chicken_tray: '🍗',
  shake: '🥤', jerky_cheese: '🧀', cottage_berries: '🫐', edamame_snack: '🫛', boiled_eggs: '🥚', apple_pb: '🍎',
};

export const SLOT_EMOJI: Record<MealSlot, string> = { breakfast: '🌅', lunch: '☀️', dinner: '🌙', snack: '🍿' };

export const foodEmoji = (id: string) => FOOD_EMOJI[id] ?? '🍽️';
export const mealEmoji = (id: string) => MEAL_EMOJI[id] ?? '🍽️';

const FOOD_BY_ID = new Map(FOODS.map((f) => [f.id, f]));

export function food(id: string): Food {
  const f = FOOD_BY_ID.get(id);
  if (!f) throw new Error(`Unknown food: ${id}`);
  return f;
}

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export const SLOT_LABEL: Record<MealSlot, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snack',
};

export interface Meal {
  id: string;
  name: string;
  slot: MealSlot;
  minutes: number;
  /** Protein sources: `qty` is a multiple of the food's portion. Protein is calculated from these. */
  items: { food: string; qty: number; label: string }[];
  /** Low-protein extras (veg, spices, sauces), listed but not counted. */
  extras: string[];
  steps: string[];
}

export const MEALS: Meal[] = [
  // Breakfast
  {
    id: 'yogurt_bowl',
    name: 'Big Greek yogurt bowl',
    slot: 'breakfast',
    minutes: 3,
    items: [
      { food: 'greek_yogurt', qty: 1.5, label: '1 heaped cup Greek yogurt (255 g)' },
      { food: 'pumpkin_seeds', qty: 0.5, label: '2 tbsp pumpkin seeds' },
    ],
    extras: ['Handful of berries', 'Drizzle of honey (optional)'],
    steps: ['Spoon yogurt into a bowl.', 'Top with berries and seeds.'],
  },
  {
    id: 'egg_scramble',
    name: 'Veggie egg scramble',
    slot: 'breakfast',
    minutes: 8,
    items: [
      { food: 'eggs', qty: 1, label: '2 eggs' },
      { food: 'egg_whites', qty: 1, label: '½ cup liquid egg whites' },
      { food: 'cheddar', qty: 0.5, label: '2 tbsp grated cheddar' },
    ],
    extras: ['Spinach', 'Cherry tomatoes', 'Salt & pepper'],
    steps: ['Wilt spinach and tomatoes in a pan.', 'Add whisked eggs and whites, stir gently until just set.', 'Sprinkle cheese on top.'],
  },
  {
    id: 'protein_oats',
    name: 'Protein oats',
    slot: 'breakfast',
    minutes: 5,
    items: [
      { food: 'oats', qty: 1, label: '½ cup oats' },
      { food: 'milk', qty: 1, label: '1 cup milk' },
      { food: 'whey', qty: 1, label: '1 scoop protein powder' },
    ],
    extras: ['Cinnamon', 'Sliced banana'],
    steps: ['Cook oats in milk (2 min microwave).', 'Let cool 1 minute, then stir in protein powder so it doesn’t clump.', 'Top with banana and cinnamon.'],
  },
  {
    id: 'cottage_toast',
    name: 'Cottage cheese toast',
    slot: 'breakfast',
    minutes: 4,
    items: [
      { food: 'bread', qty: 2, label: '2 slices whole-grain bread' },
      { food: 'cottage', qty: 1, label: '½ cup cottage cheese' },
    ],
    extras: ['Sliced tomato or cucumber', 'Everything-bagel seasoning'],
    steps: ['Toast the bread.', 'Spread cottage cheese thickly, add toppings and seasoning.'],
  },
  {
    id: 'skyr_smoothie',
    name: 'Skyr berry smoothie',
    slot: 'breakfast',
    minutes: 3,
    items: [
      { food: 'skyr', qty: 1, label: '1 pot skyr (150 g)' },
      { food: 'milk', qty: 1, label: '1 cup milk' },
      { food: 'peanut_butter', qty: 0.5, label: '1 tbsp peanut butter' },
    ],
    extras: ['1 cup frozen berries'],
    steps: ['Blend everything until smooth.'],
  },
  // Lunch
  {
    id: 'chicken_quinoa',
    name: 'Chicken & quinoa bowl',
    slot: 'lunch',
    minutes: 10,
    items: [
      { food: 'chicken', qty: 1.2, label: '120 g cooked chicken (rotisserie works)' },
      { food: 'quinoa', qty: 1, label: '1 cup cooked quinoa' },
    ],
    extras: ['Cucumber, tomato, red onion', 'Lemon + olive oil'],
    steps: ['Chop the veg.', 'Add quinoa and sliced chicken to a bowl.', 'Dress with lemon and a little olive oil.'],
  },
  {
    id: 'tuna_wrap',
    name: 'Tuna salad wrap',
    slot: 'lunch',
    minutes: 5,
    items: [
      { food: 'tuna', qty: 1, label: '1 small can tuna, drained' },
      { food: 'greek_yogurt', qty: 0.33, label: '¼ cup Greek yogurt (instead of mayo)' },
    ],
    extras: ['1 tortilla', 'Celery, pickles, mustard', 'Lettuce'],
    steps: ['Mix tuna with yogurt, mustard and chopped celery.', 'Fill the tortilla with lettuce and tuna, roll up.'],
  },
  {
    id: 'tofu_stirfry',
    name: 'Tofu & edamame stir-fry',
    slot: 'lunch',
    minutes: 15,
    items: [
      { food: 'tofu', qty: 1.5, label: '150 g firm tofu, cubed' },
      { food: 'edamame', qty: 1, label: '½ cup edamame' },
    ],
    extras: ['Mixed stir-fry veg', 'Soy sauce, garlic, ginger', 'Small portion of rice'],
    steps: ['Pat tofu dry, fry until golden.', 'Add veg and edamame, stir-fry 4 minutes.', 'Add soy sauce, garlic and ginger. Serve with rice.'],
  },
  {
    id: 'egg_chickpea_salad',
    name: 'Egg & chickpea salad',
    slot: 'lunch',
    minutes: 12,
    items: [
      { food: 'eggs', qty: 1, label: '2 hard-boiled eggs' },
      { food: 'chickpeas', qty: 1, label: '½ cup chickpeas' },
      { food: 'cheddar', qty: 0.5, label: '2 tbsp crumbled cheese (or feta)' },
    ],
    extras: ['Salad leaves, tomato, cucumber', 'Vinaigrette'],
    steps: ['Boil eggs 9 minutes, cool and quarter.', 'Toss everything with the dressing.'],
  },
  // Dinner
  {
    id: 'salmon_traybake',
    name: 'Sheet-pan salmon',
    slot: 'dinner',
    minutes: 20,
    items: [
      { food: 'salmon', qty: 1.5, label: '150 g salmon fillet' },
      { food: 'quinoa', qty: 0.5, label: '½ cup cooked quinoa' },
    ],
    extras: ['Broccoli and peppers', 'Lemon, garlic, olive oil'],
    steps: ['Heat oven to 200 °C / 400 °F.', 'Roast veg 10 minutes, add salmon, roast 10–12 more.', 'Serve with quinoa and lemon.'],
  },
  {
    id: 'beef_chili',
    name: 'Quick beef & bean chili',
    slot: 'dinner',
    minutes: 25,
    items: [
      { food: 'beef', qty: 1, label: '100 g lean ground beef' },
      { food: 'black_beans', qty: 1, label: '½ cup black beans' },
    ],
    extras: ['Chopped tomatoes, onion', 'Chili powder, cumin'],
    steps: ['Brown beef with onion.', 'Add tomatoes, beans and spices, simmer 15 minutes.', 'Top with a spoon of Greek yogurt instead of sour cream.'],
  },
  {
    id: 'shrimp_tacos',
    name: 'Shrimp tacos',
    slot: 'dinner',
    minutes: 15,
    items: [
      { food: 'shrimp', qty: 1.25, label: '125 g shrimp' },
      { food: 'black_beans', qty: 0.5, label: '¼ cup black beans' },
    ],
    extras: ['2 small tortillas', 'Cabbage slaw, lime, salsa'],
    steps: ['Season shrimp with chili and lime, pan-fry 3 minutes.', 'Warm tortillas, fill with beans, shrimp and slaw.'],
  },
  {
    id: 'tempeh_curry',
    name: 'Tempeh & chickpea curry',
    slot: 'dinner',
    minutes: 25,
    items: [
      { food: 'tempeh', qty: 1, label: '100 g tempeh, cubed' },
      { food: 'chickpeas', qty: 1, label: '½ cup chickpeas' },
    ],
    extras: ['Curry paste, light coconut milk', 'Spinach', 'Small portion of rice'],
    steps: ['Fry tempeh until browned.', 'Add curry paste, coconut milk and chickpeas, simmer 10 minutes.', 'Stir in spinach. Serve with rice.'],
  },
  {
    id: 'chicken_tray',
    name: 'Chicken traybake with yogurt sauce',
    slot: 'dinner',
    minutes: 30,
    items: [
      { food: 'chicken', qty: 1.2, label: '120 g chicken breast' },
      { food: 'greek_yogurt', qty: 0.5, label: '⅓ cup Greek yogurt' },
    ],
    extras: ['Potatoes, zucchini, red onion', 'Garlic, lemon, herbs'],
    steps: ['Roast veg and chicken at 200 °C / 400 °F for 25 minutes.', 'Mix yogurt with garlic, lemon and herbs for the sauce.'],
  },
  // Snacks
  {
    id: 'shake',
    name: 'Protein shake',
    slot: 'snack',
    minutes: 1,
    items: [
      { food: 'whey', qty: 1, label: '1 scoop protein powder' },
      { food: 'milk', qty: 1, label: '1 cup milk' },
    ],
    extras: ['Ice', 'Optional: ½ banana'],
    steps: ['Shake or blend.'],
  },
  {
    id: 'jerky_cheese',
    name: 'Jerky + string cheese',
    slot: 'snack',
    minutes: 0,
    items: [
      { food: 'jerky', qty: 1, label: '1 oz beef jerky' },
      { food: 'string_cheese', qty: 1, label: '1 string cheese' },
    ],
    extras: [],
    steps: ['Grab and go.'],
  },
  {
    id: 'cottage_berries',
    name: 'Cottage cheese & berries',
    slot: 'snack',
    minutes: 1,
    items: [{ food: 'cottage', qty: 1, label: '½ cup cottage cheese' }],
    extras: ['Berries or pineapple'],
    steps: ['Top cottage cheese with fruit.'],
  },
  {
    id: 'edamame_snack',
    name: 'Salted edamame',
    slot: 'snack',
    minutes: 4,
    items: [{ food: 'edamame', qty: 2, label: '1 cup shelled edamame' }],
    extras: ['Sea salt, chili flakes'],
    steps: ['Microwave frozen edamame 3 minutes, season.'],
  },
  {
    id: 'boiled_eggs',
    name: 'Two boiled eggs',
    slot: 'snack',
    minutes: 10,
    items: [{ food: 'eggs', qty: 1, label: '2 hard-boiled eggs' }],
    extras: ['Salt, pepper, paprika'],
    steps: ['Boil a batch on Sunday — they keep 5 days in the fridge.'],
  },
  {
    id: 'apple_pb',
    name: 'Apple + peanut butter',
    slot: 'snack',
    minutes: 1,
    items: [{ food: 'peanut_butter', qty: 1, label: '2 tbsp peanut butter' }],
    extras: ['1 apple, sliced'],
    steps: ['Dip and enjoy.'],
  },
];

export function mealProtein(m: Meal): number {
  return Math.round(m.items.reduce((sum, it) => sum + food(it.food).protein * it.qty, 0));
}

export function isVegetarian(m: Meal): boolean {
  return m.items.every((it) => food(it.food).vegetarian);
}

/** Foods that are the centre of a plate; two of them together reads as odd advice. */
const MAIN_PROTEINS = new Set(['chicken', 'beef', 'pork', 'tuna', 'salmon', 'cod', 'shrimp', 'tofu', 'tempeh', 'whey']);

/** Listed in Foods, but nobody eats them as a stand-alone top-up. */
const INGREDIENT_ONLY = new Set(['oats', 'quinoa', 'bread']);

type GapPart = { kind: 'food'; food: Food } | { kind: 'meal'; meal: Meal };

export interface GapSuggestion {
  key: string;
  parts: GapPart[];
  title: string;
  detail: string;
  protein: number;
}

function partProtein(p: GapPart) {
  return p.kind === 'food' ? p.food.protein : mealProtein(p.meal);
}
function partId(p: GapPart) {
  return p.kind === 'food' ? p.food.id : p.meal.id;
}
function isMain(p: GapPart) {
  return p.kind === 'meal' ? p.meal.slot !== 'snack' : MAIN_PROTEINS.has(p.food.id);
}

/**
 * Up to `limit` ways to cover the remaining protein: one or two foods, a meal,
 * or a meal plus a snack. Never pairs two main proteins (e.g. chicken + beef).
 * Ranked by closeness to the gap, then fewer parts; each suggestion leads with a different item.
 */
export function fillGap(remaining: number, opts: { vegetarian?: boolean; limit?: number } = {}): GapSuggestion[] {
  if (remaining <= 0) return [];
  const foods: GapPart[] = FOODS.filter((f) => (!opts.vegetarian || f.vegetarian) && !INGREDIENT_ONLY.has(f.id)).map((food) => ({ kind: 'food', food }));
  const meals: GapPart[] = MEALS.filter((m) => !opts.vegetarian || isVegetarian(m)).map((meal) => ({ kind: 'meal', meal }));

  const cands: GapPart[][] = [];
  // Small gaps are best closed with foods; meals only once the gap is meal-sized.
  const pool = remaining >= 20 ? [...foods, ...meals] : foods;
  for (let i = 0; i < pool.length; i++) {
    cands.push([pool[i]]);
    for (let j = i + 1; j < pool.length; j++) {
      const a = pool[i];
      const b = pool[j];
      if (isMain(a) && isMain(b)) continue;
      // A plain main protein (cod, shrimp, protein powder) reads oddly next to a snack; suggest it on its own.
      if ((a.kind === 'food' && MAIN_PROTEINS.has(a.food.id)) || (b.kind === 'food' && MAIN_PROTEINS.has(b.food.id))) continue;
      if (a.kind === 'meal' && b.kind === 'meal' && a.meal.slot === b.meal.slot) continue;
      cands.push(partProtein(a) >= partProtein(b) ? [a, b] : [b, a]);
    }
  }

  const tol = Math.max(4, remaining * 0.2);
  const total = (ps: GapPart[]) => ps.reduce((s, p) => s + partProtein(p), 0);
  const ranked = cands
    .map((parts) => ({ parts, protein: total(parts) }))
    .filter((c) => Math.abs(c.protein - remaining) <= tol)
    .sort((x, y) => Math.abs(x.protein - remaining) - Math.abs(y.protein - remaining) || x.parts.length - y.parts.length);

  const out: GapSuggestion[] = [];
  const usedLead = new Set<string>();
  for (const c of ranked) {
    const lead = partId(c.parts[0]);
    if (usedLead.has(lead)) continue;
    usedLead.add(lead);
    out.push({
      key: c.parts.map(partId).join('+'),
      parts: c.parts,
      protein: c.protein,
      title: c.parts.map((p) => (p.kind === 'food' ? p.food.name : p.meal.name)).join(' + '),
      detail: c.parts.map((p) => (p.kind === 'food' ? p.food.portion : `${SLOT_LABEL[p.meal.slot].toLowerCase()} idea`)).join(' + '),
    });
    if (out.length === (opts.limit ?? 4)) break;
  }
  return out;
}

export interface DayPlan {
  meals: Meal[];
  protein: number;
}

/**
 * Example days (breakfast + lunch + dinner + 0–2 snacks) that reach the target.
 * Ranked by how little they overshoot; days below the target rank last.
 * `variant` picks the nth-best distinct day so "Show another day" rotates.
 */
export function dayPlan(target: number, opts: { vegetarian?: boolean; variant?: number } = {}): DayPlan | null {
  const ok = (m: Meal) => !opts.vegetarian || isVegetarian(m);
  const by = (slot: MealSlot) => MEALS.filter((m) => m.slot === slot && ok(m));
  const snacks = by('snack');
  const snackSets: Meal[][] = [[], ...snacks.map((s) => [s])];
  for (let i = 0; i < snacks.length; i++) for (let j = i + 1; j < snacks.length; j++) snackSets.push([snacks[i], snacks[j]]);

  const plans: DayPlan[] = [];
  for (const b of by('breakfast'))
    for (const l of by('lunch'))
      for (const d of by('dinner'))
        for (const ss of snackSets) {
          const meals = [b, l, d, ...ss];
          plans.push({ meals, protein: meals.reduce((s, m) => s + mealProtein(m), 0) });
        }
  if (plans.length === 0) return null;

  const score = (p: DayPlan) => (p.protein >= target ? p.protein - target : 1000 + (target - p.protein)) + p.meals.length * 0.5;
  plans.sort((x, y) => score(x) - score(y));

  // Make variants differ in their main meals, not just a swapped snack.
  const seen = new Set<string>();
  const distinct: DayPlan[] = [];
  for (const p of plans) {
    const key = p.meals.slice(0, 3).map((m) => m.id).join('|');
    if (seen.has(key)) continue;
    seen.add(key);
    distinct.push(p);
    if (distinct.length >= 12) break;
  }
  return distinct[(opts.variant ?? 0) % distinct.length];
}
