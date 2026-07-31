import { Component, inject, signal, computed, OnInit, ViewChild, AfterViewInit } from '@angular/core';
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
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { ToastrService } from 'ngx-toastr';
import { GnfPipe } from '../../../../../_shared/pipes/gnf.pipe';
import { AffectationCiterneDepenseService } from '../../../../../_shared/services/affectation-citerne-depense.service';
import { AffectationCiterneService } from '../../../../../_shared/services/affectation-citerne.service';
import { StationService } from '../../../../../_shared/services/station.service';
import { AffectationCiterneDepense, AffectationCiterne, Station } from '../../../../../_shared/api/models';

interface DepenseEnriched extends AffectationCiterneDepense {
  stationLibelle: string;
  citerneLibelle: string;
  stationId: number | null;
}

interface AffectationSummary {
  affectationId: number;
  label: string;
  nbDepenses: number;
  totalMontant: number;
}

@Component({
  selector: 'app-depenses-transport-page',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatTableModule, MatPaginatorModule, MatSortModule,
    MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatTooltipModule, MatTabsModule, MatMenuModule, MatDividerModule, GnfPipe
  ],
  template: `
    <div class="page-wrapper">
      <div class="page-header">
        <div style="display:flex;align-items:center;gap:1rem;">
          <div class="page-icon"><mat-icon>local_shipping</mat-icon></div>
          <div>
            <div class="page-title">Dépenses Transport</div>
            <div style="color:#64748b;font-size:.875rem;">Frais et dépenses liés aux affectations citernes</div>
          </div>
        </div>
        @if (loading()) {
          <mat-icon style="animation:spin 1s linear infinite;color:#1976d2;">refresh</mat-icon>
        }
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon" style="background:#e3f2fd;"><mat-icon style="color:#1976d2;">receipt_long</mat-icon></div>
          <div class="stat-body">
            <div class="stat-value">{{ depenses().length }}</div>
            <div class="stat-label">Nb dépenses total</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:#fce4ec;"><mat-icon style="color:#c62828;">payments</mat-icon></div>
          <div class="stat-body">
            <div class="stat-value">{{ montantTotal() | gnf }}</div>
            <div class="stat-label">Montant total dépenses</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:#e8f5e9;"><mat-icon style="color:#2e7d32;">local_shipping</mat-icon></div>
          <div class="stat-body">
            <div class="stat-value">{{ nbAffectations() }}</div>
            <div class="stat-label">Affectations concernées</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:#fff3e0;"><mat-icon style="color:#e65100;">trending_flat</mat-icon></div>
          <div class="stat-body">
            <div class="stat-value">{{ depenseMoyenne() | gnf }}</div>
            <div class="stat-label">Dépense moyenne</div>
          </div>
        </div>
      </div>

      <div class="section-card" style="margin-top:1.5rem;">
        <div class="filter-bar">
          <mat-form-field appearance="outline" style="flex:1;min-width:200px;">
            <mat-label>Rechercher</mat-label>
            <input matInput [(ngModel)]="searchText" (ngModelChange)="applyFilters()" placeholder="Libellé, citerne, station…">
            <mat-icon matSuffix>search</mat-icon>
          </mat-form-field>
          <mat-form-field appearance="outline" style="min-width:180px;">
            <mat-label>Station</mat-label>
            <mat-select [(ngModel)]="filterStation" (ngModelChange)="applyFilters()">
              <mat-option [value]="0">Toutes les stations</mat-option>
              @for (s of stations(); track s.id) {
                <mat-option [value]="s.id">{{ s.libelle }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" style="min-width:150px;">
            <mat-label>Du</mat-label>
            <input matInput type="date" [(ngModel)]="dateFrom" (ngModelChange)="applyFilters()">
          </mat-form-field>
          <mat-form-field appearance="outline" style="min-width:150px;">
            <mat-label>Au</mat-label>
            <input matInput type="date" [(ngModel)]="dateTo" (ngModelChange)="applyFilters()">
          </mat-form-field>
        </div>

        <table mat-table [dataSource]="dataSource" matSort style="width:100%;">
          <ng-container matColumnDef="date_depense">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Date</th>
            <td mat-cell *matCellDef="let d">{{ d.date_depense | date:'dd/MM/yyyy':'fr' }}</td>
          </ng-container>
          <ng-container matColumnDef="libelle">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Libellé</th>
            <td mat-cell *matCellDef="let d">{{ d.libelle }}</td>
          </ng-container>
          <ng-container matColumnDef="affectation">
            <th mat-header-cell *matHeaderCellDef>Affectation (Citerne / Station)</th>
            <td mat-cell *matCellDef="let d">
              <div style="display:flex;flex-direction:column;gap:2px;">
                <span style="font-weight:600;font-size:.875rem;">{{ d.citerneLibelle || '—' }}</span>
                <span style="font-size:.78rem;color:#64748b;">{{ d.stationLibelle || '—' }}</span>
              </div>
            </td>
          </ng-container>
          <ng-container matColumnDef="montant">
            <th mat-header-cell *matHeaderCellDef style="text-align:right;" mat-sort-header>Montant</th>
            <td mat-cell *matCellDef="let d" style="text-align:right;font-weight:600;">{{ d.montant | gnf }}</td>
          </ng-container>
          <ng-container matColumnDef="facture">
            <th mat-header-cell *matHeaderCellDef style="text-align:center;">Facture</th>
            <td mat-cell *matCellDef="let d" style="text-align:center;">
              @if (d.facture) {
                <span class="chip chip-yes"><mat-icon style="font-size:14px;height:14px;width:14px;vertical-align:middle;">check_circle</mat-icon> Oui</span>
              } @else {
                <span class="chip chip-no">Non</span>
              }
            </td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="displayedCols"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedCols;" class="table-row"></tr>
          <tr class="mat-row" *matNoDataRow>
            <td class="mat-cell" [attr.colspan]="displayedCols.length" style="text-align:center;padding:2rem;color:#64748b;">
              Aucune dépense trouvée
            </td>
          </tr>
        </table>
        <mat-paginator [pageSize]="15" [pageSizeOptions]="[10,15,30,50]" showFirstLastButtons></mat-paginator>
      </div>

      @if (affectationSummaries().length > 0) {
        <div class="section-card" style="margin-top:1.5rem;">
          <div style="font-size:1rem;font-weight:700;color:#0f172a;margin-bottom:1rem;display:flex;align-items:center;gap:.5rem;">
            <mat-icon style="color:#1976d2;">summarize</mat-icon>
            Résumé par affectation
          </div>
          <div class="affectation-grid">
            @for (a of affectationSummaries(); track a.affectationId) {
              <div class="affectation-card">
                <div style="font-weight:700;font-size:.9rem;color:#0f172a;margin-bottom:.5rem;">{{ a.label }}</div>
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span style="font-size:.8rem;color:#64748b;">{{ a.nbDepenses }} dépense(s)</span>
                  <span style="font-weight:700;color:#c62828;">{{ a.totalMontant | gnf }}</span>
                </div>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    @keyframes spin { to { transform: rotate(360deg); } }
    .page-wrapper { padding:1.5rem; max-width:1400px; margin:0 auto; }
    .page-header { display:flex; justify-content:space-between; align-items:center; gap:1rem; margin-bottom:1.5rem; }
    .page-icon { width:52px; height:52px; border-radius:14px; background:#1976d2; display:flex; align-items:center; justify-content:center; }
    .page-icon mat-icon { color:#fff; }
    .page-title { font-size:1.4rem; font-weight:700; color:#0f172a; }
    .stats-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:1rem; }
    .stat-card { background:#fff; border-radius:14px; padding:1.25rem; box-shadow:0 1px 4px rgba(0,0,0,.07); display:flex; align-items:center; gap:1rem; }
    .stat-icon { width:48px; height:48px; border-radius:12px; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .stat-value { font-size:1.25rem; font-weight:700; color:#0f172a; }
    .stat-label { font-size:.8rem; color:#64748b; margin-top:2px; }
    .section-card { background:#fff; border-radius:18px; box-shadow:0 1px 4px rgba(0,0,0,.07); padding:1.25rem; }
    .filter-bar { display:flex; flex-wrap:wrap; gap:1rem; margin-bottom:1rem; align-items:center; }
    .chip { display:inline-flex; align-items:center; gap:3px; padding:3px 10px; border-radius:999px; font-size:.78rem; font-weight:600; }
    .chip-yes { background:#e8f5e9; color:#2e7d32; }
    .chip-no { background:#f5f5f5; color:#757575; }
    .affectation-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(260px,1fr)); gap:1rem; }
    .affectation-card { border:1px solid #e2e8f0; border-radius:12px; padding:1rem; background:#f8fafc; }
    th.mat-mdc-header-cell { background:#1976d2 !important; color:#fff !important; font-weight:600; }
    tr.table-row:hover td { background:#e3f2fd !important; }
  `]
})
export class DepensesTransportPageComponent implements OnInit, AfterViewInit {
  private depenseSvc = inject(AffectationCiterneDepenseService);
  private affectationSvc = inject(AffectationCiterneService);
  private stationSvc = inject(StationService);
  private toastr = inject(ToastrService);

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  loading = signal(true);
  depenses = signal<AffectationCiterneDepense[]>([]);
  affectations = signal<AffectationCiterne[]>([]);
  stations = signal<Station[]>([]);

