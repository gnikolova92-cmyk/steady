import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  CATEGORY_LABEL,
  FOODS,
  MEALS,
  SLOT_LABEL,
  dayPlan,
  fillGap,
  isVegetarian,
  mealProtein,
  type FoodCategory,
  type Meal,
  type MealSlot,
} from '@/lib/protein.ts';
import { useStore } from '@/state/store';
import { Button, Card, Chip, H1, H2, Locked, Muted, useStyles } from '@/ui/components';
import { PAD, useColors } from '@/ui/theme';

type Tab = 'gap' | 'foods' | 'meals';
const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];
const CATEGORIES = Object.keys(CATEGORY_LABEL) as FoodCategory[];

export default function ProteinGuide() {
  const C = useColors();
  const s = useStyles();
  const { profile, todayCheckIn, addProtein, updateProfile, premium } = useStore();
  const [tab, setTab] = useState<Tab>('gap');
  const [variant, setVariant] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  if (!profile) return null;

  const veg = !!profile.vegetarian;
  const target = profile.proteinTarget;
  const eaten = todayCheckIn.protein;
  const remaining = Math.max(0, target - eaten);

  function log(grams: number) {
    addProtein(grams);
    setToast(`+${grams} g logged`);
    setTimeout(() => setToast(null), 2000);
  }

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  const plan = dayPlan(target, { vegetarian: veg, variant });
  const gap = fillGap(remaining, { vegetarian: veg });
  const meals = MEALS.filter((m) => !veg || isVegetarian(m));
  // Free users get the first idea in each meal slot.
  const freeMealIds = new Set(SLOTS.map((sl) => meals.find((m) => m.slot === sl)?.id));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: PAD, paddingTop: 4 }}>
        <H1>What to eat</H1>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} hitSlop={12}>
          <Text style={{ fontSize: 22, color: C.muted }}>✕</Text>
        </Pressable>
      </View>

      <View style={{ paddingHorizontal: PAD, paddingTop: 8, gap: 10 }}>
        <Muted>
          {remaining > 0 ? `${eaten} of ${target} g today — ${remaining} g to go.` : `You hit ${target} g today. Nice work.`}
        </Muted>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Chip label="Fill my gap" selected={tab === 'gap'} onPress={() => setTab('gap')} />
          <Chip label="Foods" selected={tab === 'foods'} onPress={() => setTab('foods')} />
          <Chip label="Meal ideas" selected={tab === 'meals'} onPress={() => setTab('meals')} />
          <Chip label={veg ? '🌱 Vegetarian ✓' : '🌱 Vegetarian'} selected={veg} onPress={() => updateProfile({ vegetarian: !veg })} />
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: PAD, gap: 12 }}>
        {tab === 'gap' && (
          <>
            {remaining > 0 && (
              <Card style={{ gap: 10 }}>
                <H2>Close today’s {remaining} g gap</H2>
                {gap.length === 0 && <Muted>Almost there — any snack from the Foods list will do it.</Muted>}
                {gap.map((g) => (
                  <View key={g.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={s.label}>{g.title}</Text>
                      <Muted style={{ fontSize: 13 }}>{g.detail}</Muted>
                    </View>
                    <AddButton grams={g.protein} onPress={() => log(g.protein)} />
                  </View>
                ))}
              </Card>
            )}

            {plan && (
              <Card style={{ gap: 12 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <H2>Example {target} g day</H2>
                  <Text style={[s.label, { color: C.brand }]}>{plan.protein} g</Text>
                </View>
                {plan.meals.map((m) => (
                  <MealRow key={m.id} meal={m} open={open === `plan:${m.id}`} onToggle={() => setOpen(open === `plan:${m.id}` ? null : `plan:${m.id}`)} onLog={() => log(mealProtein(m))} />
                ))}
                {premium ? (
                  <Button label="Show another day" variant="ghost" onPress={() => setVariant(variant + 1)} />
                ) : (
                  <Button label="🔒 More example days with Steady+" variant="ghost" onPress={() => router.push('/paywall')} />
                )}
              </Card>
            )}
          </>
        )}

        {tab === 'foods' &&
          CATEGORIES.map((cat) => {
            const foods = FOODS.filter((f) => f.category === cat && (!veg || f.vegetarian));
            if (foods.length === 0) return null;
            return (
              <Card key={cat} style={{ gap: 10 }}>
                <H2>{CATEGORY_LABEL[cat]}</H2>
                {foods.map((f) => (
                  <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={s.label}>{f.name}</Text>
                      <Muted style={{ fontSize: 13 }}>{f.portion}</Muted>
                    </View>
                    <AddButton grams={f.protein} onPress={() => log(f.protein)} />
                  </View>
                ))}
              </Card>
            );
          })}

        {tab === 'meals' &&
          SLOTS.map((slot) => (
            <View key={slot} style={{ gap: 8 }}>
              <H2>{SLOT_LABEL[slot]}</H2>
              {meals
                .filter((m) => m.slot === slot)
                .map((m) =>
                  premium || freeMealIds.has(m.id) ? (
                    <Card key={m.id}>
                      <MealRow meal={m} open={open === m.id} onToggle={() => setOpen(open === m.id ? null : m.id)} onLog={() => log(mealProtein(m))} />
                    </Card>
                  ) : (
                    <Pressable key={m.id} accessibilityRole="button" onPress={() => router.push('/paywall')}>
                      <Card style={{ flexDirection: 'row', justifyContent: 'space-between', opacity: 0.7 }}>
                        <Text style={s.label}>🔒 {m.name}</Text>
                        <Text style={[s.label, { color: C.brand }]}>{mealProtein(m)} g</Text>
                      </Card>
                    </Pressable>
                  ),
                )}
            </View>
          ))}

        {tab === 'meals' && !premium && (
          <Locked title="All meal ideas" body={`${MEALS.length} quick, high-protein meals and snacks, plus a new example day whenever you want one.`} onUnlock={() => router.push('/paywall')} />
        )}

        <Muted style={{ fontSize: 12 }}>Protein amounts are typical values and vary by brand — check the label for exact numbers.</Muted>
      </ScrollView>

      {toast && (
        <View pointerEvents="none" style={{ position: 'absolute', bottom: 32, left: PAD, right: PAD, alignItems: 'center' }}>
          <Text style={{ backgroundColor: C.ink, color: C.bg, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, overflow: 'hidden', fontWeight: '600' }}>
            {toast}
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
}

function AddButton({ grams, onPress }: { grams: number; onPress: () => void }) {
  const C = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Log ${grams} grams`}
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: C.brandSoft,
        borderRadius: 999,
        paddingHorizontal: 14,
        paddingVertical: 8,
        opacity: pressed ? 0.7 : 1,
      })}>
      <Text style={{ color: C.brand, fontWeight: '800', fontSize: 15 }}>+{grams} g</Text>
    </Pressable>
  );
}

function MealRow({ meal, open, onToggle, onLog }: { meal: Meal; open: boolean; onToggle: () => void; onLog: () => void }) {
  const C = useColors();
  const s = useStyles();
  const g = mealProtein(meal);
  return (
    <View style={{ gap: 8 }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onToggle} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Muted style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.6 }}>
            {SLOT_LABEL[meal.slot]} · {meal.minutes > 0 ? `${meal.minutes} min` : 'no cooking'}
          </Muted>
          <Text style={s.label}>{meal.name}</Text>
        </View>
        <Text style={[s.label, { color: C.brand }]}>{g} g</Text>
        <Text style={{ color: C.muted }}>{open ? '▴' : '▾'}</Text>
      </Pressable>
      {open && (
        <View style={{ gap: 6, paddingLeft: 2 }}>
          {meal.items.map((it) => (
            <Text key={it.label} style={{ color: C.ink, fontSize: 15 }}>
              • {it.label}
            </Text>
          ))}
          {meal.extras.map((x) => (
            <Text key={x} style={{ color: C.muted, fontSize: 15 }}>
              • {x}
            </Text>
          ))}
          {meal.steps.map((st, i) => (
            <Text key={st} style={{ color: C.ink, fontSize: 15, lineHeight: 21 }}>
              {i + 1}. {st}
            </Text>
          ))}
          <Button label={`I ate this (+${g} g)`} onPress={onLog} />
        </View>
      )}
    </View>
  );
}
