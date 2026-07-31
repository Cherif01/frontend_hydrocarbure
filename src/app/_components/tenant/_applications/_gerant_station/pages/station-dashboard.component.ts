import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { MatIconModule } from '@angular/material/icon';

import { CuveService } from '../../../../../_shared/services/cuve.service';
import { CuveJaugeageService } from '../../../../../_shared/services/cuve-jaugeage.service';
import { ClientService } from '../../../../../_shared/services/client.service';
import { CreanceService } from '../../../../../_shared/services/creance.service';
import { OperationService } from '../../../../../_shared/services/operation.service';
import { EmployeeService } from '../../../../../_shared/services/employee.service';
import { GnfPipe } from '../../../../../_shared/pipes/gnf.pipe';
import {
  Cuve,
  CuveJaugeage,
  Client,
  Creance,
  Operation,
  Employee,
} from '../../../../../_shared/api/models';

@Component({
  selector: 'app-station-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatIconModule,
    GnfPipe,
  ],
  template: `
<div class="dash-wrapper">

  <!-- HEADER HERO -->
  <div class="dash-hero">
    <div class="hero-text">
      <h1 class="hero-title">Tableau de bord Station</h1>
      <p class="hero-sub">{{ todayLabel }}</p>
    </div>
    <div class="hero-kpis">
      <div class="hero-kpi">
        <mat-icon>propane_tank</mat-icon>
        <div>
          <div class="kpi-val">{{ totalStock() | gnf:'L':0 }}</div>
          <div class="kpi-lbl">Stock total</div>
        </div>
      </div>
      <div class="hero-kpi">
        <mat-icon>payments</mat-icon>
        <div>
          <div class="kpi-val">{{ todayRevenue() | gnf }}</div>
          <div class="kpi-lbl">Recettes du jour</div>
        </div>
      </div>
      <div class="hero-kpi">
        <mat-icon>money_off</mat-icon>
        <div>
          <div class="kpi-val">{{ totalCreance() | gnf }}</div>
          <div class="kpi-lbl">Créances impayées</div>
        </div>
      </div>
      <div class="hero-kpi">
        <mat-icon>badge</mat-icon>
        <div>
          <div class="kpi-val">{{ activeEmployees() }}</div>
          <div class="kpi-lbl">Employés actifs</div>
        </div>
      </div>
    </div>
  </div>

  <!-- ALERT BANNERS -->
  @if (alertCuves().length) {
    <div class="alert-bar alert-warning">
      <mat-icon>warning</mat-icon>
      <span>{{ alertCuves().length }} cuve(s) en alerte de niveau bas : {{ alertCuveLabels() }}</span>
    </div>
  }

  <!-- MAIN GRID -->
  <div class="dash-grid">

    <!-- CUVES STOCK -->
    <div class="card span2">
      <div class="card-header">
        <mat-icon>propane_tank</mat-icon>
        <span>Niveaux des cuves</span>
        <a routerLink="../stock" class="card-link">Voir tout</a>
      </div>
      <div class="card-body">
        @if (loading()) {
          <div class="sk" style="height:60px;margin-bottom:12px;"></div>
          <div class="sk" style="height:60px;margin-bottom:12px;"></div>
          <div class="sk" style="height:60px;"></div>
        } @else if (!cuvesWithStock().length) {
          <div class="empty">Aucune cuve configurée.</div>
        } @else {
          @for (cuve of cuvesWithStock(); track cuve.id) {
            <div class="cuve-row">
              <div class="cuve-meta">
                <span class="cuve-name">{{ cuve.libelle }}</span>
                <span class="cuve-hydro">{{ cuve.hydrocarbure?.libelle }}</span>
              </div>
              <div class="cuve-bar-wrap">
                <div class="cuve-bar" [style.width.%]="cuve.pct" [class]="'bar-' + cuve.level"></div>
              </div>
              <div class="cuve-stats">
                <span [class]="'pct-badge pct-' + cuve.level">{{ cuve.pct | number:'1.0-0' }}%</span>
                <span class="cuve-vol">{{ cuve.volume_reel | gnf:'L':0 }} / {{ cuve.capacite | gnf:'L':0 }}</span>
              </div>
            </div>
          }
        }
      </div>
    </div>

    <!-- CREANCES -->
    <div class="card">
      <div class="card-header">
        <mat-icon>money_off</mat-icon>
        <span>Créances</span>
        <a routerLink="../creances" class="card-link">Voir tout</a>
      </div>
      <div class="card-body">
        @if (loading()) {
          <div class="sk" style="height:40px;margin-bottom:8px;"></div>
          <div class="sk" style="height:40px;margin-bottom:8px;"></div>
          <div class="sk" style="height:40px;"></div>
        } @else {
          <div class="creance-total">
            <span class="ct-label">Total impayé</span>
            <span class="ct-value">{{ totalCreance() | gnf }}</span>
          </div>
          @for (c of topCreances(); track c.id) {
            <div class="creance-row">
              <div class="creance-avatar">{{ c.clientName.charAt(0).toUpperCase() }}</div>
              <div class="creance-info">
                <span class="creance-name">{{ c.clientName }}</span>
                <span class="creance-date">{{ c.date_creance | date:'dd/MM/yyyy' }}</span>
              </div>
              <span class="creance-amount">{{ c.remaining | gnf }}</span>
            </div>
          }
          @if (!topCreances().length) {
            <div class="empty">Aucune créance impayée.</div>
          }
        }
      </div>
    </div>

    <!-- OPERATIONS RECENTES -->
    <div class="card span2">
      <div class="card-header">
        <mat-icon>receipt_long</mat-icon>
        <span>Opérations récentes</span>
        <a routerLink="../caisse" class="card-link">Voir tout</a>
      </div>
      <div class="card-body">
        @if (loading()) {
          <div class="sk" style="height:44px;margin-bottom:8px;"></div>
          <div class="sk" style="height:44px;margin-bottom:8px;"></div>
          <div class="sk" style="height:44px;"></div>
        } @else if (!recentOperations().length) {
          <div class="empty">Aucune opération enregistrée.</div>
        } @else {
          @for (op of recentOperations(); track op.id) {
            <div class="op-row">
              <div class="op-icon" [class.op-credit]="op.type_operation?.nature === true" [class.op-debit]="op.type_operation?.nature === false">
                <mat-icon>{{ op.type_operation?.nature ? 'arrow_downward' : 'arrow_upward' }}</mat-icon>
              </div>
              <div class="op-info">
                <span class="op-type">{{ op.type_operation?.libelle || 'Opération' }}</span>
                <span class="op-caisse">{{ op.caisse?.libelle || '—' }}</span>
              </div>
              <div class="op-right">
                <span class="op-amount" [class.credit]="op.type_operation?.nature === true" [class.debit]="op.type_operation?.nature === false">
                  {{ op.type_operation?.nature ? '+' : '-' }}{{ op.montant | gnf }}
                </span>
                <span class="op-date">{{ op.date_operation | date:'dd/MM' }}</span>
              </div>
            </div>
          }
        }
      </div>
    </div>

    <!-- STAT MINI CARDS -->
    <div class="card stat-mini">
      <mat-icon style="color:#388e3c">people</mat-icon>
      <div class="mini-val">{{ activeClients() }}</div>
      <div class="mini-lbl">Clients crédit</div>
    </div>
    <div class="card stat-mini">
      <mat-icon style="color:#1976d2">badge</mat-icon>
      <div class="mini-val">{{ activeEmployees() }}</div>
      <div class="mini-lbl">Employés actifs</div>
    </div>
    <div class="card stat-mini">
      <mat-icon style="color:#f59e0b">propane_tank</mat-icon>
      <div class="mini-val">{{ cuves().length }}</div>
      <div class="mini-lbl">Cuves</div>
    </div>
    <div class="card stat-mini">
      <mat-icon style="color:#7c3aed">payments</mat-icon>
      <div class="mini-val">{{ todayRevenue() | gnf }}</div>
      <div class="mini-lbl">Recettes du jour</div>
    </div>

  </div>
</div>
  `,
  styles: [`
@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

.dash-wrapper {
  padding: 0;
  max-width: 100%;
}

.dash-hero {
  padding: 1.5rem 2rem;
  color: #fff;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 1.5rem;
  background: linear-gradient(135deg, #1b5e20 0%, #388e3c 100%);
}

.hero-title {
  margin: 0;
  font-size: 1.4rem;
  font-weight: 700;
  color: #fff;
}

.hero-sub {
  margin: 4px 0 0;
  font-size: 0.82rem;
  color: rgba(255,255,255,.7);
  text-transform: capitalize;
}

.hero-kpis {
  display: flex;
  gap: 1.5rem;
  flex-wrap: wrap;
  margin-left: auto;
}

.hero-kpi {
  display: flex;
  align-items: center;
  gap: 10px;
  background: rgba(255,255,255,.15);
  padding: 12px 16px;
  border-radius: 12px;

  mat-icon {
    font-size: 1.5rem;
    width: 1.5rem;
    height: 1.5rem;
    color: rgba(255,255,255,.85);
  }
}

.kpi-val {
  font-size: 1.1rem;
  font-weight: 700;
  color: #fff;
}

.kpi-lbl {
  font-size: 0.72rem;
  color: rgba(255,255,255,.7);
}

.alert-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0.75rem 1.5rem;
  background: #fef3c7;
  color: #92400e;
  border-left: 4px solid #f59e0b;
  margin: 0;
  font-size: 0.85rem;
  font-weight: 600;

  mat-icon { color: #f59e0b; flex-shrink: 0; }
}

.dash-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1.5rem;
  padding: 1.5rem;

  @media (max-width: 1024px) { grid-template-columns: repeat(2, 1fr); }
  @media (max-width: 768px) { grid-template-columns: 1fr; gap: 1rem; padding: 1rem; }
}

.span2 {
  grid-column: span 2;
  @media (max-width: 768px) { grid-column: span 1; }
}

.card {
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 1px 3px rgba(0,0,0,.08);
  overflow: hidden;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 1rem 1.25rem 0.75rem;
  border-bottom: 1px solid #f1f5f9;
  font-weight: 700;
  font-size: 0.9rem;
  color: #0f172a;

  mat-icon { color: #388e3c; }
}

.card-link {
  margin-left: auto;
  font-size: 0.78rem;
  color: #388e3c;
  text-decoration: none;
  &:hover { text-decoration: underline; }
}

.card-body {
  padding: 0.75rem 1.25rem 1.25rem;
}

// Cuves
.cuve-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid #f8fafc;
  &:last-child { border-bottom: none; }
}

.cuve-meta {
  display: flex;
  flex-direction: column;
  min-width: 90px;
}

.cuve-name {
  font-size: 0.85rem;
  font-weight: 600;
  color: #0f172a;
}

.cuve-hydro {
  font-size: 0.72rem;
  color: #94a3b8;
}

.cuve-bar-wrap {
  height: 8px;
  background: #f1f5f9;
  border-radius: 4px;
  flex: 1;
  overflow: hidden;
}

.cuve-bar {
  height: 100%;
  border-radius: 4px;
  transition: width .5s ease;
}

.bar-good { background: #10b981; }
.bar-warn { background: #f59e0b; }
.bar-critical { background: #ef4444; }

.cuve-stats {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}

.pct-badge {
  font-size: 0.75rem;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 8px;
}

.pct-good { background: #dcfce7; color: #15803d; }
.pct-warn { background: #fef3c7; color: #92400e; }
.pct-critical { background: #fee2e2; color: #dc2626; }

.cuve-vol {
  font-size: 0.7rem;
  color: #94a3b8;
}

// Creances
.creance-total {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 0 12px;
  border-bottom: 2px solid #f1f5f9;
  margin-bottom: 8px;
}

.ct-label { font-size: 0.78rem; color: #64748b; font-weight: 500; }
.ct-value { font-size: 1.1rem; font-weight: 700; color: #dc2626; }

.creance-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 0;
  border-bottom: 1px solid #f8fafc;
  &:last-child { border-bottom: none; }
}

.creance-avatar {
  width: 32px; height: 32px;
  background: #e0f2fe;
  color: #0369a1;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 0.85rem;
  flex-shrink: 0;
}

.creance-info {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.creance-name { font-size: 0.82rem; font-weight: 600; color: #0f172a; }
.creance-date { font-size: 0.68rem; color: #94a3b8; }
.creance-amount { font-size: 0.85rem; font-weight: 700; color: #dc2626; }

// Operations
.op-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
  border-bottom: 1px solid #f8fafc;
  &:last-child { border-bottom: none; }
}

.op-icon {
  width: 36px; height: 36px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  mat-icon { font-size: 16px; width: 16px; height: 16px; }
}

.op-credit { background: #dcfce7; mat-icon { color: #15803d; } }
.op-debit  { background: #fee2e2; mat-icon { color: #dc2626; } }

.op-info {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.op-type  { font-size: 0.82rem; font-weight: 600; color: #0f172a; }
.op-caisse { font-size: 0.7rem; color: #94a3b8; }

.op-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}

.op-amount { font-size: 0.85rem; font-weight: 600; }
.credit { color: #15803d; }
.debit  { color: #dc2626; }
.op-date { font-size: 0.7rem; color: #94a3b8; }

// Stat mini
.stat-mini {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 1.5rem 1rem;
  text-align: center;

  mat-icon { font-size: 2rem; width: 2rem; height: 2rem; }
}

.mini-val {
  font-size: 1.75rem;
  font-weight: 700;
  color: #0f172a;
}

.mini-lbl {
  font-size: 0.75rem;
  color: #64748b;
}

.empty {
  color: #94a3b8;
  font-size: 0.85rem;
  text-align: center;
  padding: 1rem 0;
}

// Skeleton
.sk {
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: shimmer 1.4s infinite;
  border-radius: 6px;
}
  `],
})
export class StationDashboardComponent implements OnInit {
  private cuveSvc     = inject(CuveService);
  private jaugeageSvc = inject(CuveJaugeageService);
  private clientSvc   = inject(ClientService);
  private creanceSvc  = inject(CreanceService);
  private operationSvc = inject(OperationService);
  private employeeSvc = inject(EmployeeService);

