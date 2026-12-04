import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  CATEGORY_EMOJI,
  CATEGORY_LABEL,
  FOODS,
  MEALS,
  SLOT_EMOJI,
  SLOT_LABEL,
  dayPlan,
  fillGap,
  foodEmoji,
  isVegetarian,
  mealEmoji,
  mealProtein,
  type Food,
  type FoodCategory,
  type GapSuggestion,
  type Meal,
  type MealSlot,
} from '@/lib/protein.ts';
import { success, tap } from '@/state/feedback';
import { useStore } from '@/state/store';
import { Button, Card, Chip, H1, H2, Locked, Muted, SheetHandle, useStyles } from '@/ui/components';
import { PAD, useColors } from '@/ui/theme';

type Tab = 'gap' | 'foods' | 'meals';
const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];
const CATEGORIES = Object.keys(CATEGORY_LABEL) as FoodCategory[];

export default function ProteinGuide() {
  const C = useColors();
  const { profile, todayCheckIn, addProtein, updateProfile, premium } = useStore();
  const [tab, setTab] = useState<Tab>('gap');
  const [category, setCategory] = useState<FoodCategory | 'all'>('all');
  const [variant, setVariant] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; undo: number | null } | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);
  if (!profile) return null;

  const veg = !!profile.vegetarian;
  const target = profile.proteinTarget;
  const eaten = todayCheckIn.protein;
  const remaining = Math.max(0, target - eaten);

  function showToast(text: string, undo: number | null) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ text, undo });
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }

  /** Log protein; `key` counts taps on a food or meal so its tile shows ×2, ×3… */
  function log(grams: number, label: string, key: string) {
    const reached = eaten < target && eaten + grams >= target;
    addProtein(grams);
    setCounts((c) => ({ ...c, [key]: (c[key] ?? 0) + 1 }));
    if (reached) {
      success();
      showToast(`🎉 ${target} g reached — great day!`, grams);
    } else {
      showToast(`${label} · +${grams} g`, grams);
    }
  }

  function undo(grams: number) {
    tap();
    addProtein(-grams);
    setToast(null);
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
  const foods = FOODS.filter((f) => (category === 'all' || f.category === category) && (!veg || f.vegetarian));
  const cats = CATEGORIES.filter((c) => FOODS.some((f) => f.category === c && (!veg || f.vegetarian)));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <SheetHandle />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: PAD, paddingTop: 4 }}>
        <H1>What to eat</H1>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Pressable
            accessibilityRole="switch"
            accessibilityLabel="Vegetarian only"
            accessibilityState={{ checked: veg }}
            aria-checked={veg}
            onPress={() => {
              tap();
              updateProfile({ vegetarian: !veg });
            }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: veg ? C.brand : C.line, backgroundColor: veg ? C.brandSoft : 'transparent' }}>
            <Text style={{ fontSize: 14 }}>🌱</Text>
            <Text style={{ color: veg ? C.brand : C.muted, fontWeight: '700', fontSize: 13 }}>{veg ? 'Veggie ✓' : 'Veggie'}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} hitSlop={12}>
            <Text style={{ fontSize: 22, color: C.muted }}>✕</Text>
          </Pressable>
        </View>
      </View>

      <View style={{ paddingHorizontal: PAD, paddingTop: 8, gap: 12 }}>
        <ProgressCard eaten={eaten} target={target} />
        <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: C.line, borderRadius: 14, padding: 3 }}>
          {(
            [
              ['gap', '✨', 'My gap'],
              ['foods', '🍽️', 'Foods'],
              ['meals', '📖', 'Meals'],
            ] as const
          ).map(([id, icon, label]) => {
            const on = tab === id;
            return (
              <Pressable
                key={id}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                aria-selected={on}
                onPress={() => {
                  tap();
                  setTab(id);
                }}
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 9, borderRadius: 11, backgroundColor: on ? C.card : 'transparent' }}>
                <Text style={{ fontSize: 15 }}>{icon}</Text>
                <Text style={{ color: on ? C.ink : C.muted, fontWeight: on ? '800' : '600', fontSize: 15 }}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: PAD, gap: 12, paddingBottom: 72 }}>
        {tab === 'gap' && (
          <>
            {remaining > 0 ? (
              <Card style={{ gap: 12 }}>
                <H2>Pick one to close your {remaining} g gap</H2>
                {gap.length === 0 && <Muted>Almost there — any snack from Foods will do it.</Muted>}
                {gap.map((g) => (
                  <GapRow key={g.key} gap={g} count={counts[g.key] ?? 0} onLog={() => log(g.protein, g.title, g.key)} />
                ))}
              </Card>
            ) : (
              <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 20 }}>
                <Text style={{ fontSize: 44 }}>🏆</Text>
                <H2>Protein goal done for today</H2>
                <Muted style={{ textAlign: 'center' }}>Your muscles thank you. Here’s an idea for tomorrow:</Muted>
              </Card>
            )}

            {plan && (
              <Card style={{ gap: 12 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <H2>A {target} g day, made easy</H2>
                  <Badge text={`${plan.protein} g`} />
                </View>
                {plan.meals.map((m) => (
                  <MealRow
                    key={m.id}
                    meal={m}
                    count={counts[m.id] ?? 0}
                    open={open === `plan:${m.id}`}
                    onToggle={() => setOpen(open === `plan:${m.id}` ? null : `plan:${m.id}`)}
                    onLog={() => log(mealProtein(m), m.name, m.id)}
                  />
                ))}
                {premium ? (
                  <Button label="🔀 Show another day" variant="ghost" onPress={() => setVariant(variant + 1)} />
                ) : (
                  <Button label="🔒 More example days with Steady+" variant="ghost" onPress={() => router.push('/paywall')} />
                )}
              </Card>
            )}
          </>
        )}

        {tab === 'foods' && (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginHorizontal: -PAD }}>
              <View style={{ width: PAD - 8 }} />
              <Chip label="All" selected={category === 'all'} onPress={() => setCategory('all')} />
              {cats.map((c) => (
                <Chip key={c} label={`${CATEGORY_EMOJI[c]} ${CATEGORY_LABEL[c]}`} selected={category === c} onPress={() => setCategory(c)} />
              ))}
              <View style={{ width: PAD - 8 }} />
            </ScrollView>
            <Muted style={{ fontSize: 13 }}>Tap a food to add it to today.</Muted>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {foods.map((f) => (
                <FoodTile key={f.id} food={f} count={counts[f.id] ?? 0} onLog={() => log(f.protein, f.name, f.id)} />
              ))}
            </View>
          </>
        )}

        {tab === 'meals' &&
          SLOTS.map((slot) => (
            <View key={slot} style={{ gap: 8 }}>
              <H2>
                {SLOT_EMOJI[slot]} {SLOT_LABEL[slot]}
              </H2>
              {meals
                .filter((m) => m.slot === slot)
                .map((m) =>
                  premium || freeMealIds.has(m.id) ? (
                    <Card key={m.id}>
                      <MealRow
                        meal={m}
                        count={counts[m.id] ?? 0}
                        open={open === m.id}
                        onToggle={() => setOpen(open === m.id ? null : m.id)}
                        onLog={() => log(mealProtein(m), m.name, m.id)}
                      />
                    </Card>
                  ) : (
                    <Pressable key={m.id} accessibilityRole="button" accessibilityLabel={`${m.name}, Steady+`} onPress={() => router.push('/paywall')}>
                      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, opacity: 0.6 }}>
                        <EmojiTile emoji={mealEmoji(m.id)} size={44} />
                        <Text style={{ flex: 1, color: C.ink, fontSize: 16, fontWeight: '600' }}>{m.name}</Text>
                        <Text style={{ fontSize: 16 }}>🔒</Text>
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

      <View style={{ paddingHorizontal: PAD, paddingTop: 10, paddingBottom: 6, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.bg }}>
        <Button label={eaten >= target ? '🎉 Done — back to Today' : eaten > 0 ? 'Done — back to Today' : 'Back to Today'} onPress={close} />
      </View>

      {toast && (
        <View style={{ position: 'absolute', bottom: 96, left: PAD, right: PAD, alignItems: 'center' }} pointerEvents="box-none">
          <View
            accessibilityLiveRegion="polite"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.ink, paddingLeft: 18, paddingRight: toast.undo ? 8 : 18, paddingVertical: 8, borderRadius: 999 }}>
            <Text numberOfLines={1} style={{ color: C.bg, fontWeight: '600', fontSize: 15, flexShrink: 1 }}>
              {toast.text}
            </Text>
            {toast.undo != null && (
              <Pressable accessibilityRole="button" accessibilityLabel="Undo" onPress={() => undo(toast.undo!)} hitSlop={8} style={{ paddingHorizontal: 10, paddingVertical: 4 }}>
                <Text style={{ color: C.gold, fontWeight: '800', fontSize: 15 }}>Undo</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

/** Today's protein with an animated bar; turns gold when the target is met. */
function ProgressCard({ eaten, target }: { eaten: number; target: number }) {
  const C = useColors();
  const pct = Math.min(1, target > 0 ? eaten / target : 0);
  const done = eaten >= target;
  const [anim] = useState(() => new Animated.Value(pct));
  useEffect(() => {
    Animated.spring(anim, { toValue: pct, useNativeDriver: false, friction: 7, tension: 60 }).start();
  }, [pct, anim]);
  const msg = done ? 'Goal reached 🎉' : pct >= 0.75 ? 'Almost there!' : pct >= 0.4 ? 'Good progress' : eaten > 0 ? 'Nice start' : 'Let’s get going';
  return (
    <View
      accessible
      accessibilityLabel={`Protein today: ${eaten} of ${target} grams. ${msg}`}
      style={{ backgroundColor: C.card, borderRadius: 18, padding: 14, gap: 8, borderWidth: 1, borderColor: C.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Text style={{ fontSize: 30 }}>{done ? '🏆' : '💪'}</Text>
        <View style={{ flex: 1 }}>
          <Text style={{ color: C.ink, fontSize: 22, fontWeight: '800' }}>
            {eaten} <Text style={{ color: C.muted, fontSize: 16, fontWeight: '600' }}>/ {target} g protein</Text>
          </Text>
          <Text style={{ color: done ? C.gold : C.brand, fontWeight: '700', fontSize: 14 }}>{done ? msg : `${msg} · ${target - eaten} g to go`}</Text>
        </View>
      </View>
      <View style={{ height: 12, borderRadius: 6, backgroundColor: C.line, overflow: 'hidden' }}>
        <Animated.View
          style={{
            height: '100%',
            borderRadius: 6,
            backgroundColor: done ? C.gold : C.brand,
            width: anim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
          }}
        />
      </View>
    </View>
  );
}

function EmojiTile({ emoji, size = 48 }: { emoji: string; size?: number }) {
  const C = useColors();
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: C.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: size * 0.52 }}>{emoji}</Text>
    </View>
  );
}

function Badge({ text }: { text: string }) {
  const C = useColors();
  return (
    <View style={{ backgroundColor: C.brandSoft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}>
      <Text style={{ color: C.brand, fontWeight: '800', fontSize: 14 }}>{text}</Text>
    </View>
  );
}

/** A quick bounce, used when something is logged. */
function usePop() {
  const [scale] = useState(() => new Animated.Value(1));
  const pop = () =>
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.9, duration: 70, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 3, tension: 160, useNativeDriver: true }),
    ]).start();
  return { scale, pop };
}

function CountBadge({ count }: { count: number }) {
  const C = useColors();
  if (count === 0) return null;
  return (
    <View style={{ position: 'absolute', top: -6, right: -6, backgroundColor: C.gold, borderRadius: 999, minWidth: 24, height: 24, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: C.onGold, fontWeight: '800', fontSize: 12 }}>×{count}</Text>
    </View>
  );
}

function FoodTile({ food: f, count, onLog }: { food: Food; count: number; onLog: () => void }) {
  const C = useColors();
  const { scale, pop } = usePop();
  return (
    <Animated.View style={{ width: '48%', flexGrow: 1, transform: [{ scale }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${f.name}, ${f.portion}, ${f.protein} grams protein. Add to today.`}
        onPress={() => {
          tap();
          pop();
          onLog();
        }}
        style={({ pressed }) => ({
          backgroundColor: count > 0 ? C.brandSoft : C.card,
          borderRadius: 18,
          borderWidth: 1,
          borderColor: count > 0 ? C.brand : C.line,
          padding: 12,
          gap: 6,
          minHeight: 150,
          opacity: pressed ? 0.85 : 1,
        })}>
        <Text style={{ fontSize: 38 }}>{foodEmoji(f.id)}</Text>
        <Text numberOfLines={2} style={{ color: C.ink, fontWeight: '700', fontSize: 15, lineHeight: 19 }}>
          {f.name}
        </Text>
        <Text numberOfLines={1} style={{ color: C.muted, fontSize: 12 }}>
          {f.portion}
        </Text>
        <View style={{ flex: 1 }} />
        <View style={{ alignSelf: 'flex-start', backgroundColor: C.brand, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 }}>
          <Text style={{ color: C.onBrand, fontWeight: '800', fontSize: 14 }}>+{f.protein} g</Text>
        </View>
      </Pressable>
      <CountBadge count={count} />
    </Animated.View>
  );
}

function GapRow({ gap, count, onLog }: { gap: GapSuggestion; count: number; onLog: () => void }) {
  const C = useColors();
  const s = useStyles();
  const emojis = gap.parts.map((p) => (p.kind === 'food' ? foodEmoji(p.food.id) : mealEmoji(p.meal.id)));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 56, height: 48, justifyContent: 'center' }}>
        {emojis.length === 1 ? (
          <EmojiTile emoji={emojis[0]} />
        ) : (
          <View style={{ flexDirection: 'row' }}>
            <EmojiTile emoji={emojis[0]} size={38} />
            <View style={{ marginLeft: -20, marginTop: 14, borderRadius: 14, borderWidth: 2, borderColor: C.card }}>
              <EmojiTile emoji={emojis[1]} size={34} />
            </View>
          </View>
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.label}>{gap.title}</Text>
        <Muted style={{ fontSize: 13 }}>{gap.detail}</Muted>
      </View>
      <AddButton grams={gap.protein} count={count} onPress={onLog} />
    </View>
  );
}

function AddButton({ grams, count, onPress }: { grams: number; count: number; onPress: () => void }) {
  const C = useColors();
  const { scale, pop } = usePop();
  const added = count > 0;
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Log ${grams} grams`}
        onPress={() => {
          tap();
          pop();
          onPress();
        }}
        style={({ pressed }) => ({
          backgroundColor: added ? C.brand : C.brandSoft,
          borderRadius: 999,
          paddingHorizontal: 14,
          paddingVertical: 8,
          opacity: pressed ? 0.7 : 1,
        })}>
        <Text style={{ color: added ? C.onBrand : C.brand, fontWeight: '800', fontSize: 15 }}>{added ? `✓ +${grams} g` : `+${grams} g`}</Text>
      </Pressable>
    </Animated.View>
  );
}

function MealRow({ meal, count, open, onToggle, onLog }: { meal: Meal; count: number; open: boolean; onToggle: () => void; onLog: () => void }) {
  const C = useColors();
  const s = useStyles();
  const g = mealProtein(meal);
  return (
    <View style={{ gap: 10 }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onToggle} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View>
          <EmojiTile emoji={mealEmoji(meal.id)} />
          <CountBadge count={count} />
        </View>
        <View style={{ flex: 1 }}>
          <Muted style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.6 }}>
            {SLOT_LABEL[meal.slot]} · {meal.minutes > 0 ? `⏱ ${meal.minutes} min` : 'no cooking'}
          </Muted>
          <Text style={s.label}>{meal.name}</Text>
        </View>
        <Badge text={`${g} g`} />
        <Text style={{ color: C.muted }}>{open ? '▴' : '▾'}</Text>
      </Pressable>
      {open && (
        <View style={{ gap: 8, paddingLeft: 2 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {meal.items.map((it) => (
              <View key={it.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.brandSoft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
                <Text style={{ fontSize: 15 }}>{foodEmoji(it.food)}</Text>
                <Text style={{ color: C.ink, fontSize: 14 }}>{it.label}</Text>
              </View>
            ))}
            {meal.extras.map((x) => (
              <View key={x} style={{ borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: C.line }}>
                <Text style={{ color: C.muted, fontSize: 14 }}>{x}</Text>
              </View>
            ))}
          </View>
          {meal.steps.map((st, i) => (
            <View key={st} style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: C.brand, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
                <Text style={{ color: C.onBrand, fontWeight: '800', fontSize: 12 }}>{i + 1}</Text>
              </View>
              <Text style={{ flex: 1, color: C.ink, fontSize: 15, lineHeight: 21 }}>{st}</Text>
            </View>
          ))}
          <Button label={count > 0 ? `✓ Logged — add again (+${g} g)` : `I ate this (+${g} g)`} onPress={onLog} />
        </View>
      )}
    </View>
  );
}
