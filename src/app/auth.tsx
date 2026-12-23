// Landing route for the Google redirect; the code is handled in signInWithGoogle.
import { Redirect } from 'expo-router';

export default function Auth() {
  return <Redirect href="/" />;
}
