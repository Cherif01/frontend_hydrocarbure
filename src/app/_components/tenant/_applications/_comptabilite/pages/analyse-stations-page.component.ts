import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatTabsModule } from '@angular/material/tabs';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { ToastrService } from 'ngx-toastr';
import { GnfPipe } from '../../../../../_shared/pipes/gnf.pipe';
import { OperationService } from '../../../../../_shared/services/operation.service';
import { VersementService } from '../../../../../_shared/services/versement.service';
import { EmployeeService } from '../../../../../_shared/services/employee.service';
import { StationService } from '../../../../../_shared/services/station.service';
import { CaisseService } from '../../../../../_shared/services/caisse.service';
import { ApprovisionService } from '../../../../../_shared/services/approvision.service';
import { Operation, Versement, Employee, Station, Caisse, Approvision } from '../../../../../_shared/api/models';

interface StationMetrics {
  station: Station;
  totalEntrees: number;
  totalSorties: number;
  soldeNet: number;
  versementsConfirmes: number;
  soldeApresVersements: number;
  nbOps: number;
  nbVersements: number;
  nbEmployes: number;
  masseSalariale: number;
  totalAppros: number;
  nbAppros: number;
  maxVal: number;
}

@Component({
  selector: 'app-analyse-stations-page',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatButtonModule, MatIconModule, MatFormFieldModule,
    MatInputModule, MatSelectModule, MatTooltipModule, MatTabsModule,
    MatMenuModule, MatDividerModule, GnfPipe
  ],
  template: `
    <div class="page-wrapper">
      <div class="page-header">
        <div style="display:flex;align-items:center;gap:1rem;">
          <div class="page-icon"><mat-icon>store</mat-icon></div>
          <div>
            <div class="page-title">Analyse par Station</div>
            <div style="color:#64748b;font-size:.875rem;">Métriques financières et opérationnelles</div>
          </div>
        </div>
        @if (loading()) {
          <mat-icon style="animation:spin 1s linear infinite;color:#1976d2;">refresh</mat-icon>
        }
      </div>

      @if (summaryStrip(); as strip) {
        <div class="summary-strip">
          @if (strip.best) {
            <div class="strip-item best">
              <mat-icon>emoji_events</mat-icon>
              <div>
                <div class="strip-label">Meilleure station</div>
                <div class="strip-val">{{ strip.best.station.libelle }}</div>
                <div style="font-size:.78rem;color:#16a34a;">Solde : {{ strip.best.soldeNet | gnf }}</div>
              </div>
            </div>
          }
          <div class="strip-item">
            <mat-icon style="color:#2e7d32;">arrow_upward</mat-icon>
            <div>
              <div class="strip-label">Total entrées</div>
              <div class="strip-val" style="color:#2e7d32;">{{ strip.totalEntrees | gnf }}</div>
            </div>
          </div>
          <div class="strip-item">
            <mat-icon style="color:#c62828;">arrow_downward</mat-icon>
            <div>
              <div class="strip-label">Total sorties</div>
              <div class="strip-val" style="color:#c62828;">{{ strip.totalSorties | gnf }}</div>
            </div>
          </div>
          <div class="strip-item">
            <mat-icon style="color:#1976d2;">account_balance_wallet</mat-icon>
            <div>
              <div class="strip-label">Solde global</div>
              <div class="strip-val" [style.color]="strip.totalSolde >= 0 ? '#1976d2' : '#dc2626'">{{ strip.totalSolde | gnf }}</div>
            </div>
          </div>
          <div class="strip-item">
            <mat-icon style="color:#7c3aed;">people</mat-icon>
            <div>
              <div class="strip-label">Employés total</div>
              <div class="strip-val">{{ strip.totalEmployes }}</div>
            </div>
          </div>
        </div>
      }

      <div class="filter-bar" style="margin-bottom:1rem;">
        <mat-form-field appearance="outline" style="min-width:260px;">
          <mat-label>Rechercher une station</mat-label>
          <input matInput [(ngModel)]="searchStation" placeholder="Nom de la station…">
          <mat-icon matSuffix>search</mat-icon>
        </mat-form-field>
        <label style="display:flex;align-items:center;gap:.5rem;cursor:pointer;font-size:.875rem;color:#374151;">
          <input type="checkbox" [(ngModel)]="onlyWithOps" style="accent-color:#1976d2;width:16px;height:16px;">
          Stations avec opérations uniquement
        </label>
      </div>

      @if (filteredMetrics().length === 0 && !loading()) {
        <div class="empty-state"><mat-icon>info</mat-icon><span>Aucune station à afficher</span></div>
      }

      <div class="stations-grid">
        @for (m of filteredMetrics(); track m.station.id) {
          <div class="station-card">
            <div class="card-header">
              <div>
                <div class="card-title">{{ m.station.libelle }}</div>
                @if (m.station.ville) {
                  <div style="font-size:.78rem;color:#64748b;margin-top:2px;">{{ m.station.ville }}</div>
                }
              </div>
              <div style="display:flex;gap:.4rem;">
                <span class="badge badge-blue">{{ m.nbOps }} ops</span>
                <span class="badge badge-purple">{{ m.nbEmployes }} emp.</span>
              </div>
            </div>

            <div class="metric-rows">
              <div class="metric-row">
                <div class="metric-item">
                  <mat-icon class="metric-icon green">arrow_upward</mat-icon>
                  <div>
                    <div class="metric-label">Entrées</div>
                    <div class="metric-val green">{{ m.totalEntrees | gnf }}</div>
                  </div>
                </div>
                <div class="metric-item">
                  <mat-icon class="metric-icon red">arrow_downward</mat-icon>
                  <div>
                    <div class="metric-label">Sorties</div>
                    <div class="metric-val red">{{ m.totalSorties | gnf }}</div>
                  </div>
                </div>
              </div>

              <div class="metric-row">
                <div class="metric-item">
                  <mat-icon class="metric-icon orange">savings</mat-icon>
                  <div>
                    <div class="metric-label">Versements confirmés</div>
                    <div class="metric-val orange">{{ m.versementsConfirmes | gnf }}</div>
                  </div>
                </div>
                <div class="metric-item">
                  <mat-icon class="metric-icon" [style.color]="m.soldeApresVersements >= 0 ? '#1976d2' : '#dc2626'">account_balance_wallet</mat-icon>
                  <div>
                    <div class="metric-label">Solde après versements</div>
                    <div class="metric-val" [style.color]="m.soldeApresVersements >= 0 ? '#1976d2' : '#dc2626'">{{ m.soldeApresVersements | gnf }}</div>
                  </div>
                </div>
              </div>

              <div class="metric-row">
                <div class="metric-item">
                  <mat-icon class="metric-icon" style="color:#7c3aed;">local_gas_station</mat-icon>
                  <div>
                    <div class="metric-label">Appros litrés</div>
                    <div class="metric-val" style="color:#7c3aed;">{{ m.totalAppros | gnf:'L':0 }}</div>
                  </div>
                </div>
                <div class="metric-item">
                  <mat-icon class="metric-icon" style="color:#0891b2;">people</mat-icon>
                  <div>
                    <div class="metric-label">Masse salariale</div>
                    <div class="metric-val" style="color:#0891b2;">{{ m.masseSalariale | gnf }}</div>
                  </div>
                </div>
              </div>
            </div>

            <div class="mini-bar-section">
              <div class="mini-bar-label">
                <span style="color:#2e7d32;">Entrées</span>
                <span style="color:#c62828;">Sorties</span>
              </div>
              <div class="mini-bar-track">
                <div class="mini-bar green"
                     [style.width.%]="globalMax() > 0 ? (m.totalEntrees / globalMax() * 100) : 0">
                </div>
              </div>
              <div class="mini-bar-track" style="margin-top:4px;">
                <div class="mini-bar red"
                     [style.width.%]="globalMax() > 0 ? (m.totalSorties / globalMax() * 100) : 0">
                </div>
              </div>
            </div>

            <div class="solde-row" [class.negative]="m.soldeNet < 0">
              <mat-icon style="font-size:18px;height:18px;width:18px;">{{ m.soldeNet >= 0 ? 'trending_up' : 'trending_down' }}</mat-icon>
              <span>Solde net : {{ m.soldeNet | gnf }}</span>
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    @keyframes spin { to { transform: rotate(360deg); } }
    .page-wrapper { padding:1.5rem; max-width:1400px; margin:0 auto; }
    .page-header { display:flex; justify-content:space-between; align-items:center; gap:1rem; margin-bottom:1.5rem; }
    .page-icon { width:52px; height:52px; border-radius:14px; background:#1976d2; display:flex; align-items:center; justify-content:center; }
    .page-icon mat-icon { color:#fff; }
    .page-title { font-size:1.4rem; font-weight:700; color:#0f172a; }
    .summary-strip { display:flex; flex-wrap:wrap; gap:1rem; background:#fff; border-radius:18px; padding:1.25rem; box-shadow:0 1px 4px rgba(0,0,0,.07); margin-bottom:1.5rem; }
    .strip-item { display:flex; align-items:center; gap:.75rem; padding:.5rem 1rem; border-radius:12px; background:#f8fafc; flex:1; min-width:160px; }
    .strip-item.best { background:#dcfce7; }
    .strip-label { font-size:.75rem; color:#64748b; }
    .strip-val { font-size:1rem; font-weight:700; color:#0f172a; }
    .filter-bar { display:flex; flex-wrap:wrap; gap:1rem; align-items:center; }
    .stations-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(420px,1fr)); gap:1.5rem; }
    @media(max-width:500px) { .stations-grid { grid-template-columns:1fr; } }
    .station-card { background:#fff; border-radius:18px; box-shadow:0 1px 4px rgba(0,0,0,.07); padding:1.25rem; display:flex; flex-direction:column; gap:1rem; }
    .card-header { display:flex; justify-content:space-between; align-items:flex-start; }
    .card-title { font-size:1rem; font-weight:700; color:#0f172a; }
    .badge { display:inline-block; padding:2px 10px; border-radius:999px; font-size:.75rem; font-weight:600; }
    .badge-blue { background:#dbeafe; color:#1d4ed8; }
    .badge-purple { background:#ede9fe; color:#6d28d9; }
    .metric-rows { display:flex; flex-direction:column; gap:.75rem; }
    .metric-row { display:flex; gap:1rem; }
    .metric-item { flex:1; display:flex; align-items:center; gap:.5rem; }
    .metric-icon { font-size:20px; height:20px; width:20px; }
    .metric-icon.green { color:#2e7d32; }
    .metric-icon.red { color:#c62828; }
    .metric-icon.orange { color:#e65100; }
    .metric-label { font-size:.75rem; color:#64748b; }
    .metric-val { font-size:.9rem; font-weight:700; }
    .metric-val.green { color:#2e7d32; }
    .metric-val.red { color:#c62828; }
    .metric-val.orange { color:#e65100; }
    .mini-bar-section { background:#f8fafc; border-radius:8px; padding:.75rem; }
    .mini-bar-label { display:flex; justify-content:space-between; font-size:.75rem; font-weight:600; margin-bottom:.4rem; }
    .mini-bar-track { background:#e2e8f0; border-radius:4px; height:10px; overflow:hidden; }
    .mini-bar { height:100%; border-radius:4px; transition:width .4s ease; }
    .mini-bar.green { background:#22c55e; }
    .mini-bar.red { background:#ef4444; }
    .solde-row { display:flex; align-items:center; gap:.5rem; padding:.5rem .75rem; border-radius:10px; background:#dbeafe; color:#1976d2; font-weight:700; font-size:.9rem; }
    .solde-row.negative { background:#fee2e2; color:#dc2626; }
    .empty-state { display:flex; align-items:center; gap:.5rem; color:#64748b; padding:3rem; justify-content:center; font-size:1.1rem; }
  `]
})
export class AnalyseStationsPageComponent implements OnInit {
  private operationSvc = inject(OperationService);
  private versementSvc = inject(VersementService);
  private employeeSvc = inject(EmployeeService);
  private stationSvc = inject(StationService);
  private caisseSvc = inject(CaisseService);
  private approvisionSvc = inject(ApprovisionService);
  private toastr = inject(ToastrService);

