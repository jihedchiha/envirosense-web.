import { Component, computed, effect, inject, signal } from '@angular/core';
import { DeviceService, Config } from '../services/device.service';

// Réglages proposés quand l'appareil n'a pas encore de config
const DEFAULT_CONFIG: Config = { tempMax: 30, mode: 'manual' };

@Component({
  selector: 'app-settings-card',
  imports: [],
  templateUrl: './settings-card.html',
  styleUrl: './settings-card.css'
})
export class SettingsCard {
  private device = inject(DeviceService);

  tempMax = signal(DEFAULT_CONFIG.tempMax);
  mode = signal<Config['mode']>(DEFAULT_CONFIG.mode);
  saving = signal(false);
  message = signal('');
  error = signal('');

  isValid = computed(() => this.tempMax() >= 10 && this.tempMax() <= 50);

  // L'appareil a répondu mais n'a encore aucune config dans la Realtime Database
  noConfig = computed(() => this.device.ready() && !this.device.config());

  isDirty = computed(() => {
    const cfg = this.device.config();
    if (!cfg) return this.noConfig(); // pas de config : on peut enregistrer les valeurs par défaut
    return cfg.tempMax !== this.tempMax() || cfg.mode !== this.mode();
  });

  constructor() {
    effect(() => {
      // Valeurs de la config si elle existe, sinon valeurs par défaut
      // (évite de garder les réglages de l'appareil précédent)
      const cfg = this.device.config();
      this.tempMax.set(cfg?.tempMax ?? DEFAULT_CONFIG.tempMax);
      this.mode.set(cfg?.mode ?? DEFAULT_CONFIG.mode);
    });
  }

  onTempInput(event: Event) {
    this.tempMax.set(Number((event.target as HTMLInputElement).value));
    this.message.set('');
  }

  setMode(mode: Config['mode']) {
    this.mode.set(mode);
    this.message.set('');
  }

  async save() {
    if (!this.isValid()) return;
    this.saving.set(true);
    this.error.set('');
    try {
      await this.device.updateConfig({ tempMax: this.tempMax(), mode: this.mode() });
      this.message.set('Réglages enregistrés ✓');
    } catch (e) {
      this.error.set("Erreur lors de l'enregistrement");
      console.error(e);
    } finally {
      this.saving.set(false);
    }
  }
}