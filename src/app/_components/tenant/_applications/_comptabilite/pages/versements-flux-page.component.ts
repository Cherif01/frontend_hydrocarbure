import { Component, inject, signal, computed, OnInit, DoCheck, ViewChild, AfterViewInit } from '@angular/core';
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
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ToastrService } from 'ngx-toastr';
import { GnfPipe } from '../../../../../_shared/pipes/gnf.pipe';
import { VersementService } from '../../../../../_shared/services/versement.service';
import { CaisseService } from '../../../../../_shared/services/caisse.service';
import { CompteService } from '../../../../../_shared/services/compte.service';
import { StationService } from '../../../../../_shared/services/station.service';
import { Versement, Caisse, Compte, Station } from '../../../../../_shared/api/models';

const C = '#1976d2';

@Component({
  selector: 'app-versements-flux-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatTooltipModule,
    MatMenuModule,
    MatDividerModule,
    MatProgressSpinnerModule,
    GnfPipe,
  ],
  template: `
    <div class="page-container">

      <div class="page-header">
        <div class="page-icon-wrap">
          <mat-icon>swap_horiz</mat-icon>
        </div>
        <div>
          <h1 class="page-title">Versements & Flux</h1>
          <p class="page-subtitle">Suivi des versements entre caisses et comptes</p>
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon" style="background:#1976d2">
            <mat-icon>receipt_long</mat-icon>
          </div>
          <div class="stat-body">
            <span class="stat-label">Total versements</span>
            <span class="stat-value">{{ stats().total }}</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:#f59e0b">
            <mat-icon>pending</mat-icon>
          </div>
          <div class="stat-body">
            <span class="stat-label">En cours</span>
            <span class="stat-value">{{ stats().enCoursCount }}</span>
            <span class="stat-sub">{{ stats().enCoursMontant | gnf }}</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:#3b82f6">
            <mat-icon>move_to_inbox</mat-icon>
          </div>
          <div class="stat-body">
            <span class="stat-label">Reçus</span>
            <span class="stat-value">{{ stats().recuCount }}</span>
            <span class="stat-sub">{{ stats().recuMontant | gnf }}</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:#10b981">
            <mat-icon>check_circle</mat-icon>
          </div>
          <div class="stat-body">
            <span class="stat-label">Confirmés</span>
            <span class="stat-value">{{ stats().confirmerCount }}</span>
            <span class="stat-sub">{{ stats().confirmerMontant | gnf }}</span>
          </div>
        </div>
        <div class="stat-card stat-card--large">
          <div class="stat-icon" style="background:#7c3aed">
            <mat-icon>account_balance_wallet</mat-icon>
          </div>
          <div class="stat-body">
            <span class="stat-label">Montant total confirmé</span>
            <span class="stat-value stat-value--big">{{ stats().confirmerMontant | gnf }}</span>
          </div>
        </div>
      </div>

      <div class="filters-bar">
        <div class="pill-group">
          @for (pill of statusPills; track pill.value) {
            <button
              class="pill"
              [class.pill--active]="statusFilter() === pill.value"
              (click)="statusFilter.set(pill.value)">
              {{ pill.label }}
            </button>
          }
        </div>

        <mat-form-field appearance="outline" class="filter-select">
          <mat-label>Station</mat-label>
          <mat-select [value]="stationFilter()" (selectionChange)="stationFilter.set($event.value)">
            <mat-option [value]="0">Toutes stations</mat-option>
            @for (s of stations(); track s.id) {
              <mat-option [value]="s.id">{{ s.libelle }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="filter-search">
          <mat-label>Rechercher</mat-label>
          <mat-icon matPrefix>search</mat-icon>
          <input matInput [value]="searchText()" (input)="searchText.set($any($event.target).value)" placeholder="Caisse, compte…" />
        </mat-form-field>
      </div>

      @if (loading()) {
        <div class="loading-center">
          <mat-spinner diameter="48"></mat-spinner>
        </div>
      } @else {
        <div class="table-card">
          <table mat-table [dataSource]="dataSource" matSort class="data-table">

            <ng-container matColumnDef="date_versement">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Date</th>
              <td mat-cell *matCellDef="let v">{{ v.date_versement | date:'dd/MM/yyyy' }}</td>
            </ng-container>

            <ng-container matColumnDef="caisse">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Caisse</th>
              <td mat-cell *matCellDef="let v">
                <span class="cell-main">{{ v.caisse?.libelle ?? '—' }}</span>
                @if (v.caisse?.station) {
                  <span class="cell-sub">{{ v.caisse!.station!.libelle }}</span>
                }
              </td>
            </ng-container>

            <ng-container matColumnDef="compte">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Compte</th>
              <td mat-cell *matCellDef="let v">
                <span class="cell-main">{{ v.compte?.libelle ?? '—' }}</span>
                @if (v.compte?.numero_compte) {
                  <span class="cell-sub">{{ v.compte!.numero_compte }}</span>
                }
              </td>
            </ng-container>

            <ng-container matColumnDef="type">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Type</th>
              <td mat-cell *matCellDef="let v">
                <span class="badge" [class.badge--blue]="v.type === 'direct'" [class.badge--purple]="v.type === 'indirect'">
                  {{ v.type }}
                </span>
              </td>
            </ng-container>

            <ng-container matColumnDef="montant">
              <th mat-header-cell *matHeaderCellDef mat-sort-header class="text-right">Montant</th>
              <td mat-cell *matCellDef="let v" class="text-right font-mono">{{ v.montant | gnf }}</td>
            </ng-container>

            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Statut</th>
              <td mat-cell *matCellDef="let v">
                <span class="status-chip" [ngClass]="statusClass(v.status)">{{ statusLabel(v.status) }}</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef class="text-center">Actions</th>
              <td mat-cell *matCellDef="let v" class="text-center">
                <button mat-icon-button [matMenuTriggerFor]="menu" (click)="$event.stopPropagation()">
                  <mat-icon>more_vert</mat-icon>
                </button>
                <mat-menu #menu="matMenu">
                  @if (v.status === 'en_cours') {
                    <button mat-menu-item (click)="switchStatus(v, 'recu')">
                      <mat-icon style="color:#1976d2">arrow_downward</mat-icon>
                      <span>Marquer reçu</span>
                    </button>
                    <button mat-menu-item (click)="switchStatus(v, 'annuler')">
                      <mat-icon style="color:#64748b">cancel</mat-icon>
                      <span>Annuler</span>
                    </button>
                  }
                  @if (v.status === 'recu') {
                    <button mat-menu-item (click)="switchStatus(v, 'confirmer')">
                      <mat-icon style="color:#10b981">check_circle</mat-icon>
                      <span>Confirmer</span>
                    </button>
                    <button mat-menu-item (click)="switchStatus(v, 'rejeter')">
                      <mat-icon style="color:#ef4444">cancel</mat-icon>
                      <span>Rejeter</span>
                    </button>
                  }
                  <mat-divider></mat-divider>
                  <button mat-menu-item (click)="deleteVersement(v)">
                    <mat-icon style="color:#ef4444">delete</mat-icon>
                    <span style="color:#ef4444">Supprimer</span>
                  </button>
                </mat-menu>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="columns" class="table-header-row"></tr>
            <tr mat-row *matRowDef="let row; columns: columns;" class="table-row"></tr>

            <tr class="mat-row" *matNoDataRow>
              <td class="mat-cell no-data-cell" [attr.colspan]="columns.length">
                <mat-icon>inbox</mat-icon>
                <span>Aucun versement trouvé</span>
              </td>
            </tr>
          </table>

          <mat-paginator [pageSize]="15" [pageSizeOptions]="[10, 15, 25, 50]" showFirstLastButtons></mat-paginator>
        </div>
      }

    </div>
  `,
  styles: [`
    .page-container { padding: 24px; max-width: 1400px; margin: 0 auto; }

    .page-header { display: flex; align-items: center; gap: 16px; margin-bottom: 28px; }
    .page-icon-wrap {
      width: 52px; height: 52px; border-radius: 14px;
      background: ${C}; display: flex; align-items: center; justify-content: center;
      mat-icon { color: #fff; font-size: 28px; width: 28px; height: 28px; }
    }
    .page-title { margin: 0; font-size: 1.6rem; font-weight: 700; color: #1e293b; }
    .page-subtitle { margin: 4px 0 0; color: #64748b; font-size: 0.9rem; }

    .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 24px; }
    .stat-card {
      background: #fff; border-radius: 18px;
      box-shadow: 0 2px 12px rgba(0,0,0,0.07);
      padding: 18px 20px; display: flex; align-items: center; gap: 16px;
    }
    .stat-card--large { grid-column: span 1; }
    .stat-icon {
      width: 48px; height: 48px; border-radius: 12px; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
      mat-icon { color: #fff; font-size: 24px; width: 24px; height: 24px; }
    }
    .stat-body { display: flex; flex-direction: column; min-width: 0; }
    .stat-label { font-size: 0.78rem; color: #64748b; font-weight: 500; text-transform: uppercase; letter-spacing: 0.5px; }
    .stat-value { font-size: 1.5rem; font-weight: 700; color: #1e293b; line-height: 1.2; }
    .stat-value--big { font-size: 1.2rem; }
    .stat-sub { font-size: 0.8rem; color: #64748b; margin-top: 2px; }

    .filters-bar { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 20px; }
    .pill-group { display: flex; gap: 6px; flex-wrap: wrap; }
    .pill {
      border: 1.5px solid #e2e8f0; border-radius: 20px; padding: 5px 14px;
      font-size: 0.82rem; font-weight: 500; background: #fff; color: #475569;
      cursor: pointer; transition: all 0.15s;
    }
    .pill--active { background: ${C}; border-color: ${C}; color: #fff; }
    .filter-select { width: 200px; }
    .filter-search { width: 240px; }

    .loading-center { display: flex; justify-content: center; padding: 80px 0; }

    .table-card { background: #fff; border-radius: 18px; box-shadow: 0 2px 12px rgba(0,0,0,0.07); overflow: hidden; }
    .data-table { width: 100%; }
    .table-header-row th {
      background: ${C} !important; color: #fff !important;
      font-weight: 600; font-size: 0.82rem; letter-spacing: 0.4px;
    }
    .table-row:hover { background: #e3f2fd !important; }

    .text-right { text-align: right !important; }
    .text-center { text-align: center !important; }
    .font-mono { font-family: 'Roboto Mono', monospace; font-size: 0.88rem; font-weight: 600; }

    .cell-main { display: block; font-weight: 500; color: #1e293b; }
    .cell-sub { display: block; font-size: 0.75rem; color: #64748b; }

    .badge {
      display: inline-block; padding: 3px 10px; border-radius: 12px;
      font-size: 0.75rem; font-weight: 600; text-transform: capitalize;
    }
    .badge--blue { background: #dbeafe; color: #1d4ed8; }
    .badge--purple { background: #ede9fe; color: #7c3aed; }

    .status-chip {
      display: inline-block; padding: 4px 12px; border-radius: 14px;
      font-size: 0.75rem; font-weight: 600; letter-spacing: 0.3px;
    }
    .chip-amber { background: #fef3c7; color: #b45309; }
    .chip-blue  { background: #dbeafe; color: #1d4ed8; }
    .chip-green { background: #d1fae5; color: #065f46; }
    .chip-red   { background: #fee2e2; color: #b91c1c; }
    .chip-grey  { background: #f1f5f9; color: #64748b; }

    .no-data-cell { text-align: center !important; padding: 48px 0 !important; color: #94a3b8; }
    .no-data-cell mat-icon { font-size: 40px; width: 40px; height: 40px; display: block; margin: 0 auto 8px; }
  `],
})
export class VersionementsFluxPageComponent implements OnInit, AfterViewInit, DoCheck {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  private readonly versementSvc = inject(VersementService);
  private readonly caisseSvc = inject(CaisseService);
  private readonly compteSvc = inject(CompteService);
  private readonly stationSvc = inject(StationService);
  private readonly toast = inject(ToastrService);

