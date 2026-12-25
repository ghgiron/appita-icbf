import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut as firebaseSignOut
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from './config';
import { UserProfile } from '../types';

/**
 * Registers a new user using Email and Password.
 * Automatically saves their profile in the Firestore `users` collection with the 'area_misional' role.
 * 
 * @param email - The email address for the user.
 * @param password - The secure password.
 * @param name - The full name of the user.
 * @returns A Promise that resolves to the newly created UserProfile.
 */
export async function registerUser(email: string, password: string, name: string): Promise<UserProfile> {
  // Create user credentials in Firebase Auth
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const user = userCredential.user;

  const userProfile: UserProfile = {
    uid: user.uid,
    email: email.toLowerCase().trim(),
    role: 'area_misional', // Default role. Rules restrict self-assignment of 'drc_auditor'
    name: name.trim(),
    createdAt: new Date().toISOString(),
  };

  // Write profile to Firestore (strictly matches creation rules under /users/{userId})
  await setDoc(doc(db, 'users', user.uid), userProfile);

  return userProfile;
}

/**
 * Authenticates an existing user using Email and Password.
 * 
 * @param email - User's email.
 * @param password - User's password.
 * @returns A Promise that resolves to the Firebase UserCredential.
 */
export async function loginUser(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.toLowerCase().trim(), password);
}

/**
 * Log out the currently authenticated session.
 */
export async function logoutUser(): Promise<void> {
  await firebaseSignOut(auth);
}

/**
 * Fetches the user profile and role from the Firestore `users` collection.
 * 
 * @param uid - The Firebase Authentication UID of the user.
 * @returns A Promise that resolves to the UserProfile, or null if the profile doesn't exist.
 */
export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const userDocRef = doc(db, 'users', uid);
  const docSnap = await getDoc(userDocRef);

  if (docSnap.exists()) {
    return docSnap.data() as UserProfile;
  }
  return null;
}