  searchText = '';
  filterStation = 0;
  dateFrom = '';
  dateTo = '';

  displayedCols = ['date_depense', 'libelle', 'affectation', 'montant', 'facture'];
  dataSource = new MatTableDataSource<DepenseEnriched>([]);

  montantTotal = computed(() => this.depenses().reduce((s, d) => s + d.montant, 0));
  nbAffectations = computed(() => new Set(this.depenses().map(d => d.affectation_citerne_id)).size);
  depenseMoyenne = computed(() => this.depenses().length > 0 ? Math.round(this.montantTotal() / this.depenses().length) : 0);

  enrichedDepenses = computed<DepenseEnriched[]>(() => {
    return this.depenses().map(d => {
      const aff = this.affectations().find(a => a.id === d.affectation_citerne_id);
      const stationId = aff?.station_id ?? null;
      const station = stationId != null ? this.stations().find(s => s.id === stationId) : null;
      return {
        ...d,
        stationLibelle: station?.libelle ?? (aff?.ville_destination ?? '—'),
        citerneLibelle: aff?.citerne?.immatriculation ?? '—',
        stationId
      };
    });
  });

  affectationSummaries = computed<AffectationSummary[]>(() => {
    const map = new Map<number, AffectationSummary>();
    for (const d of this.enrichedDepenses()) {
      if (!map.has(d.affectation_citerne_id)) {
        map.set(d.affectation_citerne_id, {
          affectationId: d.affectation_citerne_id,
          label: `${d.citerneLibelle} → ${d.stationLibelle}`,
          nbDepenses: 0,
          totalMontant: 0
        });
      }
      const entry = map.get(d.affectation_citerne_id)!;
      entry.nbDepenses++;
      entry.totalMontant += d.montant;
    }
    return Array.from(map.values()).sort((a, b) => b.totalMontant - a.totalMontant);
  });