  loading = signal(true);
  versements = signal<Versement[]>([]);
  caisses = signal<Caisse[]>([]);
  comptes = signal<Compte[]>([]);
  stations = signal<Station[]>([]);

  statusFilter = signal('');
  stationFilter = signal(0);
  searchText = signal('');

  columns = ['date_versement', 'caisse', 'compte', 'type', 'montant', 'status', 'actions'];

  dataSource = new MatTableDataSource<Versement>([]);

  statusPills = [
    { label: 'Tous', value: '' },
    { label: 'En cours', value: 'en_cours' },
    { label: 'Reçu', value: 'recu' },
    { label: 'Confirmé', value: 'confirmer' },
    { label: 'Rejeté', value: 'rejeter' },
    { label: 'Annulé', value: 'annuler' },
  ];

  stats = computed(() => {
    const vs = this.versements();
    const enCours = vs.filter(v => v.status === 'en_cours');
    const recu = vs.filter(v => v.status === 'recu');
    const confirmer = vs.filter(v => v.status === 'confirmer');
    return {
      total: vs.length,
      enCoursCount: enCours.length,
      enCoursMontant: enCours.reduce((s, v) => s + v.montant, 0),
      recuCount: recu.length,
      recuMontant: recu.reduce((s, v) => s + v.montant, 0),
      confirmerCount: confirmer.length,
      confirmerMontant: confirmer.reduce((s, v) => s + v.montant, 0),
    };
  });

