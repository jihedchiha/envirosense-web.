import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DeviceService } from '../services/device.service';
import { InventoryService } from '../services/inventory.service';
import { Device } from '../models/device.model';
import { SettingsCard } from '../settings-card/settings-card';
import { HistoryChart } from '../history-chart/history-chart';
import { WeatherWidget } from '../weather-widget/weather-widget';
import { AirQualityCard } from '../air-quality/air-quality';
import { Coords } from '../services/air-quality.service';
import { GeocodingService } from '../services/geocoding.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, SettingsCard, HistoryChart, WeatherWidget, AirQualityCard],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard {
  device = inject(DeviceService); // télémétrie temps réel (Realtime Database)
  private inventory = inject(InventoryService); // fiche de l'appareil (Firestore)
  private geocoding = inject(GeocodingService); // plan B pour la position de la ville

  info = signal<Device | null>(null);
  loading = signal(true);
  loadError = signal('');
  // Position de la ville pour la qualité de l'air :
  // plan A = renvoyée par OpenWeatherMap (@Output), plan B = géocodage Open-Meteo
  coords = signal<Coords | null>(null);
  coordsFromFallback = signal(false);
  coordsError = signal('');
  private geoSub?: Subscription;
  private loadCount = 0;

  tooHot = computed(() => {
    const live = this.device.live();
    const cfg = this.device.config();
    return !!live && !!cfg && live.temp > cfg.tempMax;
  });

  sending = signal(false);
  error = signal('');

  isAuto = computed(() => this.device.config()?.mode === 'auto');

  constructor() {
    // paramMap est un flux : si on passe de /devices/A à /devices/B, Angular réutilise
    // ce composant et on reçoit le nouvel id ici (un simple snapshot ne le verrait pas).
    inject(ActivatedRoute).paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const id = params.get('id');
      if (id) this.load(id);
    });
    // On quitte la page : on arrête d'écouter la Realtime Database et le géocodage en cours
    inject(DestroyRef).onDestroy(() => {
      this.device.disconnect();
      this.geoSub?.unsubscribe();
    });
  }

  // Reçu via @Output (located) de la météo
  onLocated(c: Coords | null) {
    this.geoSub?.unsubscribe();
    this.coordsError.set('');
    if (c) {
      // Plan A : OpenWeatherMap a donné la position
      this.coords.set(c);
      this.coordsFromFallback.set(false);
      return;
    }
    // Plan B : la météo a échoué (clé invalide, panne…) -> géocodage Open-Meteo
    const city = this.info()?.city;
    if (!city) return;
    this.coords.set(null);
    this.geoSub = this.geocoding.findCity(city).subscribe({
      next: (pos) => {
        this.coords.set(pos);
        this.coordsFromFallback.set(true);
      },
      error: (e: Error) => this.coordsError.set(e.message)
    });
  }

  private async load(id: string) {
    const current = ++this.loadCount; // pour ignorer une réponse arrivée trop tard
    this.loading.set(true);
    this.loadError.set('');
    this.info.set(null);
    this.geoSub?.unsubscribe();
    this.coords.set(null);
    this.coordsFromFallback.set(false);
    this.coordsError.set('');
    this.device.disconnect();
    try {
      const d = await this.inventory.getById(id);
      if (current !== this.loadCount) return; // on a déjà navigué vers un autre appareil
      if (!d) {
        this.loadError.set('Appareil introuvable');
        return;
      }
      this.info.set(d);
      this.device.connect(d.rtdbId); // branche les écoutes sur devices/{rtdbId}
    } catch (e) {
      console.error(e);
      if (current === this.loadCount) this.loadError.set("Impossible de charger l'appareil");
    } finally {
      if (current === this.loadCount) this.loading.set(false);
    }
  }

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
