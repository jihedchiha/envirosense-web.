import {
  AfterViewInit, Component, ElementRef, Input, OnChanges, OnDestroy, SimpleChanges,
  ViewChild, inject, isDevMode, signal
} from '@angular/core';
import { Chart, registerables } from 'chart.js';
import { DeviceService, HistoryPoint } from '../services/device.service';

Chart.register(...registerables);

type Range = '1h' | '24h' | '7j';
const RANGE_MS: Record<Range, number> = {
  '1h': 3600000,
  '24h': 86400000,
  '7j': 7 * 86400000
};

@Component({
  selector: 'app-history-chart',
  imports: [],
  templateUrl: './history-chart.html',
  styleUrl: './history-chart.css'
})
export class HistoryChart implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('canvas') canvas!: ElementRef<HTMLCanvasElement>;

  // Nœud Realtime Database de l'appareil à afficher, fourni par le Dashboard
  @Input({ required: true }) rtdbId!: string;

  private device = inject(DeviceService);
  private chart?: Chart;
  private unsubscribe?: () => void;

  ranges: Range[] = ['1h', '24h', '7j'];
  range = signal<Range>('24h');
  count = signal(0);
  isDev = isDevMode();
  seeding = signal(false);
  seedError = signal('');

  ngAfterViewInit() {
    this.createChart();
    this.load();
  }

  // Si on passe à un autre appareil sans quitter la page, on recharge l'historique
  ngOnChanges(changes: SimpleChanges) {
    if (changes['rtdbId'] && this.chart) this.load();
  }

  ngOnDestroy() {
    this.unsubscribe?.();
    this.chart?.destroy();
  }

  setRange(r: Range) {
    this.range.set(r);
    this.load();
  }

  async seed() {
    this.seeding.set(true);
    this.seedError.set('');
    try {
      await this.device.seedFakeHistory(this.rtdbId);
    } catch (e) {
      console.error(e);
      this.seedError.set('Impossible de générer les données de test');
    } finally {
      this.seeding.set(false);
    }
  }

  private load() {
    this.unsubscribe?.();
    const since = Date.now() - RANGE_MS[this.range()];
    this.unsubscribe = this.device.watchHistory(this.rtdbId, since, (points) => this.updateChart(points));
  }

  private updateChart(points: HistoryPoint[]) {
    if (!this.chart) return;
    this.count.set(points.length);
    this.chart.data.labels = points.map((p) => this.formatTime(p.ts));
    this.chart.data.datasets[0].data = points.map((p) => p.temp);
    this.chart.data.datasets[1].data = points.map((p) => p.hum);
    this.chart.update();
  }

  private formatTime(ts: number) {
    const d = new Date(ts);
    if (this.range() === '7j') {
      return d.toLocaleString('fr-FR', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  private createChart() {
    const grid = '#2a3245';
    const text = '#8a94a6';

    this.chart = new Chart(this.canvas.nativeElement, {
      type: 'line',
      data: {
        labels: [],
        datasets: [
          {
            label: 'Température (°C)',
            data: [],
            borderColor: '#ff8a4c',
            backgroundColor: 'rgba(255, 138, 76, 0.15)',
            fill: true,
            yAxisID: 'yTemp'
          },
          {
            label: 'Humidité (%)',
            data: [],
            borderColor: '#4c8dff',
            backgroundColor: 'rgba(76, 141, 255, 0.1)',
            fill: true,
            yAxisID: 'yHum'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        elements: { line: { tension: 0.35, borderWidth: 2 }, point: { radius: 0, hoverRadius: 4 } },
        plugins: { legend: { labels: { color: text } } },
        scales: {
          x: { ticks: { color: text, maxTicksLimit: 8 }, grid: { color: grid } },
          yTemp: { position: 'left', ticks: { color: '#ff8a4c' }, grid: { color: grid } },
          yHum: { position: 'right', ticks: { color: '#4c8dff' }, grid: { drawOnChartArea: false } }
        }
      }
    });
  }
}