  ngOnInit(): void {
    forkJoin({
      depenses: this.depenseSvc.list().pipe(catchError(() => of<AffectationCiterneDepense[]>([]))),
      affectations: this.affectationSvc.list().pipe(catchError(() => of<AffectationCiterne[]>([]))),
      stations: this.stationSvc.list().pipe(catchError(() => of<Station[]>([])))
    }).subscribe({
      next: ({ depenses, affectations, stations }) => {
        this.depenses.set(depenses);
        this.affectations.set(affectations);
        this.stations.set(stations);
        this.loading.set(false);
        this.applyFilters();
      },
      error: () => {
        this.loading.set(false);
        this.toastr.error('Erreur lors du chargement des données');
      }
    });
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.dataSource.sortingDataAccessor = (item, col) => {
      if (col === 'date_depense') return item.date_depense;
      if (col === 'montant') return item.montant;
      if (col === 'libelle') return item.libelle.toLowerCase();
      return '';
    };
  }

  applyFilters(): void {
    let data = [...this.enrichedDepenses()];
    if (this.filterStation > 0) {
      data = data.filter(d => d.stationId === this.filterStation);
    }
    if (this.searchText.trim()) {
      const q = this.searchText.trim().toLowerCase();
      data = data.filter(d =>
        d.libelle.toLowerCase().includes(q) ||
        d.citerneLibelle.toLowerCase().includes(q) ||
        d.stationLibelle.toLowerCase().includes(q)
      );
    }
    if (this.dateFrom) {
      const from = new Date(this.dateFrom);
      data = data.filter(d => new Date(d.date_depense) >= from);
    }
    if (this.dateTo) {
      const to = new Date(this.dateTo);
      data = data.filter(d => new Date(d.date_depense) <= to);
    }
    data.sort((a, b) => b.date_depense.localeCompare(a.date_depense));
    this.dataSource.data = data;
  }
}
