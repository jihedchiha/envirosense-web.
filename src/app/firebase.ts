import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { firebaseConfig } from './firebase.config';

// Chargé au démarrage (guards, navbar) : seulement l'app et l'authentification.
// La Realtime Database et Firestore sont dans firebase-data.ts, chargé à la demande.
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