  readonly todayLabel = new Date().toLocaleDateString('fr', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  loading    = signal(true);
  cuves      = signal<Cuve[]>([]);
  jaugeages  = signal<CuveJaugeage[]>([]);
  clients    = signal<Client[]>([]);
  creances   = signal<Creance[]>([]);
  operations = signal<Operation[]>([]);
  employees  = signal<Employee[]>([]);

  // ── Computed ──────────────────────────────────────────────────

  totalStock = computed(() => {
    const allJ = this.jaugeages();
    return this.cuves().reduce((sum, cuve) => {
      const latest = allJ
        .filter(j => j.cuve_id === cuve.id)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0];
      return sum + (latest?.volume_reel ?? 0);
    }, 0);
  });

  totalCreance = computed(() =>
    this.creances().reduce((sum, c) => {
      const paid = (c.paiements ?? []).reduce((s, p) => s + p.montant, 0);
      return sum + Math.max(0, c.montant - paid);
    }, 0)
  );

  activeClients  = computed(() => this.clients().length);
  activeEmployees = computed(() => this.employees().filter(e => e.is_active).length);

  cuvesWithStock = computed(() => {
    const allJ = this.jaugeages();
    return this.cuves().map(cuve => {
      const cuveJ = allJ
        .filter(j => j.cuve_id === cuve.id)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      const latest = cuveJ[0];
      const volume = latest?.volume_reel ?? 0;
      const pct = cuve.capacite > 0 ? Math.min(100, Math.max(0, (volume / cuve.capacite) * 100)) : 0;
      const level = pct < 20 ? 'critical' : pct < 50 ? 'warn' : 'good';
      return { ...cuve, volume_reel: volume, pct, level, alert: pct < 20 };
    });
  });

