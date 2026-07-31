import { Component, inject, signal, computed, OnInit, ViewChild, AfterViewInit, effect } from '@angular/core';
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
import { TypeOperationService } from '../../../../../_shared/services/type-operation.service';
import { CaisseService } from '../../../../../_shared/services/caisse.service';
import { CompteService } from '../../../../../_shared/services/compte.service';
import { CreanceService } from '../../../../../_shared/services/creance.service';
import { PaiementCreanceService } from '../../../../../_shared/services/paiement-creance.service';
import { EmployeeService } from '../../../../../_shared/services/employee.service';
import { StationService } from '../../../../../_shared/services/station.service';
import { Operation, Versement, TypeOperation, Caisse, Compte, Creance, PaiementCreance, Employee, Station } from '../../../../../_shared/api/models';

const C = '#1976d2';

@Component({
  selector: 'app-operations-stations-page',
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
          <div class="page-icon"><mat-icon>receipt_long</mat-icon></div>
          <div>
            <h1 class="page-title">Opérations par Station</h1>
            <span class="page-subtitle">
              @if (loading()) { Chargement des données... }
              @else { {{ filteredOps().length }} opération{{ filteredOps().length !== 1 ? 's' : '' }} filtrée{{ filteredOps().length !== 1 ? 's' : '' }} }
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

      <div class="filter-card">
        <div class="filter-row">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="filter-field">
            <mat-label>Station</mat-label>
            <mat-icon matPrefix>store</mat-icon>
            <mat-select [(ngModel)]="stationFilterVal" (ngModelChange)="onStationChange($event)">
              <mat-option [value]="0">Toutes les stations</mat-option>
              @for (s of stations(); track s.id) {
                <mat-option [value]="s.id">{{ s.libelle }}</mat-option>
              }
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="filter-field">
            <mat-label>Type d'opération</mat-label>
            <mat-icon matPrefix>category</mat-icon>
            <mat-select [(ngModel)]="typeFilterVal" (ngModelChange)="onTypeChange($event)">
              <mat-option [value]="0">Tous les types</mat-option>
              @for (t of typeOps(); track t.id) {
                <mat-option [value]="t.id">{{ t.libelle }}</mat-option>
              }
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="filter-field filter-search">
            <mat-label>Rechercher</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="searchVal" (ngModelChange)="onSearchChange($event)" placeholder="Recherche libre…" />
            @if (searchVal) {
              <button matSuffix mat-icon-button (click)="clearSearch()"><mat-icon>close</mat-icon></button>
            }
          </mat-form-field>
        </div>

        <div class="nature-pills">
          <button class="pill" [class.pill-active]="natureFilterVal === ''" (click)="onNatureChange('')">Toutes</button>
          <button class="pill pill-e" [class.pill-active]="natureFilterVal === 'entree'" (click)="onNatureChange('entree')">
            <mat-icon class="pill-icon">arrow_upward</mat-icon>Entrées
          </button>
          <button class="pill pill-s" [class.pill-active]="natureFilterVal === 'sortie'" (click)="onNatureChange('sortie')">
            <mat-icon class="pill-icon">arrow_downward</mat-icon>Sorties
          </button>
        </div>
      </div>

      <div class="stats-row">
        <div class="mini-stat">
          <div class="mini-stat-icon" style="background:#e0e7ff">
            <mat-icon style="color:#3730a3">tag</mat-icon>
          </div>
          <div class="mini-stat-body">
            @if (loading()) { <div class="sk" style="width:50px;height:20px;border-radius:4px"></div> }
            @else { <div class="mini-stat-value">{{ filteredOps().length }}</div> }
            <div class="mini-stat-label">Opérations</div>
          </div>
        </div>

        <div class="mini-stat">
          <div class="mini-stat-icon" style="background:#dcfce7">
            <mat-icon style="color:#15803d">trending_up</mat-icon>
          </div>
          <div class="mini-stat-body">
            @if (loading()) { <div class="sk" style="width:100px;height:20px;border-radius:4px"></div> }
            @else { <div class="mini-stat-value green">{{ filteredEntrees() | gnf }}</div> }
            <div class="mini-stat-label">Total entrées</div>
          </div>
        </div>

        <div class="mini-stat">
          <div class="mini-stat-icon" style="background:#fee2e2">
            <mat-icon style="color:#dc2626">trending_down</mat-icon>
          </div>
          <div class="mini-stat-body">
            @if (loading()) { <div class="sk" style="width:100px;height:20px;border-radius:4px"></div> }
            @else { <div class="mini-stat-value red">{{ filteredSorties() | gnf }}</div> }
            <div class="mini-stat-label">Total sorties</div>
          </div>
        </div>

        <div class="mini-stat">
          <div class="mini-stat-icon" [style.background]="filteredSolde() >= 0 ? '#dbeafe' : '#ffedd5'">
            <mat-icon [style.color]="filteredSolde() >= 0 ? '#1d4ed8' : '#ea580c'">account_balance</mat-icon>
          </div>
          <div class="mini-stat-body">
            @if (loading()) { <div class="sk" style="width:100px;height:20px;border-radius:4px"></div> }
            @else {
              <div class="mini-stat-value" [class.blue]="filteredSolde() >= 0" [class.orange]="filteredSolde() < 0">
                {{ filteredSolde() | gnf }}
              </div>
            }
            <div class="mini-stat-label">Solde filtré</div>
          </div>
        </div>
      </div>

      <div class="table-card">
        <div class="table-toolbar">
          <span class="row-count">
            @if (!loading()) {
              {{ dataSource.filteredData.length }} résultat{{ dataSource.filteredData.length !== 1 ? 's' : '' }}
            }
          </span>
          <div class="debit-credit-toggle">
            <button class="pill" [class.pill-active]="showDebitCredit" (click)="showDebitCredit = !showDebitCredit">
              <mat-icon class="pill-icon">table_chart</mat-icon>
              Vue débit/crédit
            </button>
          </div>
        </div>

        @if (loading()) {
          @for (_ of sk; track $index) {
            <div class="sk-row">
              <div class="sk" style="width:120px;height:13px"></div>
              <div class="sk" style="width:130px;height:13px"></div>
              <div class="sk" style="width:110px;height:26px"></div>
              <div class="sk" style="width:70px;height:22px;border-radius:100px"></div>
              <div class="sk" style="width:100px;height:13px"></div>
              <div class="sk" style="width:80px;height:13px"></div>
            </div>
          }
        } @else {
          <div class="table-scroll">
            <table mat-table [dataSource]="dataSource" matSort class="hg-table">

              <ng-container matColumnDef="date_operation">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Date</th>
                <td mat-cell *matCellDef="let o" class="cell-muted">{{ o.date_operation }}</td>
              </ng-container>

              <ng-container matColumnDef="type">
                <th mat-header-cell *matHeaderCellDef>Type opération</th>
                <td mat-cell *matCellDef="let o" class="cell-main">
                  {{ o.type_operation?.libelle ?? '#' + o.type_operation_id }}
                </td>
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

              <ng-container matColumnDef="commentaire">
                <th mat-header-cell *matHeaderCellDef>Commentaire</th>
                <td mat-cell *matCellDef="let o" class="cell-muted">{{ o.commentaire || '—' }}</td>
              </ng-container>

              <ng-container matColumnDef="debit">
                <th mat-header-cell *matHeaderCellDef class="align-right">Débit</th>
                <td mat-cell *matCellDef="let o" class="align-right">
                  @if (!o.type_operation?.nature) {
                    <span class="amount-sortie">{{ o.montant | gnf }}</span>
                  } @else {
                    <span class="cell-muted">—</span>
                  }
                </td>
              </ng-container>

              <ng-container matColumnDef="credit">
                <th mat-header-cell *matHeaderCellDef class="align-right">Crédit</th>
                <td mat-cell *matCellDef="let o" class="align-right">
                  @if (o.type_operation?.nature) {
                    <span class="amount-entree">{{ o.montant | gnf }}</span>
                  } @else {
                    <span class="cell-muted">—</span>
                  }
                </td>
              </ng-container>

              <tr class="mat-row" *matNoDataRow>
                <td [colSpan]="displayedCols.length" class="empty-state">
                  <mat-icon class="empty-icon">search_off</mat-icon>
                  <p>Aucune opération ne correspond aux filtres sélectionnés.</p>
                </td>
              </tr>
              <tr mat-header-row *matHeaderRowDef="displayedCols; sticky: true"></tr>
              <tr mat-row *matRowDef="let row; columns: displayedCols;" class="data-row"></tr>
            </table>
          </div>
          <mat-paginator [pageSize]="15" [pageSizeOptions]="[15,30,50,100]" showFirstLastButtons></mat-paginator>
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

    .filter-card { background:#fff;border-radius:18px;box-shadow:0 1px 4px rgba(0,0,0,.07);padding:1.25rem;margin-bottom:1rem; }
    .filter-row { display:flex;gap:12px;flex-wrap:wrap;margin-bottom:12px; }
    .filter-field { flex:1;min-width:180px; }
    .filter-search { flex:2;min-width:220px; }
    .nature-pills { display:flex;gap:6px;flex-wrap:wrap; }
    .pill { border:1px solid #e2e8f0;background:#fff;color:#64748b;padding:5px 14px;border-radius:100px;font-size:0.78rem;font-weight:600;cursor:pointer;transition:all .15s;display:inline-flex;align-items:center;gap:4px; }
    .pill:hover { background:#f8fafc; }
    .pill-icon { font-size:14px;width:14px;height:14px; }
    .pill-active { background:${C} !important;color:#fff !important;border-color:${C} !important; }
    .pill-e { border-color:#bbf7d0;color:#15803d; }
    .pill-e.pill-active { background:#16a34a !important;border-color:#16a34a !important; }
    .pill-s { border-color:#fecaca;color:#dc2626; }
    .pill-s.pill-active { background:#dc2626 !important;border-color:#dc2626 !important; }

    .stats-row { display:grid;grid-template-columns:repeat(4,1fr);gap:1rem;margin-bottom:1.5rem; }
    @media(max-width:900px) { .stats-row { grid-template-columns:repeat(2,1fr); } }
    @media(max-width:500px) { .stats-row { grid-template-columns:1fr 1fr; } }

    .mini-stat { background:#fff;border-radius:14px;box-shadow:0 1px 4px rgba(0,0,0,.07);padding:1rem;display:flex;align-items:center;gap:12px; }
    .mini-stat-icon { width:42px;height:42px;border-radius:12px;display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .mini-stat-icon mat-icon { font-size:20px;width:20px;height:20px; }
    .mini-stat-body { display:flex;flex-direction:column;gap:2px; }
    .mini-stat-value { font-size:1.1rem;font-weight:800;color:#0f172a;line-height:1.1; }
    .mini-stat-value.green { color:#15803d; }
    .mini-stat-value.red   { color:#dc2626; }
    .mini-stat-value.blue  { color:#1d4ed8; }
    .mini-stat-value.orange { color:#ea580c; }
    .mini-stat-label { font-size:0.72rem;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:.03em; }

    .table-card { background:#fff;border-radius:18px;box-shadow:0 1px 4px rgba(0,0,0,.07);overflow:hidden; }
    .table-toolbar { display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.75rem;padding:1rem 1.5rem;border-bottom:1px solid #f1f5f9; }
    .row-count { font-size:0.82rem;color:#64748b; }
    .debit-credit-toggle { display:flex;align-items:center;gap:8px; }
    .table-scroll { overflow-x:auto; }
    .hg-table { width:100%;min-width:700px; }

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
    .sk-row { display:flex;align-items:center;gap:16px;padding:14px 16px;border-bottom:1px solid #f1f5f9;background:#fff; }
    @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }

    ::ng-deep .mat-mdc-paginator { border-top:1px solid #f1f5f9;background:#fff; }

    .spin { animation:spin 1s linear infinite; }
    @keyframes spin { from{transform:rotate(0deg)}to{transform:rotate(360deg)} }

    @media(max-width:768px) {
      .page-wrapper { padding:1rem; }
      .page-title { font-size:1.1rem; }
      .filter-row { gap:8px; }
      .filter-field { min-width:100%; }
    }
  `],
})
export class OperationsStationsPageComponent implements OnInit, AfterViewInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  private opSvc      = inject(OperationService);
  private stationSvc = inject(StationService);
  private caisseSvc  = inject(CaisseService);
  private typeOpSvc  = inject(TypeOperationService);

  loading    = signal(true);
  operations = signal<Operation[]>([]);
  stations   = signal<Station[]>([]);
  caisses    = signal<Caisse[]>([]);
  typeOps    = signal<TypeOperation[]>([]);

  stationFilter = signal(0);
  typeFilter    = signal(0);
  natureFilter  = signal('');
  searchText    = signal('');

  stationFilterVal = 0;
  typeFilterVal    = 0;
  natureFilterVal  = '';
  searchVal        = '';
  showDebitCredit  = false;

  sk = Array(6).fill(0);

  dataSource = new MatTableDataSource<Operation>([]);

  get displayedCols(): string[] {
    if (this.showDebitCredit) {
      return ['date_operation', 'type', 'station_caisse', 'nature', 'debit', 'credit', 'commentaire'];
    }
    return ['date_operation', 'type', 'station_caisse', 'nature', 'montant', 'commentaire'];
  }

  filteredOps = computed(() => {
    let ops = this.operations();
    const sf = this.stationFilter();
    const tf = this.typeFilter();
    const nf = this.natureFilter();
    const st = this.searchText();

    if (sf > 0) {
      ops = ops.filter(o => o.station_id === sf || (o.caisse as any)?.station_id === sf || o.caisse?.station?.id === sf);
    }
    if (tf > 0) {
      ops = ops.filter(o => o.type_operation_id === tf);
    }
    if (nf === 'entree') {
      ops = ops.filter(o => o.type_operation?.nature === true);
    } else if (nf === 'sortie') {
      ops = ops.filter(o => o.type_operation?.nature === false);
    }
    if (st) {
      const lower = st.toLowerCase();
      ops = ops.filter(o => JSON.stringify(o).toLowerCase().includes(lower));
    }
    return ops.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  });

  filteredEntrees = computed(() =>
    this.filteredOps()
      .filter(o => o.type_operation?.nature === true)
      .reduce((s, o) => s + o.montant, 0)
  );

  filteredSorties = computed(() =>
    this.filteredOps()
      .filter(o => o.type_operation?.nature === false)
      .reduce((s, o) => s + o.montant, 0)
  );

  filteredSolde = computed(() =>
    this.filteredEntrees() - this.filteredSorties()
  );

  private filterEffect = effect(() => {
    const ops = this.filteredOps();
    this.dataSource.data = ops;
    if (this.paginator) {
      this.paginator.firstPage();
    }
  });

  ngOnInit(): void { this.load(); }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort      = this.sort;
    this.dataSource.sortingDataAccessor = (item: Operation, property: string) => {
      if (property === 'date_operation') return item.date_operation;
      return '';
    };
  }

  load(): void {
    this.loading.set(true);
    forkJoin({
      operations: this.opSvc.list().pipe(catchError(() => of([] as Operation[]))),
      stations:   this.stationSvc.list().pipe(catchError(() => of([] as Station[]))),
      caisses:    this.caisseSvc.list().pipe(catchError(() => of([] as Caisse[]))),
      typeOps:    this.typeOpSvc.list().pipe(catchError(() => of([] as TypeOperation[]))),
    }).subscribe({
      next: ({ operations, stations, caisses, typeOps }) => {
        this.operations.set(operations);
        this.stations.set(stations);
        this.caisses.set(caisses);
        this.typeOps.set(typeOps);
        this.loading.set(false);
        setTimeout(() => {
          this.dataSource.paginator = this.paginator;
          this.dataSource.sort      = this.sort;
        });
      },
      error: () => this.loading.set(false),
    });
  }

  onStationChange(val: number): void {
    this.stationFilterVal = val;
    this.stationFilter.set(val);
  }

  onTypeChange(val: number): void {
    this.typeFilterVal = val;
    this.typeFilter.set(val);
  }

  onNatureChange(val: string): void {
    this.natureFilterVal = val;
    this.natureFilter.set(val);
  }

  onSearchChange(val: string): void {
    this.searchVal = val;
    this.searchText.set(val);
  }

  clearSearch(): void {
    this.searchVal = '';
    this.searchText.set('');
  }
}
