import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = '@ammaji_recently_viewed';
const MAX_ITEMS = 8;

export async function getRecentlyViewedIds(): Promise<number[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

export async function recordRecentlyViewed(designId: number): Promise<number[]> {
  const prev = await getRecentlyViewedIds();
  const next = [designId, ...prev.filter((id) => id !== designId)].slice(0, MAX_ITEMS);
  await AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  return next;
}

export async function clearRecentlyViewed(): Promise<void> {
  await AsyncStorage.removeItem(KEY).catch(() => {});
}
