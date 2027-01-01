import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

let initialized = false;
const CHANNEL_ID = 'order-updates';

export function initNotifications() {
  if (initialized || Platform.OS === 'web') return;
  initialized = true;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });

    if (Platform.OS === 'android') {
      Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Order Updates',
        importance: Notifications.AndroidImportance.DEFAULT,
        vibrationPattern: [0, 180, 100, 180],
        lightColor: '#6E1D33',
      }).catch(() => {});
    }
  } catch {
    // Gracefully skip if unavailable in current runtime
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return true;
    const req = await Notifications.requestPermissionsAsync();
    return Boolean(req.granted);
  } catch {
    return false;
  }
}

export async function scheduleOrderStatusNotification(
  orderNumber: string,
  statusLabel: string
): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const perms = await Notifications.getPermissionsAsync();
    if (!perms.granted) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Order #${orderNumber}`,
        body: `Status updated: ${statusLabel}`,
        data: { orderNumber },
        ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
      },
      trigger: null,
    });
  } catch {
    // Non-fatal in Expo Go / simulators without permission
  }
}
