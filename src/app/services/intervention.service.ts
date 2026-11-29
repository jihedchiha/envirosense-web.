import { Injectable } from '@angular/core';
import {
  collection, addDoc, doc, updateDoc, deleteDoc,
  onSnapshot, query, orderBy
} from 'firebase/firestore';
import { firestore } from '../firebase-data';
import { Intervention, InterventionStatus } from '../models/intervention.model';

export type InterventionInput = Omit<Intervention, 'id' | 'createdAt'>;

@Injectable({ providedIn: 'root' })
export class InterventionService {
  private col = collection(firestore, 'interventions');

  // READ : écoute toute la collection en temps réel, les plus récentes d'abord
  watchAll(callback: (items: Intervention[]) => void, onError?: (e: Error) => void) {
    const q = query(this.col, orderBy('date', 'desc'));
    return onSnapshot(
      q,
      (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Intervention) }))),
      (e) => onError?.(e)
    );
  }

  // CREATE
  add(data: InterventionInput) {
    return addDoc(this.col, { ...data, createdAt: Date.now() });
  }

  // UPDATE (tous les champs du formulaire)
  update(id: string, data: InterventionInput) {
    return updateDoc(doc(firestore, 'interventions', id), { ...data });
  }

  // UPDATE partiel : changer seulement le statut
  setStatus(id: string, status: InterventionStatus) {
    return updateDoc(doc(firestore, 'interventions', id), { status });
  }

  // DELETE
  delete(id: string) {
    return deleteDoc(doc(firestore, 'interventions', id));
  }
}
