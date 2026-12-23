import * as Location from 'expo-location';

/** About 100 m: close enough for a kilometre radius without sending an exact position. */
const round = (n: number) => Math.round(n * 1000) / 1000;

/** Current position as the API's "lat,lng". Throws a message to show when it is not available. */
export async function currentPosition(): Promise<string> {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) throw new Error('Allow location access in Settings, or pick a place instead.');
  const { coords } = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });
  return `${round(coords.latitude)},${round(coords.longitude)}`;
}
