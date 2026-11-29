import { Component, Input, OnChanges, OnDestroy, SimpleChanges, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Subscription } from 'rxjs';
import { AirQuality, AirQualityService, Coords } from '../services/air-quality.service';

export interface Level { label: string; color: string; darkText: boolean; }

// Les 6 niveaux de l'indice européen de qualité de l'air (couleurs officielles de l'AEE)
export const LEVELS: Level[] = [
  { label: 'Bon', color: '#50f0e6', darkText: true },
  { label: 'Correct', color: '#50ccaa', darkText: true },
  { label: 'Moyen', color: '#f0e641', darkText: true },
  { label: 'Médiocre', color: '#ff5050', darkText: false },
  { label: 'Très médiocre', color: '#960032', darkText: false },
  { label: 'Extrêmement médiocre', color: '#7d2181', darkText: false }
];

// Bornes hautes de chaque niveau (au-delà de la dernière : niveau 6)
const AQI_BOUNDS = [20, 40, 60, 80, 100];
const PM25_BOUNDS = [10, 20, 25, 50, 75];  // µg/m³
const PM10_BOUNDS = [20, 40, 50, 100, 150]; // µg/m³

function levelOf(value: number, bounds: number[]): Level {
  const i = bounds.findIndex((b) => value <= b);
  return LEVELS[i === -1 ? LEVELS.length - 1 : i];
}

// Qualité de l'air extérieur aux coordonnées reçues en @Input
// (fournies par la météo OpenWeatherMap via le Dashboard).
@Component({
  selector: 'app-air-quality',
  imports: [DecimalPipe],
  templateUrl: './air-quality.html',
  styleUrl: './air-quality.css'
})
export class AirQualityCard implements OnChanges, OnDestroy {
  private airService = inject(AirQualityService);
  private sub?: Subscription;

  @Input() coords: Coords | null = null;
  @Input() fallback = false;     // true si la position vient du géocodage (plan B)
  @Input() locationError = '';   // la position n'a pu être trouvée par aucun moyen

  levels = LEVELS;
  air = signal<AirQuality | null>(null);
  loading = signal(false);
  error = signal('');

  aqiLevel = computed(() => { const a = this.air(); return a ? levelOf(a.aqi, AQI_BOUNDS) : null; });
  pm25Level = computed(() => { const a = this.air(); return a ? levelOf(a.pm25, PM25_BOUNDS) : null; });
  pm10Level = computed(() => { const a = this.air(); return a ? levelOf(a.pm10, PM10_BOUNDS) : null; });

  ngOnChanges(changes: SimpleChanges) {
    if (changes['coords']) this.load();
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
  }

  load() {
    this.sub?.unsubscribe();
    this.air.set(null);
    this.error.set('');
    if (!this.coords) {
      this.loading.set(false);
      return; // on attend les coordonnées de la météo
    }
    this.loading.set(true);
    this.sub = this.airService.getCurrent(this.coords).subscribe({
      next: (a) => {
        this.air.set(a);
        this.loading.set(false);
      },
      error: (e: Error) => {
        this.error.set(e.message);
        this.loading.set(false);
      }
    });
  }

  formatTime(time: string): string {
    return time.slice(11, 16); // "2026-11-29T13:00" -> "13:00"
  }
}