  loading = signal(true);
  operations = signal<Operation[]>([]);
  versements = signal<Versement[]>([]);
  employees = signal<Employee[]>([]);
  stations = signal<Station[]>([]);
  caisses = signal<Caisse[]>([]);
  approvisions = signal<Approvision[]>([]);

  searchStation = '';
  onlyWithOps = false;

  stationMetrics = computed<StationMetrics[]>(() => {
    return this.stations().map(station => {
      const stationOps = this.operations().filter(op =>
        op.station_id === station.id || op.caisse?.station_id === station.id
      );
      const stationVers = this.versements().filter(v => v.caisse?.station_id === station.id);
      const stationEmps = this.employees().filter(e => e.station_id === station.id);
      const stationAppros = this.approvisions().filter(a => a.station_id === station.id);

      const totalEntrees = stationOps
        .filter(op => op.type_operation?.nature === true)
        .reduce((s, op) => s + op.montant, 0);
      const totalSorties = stationOps
        .filter(op => op.type_operation?.nature === false)
        .reduce((s, op) => s + op.montant, 0);

      const versementsConfirmes = stationVers
        .filter(v => v.status === 'confirmer')
        .reduce((s, v) => s + v.montant, 0);

      const soldeNet = totalEntrees - totalSorties;

      return {
        station,
        totalEntrees,
        totalSorties,
        soldeNet,
        versementsConfirmes,
        soldeApresVersements: soldeNet - versementsConfirmes,
        nbOps: stationOps.length,
        nbVersements: stationVers.length,
        nbEmployes: stationEmps.length,
        masseSalariale: stationEmps.reduce((s, e) => s + (e.salaire_base ?? 0), 0),
        totalAppros: stationAppros.reduce((s, a) => s + a.total_litre_reel, 0),
        nbAppros: stationAppros.length,
        maxVal: 0
      };
    }).sort((a, b) => b.soldeNet - a.soldeNet);
  });

