export type InterventionStatus = 'todo' | 'done';

// Une intervention de maintenance, liée à un appareil par son id Firestore
export interface Intervention {
  id?: string;
  deviceId: string;
  title: string;
  description: string;
  date: string; // format 'AAAA-MM-JJ' (champ <input type="date">), triable comme du texte
  status: InterventionStatus;
  createdAt?: number;
}
