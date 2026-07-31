import { Component, inject, signal, computed, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatTabsModule } from '@angular/material/tabs';
import { GnfPipe } from '../../../../../_shared/pipes/gnf.pipe';
import { OperationService } from '../../../../../_shared/services/operation.service';
import { VersementService } from '../../../../../_shared/services/versement.service';
import { CreanceService } from '../../../../../_shared/services/creance.service';
import { PaiementCreanceService } from '../../../../../_shared/services/paiement-creance.service';
import { EmployeeService } from '../../../../../_shared/services/employee.service';
import { StationService } from '../../../../../_shared/services/station.service';
import { Operation, Versement, Creance, PaiementCreance, Employee, Station } from '../../../../../_shared/api/models';

const C = '#1976d2';

interface StationStat {
  stationId: number | null;
  stationLibelle: string;
  totalEntrees: number;
  totalSorties: number;
  soldeNet: number;
  nbOps: number;
}

@Component({
  selector: 'app-dashboard-compta-page',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatTableModule, MatPaginatorModule, MatSortModule,
    MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatTooltipModule, MatTabsModule,
    GnfPipe,
  ],
  template: `
    <div class="page-wrapper">

      <div class="page-header">
        <div class="header-left">
          <div class="page-icon"><mat-icon>account_balance</mat-icon></div>
          <div>
            <h1 class="page-title">Tableau de bord Comptabilité</h1>
            <span class="page-subtitle">
              @if (loading()) { Chargement des données... }
              @else { Vue consolidée — {{ today }} }
            </span>
          </div>
        </div>
        <div class="header-actions">
          <button mat-stroked-button (click)="load()" [disabled]="loading()" class="btn-refresh">
            <mat-icon [class.spin]="loading()">refresh</mat-icon>
            Actualiser
          </button>
        </div>
      </div>

      <div class="kpi-grid">

        <div class="kpi-card kpi-entrees">
          <div class="kpi-left">
            <div class="kpi-icon"><mat-icon>trending_up</mat-icon></div>
          </div>
          <div class="kpi-right">
            @if (loading()) { <div class="sk sk-kpi"></div> }
            @else { <div class="kpi-value">{{ totalEntrees() | gnf }}</div> }
            <div class="kpi-label">Total Entrées</div>
          </div>
        </div>

        <div class="kpi-card kpi-sorties">
          <div class="kpi-left">
            <div class="kpi-icon"><mat-icon>trending_down</mat-icon></div>
          </div>
          <div class="kpi-right">
            @if (loading()) { <div class="sk sk-kpi"></div> }
            @else { <div class="kpi-value">{{ totalSorties() | gnf }}</div> }
            <div class="kpi-label">Total Sorties</div>
          </div>
        </div>

        <div class="kpi-card kpi-solde" [class.kpi-solde-neg]="soldeNet() < 0">
          <div class="kpi-left">
            <div class="kpi-icon"><mat-icon>account_balance</mat-icon></div>
          </div>
          <div class="kpi-right">
            @if (loading()) { <div class="sk sk-kpi"></div> }
            @else { <div class="kpi-value">{{ soldeNet() | gnf }}</div> }
            <div class="kpi-label">Solde Net</div>
          </div>
        </div>

        <div class="kpi-card kpi-versements">
          <div class="kpi-left">
            <div class="kpi-icon"><mat-icon>hourglass_empty</mat-icon></div>
          </div>
          <div class="kpi-right">
            @if (loading()) { <div class="sk sk-kpi"></div> }
            @else { <div class="kpi-value">{{ versementsEnCours() | gnf }}</div> }
            <div class="kpi-label">Versements en cours</div>
            @if (!loading()) {
              <div class="kpi-sub">{{ nbVersementsEnCours() }} versement{{ nbVersementsEnCours() !== 1 ? 's' : '' }}</div>
            }
          </div>
        </div>

        <div class="kpi-card kpi-creances">
          <div class="kpi-left">
            <div class="kpi-icon"><mat-icon>receipt_long</mat-icon></div>
          </div>
          <div class="kpi-right">
            @if (loading()) { <div class="sk sk-kpi"></div> }
            @else { <div class="kpi-value">{{ creancesRestantes() | gnf }}</div> }
            <div class="kpi-label">Créances restantes</div>
          </div>
        </div>

        <div class="kpi-card kpi-masse">
          <div class="kpi-left">
            <div class="kpi-icon"><mat-icon>group</mat-icon></div>
          </div>
          <div class="kpi-right">
            @if (loading()) { <div class="sk sk-kpi"></div> }
            @else { <div class="kpi-value">{{ masseSalariale() | gnf }}</div> }
            <div class="kpi-label">Masse salariale</div>
            @if (!loading()) {
              <div class="kpi-sub">{{ nbEmployes() }} employé{{ nbEmployes() !== 1 ? 's' : '' }}</div>
            }
          </div>
        </div>

      </div>

      <div class="section-card stations-section">
        <div class="section-title">
          <mat-icon style="color:${C}">store</mat-icon>
          <span>Analyse par station</span>
          @if (!loading()) {
            <span class="section-badge">{{ stationStats().length }}</span>
          }
        </div>

        @if (loading()) {
          <div class="stations-sk">
            @for (_ of sk; track $index) {
              <div class="sk-station-row">
                <div class="sk" style="width:140px;height:14px"></div>
                <div class="sk" style="width:60px;height:12px"></div>
                <div class="sk" style="flex:1;height:20px;border-radius:6px"></div>
                <div class="sk" style="width:100px;height:12px"></div>
              </div>
            }
          </div>
        } @else if (stationStats().length === 0) {
          <div class="empty-mini">
            <mat-icon>store</mat-icon>
            <p>Aucune donnée par station</p>
          </div>
        } @else {
          <div class="stations-list">
            @for (s of stationStats(); track s.stationId) {
              <div class="station-bar-card">
                <div class="station-header">
                  <div class="station-name">{{ s.stationLibelle }}</div>
                  <div class="station-ops">{{ s.nbOps }} op.</div>
                </div>
                <div class="station-amounts">
                  <span class="s-entree"><mat-icon class="s-icon">arrow_upward</mat-icon>{{ s.totalEntrees | gnf }}</span>
                  <span class="s-sortie"><mat-icon class="s-icon">arrow_downward</mat-icon>{{ s.totalSorties | gnf }}</span>
                  <span [class]="s.soldeNet >= 0 ? 's-solde-pos' : 's-solde-neg'">
                    <mat-icon class="s-icon">{{ s.soldeNet >= 0 ? 'check_circle' : 'warning' }}</mat-icon>
                    {{ s.soldeNet | gnf }}
                  </span>
                </div>
                <div class="station-bar-wrap">
                  <div class="station-bar"
                    [class.bar-pos]="s.soldeNet >= 0"
                    [class.bar-neg]="s.soldeNet < 0"
                    [style.width.%]="getBarPct(s)"></div>
                </div>
              </div>
            }
          </div>
        }
      </div>

      <div class="section-card table-section">
        <div class="section-title">
          <mat-icon style="color:${C}">history</mat-icon>
          <span>Dernières opérations</span>
          @if (!loading()) {
            <span class="section-badge">{{ recentOps().length }}</span>
          }
        </div>

        @if (loading()) {
          @for (_ of sk; track $index) {
            <div class="sk-row">
              <div class="sk" style="width:130px;height:13px"></div>
              <div class="sk" style="width:120px;height:13px"></div>
              <div class="sk" style="width:100px;height:13px"></div>
              <div class="sk" style="width:70px;height:22px;border-radius:100px"></div>
              <div class="sk" style="width:100px;height:13px"></div>
            </div>
          }
        } @else {
          <div class="table-scroll">
            <table mat-table [dataSource]="opDs" class="hg-table">

              <ng-container matColumnDef="date_operation">
                <th mat-header-cell *matHeaderCellDef>Date</th>
                <td mat-cell *matCellDef="let o" class="cell-muted">{{ o.date_operation }}</td>
              </ng-container>

              <ng-container matColumnDef="type">
                <th mat-header-cell *matHeaderCellDef>Type opération</th>
                <td mat-cell *matCellDef="let o" class="cell-main">{{ o.type_operation?.libelle ?? '#' + o.type_operation_id }}</td>
              </ng-container>

              <ng-container matColumnDef="station_caisse">
                <th mat-header-cell *matHeaderCellDef>Station / Caisse</th>
                <td mat-cell *matCellDef="let o">
                  <div class="cell-main">{{ o.caisse?.station?.libelle ?? (o.station_id ? 'Station #' + o.station_id : '—') }}</div>
                  <div class="cell-sub">{{ o.caisse?.libelle ?? '—' }}</div>
                </td>
              </ng-container>

              <ng-container matColumnDef="nature">
                <th mat-header-cell *matHeaderCellDef>Nature</th>
                <td mat-cell *matCellDef="let o">
                  @if (o.type_operation?.nature) {
                    <span class="chip chip-entree"><mat-icon class="chip-icon">arrow_upward</mat-icon>Entrée</span>
                  } @else {
                    <span class="chip chip-sortie"><mat-icon class="chip-icon">arrow_downward</mat-icon>Sortie</span>
                  }
                </td>
              </ng-container>

              <ng-container matColumnDef="montant">
                <th mat-header-cell *matHeaderCellDef class="align-right">Montant</th>
                <td mat-cell *matCellDef="let o" class="align-right">
                  <span [class]="o.type_operation?.nature ? 'amount-entree' : 'amount-sortie'">
                    {{ o.type_operation?.nature ? '+' : '−' }}{{ o.montant | gnf }}
                  </span>
                </td>
              </ng-container>

              <tr class="mat-row" *matNoDataRow>
                <td [colSpan]="opCols.length" class="empty-state">
                  <mat-icon class="empty-icon">receipt_long</mat-icon>
                  <p>Aucune opération enregistrée.</p>
                </td>
              </tr>
              <tr mat-header-row *matHeaderRowDef="opCols; sticky: true"></tr>
              <tr mat-row *matRowDef="let row; columns: opCols;" class="data-row"></tr>
            </table>
          </div>
        }
      </div>

    </div>
  `,
  styles: [`
    .page-wrapper { padding:1.5rem;max-width:1500px;margin:0 auto; }

    .page-header { display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;margin-bottom:1.5rem; }
    .header-left { display:flex;align-items:center;gap:1rem; }
    .page-icon { width:52px;height:52px;border-radius:14px;background:${C};display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .page-icon mat-icon { font-size:26px;width:26px;height:26px;color:#fff; }
    .page-title { margin:0;font-size:1.4rem;font-weight:700;color:#0f172a;line-height:1.2; }
    .page-subtitle { font-size:0.82rem;color:#64748b; }
    .header-actions { display:flex;gap:8px;align-items:center; }
    .btn-refresh mat-icon { font-size:18px;width:18px;height:18px; }

    .kpi-grid { display:grid;grid-template-columns:repeat(3,1fr);gap:1rem;margin-bottom:1.5rem; }
    @media(max-width:1100px) { .kpi-grid { grid-template-columns:repeat(2,1fr); } }
    @media(max-width:600px)  { .kpi-grid { grid-template-columns:1fr; } }

    .kpi-card { border-radius:18px;padding:1.4rem;display:flex;gap:1rem;align-items:flex-start;box-shadow:0 2px 8px rgba(0,0,0,.07);position:relative;overflow:hidden;transition:box-shadow .15s; }
    .kpi-card:hover { box-shadow:0 6px 20px rgba(0,0,0,.12); }
    .kpi-card::after { content:'';position:absolute;top:-20px;right:-20px;width:80px;height:80px;border-radius:50%;opacity:.08; }

    .kpi-entrees { background:linear-gradient(135deg,#f0fdf4,#dcfce7);border:1px solid #bbf7d0; }
    .kpi-entrees .kpi-icon { background:#16a34a; }
    .kpi-entrees .kpi-value { color:#15803d; }
    .kpi-entrees::after { background:#16a34a; }

    .kpi-sorties { background:linear-gradient(135deg,#fff5f5,#fee2e2);border:1px solid #fecaca; }
    .kpi-sorties .kpi-icon { background:#dc2626; }
    .kpi-sorties .kpi-value { color:#dc2626; }
    .kpi-sorties::after { background:#dc2626; }

    .kpi-solde { background:linear-gradient(135deg,#eff6ff,#dbeafe);border:1px solid #bfdbfe; }
    .kpi-solde .kpi-icon { background:#1d4ed8; }
    .kpi-solde .kpi-value { color:#1d4ed8; }
    .kpi-solde::after { background:#1d4ed8; }
    .kpi-solde-neg { background:linear-gradient(135deg,#fff7ed,#ffedd5) !important;border-color:#fed7aa !important; }
    .kpi-solde-neg .kpi-icon { background:#ea580c !important; }
    .kpi-solde-neg .kpi-value { color:#ea580c !important; }

    .kpi-versements { background:linear-gradient(135deg,#fffbeb,#fef3c7);border:1px solid #fde68a; }
    .kpi-versements .kpi-icon { background:#d97706; }
    .kpi-versements .kpi-value { color:#b45309; }
    .kpi-versements::after { background:#d97706; }

    .kpi-creances { background:linear-gradient(135deg,#faf5ff,#ede9fe);border:1px solid #ddd6fe; }
    .kpi-creances .kpi-icon { background:#7c3aed; }
    .kpi-creances .kpi-value { color:#6d28d9; }
    .kpi-creances::after { background:#7c3aed; }

    .kpi-masse { background:linear-gradient(135deg,#f0fdfa,#ccfbf1);border:1px solid #99f6e4; }
    .kpi-masse .kpi-icon { background:#0d9488; }
    .kpi-masse .kpi-value { color:#0f766e; }
    .kpi-masse::after { background:#0d9488; }

    .kpi-left { flex-shrink:0; }
    .kpi-icon { width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center; }
    .kpi-icon mat-icon { font-size:24px;width:24px;height:24px;color:#fff; }
    .kpi-right { display:flex;flex-direction:column;gap:2px;flex:1;min-width:0; }
    .kpi-value { font-size:1.45rem;font-weight:800;line-height:1.1;word-break:break-all; }
    .kpi-label { font-size:0.78rem;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:.04em; }
    .kpi-sub { font-size:0.73rem;color:#94a3b8;margin-top:2px; }

    .section-card { background:#fff;border-radius:18px;box-shadow:0 1px 4px rgba(0,0,0,.07);padding:1.25rem;margin-bottom:1.5rem; }
    .section-title { display:flex;align-items:center;gap:8px;font-weight:700;font-size:0.95rem;color:#0f172a;margin-bottom:1rem; }
    .section-title mat-icon { font-size:20px;width:20px;height:20px; }
    .section-badge { background:#e2e8f0;color:#475569;font-size:0.72rem;padding:2px 8px;border-radius:100px;font-weight:700; }

    .stations-sk { display:flex;flex-direction:column;gap:12px; }
    .sk-station-row { display:flex;align-items:center;gap:12px;padding:8px 0; }
    .empty-mini { display:flex;flex-direction:column;align-items:center;gap:8px;padding:2rem 0;color:#cbd5e1; }
    .empty-mini mat-icon { font-size:2.5rem;width:2.5rem;height:2.5rem; }
    .empty-mini p { margin:0;font-size:0.82rem;color:#94a3b8; }

    .stations-list { display:flex;flex-direction:column;gap:10px; }
    .station-bar-card { padding:12px 14px;border-radius:12px;border:1px solid #e2e8f0;background:#f8fafc;transition:box-shadow .12s; }
    .station-bar-card:hover { box-shadow:0 2px 8px rgba(0,0,0,.08);background:#fff; }
    .station-header { display:flex;align-items:center;justify-content:space-between;margin-bottom:8px; }
    .station-name { font-weight:700;font-size:0.9rem;color:#0f172a; }
    .station-ops { font-size:0.75rem;color:#94a3b8; }
    .station-amounts { display:flex;align-items:center;gap:16px;margin-bottom:8px;flex-wrap:wrap; }
    .s-entree { display:inline-flex;align-items:center;gap:3px;font-size:0.8rem;font-weight:600;color:#15803d; }
    .s-sortie { display:inline-flex;align-items:center;gap:3px;font-size:0.8rem;font-weight:600;color:#dc2626; }
    .s-solde-pos { display:inline-flex;align-items:center;gap:3px;font-size:0.8rem;font-weight:700;color:#1d4ed8; }
    .s-solde-neg { display:inline-flex;align-items:center;gap:3px;font-size:0.8rem;font-weight:700;color:#ea580c; }
    .s-icon { font-size:14px;width:14px;height:14px; }
    .station-bar-wrap { background:#e2e8f0;border-radius:6px;height:8px;overflow:hidden; }
    .station-bar { height:100%;border-radius:6px;transition:width .4s ease;min-width:4px; }
    .bar-pos { background:linear-gradient(90deg,${C},#42a5f5); }
    .bar-neg { background:linear-gradient(90deg,#dc2626,#f87171); }

    .table-scroll { overflow-x:auto; }
    .hg-table { width:100%;min-width:600px; }

    ::ng-deep .hg-table .mat-mdc-header-row { background:${C} !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell { color:#fff !important;font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;border-bottom:none !important;border-right:1px solid rgba(255,255,255,.15) !important;padding:0 12px !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell:last-child { border-right:none !important; }
    ::ng-deep .hg-table .mat-sort-header-arrow { color:rgba(255,255,255,.75) !important; }
    ::ng-deep .hg-table .mat-sort-header-container { color:#fff !important; }

    .data-row { height:56px;transition:background .12s; }
    .data-row:hover { background:#e3f2fd !important; }
    .data-row:nth-child(even) { background:#f8fbff; }
    ::ng-deep .hg-table .mat-mdc-cell { font-size:0.875rem;color:#1e293b;border:1px solid #d1d5db !important;padding:0 12px !important; }

    .align-right { text-align:right !important; }
    .cell-main { font-weight:600;font-size:0.85rem;color:#0f172a; }
    .cell-sub { font-size:0.75rem;color:#94a3b8;margin-top:2px; }
    .cell-muted { color:#64748b;font-size:0.82rem; }

    .chip { display:inline-flex;align-items:center;gap:3px;padding:3px 10px;border-radius:100px;font-size:0.72rem;font-weight:600;white-space:nowrap; }
    .chip-icon { font-size:12px;width:12px;height:12px; }
    .chip-entree { background:#dcfce7;color:#15803d; }
    .chip-sortie { background:#fee2e2;color:#dc2626; }

    .amount-entree { color:#15803d;font-weight:700;font-size:0.85rem; }
    .amount-sortie { color:#dc2626;font-weight:700;font-size:0.85rem; }

    .empty-state { text-align:center;padding:3rem 1rem; }
    .empty-icon { font-size:3rem;width:3rem;height:3rem;color:#cbd5e1;display:block;margin:0 auto 1rem; }
    .empty-state p { color:#94a3b8;margin:0; }

    .sk { background:linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%);background-size:200% 100%;animation:shimmer 1.4s infinite;border-radius:6px; }
    .sk-kpi { height:32px;width:150px;border-radius:8px; }
    .sk-row { display:flex;align-items:center;gap:16px;padding:14px 16px;border-bottom:1px solid #f1f5f9;background:#fff; }
    @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }

    .spin { animation:spin 1s linear infinite; }
    @keyframes spin { from{transform:rotate(0deg)}to{transform:rotate(360deg)} }

    @media(max-width:768px) {
      .page-wrapper { padding:1rem; }
      .page-title { font-size:1.1rem; }
      .kpi-value { font-size:1.15rem; }
    }
  `],
})
export class DashboardComptaPageComponent implements OnInit {
  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  private opSvc       = inject(OperationService);
  private verSvc      = inject(VersementService);
  private creanceSvc  = inject(CreanceService);
  private paiementSvc = inject(PaiementCreanceService);
  private employeeSvc = inject(EmployeeService);
  private stationSvc  = inject(StationService);

