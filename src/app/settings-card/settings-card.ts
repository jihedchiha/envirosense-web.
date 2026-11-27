import { Component, computed, effect, inject, signal } from '@angular/core';
import { DeviceService, Config } from '../services/device.service';

@Component({
  selector: 'app-settings-card',
  imports: [],
  templateUrl: './settings-card.html',
  styleUrl: './settings-card.css'
})
export class SettingsCard {
  private device = inject(DeviceService);

  tempMax = signal(30);
  mode = signal<Config['mode']>('manual');
  saving = signal(false);
  message = signal('');
  error = signal('');

  isValid = computed(() => this.tempMax() >= 10 && this.tempMax() <= 50);

  isDirty = computed(() => {
    const cfg = this.device.config();
    return !!cfg && (cfg.tempMax !== this.tempMax() || cfg.mode !== this.mode());
  });

  constructor() {
    effect(() => {
      const cfg = this.device.config();
      if (cfg) {
        this.tempMax.set(cfg.tempMax);
        this.mode.set(cfg.mode);
      }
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