  private filtered = computed(() => {
    const sf = this.statusFilter();
    const stf = this.stationFilter();
    const q = this.searchText().toLowerCase().trim();
    return this.versements().filter(v => {
      if (sf && v.status !== sf) return false;
      if (stf && v.caisse?.station_id !== stf) return false;
      if (q) {
        const haystack = [
          v.caisse?.libelle ?? '',
          v.caisse?.station?.libelle ?? '',
          v.compte?.libelle ?? '',
          v.compte?.numero_compte ?? '',
          v.type ?? '',
        ].join(' ').toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  });

  ngOnInit(): void {
    this.load();
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  load(): void {
    this.loading.set(true);
    forkJoin({
      versements: this.versementSvc.list().pipe(catchError(() => of([]))),
      caisses: this.caisseSvc.list().pipe(catchError(() => of([]))),
      comptes: this.compteSvc.list().pipe(catchError(() => of([]))),
      stations: this.stationSvc.list().pipe(catchError(() => of([]))),
    }).subscribe(({ versements, caisses, comptes, stations }) => {
      this.caisses.set(caisses);
      this.comptes.set(comptes);
      this.stations.set(stations);
      const sorted = [...versements].sort((a, b) =>
        new Date(b.date_versement).getTime() - new Date(a.date_versement).getTime()
      );
      this.versements.set(sorted);
      this.updateTable();
      this.loading.set(false);
    });
  }

  private updateTable(): void {
    const data = this.filtered();
    this.dataSource.data = data;
    if (this.paginator) this.paginator.firstPage();
  }

  onFilterChange(): void {
    this.updateTable();
  }

  ngDoCheck(): void {
    const data = this.filtered();
    if (this.dataSource.data !== data) {
      this.dataSource.data = data;
    }
  }

  switchStatus(v: Versement, status: string): void {
    const labels: Record<string, string> = {
      recu: 'Versement marqué reçu',
      confirmer: 'Versement confirmé',
      rejeter: 'Versement rejeté',
      annuler: 'Versement annulé',
    };
    this.versementSvc.switchStatus(v.id, status).subscribe({
      next: () => {
        this.toast.success(labels[status] ?? 'Mise à jour');
        this.load();
      },
      error: (e) => this.toast.error(e?.error?.message ?? e?.message ?? 'Erreur'),
    });
  }

  deleteVersement(v: Versement): void {
    if (!confirm(`Supprimer ce versement de ${v.montant.toLocaleString('fr-GN')} GNF ?`)) return;
    this.versementSvc.delete(v.id).subscribe({
      next: () => {
        this.toast.success('Versement supprimé');
        this.load();
      },
      error: (e) => this.toast.error(e?.error?.message ?? e?.message ?? 'Erreur'),
    });
  }

  statusLabel(s: string): string {
    const m: Record<string, string> = {
      en_cours: 'En cours',
      recu: 'Reçu',
      confirmer: 'Confirmé',
      rejeter: 'Rejeté',
      annuler: 'Annulé',
    };
    return m[s] ?? s;
  }

  statusClass(s: string): string {
    const m: Record<string, string> = {
      en_cours: 'chip-amber',
      recu: 'chip-blue',
      confirmer: 'chip-green',
      rejeter: 'chip-red',
      annuler: 'chip-grey',
    };
    return m[s] ?? 'chip-grey';
  }
}
