import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InventoryService } from '../services/inventory.service';
import { Device } from '../models/device.model';

@Component({
  selector: 'app-device-list',
  imports: [RouterLink],
  templateUrl: './device-list.html',
  styleUrl: './device-list.css'
})
export class DeviceList {
  private inventory = inject(InventoryService);

  devices = signal<Device[]>([]);
  loading = signal(true);
  error = signal('');
  search = signal('');

  // Filtrage côté client : se recalcule dès que la liste ou la recherche change
  filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    if (!term) return this.devices();
    return this.devices().filter((d) =>
      [d.name, d.room, d.city, d.rtdbId].some((v) => v.toLowerCase().includes(term))
    );
  });

  constructor() {
    // READ en temps réel : la liste se met à jour toute seule
    const unsubscribe = this.inventory.watchAll(
      (devices) => {
        this.devices.set(devices);
        this.loading.set(false);
      },
      (e) => {
        console.error(e);
        this.error.set('Impossible de charger les appareils');
        this.loading.set(false);
      }
    );
    // Arrête l'écoute Firestore quand on quitte la page
    inject(DestroyRef).onDestroy(unsubscribe);
  }

  onSearch(event: Event) {
    this.search.set((event.target as HTMLInputElement).value);
  }
}