  loading    = signal(true);
  operations = signal<Operation[]>([]);
  versements = signal<Versement[]>([]);
  creances   = signal<Creance[]>([]);
  paiements  = signal<PaiementCreance[]>([]);
  employees  = signal<Employee[]>([]);
  stations   = signal<Station[]>([]);

  sk = Array(5).fill(0);
  today = new Date().toLocaleDateString('fr-GN', { day: '2-digit', month: 'long', year: 'numeric' });

  opCols = ['date_operation', 'type', 'station_caisse', 'nature', 'montant'];
  opDs = new MatTableDataSource<Operation>([]);

  totalEntrees = computed(() =>
    this.operations()
      .filter(o => o.type_operation?.nature === true)
      .reduce((s, o) => s + o.montant, 0)
  );

  totalSorties = computed(() =>
    this.operations()
      .filter(o => o.type_operation?.nature === false)
      .reduce((s, o) => s + o.montant, 0)
  );

  versementsConfirmes = computed(() =>
    this.versements()
      .filter(v => v.status === 'confirmer')
      .reduce((s, v) => s + v.montant, 0)
  );

  soldeNet = computed(() =>
    this.totalEntrees() - this.totalSorties() - this.versementsConfirmes()
  );

  versementsEnCours = computed(() =>
    this.versements()
      .filter(v => v.status === 'en_cours')
      .reduce((s, v) => s + v.montant, 0)
  );

