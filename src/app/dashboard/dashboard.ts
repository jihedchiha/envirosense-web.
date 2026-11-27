import { Component, computed, inject, signal } from '@angular/core';
import { DeviceService } from '../services/device.service';
import { SettingsCard } from '../settings-card/settings-card';
import { HistoryChart } from '../history-chart/history-chart';

@Component({
  selector: 'app-dashboard',
  imports: [SettingsCard, HistoryChart],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard {
  device = inject(DeviceService);

  tooHot = computed(() => {
    const live = this.device.live();
    const cfg = this.device.config();
    return !!live && !!cfg && live.temp > cfg.tempMax;
  });

  sending = signal(false);
  error = signal('');

  isAuto = computed(() => this.device.config()?.mode === 'auto');

  async toggleFan() {
    const cmd = this.device.commands();
    if (!cmd) return;

    this.sending.set(true);
    this.error.set('');
    try {
      await this.device.setRelay(!cmd.relay);
    } catch (e) {
      this.error.set("Impossible d'envoyer la commande");
      console.error(e);
    } finally {
      this.sending.set(false);
    }
  }
}