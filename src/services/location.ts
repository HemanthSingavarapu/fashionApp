import * as Location from 'expo-location';

export interface LiveAddressResult {
  address: string;
  city: string;
  state: string;
  pincode: string;
  formatted: string;
  latitude: number;
  longitude: number;
}

export async function fetchLiveLocationAddress(): Promise<{
  data?: LiveAddressResult;
  error?: string;
}> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return {
        error:
          'Location permission was denied. Please allow location access in Settings or type your address manually.',
      };
    }

    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    const { latitude, longitude } = position.coords;

    let streetLine = '';
    let city = '';
    let state = '';
    let pincode = '';

    try {
      const places = await Location.reverseGeocodeAsync({ latitude, longitude });
      if (places && places.length > 0) {
        const p = places[0];
        streetLine = [p.name, p.streetNumber, p.street, p.district, p.subregion]
          .filter(Boolean)
          .filter((v, i, arr) => arr.indexOf(v) === i)
          .join(', ');
        city = p.city || p.subregion || p.district || '';
        state = p.region || '';
        pincode = p.postalCode || '';
      }
    } catch {
      // Fallback to coordinates if reverse geocode unavailable
    }

    const fallbackFormatted = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
    const formatted =
      [streetLine, city, state, pincode].filter(Boolean).join(', ') || fallbackFormatted;

    return {
      data: {
        address: streetLine || `Lat ${latitude.toFixed(5)}, Lng ${longitude.toFixed(5)}`,
        city,
        state,
        pincode,
        formatted,
        latitude,
        longitude,
      },
    };
  } catch {
    return {
      error:
        'Could not fetch your live location right now. Please turn on GPS / Location services and try again.',
    };
  }
}