  nbVersementsEnCours = computed(() =>
    this.versements().filter(v => v.status === 'en_cours').length
  );

  totalCreances = computed(() =>
    this.creances().reduce((s, c) => s + c.montant, 0)
  );

  totalPaie = computed(() =>
    this.paiements().reduce((s, p) => s + p.montant, 0)
  );

  creancesRestantes = computed(() =>
    this.totalCreances() - this.totalPaie()
  );

  masseSalariale = computed(() =>
    this.employees().reduce((s, e) => s + (e.salaire_base ?? 0), 0)
  );

  nbEmployes = computed(() => this.employees().length);

  recentOps = computed(() =>
    [...this.operations()]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 10)
  );

  stationStats = computed((): StationStat[] => {
    const ops      = this.operations();
    const stations = this.stations();
    const stationMap = new Map<number, string>(stations.map(s => [s.id, s.libelle]));

    const byStation: Map<number | null, StationStat> = new Map();

    for (const op of ops) {
      const sid = op.station_id ?? op.caisse?.station_id ?? null;
      const libelle = sid != null
        ? (stationMap.get(sid) ?? op.caisse?.station?.libelle ?? `Station #${sid}`)
        : 'Non attribuée';

      if (!byStation.has(sid)) {
        byStation.set(sid, { stationId: sid, stationLibelle: libelle, totalEntrees: 0, totalSorties: 0, soldeNet: 0, nbOps: 0 });
      }
      const stat = byStation.get(sid)!;
      if (op.type_operation?.nature === true) {
        stat.totalEntrees += op.montant;
      } else if (op.type_operation?.nature === false) {
        stat.totalSorties += op.montant;
      }
      stat.soldeNet = stat.totalEntrees - stat.totalSorties;
      stat.nbOps++;
    }

    return [...byStation.values()].sort((a, b) => b.soldeNet - a.soldeNet);
  });

  getBarPct(s: StationStat): number {
    const allStats = this.stationStats();
    const maxAbs = Math.max(...allStats.map(x => Math.max(Math.abs(x.totalEntrees), Math.abs(x.totalSorties))), 1);
    const ref = Math.max(s.totalEntrees, s.totalSorties);
    return Math.round((ref / maxAbs) * 100);
  }

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    forkJoin({
      operations: this.opSvc.list().pipe(catchError(() => of([] as Operation[]))),
      versements: this.verSvc.list().pipe(catchError(() => of([] as Versement[]))),
      creances:   this.creanceSvc.list().pipe(catchError(() => of([] as Creance[]))),
      paiements:  this.paiementSvc.list().pipe(catchError(() => of([] as PaiementCreance[]))),
      employees:  this.employeeSvc.list().pipe(catchError(() => of([] as Employee[]))),
      stations:   this.stationSvc.list().pipe(catchError(() => of([] as Station[]))),
    }).subscribe({
      next: ({ operations, versements, creances, paiements, employees, stations }) => {
        this.operations.set(operations);
        this.versements.set(versements);
        this.creances.set(creances);
        this.paiements.set(paiements);
        this.employees.set(employees);
        this.stations.set(stations);
        this.opDs.data = this.recentOps();
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