  alertCuves = computed(() => this.cuvesWithStock().filter(c => c.alert));
  alertCuveLabels = computed(() => this.alertCuves().map(c => c.libelle).join(', '));

  recentOperations = computed(() => [...this.operations()].slice(-8).reverse());

  topCreances = computed(() => {
    const clientList = this.clients();
    return this.creances()
      .map(c => {
        const paid = (c.paiements ?? []).reduce((s, p) => s + p.montant, 0);
        const remaining = c.montant - paid;
        const client = clientList.find(cl => cl.id === c.client_id);
        return { ...c, remaining, clientName: client?.name ?? `Client #${c.client_id}` };
      })
      .filter(c => c.remaining > 0)
      .sort((a, b) => b.remaining - a.remaining)
      .slice(0, 5);
  });

  todayRevenue = computed(() => {
    const today = new Date().toISOString().split('T')[0];
    return this.operations()
      .filter(op => op.date_operation?.startsWith(today) && op.type_operation?.nature === true)
      .reduce((s, op) => s + op.montant, 0);
  });

  // ── Lifecycle ─────────────────────────────────────────────────

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    forkJoin({
      cuves:      this.cuveSvc.list().pipe(catchError(() => of([] as Cuve[]))),
      jaugeages:  this.jaugeageSvc.list().pipe(catchError(() => of([] as CuveJaugeage[]))),
      clients:    this.clientSvc.list().pipe(catchError(() => of([] as Client[]))),
      creances:   this.creanceSvc.list().pipe(catchError(() => of([] as Creance[]))),
      operations: this.operationSvc.list().pipe(catchError(() => of([] as Operation[]))),
      employees:  this.employeeSvc.list().pipe(catchError(() => of([] as Employee[]))),
    }).subscribe({
      next: data => {
        this.cuves.set(data.cuves);
        this.jaugeages.set(data.jaugeages);
        this.clients.set(data.clients);
        this.creances.set(data.creances);
        this.operations.set(data.operations);
        this.employees.set(data.employees);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
