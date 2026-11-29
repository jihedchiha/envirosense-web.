import { getDatabase } from 'firebase/database';
import { getFirestore } from 'firebase/firestore';
import { app } from './firebase';

// Importé uniquement par les services de données (DeviceService, InventoryService).
// Comme ces services ne servent que dans des pages en lazy loading,
// le SDK Firestore / Realtime Database n'est téléchargé qu'à ce moment-là.
export const db = getDatabase(app);
export const firestore = getFirestore(app);
