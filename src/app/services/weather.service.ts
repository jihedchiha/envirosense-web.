import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { weatherConfig } from '../weather.config';

// Ce que l'application utilise (déjà converti et simplifié)
export interface Weather {
  city: string;
  country: string;
  temp: number;       // °C
  feelsLike: number;  // °C
  humidity: number;   // %
  windKmh: number;    // km/h
  description: string;
  iconUrl: string;
  lat: number;
  lon: number;
}

// Partie de la réponse JSON brute d'OpenWeatherMap dont on a besoin
interface OwmResponse {
  name: string;
  coord: { lat: number; lon: number };
  sys: { country: string };
  main: { temp: number; feels_like: number; humidity: number };
  wind: { speed: number }; // m/s en unités métriques
  weather: { description: string; icon: string }[];
}

@Injectable({ providedIn: 'root' })
export class WeatherService {
  private http = inject(HttpClient);
  private url = 'https://api.openweathermap.org/data/2.5/weather';

  // GET météo actuelle d'une ville -> Observable<Weather>
  getCurrent(city: string): Observable<Weather> {
    const params = new HttpParams()
      .set('q', city)
      .set('units', 'metric') // °C et m/s
      .set('lang', 'fr')      // description en français
      .set('appid', weatherConfig.apiKey);

    return this.http.get<OwmResponse>(this.url, { params }).pipe(
      map((r) => this.toWeather(r)),
      catchError((e: HttpErrorResponse) => throwError(() => new Error(this.errorMessage(e, city))))
    );
  }

  // Traitement du JSON : on garde et convertit uniquement ce qui sert à l'affichage
  private toWeather(r: OwmResponse): Weather {
    const w = r.weather[0];
    return {
      city: r.name,
      country: r.sys.country,
      temp: r.main.temp,
      feelsLike: r.main.feels_like,
      humidity: r.main.humidity,
      windKmh: Math.round(r.wind.speed * 3.6),
      description: w?.description ?? '',
      iconUrl: `https://openweathermap.org/img/wn/${w?.icon ?? '01d'}@2x.png`,
      lat: r.coord.lat,
      lon: r.coord.lon
    };
  }

  private errorMessage(e: HttpErrorResponse, city: string): string {
    switch (e.status) {
      case 0: return 'Pas de connexion réseau';
      case 401: return 'Clé API invalide ou pas encore activée';
      case 404: return `Ville « ${city} » introuvable`;
      case 429: return 'Trop de requêtes, réessaie dans une minute';
      default: return 'Météo indisponible pour le moment';
    }
  }
}
