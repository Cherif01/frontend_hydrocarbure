import {
  Component,
  signal,
  input,
  output,
  OnInit,
  OnDestroy,
  inject,
} from '@angular/core';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';

@Component({
  selector: 'app-loader',
  standalone: true,
  imports: [MatIconModule, MatButtonModule, MatProgressBarModule],
  template: `
    <div class="loader-overlay" [class.fade-out]="fadeOut()">
      <button class="back-btn" (click)="goBack()">
        <mat-icon>arrow_back</mat-icon>
        Mes Applications
      </button>

      <div class="loader-body">
        <div class="app-icon-ring">
          <div class="spinner-ring"></div>
          <div class="icon-wrap">
            <mat-icon>{{ appIcon() }}</mat-icon>
          </div>
        </div>

        <p class="app-name">{{ appName() }}</p>
        <p class="loading-label">Chargement en cours...</p>

        <div class="progress-wrap">
          <div class="progress-track">
            <div class="progress-fill" [style.width.%]="progress()"></div>
          </div>
          <span class="progress-pct">{{ progress() }}%</span>
        </div>
      </div>
    </div>
  `,
  styleUrl: './app-loader.component.scss',
})
export class AppLoaderComponent implements OnInit, OnDestroy {
  private router = inject(Router);

  appName = input('Application');
  appIcon = input('apps');
  appColor = input('#1976d2');
  loaded = output<void>();

  progress = signal(0);
  fadeOut = signal(false);

  private intervalId: ReturnType<typeof setInterval> | null = null;
  private timeoutIds: ReturnType<typeof setTimeout>[] = [];

  ngOnInit(): void {
    this.animate();
  }

  ngOnDestroy(): void {
    if (this.intervalId) clearInterval(this.intervalId);
    this.timeoutIds.forEach(clearTimeout);
  }

  private animate(): void {
    this.intervalId = setInterval(() => {
      this.progress.update((p) => {
        if (p >= 94) return p;
        const step = p < 40 ? 5 + Math.random() * 5 : p < 70 ? 2 + Math.random() * 3 : Math.random() * 1.5;
        return Math.min(Math.round(p + step), 94);
      });
    }, 80);

    const t1 = setTimeout(() => {
      if (this.intervalId) clearInterval(this.intervalId);
      this.progress.set(100);
      const t2 = setTimeout(() => {
        this.fadeOut.set(true);
        const t3 = setTimeout(() => this.loaded.emit(), 400);
        this.timeoutIds.push(t3);
      }, 300);
      this.timeoutIds.push(t2);
    }, 2400);
    this.timeoutIds.push(t1);
  }

  goBack(): void {
    this.router.navigate(['/apps']);
  }
}
