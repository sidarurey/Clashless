// Plan dosyası: kayıtlı planlar (sepet + tercihler) başka cihaza taşınabilsin. Ders durumu ve notlar dosyaya girmez.
import { restorePersisted } from './restore.ts';
import type { SavedPlan } from './store.ts';

const APP = 'clashless';

/** Planları dosya metnine çevirir: yalnız ad, dönem, sepet, tercihler ve kayıt zamanı. */
export function plansToFile(plans: SavedPlan[]): string {
  const clean = plans.map(({ name, termId, cart, prefs, savedAt }) => ({
    name,
    termId,
    cart,
    prefs,
    savedAt,
  }));
  return JSON.stringify({ app: APP, v: 1, plans: clean }, null, 2);
}

/** Dosyadan planları okur; Clashless plan dosyası değilse ya da sağlam plan yoksa null. Bozuk planlar atılır. */
export function plansFromFile(text: string): SavedPlan[] | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof data !== 'object' || data === null || (data as { app?: unknown }).app !== APP) return null;
  const plans = restorePersisted({ savedPlans: (data as { plans?: unknown }).plans }).savedPlans ?? [];
  return plans.length > 0 ? plans : null;
}
