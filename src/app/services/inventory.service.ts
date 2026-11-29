import { Injectable } from '@angular/core';
import {
  collection, addDoc, doc, getDoc, getDocs, updateDoc,
  onSnapshot, query, orderBy, where, writeBatch
} from 'firebase/firestore';
import { firestore } from '../firebase-data';
import { Device } from '../models/device.model';

export type DeviceInput = Omit<Device, 'id' | 'createdAt'>;

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private col = collection(firestore, 'devices');

  // READ : écoute toute la collection en temps réel
  watchAll(callback: (devices: Device[]) => void, onError?: (e: Error) => void) {
    const q = query(this.col, orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Device) }))),
      (e) => onError?.(e)
    );
  }

  // READ : un seul appareil
  async getById(id: string): Promise<Device | null> {
    const snap = await getDoc(doc(firestore, 'devices', id));
    return snap.exists() ? { id: snap.id, ...(snap.data() as Device) } : null;
  }

  // CREATE
  add(device: DeviceInput) {
    return addDoc(this.col, { ...device, createdAt: Date.now() });
  }

  // UPDATE
  update(id: string, data: DeviceInput) {
    return updateDoc(doc(firestore, 'devices', id), { ...data });
  }

  // DELETE en cascade : l'appareil ET ses interventions, en une seule opération.
  // writeBatch est atomique : soit tout est supprimé, soit rien (pas d'intervention orpheline).
  // Renvoie le nombre d'interventions supprimées.
  async delete(id: string): Promise<number> {
    const linked = await getDocs(
      query(collection(firestore, 'interventions'), where('deviceId', '==', id))
    );
    const batch = writeBatch(firestore);
    linked.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(firestore, 'devices', id));
    await batch.commit();
    return linked.size;
  }
}