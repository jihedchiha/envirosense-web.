import { Injectable, signal, computed, WritableSignal } from '@angular/core';
import { ref, onValue, set, update, query, orderByChild, startAt } from 'firebase/database';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../firebase';
import { db } from '../firebase-data';

export interface LiveData { temp: number; hum: number; }
export interface Status { online: boolean; lastSeen: number; }
export interface Commands { relay: boolean; }
export interface Config { tempMax: number; mode: 'manual' | 'auto'; }
export interface HistoryPoint { temp: number; hum: number; ts: number; }

@Injectable({ providedIn: 'root' })
export class DeviceService {
  private db = db;
  private unsubs: (() => void)[] = [];

  // Appareil actuellement suivi (nœud devices/{rtdbId}), choisi par la page détail
  readonly rtdbId = signal<string | null>(null);
  // Passe à true dès que la Realtime Database a répondu une première fois
  readonly ready = signal(false);

  live = signal<LiveData | null>(null);
  status = signal<Status | null>(null);
  commands = signal<Commands | null>(null);
  config = signal<Config | null>(null);

  private now = signal(Date.now());

  isOnline = computed(() => {
    const s = this.status();
    return !!s && this.now() - s.lastSeen < 30000;
  });

  lastSeenText = computed(() => {
    const s = this.status();
    if (!s) return '';
    const sec = Math.max(0, Math.floor((this.now() - s.lastSeen) / 1000));
    if (sec < 60) return `il y a ${sec} s`;
    if (sec < 3600) return `il y a ${Math.floor(sec / 60)} min`;
    if (sec < 86400) return `il y a ${Math.floor(sec / 3600)} h`;
    return `il y a ${Math.floor(sec / 86400)} j`;
  });

  constructor() {
    // Connexion / déconnexion de l'utilisateur : on relance (ou coupe) les écoutes
    onAuthStateChanged(auth, () => this.restart());
    setInterval(() => this.now.set(Date.now()), 5000);
  }

  // Chemin du nœud de l'appareil suivi
  private get basePath(): string {
    const id = this.rtdbId();
    if (!id) throw new Error('Aucun appareil sélectionné');
    return `devices/${id}`;
  }

  // Appelé par la page détail : commence à suivre cet appareil
  connect(rtdbId: string) {
    if (this.rtdbId() === rtdbId) return; // déjà connecté, rien à refaire
    this.rtdbId.set(rtdbId);
    this.restart();
  }

  // Appelé quand on quitte la page détail : arrête toutes les écoutes
  disconnect() {
    this.rtdbId.set(null);
    this.restart();
  }

  // Coupe les anciennes écoutes, puis écoute le nouvel appareil si on est connecté
  private restart() {
    this.stopListening();
    if (!auth.currentUser || !this.rtdbId()) return;
    this.listen('live', this.live);
    this.listen('status', this.status);
    this.listen('commands', this.commands);
    this.listen('config', this.config);
  }

  private listen<T>(path: string, target: WritableSignal<T | null>) {
    const unsub = onValue(ref(this.db, `${this.basePath}/${path}`), (snap) => {
      target.set(snap.val());
      this.ready.set(true);
    });
    this.unsubs.push(unsub);
  }

  private stopListening() {
    this.unsubs.forEach((u) => u());
    this.unsubs = [];
    this.ready.set(false);
    this.live.set(null);
    this.status.set(null);
    this.commands.set(null);
    this.config.set(null);
  }

  setRelay(on: boolean) {
    return set(ref(this.db, `${this.basePath}/commands/relay`), on);
  }

  updateConfig(cfg: Config) {
    return update(ref(this.db, `${this.basePath}/config`), cfg);
  }

  // L'historique reçoit l'rtdbId en paramètre : le graphique dit lui-même quel appareil il affiche
  watchHistory(rtdbId: string, sinceMs: number, callback: (points: HistoryPoint[]) => void) {
    const q = query(
      ref(this.db, `devices/${rtdbId}/history`),
      orderByChild('ts'),
      startAt(sinceMs)
    );
    return onValue(q, (snap) => {
      const points: HistoryPoint[] = [];
      snap.forEach((child) => {
        points.push(child.val());
      });
      callback(points);
    });
  }

  seedFakeHistory(rtdbId: string) {
    const data: Record<string, HistoryPoint> = {};
    const now = Date.now();
    const step = 15 * 60 * 1000;
    for (let ts = now - 7 * 86400000; ts <= now; ts += step) {
      const d = new Date(ts);
      const hour = d.getHours() + d.getMinutes() / 60;
      const wave = Math.sin(((hour - 9) / 24) * 2 * Math.PI);
      data[`seed_${ts}`] = {
        temp: +(25 + 4 * wave + (Math.random() - 0.5)).toFixed(1),
        hum: Math.round(60 - 8 * wave + (Math.random() - 0.5) * 3),
        ts
      };
    }
    // update() AJOUTE les points sans toucher aux autres (set() effacerait tout l'historique réel)
    return update(ref(this.db, `devices/${rtdbId}/history`), data);
  }
}