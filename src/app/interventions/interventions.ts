import { Component, DestroyRef, ViewChild, computed, inject, signal } from '@angular/core';
import { InterventionService, InterventionInput } from '../services/intervention.service';
import { InventoryService } from '../services/inventory.service';
import { Intervention, InterventionStatus } from '../models/intervention.model';
import { Device } from '../models/device.model';
import { InterventionForm } from '../intervention-form/intervention-form';

type Filter = 'all' | InterventionStatus;

@Component({
  selector: 'app-interventions',
  imports: [InterventionForm],
  templateUrl: './interventions.html',
  styleUrl: './interventions.css'
})
export class Interventions {
  private interventionService = inject(InterventionService);
  private inventory = inject(InventoryService);

  @ViewChild(InterventionForm) private formCmp?: InterventionForm;

  interventions = signal<Intervention[]>([]);
  devices = signal<Device[]>([]);
  loading = signal(true);
  error = signal('');
  actionError = signal('');
  saving = signal(false);
  busyId = signal<string | null>(null);
  editing = signal<Intervention | null>(null);
  filter = signal<Filter>('all');

  filters: { value: Filter; label: string }[] = [
    { value: 'all', label: 'Toutes' },
    { value: 'todo', label: 'À faire' },
    { value: 'done', label: 'Terminées' }
  ];

  filtered = computed(() => {
    const f = this.filter();
    const list = this.interventions();
    return f === 'all' ? list : list.filter((i) => i.status === f);
  });

  counts = computed(() => {
    const list = this.interventions();
    const todo = list.filter((i) => i.status === 'todo').length;
    return { all: list.length, todo, done: list.length - todo };
  });

  // Dictionnaire id -> appareil, pour afficher le nom à partir de deviceId (la "jointure")
  private deviceById = computed(() => new Map(this.devices().map((d) => [d.id, d])));

  constructor() {
    const onError = (e: Error) => {
      console.error(e);
      this.error.set('Impossible de charger les données');
      this.loading.set(false);
    };
    const unsubInterventions = this.interventionService.watchAll((items) => {
      this.interventions.set(items);
      this.loading.set(false);
    }, onError);
    const unsubDevices = this.inventory.watchAll((d) => this.devices.set(d), onError);

    inject(DestroyRef).onDestroy(() => {
      unsubInterventions();
      unsubDevices();
    });
  }

  deviceLabel(deviceId: string): string {
    const d = this.deviceById().get(deviceId);
    return d ? `${d.name} · ${d.room}` : 'Appareil supprimé';
  }

  formatDate(date: string): string {
    return new Date(`${date}T00:00:00`).toLocaleDateString('fr-FR', {
      day: 'numeric', month: 'short', year: 'numeric'
    });
  }

  startEdit(i: Intervention) {
    this.editing.set(i);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelEdit() {
    this.editing.set(null);
  }

  // Reçu via @Output (save) du formulaire : CREATE ou UPDATE
  async onSave(data: InterventionInput) {
    this.saving.set(true);
    this.actionError.set('');
    try {
      const current = this.editing();
      if (current?.id) {
        await this.interventionService.update(current.id, data);
        this.editing.set(null); // le setter @Input vide le formulaire
      } else {
        await this.interventionService.add(data);
        this.formCmp?.reset(); // editing reste null : on vide le formulaire nous-mêmes
      }
    } catch (e) {
      console.error(e);
      this.actionError.set("Erreur lors de l'enregistrement, réessaie");
    } finally {
      this.saving.set(false);
    }
  }

  // UPDATE partiel : basculer à faire <-> terminée
  async toggleStatus(i: Intervention) {
    const id = i.id;
    if (!id) return;
    const next: InterventionStatus = i.status === 'todo' ? 'done' : 'todo';
    await this.run(id, () => this.interventionService.setStatus(id, next));
  }

  async remove(i: Intervention) {
    const id = i.id;
    if (!id) return;
    if (!confirm(`Supprimer l'intervention « ${i.title} » ?`)) return;
    await this.run(id, () => this.interventionService.delete(id));
    if (this.editing()?.id === id) this.editing.set(null);
  }

  // Exécute une action sur une intervention en gérant l'état "occupé" et les erreurs
  private async run(id: string, action: () => Promise<void>) {
    this.busyId.set(id);
    this.actionError.set('');
    try {
      await action();
    } catch (e) {
      console.error(e);
      this.actionError.set("L'opération a échoué, réessaie");
    } finally {
      this.busyId.set(null);
    }
  }
}
