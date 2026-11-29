import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { Coords } from './air-quality.service';

// Partie de la réponse JSON du géocodage Open-Meteo dont on a besoin.
// Si la ville est inconnue, "results" est absent.
interface GeocodingResponse {
  results?: { name: string; latitude: number; longitude: number; country?: string }[];
}

// Géocodage Open-Meteo (sans clé) : nom de ville -> coordonnées.
// Sert de plan B quand OpenWeatherMap ne fournit pas la position.
@Injectable({ providedIn: 'root' })
export class GeocodingService {
  private http = inject(HttpClient);
  private url = 'https://geocoding-api.open-meteo.com/v1/search';

  findCity(city: string): Observable<Coords> {
    const params = new HttpParams()
      .set('name', city)
      .set('count', 1)
      .set('language', 'fr');

    return this.http.get<GeocodingResponse>(this.url, { params }).pipe(
      map((r) => {
        const first = r.results?.[0];
        if (!first) throw new Error(`Ville « ${city} » introuvable`);
        return { lat: first.latitude, lon: first.longitude };
      }),
      catchError((e: unknown) => {
        if (e instanceof HttpErrorResponse) {
          return throwError(() => new Error(e.status === 0 ? 'Pas de connexion réseau' : 'Position de la ville indisponible'));
        }
        return throwError(() => e);
      })
    );
  }
}
