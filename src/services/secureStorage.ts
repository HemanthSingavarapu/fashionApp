import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

/**
 * Stores sensitive keys (such as JWT tokens) in the encrypted Keychain/Keystore
 * on iOS & Android, with automatic fallback to AsyncStorage on web.
 */
function sanitizeKey(key: string): string {
  // SecureStore keys may only contain alphanumeric characters, ".", "-", and "_"
  return key.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export async function getSecureItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return AsyncStorage.getItem(key);
  }
  const safeKey = sanitizeKey(key);
  try {
    const val = await SecureStore.getItemAsync(safeKey);
    if (val != null) return val;
    // One-time migration from legacy AsyncStorage
    const legacy = await AsyncStorage.getItem(key);
    if (legacy != null) {
      await SecureStore.setItemAsync(safeKey, legacy).catch(() => {});
      await AsyncStorage.removeItem(key).catch(() => {});
      return legacy;
    }
    return null;
  } catch {
    return AsyncStorage.getItem(key);
  }
}

export async function setSecureItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(key, value);
    return;
  }
  try {
    await SecureStore.setItemAsync(sanitizeKey(key), value);
    await AsyncStorage.removeItem(key).catch(() => {});
  } catch {
    await AsyncStorage.setItem(key, value);
  }
}

export async function deleteSecureItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(key);
    return;
  }
  try {
    await SecureStore.deleteItemAsync(sanitizeKey(key));
  } catch {
    // ignore
  }
  await AsyncStorage.removeItem(key).catch(() => {});
}