  globalMax = computed(() =>
    Math.max(...this.stationMetrics().map(m => Math.max(m.totalEntrees, m.totalSorties)), 1)
  );

  filteredMetrics = computed(() => {
    let data = this.stationMetrics();
    if (this.onlyWithOps) data = data.filter(m => m.nbOps > 0);
    if (this.searchStation.trim()) {
      const q = this.searchStation.trim().toLowerCase();
      data = data.filter(m => m.station.libelle.toLowerCase().includes(q) || (m.station.ville ?? '').toLowerCase().includes(q));
    }
    return data;
  });

  summaryStrip = computed(() => {
    const metrics = this.stationMetrics();
    if (metrics.length === 0) return null;
    const withSolde = metrics.filter(m => m.soldeNet > 0);
    const best = withSolde.length > 0 ? withSolde[0] : null;
    return {
      best,
      totalEntrees: metrics.reduce((s, m) => s + m.totalEntrees, 0),
      totalSorties: metrics.reduce((s, m) => s + m.totalSorties, 0),
      totalSolde: metrics.reduce((s, m) => s + m.soldeNet, 0),
      totalEmployes: metrics.reduce((s, m) => s + m.nbEmployes, 0)
    };
  });

  ngOnInit(): void {
    forkJoin({
      operations: this.operationSvc.list().pipe(catchError(() => of<Operation[]>([]))),
      versements: this.versementSvc.list().pipe(catchError(() => of<Versement[]>([]))),
      employees: this.employeeSvc.list().pipe(catchError(() => of<Employee[]>([]))),
      stations: this.stationSvc.list().pipe(catchError(() => of<Station[]>([]))),
      caisses: this.caisseSvc.list().pipe(catchError(() => of<Caisse[]>([]))),
      approvisions: this.approvisionSvc.list().pipe(catchError(() => of<Approvision[]>([])))
    }).subscribe({
      next: ({ operations, versements, employees, stations, caisses, approvisions }) => {
        this.operations.set(operations);
        this.versements.set(versements);
        this.employees.set(employees);
        this.stations.set(stations);
        this.caisses.set(caisses);
        this.approvisions.set(approvisions);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toastr.error('Erreur lors du chargement des données');
      }
    });
  }
}
