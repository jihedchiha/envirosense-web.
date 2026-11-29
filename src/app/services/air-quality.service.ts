import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';

export interface Coords { lat: number; lon: number; }

export interface AirQuality {
  aqi: number;   // indice européen (EAQI), 0 = excellent
  pm25: number;  // µg/m³
  pm10: number;  // µg/m³
  time: string;  // heure de la mesure (heure locale du lieu)
}

// Partie de la réponse JSON d'Open-Meteo dont on a besoin
interface OpenMeteoResponse {
  current: { time: string; european_aqi: number | null; pm2_5: number | null; pm10: number | null };
}

// Open-Meteo Air Quality : API gratuite et sans clé
@Injectable({ providedIn: 'root' })
export class AirQualityService {
  private http = inject(HttpClient);
  private url = 'https://air-quality-api.open-meteo.com/v1/air-quality';

  getCurrent({ lat, lon }: Coords): Observable<AirQuality> {
    const params = new HttpParams()
      .set('latitude', lat)
      .set('longitude', lon)
      .set('current', 'european_aqi,pm2_5,pm10')
      .set('timezone', 'auto');

    return this.http.get<OpenMeteoResponse>(this.url, { params }).pipe(
      map((r) => {
        const c = r.current;
        if (c.european_aqi === null || c.pm2_5 === null || c.pm10 === null) {
          throw new Error('Pas de mesure disponible pour cette zone');
        }
        return { aqi: c.european_aqi, pm25: c.pm2_5, pm10: c.pm10, time: c.time };
      }),
      catchError((e: unknown) => {
        if (e instanceof HttpErrorResponse) {
          return throwError(() => new Error(e.status === 0 ? 'Pas de connexion réseau' : 'Qualité de l’air indisponible'));
        }
        return throwError(() => e);
      })
    );
  }
}
