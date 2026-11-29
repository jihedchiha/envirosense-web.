import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Device } from '../models/device.model';
import { Intervention } from '../models/intervention.model';
import { InterventionInput } from '../services/intervention.service';

type Field = keyof InterventionInput;

const LABELS: Record<Field, string> = {
  deviceId: "L'appareil",
  title: 'Le titre',
  description: 'La description',
  date: 'La date',
  status: 'Le statut'
};

// Date du jour au format 'AAAA-MM-JJ' en heure locale (toISOString() serait en UTC)
function today(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Formulaire "présentation" : reçoit les appareils et l'intervention à modifier (@Input),
// renvoie les valeurs validées au parent (@Output). Il ne touche jamais à Firebase.
@Component({
  selector: 'app-intervention-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './intervention-form.html',
  styleUrl: './intervention-form.css'
})
export class InterventionForm {
  private fb = inject(FormBuilder);

  form = this.fb.nonNullable.group({
    deviceId: ['', Validators.required],
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(80)]],
    description: ['', Validators.maxLength(500)],
    date: [today(), Validators.required],
    status: this.fb.nonNullable.control<Intervention['status']>('todo', Validators.required)
  });

  editing: Intervention | null = null;

  @Input({ required: true }) devices: Device[] = [];
  @Input() saving = false;

  // Quand le parent change l'intervention à modifier, on remplit (ou vide) le formulaire
  @Input() set intervention(value: Intervention | null) {
    this.editing = value;
    this.reset();
  }

  @Output() save = new EventEmitter<InterventionInput>();
  @Output() cancel = new EventEmitter<void>();

  // Appelé aussi par le parent après un ajout réussi
  reset() {
    const v = this.editing;
    this.form.reset({
      deviceId: v?.deviceId ?? '',
      title: v?.title ?? '',
      description: v?.description ?? '',
      date: v?.date ?? today(),
      status: v?.status ?? 'todo'
    });
  }

  errorFor(field: Field): string {
    const c = this.form.controls[field];
    if (!c.touched || !c.errors) return '';
    const label = LABELS[field];
    if (c.errors['required']) return `${label} est obligatoire`;
    if (c.errors['minlength']) return `${label} doit faire au moins ${c.errors['minlength'].requiredLength} caractères`;
    if (c.errors['maxlength']) return `${label} ne doit pas dépasser ${c.errors['maxlength'].requiredLength} caractères`;
    return `${label} est invalide`;
  }

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.save.emit(this.form.getRawValue());
  }
}
