import { Component, Input, OnChanges, OnDestroy, SimpleChanges, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Subscription } from 'rxjs';
import { Weather, WeatherService } from '../services/weather.service';

// Affiche la météo extérieure de la ville reçue en @Input,
// et la compare aux mesures intérieures de l'ESP32 (aussi reçues en @Input).
@Component({
  selector: 'app-weather-widget',
  imports: [DecimalPipe],
  templateUrl: './weather-widget.html',
  styleUrl: './weather-widget.css'
})
export class WeatherWidget implements OnChanges, OnDestroy {
  private weatherService = inject(WeatherService);
  private sub?: Subscription;

  @Input({ required: true }) city!: string;
  @Input() indoorTemp: number | null = null;
  @Input() indoorHum: number | null = null;

  weather = signal<Weather | null>(null);
  loading = signal(false);
  error = signal('');

  // Relance l'appel uniquement si la ville change (pas à chaque nouvelle mesure intérieure)
  ngOnChanges(changes: SimpleChanges) {
    if (changes['city']) this.load();
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
  }

  load() {
    this.sub?.unsubscribe(); // annule une requête précédente encore en cours
    this.loading.set(true);
    this.error.set('');
    this.weather.set(null);
    this.sub = this.weatherService.getCurrent(this.city).subscribe({
      next: (w) => {
        this.weather.set(w);
        this.loading.set(false);
      },
      error: (e: Error) => {
        this.error.set(e.message);
        this.loading.set(false);
      }
    });
  }

  // Écart intérieur - extérieur (positif = plus chaud dedans)
  diff(indoor: number | null, outdoor: number): number | null {
    return indoor === null ? null : indoor - outdoor;
  }
}
