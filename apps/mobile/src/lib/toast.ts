import { Alert } from 'react-native';

/** Tells the user something failed. */
export const showError = (e: unknown) =>
  Alert.alert('Something went wrong', (e as Error).message || 'Please try again.');
