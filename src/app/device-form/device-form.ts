import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { InventoryService, DeviceInput } from '../services/inventory.service';

type Field = keyof DeviceInput;

// Messages affichés sous chaque champ selon l'erreur du validateur
const LABELS: Record<Field, string> = {
  name: 'Le nom',
  room: 'La salle',
  city: 'La ville',
  rtdbId: "L'ID Realtime Database",
  description: 'La description'
};

@Component({
  selector: 'app-device-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './device-form.html',
  styleUrl: './device-form.css'
})
export class DeviceForm {
  private fb = inject(FormBuilder);
  private inventory = inject(InventoryService);
  private router = inject(Router);

  // Paramètre de route : présent sur /devices/:id/edit, absent sur /devices/new
  readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id');
  readonly isEdit = this.id !== null;

  loading = signal(this.isEdit);
  saving = signal(false);
  error = signal('');

  form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
    room: ['', [Validators.required, Validators.maxLength(30)]],
    city: ['', [Validators.required, Validators.maxLength(50)]],
    // Une clé Realtime Database ne peut pas contenir . # $ [ ] /
    rtdbId: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9_-]+$/), Validators.maxLength(40)]],
    description: ['', [Validators.maxLength(200)]]
  });

  constructor() {
    if (this.id) this.loadDevice(this.id);
  }

  private async loadDevice(id: string) {
    try {
      const device = await this.inventory.getById(id);
      if (!device) {
        this.error.set('Appareil introuvable');
        return;
      }
      // Pré-remplit le formulaire avec les valeurs existantes
      this.form.patchValue(device);
    } catch (e) {
      console.error(e);
      this.error.set("Impossible de charger l'appareil");
    } finally {
      this.loading.set(false);
    }
  }

  // Erreur à afficher sous un champ (seulement après que l'utilisateur l'a touché)
  errorFor(field: Field): string {
    const c = this.form.controls[field];
    if (!c.touched || !c.errors) return '';
    const label = LABELS[field];
    if (c.errors['required']) return `${label} est obligatoire`;
    if (c.errors['minlength']) return `${label} doit faire au moins ${c.errors['minlength'].requiredLength} caractères`;
    if (c.errors['maxlength']) return `${label} ne doit pas dépasser ${c.errors['maxlength'].requiredLength} caractères`;
    if (c.errors['pattern']) return 'Lettres, chiffres, « _ » et « - » uniquement (ex : esp32_01)';
    return `${label} est invalide`;
  }

  async submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched(); // affiche toutes les erreurs d'un coup
      return;
    }
    this.saving.set(true);
    this.error.set('');
    const data: DeviceInput = this.form.getRawValue();
    try {
      if (this.id) {
        await this.inventory.update(this.id, data); // UPDATE
      } else {
        await this.inventory.add(data); // CREATE
      }
      await this.router.navigateByUrl('/devices');
    } catch (e) {
      console.error(e);
      this.error.set("Erreur lors de l'enregistrement, réessaie");
    } finally {
      this.saving.set(false);
    }
  }
}
