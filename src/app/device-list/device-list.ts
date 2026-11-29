import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { InventoryService } from '../services/inventory.service';
import { Device } from '../models/device.model';
import { DeviceCard } from '../device-card/device-card';

@Component({
  selector: 'app-device-list',
  imports: [RouterLink, DeviceCard],
  templateUrl: './device-list.html',
  styleUrl: './device-list.css'
})
export class DeviceList {
  private inventory = inject(InventoryService);
  private router = inject(Router);

  devices = signal<Device[]>([]);
  loading = signal(true);
  error = signal('');
  actionError = signal('');
  search = signal('');
  deletingId = signal<string | null>(null);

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

  // Reçu via @Output (edit) de DeviceCard
  onEdit(device: Device) {
    this.router.navigate(['/devices', device.id, 'edit']);
  }

  // Reçu via @Output (delete) de DeviceCard
  async onDelete(device: Device) {
    if (!device.id) return;
    const ok = confirm(
      `Supprimer « ${device.name} » ?\nSes interventions seront aussi supprimées. Cette action est définitive.`
    );
    if (!ok) return;

    this.deletingId.set(device.id);
    this.actionError.set('');
    try {
      // DELETE : onSnapshot retire ensuite la carte de la liste automatiquement
      await this.inventory.delete(device.id);
    } catch (e) {
      console.error(e);
      this.actionError.set(`Impossible de supprimer « ${device.name} », réessaie.`);
    } finally {
      this.deletingId.set(null);
    }
  }
}
