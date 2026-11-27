import { Injectable, signal, WritableSignal } from '@angular/core';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, set, update } from 'firebase/database';
import { firebaseConfig } from '../firebase.config';


export interface LiveData { temp: number; hum: number; }
export interface Status { online: boolean; lastSeen: number; }
export interface Commands { relay: boolean; }
export interface Config { tempMax: number; mode: 'manual' | 'auto'; }

@Injectable({ providedIn: 'root' })
export class DeviceService {
  private db = getDatabase(initializeApp(firebaseConfig));
  private basePath = 'devices/esp32_01';

  live = signal<LiveData | null>(null);
  status = signal<Status | null>(null);
  commands = signal<Commands | null>(null);
  config = signal<Config | null>(null);

  constructor() {
    this.listen('live', this.live);
    this.listen('status', this.status);
    this.listen('commands', this.commands);
    this.listen('config', this.config);
  }

  setRelay(on: boolean) {
    return set(ref(this.db, `${this.basePath}/commands/relay`), on);
  }
  
  updateConfig(cfg: Config) {
  return update(ref(this.db, `${this.basePath}/config`), cfg);
}

  private listen<T>(path: string, target: WritableSignal<T | null>) {
    onValue(ref(this.db, `${this.basePath}/${path}`), (snap) => {
      target.set(snap.val());
    });
  }
}