import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { CommonModule } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

@Component({
  selector: 'app-wip',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatButtonModule],
  template: `
    <div class="wip-container">
      <div class="wip-card">
        <div class="wip-icon">
          <mat-icon>{{ data()?.icon ?? 'construction' }}</mat-icon>
        </div>
        <h2>{{ data()?.title ?? 'Tableau de bord' }}</h2>
        <p>Cette section est en cours de développement.</p>
        <div class="wip-badge">
          <mat-icon>schedule</mat-icon>
          Bientôt disponible
        </div>
      </div>
    </div>
  `,
  styles: [`
    .wip-container {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 60vh;
    }
    .wip-card {
      text-align: center;
      padding: 3rem;
      background: #fff;
      border-radius: 20px;
      box-shadow: 0 4px 24px rgba(0,0,0,0.06);
      max-width: 400px;
      width: 100%;
    }
    .wip-icon {
      width: 72px;
      height: 72px;
      background: #f1f5f9;
      border-radius: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 1.5rem;
      mat-icon { font-size: 2rem; width: 2rem; height: 2rem; color: #94a3b8; }
    }
    h2 { font-size: 1.4rem; font-weight: 700; color: #1e293b; margin: 0 0 0.5rem; }
    p { color: #94a3b8; font-size: 0.9rem; margin: 0 0 1.5rem; }
    .wip-badge {
      display: inline-flex; align-items: center; gap: 0.4rem;
      background: #fff3e0; color: #e65100; padding: 0.4rem 1rem;
      border-radius: 20px; font-size: 0.8rem; font-weight: 600;
      mat-icon { font-size: 0.9rem; width: 0.9rem; height: 0.9rem; }
    }
  `],
})
export class WipComponent {
  private route = inject(ActivatedRoute);
  data = toSignal(this.route.data.pipe(map((d) => d as { title: string; icon: string })));
}
