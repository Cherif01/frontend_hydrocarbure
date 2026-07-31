import { Component, inject, signal, computed, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogModule, MatDialog, MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { ToastrService } from 'ngx-toastr';
import { CaisseService } from '../../../../../_shared/services/caisse.service';
import { StationService } from '../../../../../_shared/services/station.service';
import { NumberSpacingDirective } from '../../../../../_shared/directives/number-spacing.directive';
import { Caisse, Station } from '../../../../../_shared/api/models';

interface CaisseDialogData { caisse: Caisse | null; stations: Station[]; }

// ─── Dialog ────────────────────────────────────────────────────────
@Component({
  selector: 'app-caisse-admin-form-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, MatDialogModule, MatFormFieldModule,
    MatInputModule, MatSelectModule, MatButtonModule, MatIconModule,
    MatSlideToggleModule, NumberSpacingDirective,
  ],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>point_of_sale</mat-icon></div>
      <div>
        <h2 mat-dialog-title>{{ data.caisse ? 'Modifier la caisse' : 'Nouvelle caisse' }}</h2>
        <p class="dlg-sub">{{ data.caisse ? 'Modifiez les informations' : 'Créez une caisse pour une station' }}</p>
      </div>
    </div>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Station *</mat-label>
          <mat-icon matPrefix>local_gas_station</mat-icon>
          <mat-select formControlName="station_id">
            @for (s of data.stations; track s.id) {
              <mat-option [value]="s.id">{{ s.reference }} — {{ s.libelle }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Référence *</mat-label>
          <mat-icon matPrefix>tag</mat-icon>
          <input matInput formControlName="reference" placeholder="Ex: CAISSE-01" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Libellé *</mat-label>
          <mat-icon matPrefix>label</mat-icon>
          <input matInput formControlName="libelle" placeholder="Ex: Caisse principale" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Solde initial (GNF)</mat-label>
          <mat-icon matPrefix>account_balance_wallet</mat-icon>
          <input matInput formControlName="solde_initial" appNumberSpacing placeholder="0" />
          <span matSuffix>GNF</span>
        </mat-form-field>
        <div class="toggle-row">
          <mat-slide-toggle formControlName="is_active" color="primary">Caisse active</mat-slide-toggle>
        </div>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button mat-raised-button color="primary" (click)="submit()" [disabled]="form.invalid || saving()">
        @if (saving()) { <mat-icon class="spin">sync</mat-icon> } @else { <mat-icon>save</mat-icon> }
        {{ data.caisse ? 'Enregistrer' : 'Créer la caisse' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dlg-header{display:flex;align-items:center;gap:12px;padding:20px 24px 0}
    .dlg-icon{width:44px;height:44px;border-radius:12px;background:#e0f2fe;display:flex;align-items:center;justify-content:center;flex-shrink:0}
    .dlg-icon mat-icon{color:#0284c7}
    h2[mat-dialog-title]{margin:0;font-size:1.1rem;font-weight:700;color:#0f172a}
    .dlg-sub{margin:2px 0 0;font-size:0.78rem;color:#64748b}
    .form-grid{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;min-width:520px;padding-top:12px}
    .span2{grid-column:span 2}
    mat-form-field{width:100%}
    .toggle-row{display:flex;align-items:center;padding:12px 0}
    .spin{animation:spin 1s linear infinite}
    @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
  `],
})
export class CaisseAdminFormDialogComponent {
  private fb        = inject(FormBuilder);
  private svc       = inject(CaisseService);
  private dialogRef = inject(MatDialogRef<CaisseAdminFormDialogComponent>);
  private toast     = inject(ToastrService);
  data              = inject(MAT_DIALOG_DATA) as CaisseDialogData;

  saving = signal(false);

  form = this.fb.group({
    station_id:    [this.data.caisse?.station_id    ?? null, Validators.required],
    reference:     [this.data.caisse?.reference     ?? '',   Validators.required],
    libelle:       [this.data.caisse?.libelle       ?? '',   Validators.required],
    solde_initial: [this.data.caisse?.solde_initial ?? 0],
    is_active:     [this.data.caisse?.is_active     ?? true],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;
    const payload = {
      station_id:    Number(v.station_id),
      reference:     v.reference!,
      libelle:       v.libelle!,
      solde_initial: Number(v.solde_initial) || 0,
      is_active:     v.is_active ?? true,
    };
    const req = this.data.caisse
      ? this.svc.update(this.data.caisse.id, payload)
      : this.svc.create(payload);
    req.subscribe({
      next: (c) => { this.toast.success(this.data.caisse ? 'Caisse modifiée' : 'Caisse créée'); this.dialogRef.close(c); },
      error: (e) => { this.toast.error(e.message || 'Erreur'); this.saving.set(false); },
    });
  }
}

// ─── Page Caisses ─────────────────────────────────────────────────
@Component({
  selector: 'app-caisses-admin-page',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatTableModule, MatPaginatorModule, MatSortModule,
    MatButtonModule, MatIconModule, MatDialogModule,
    MatFormFieldModule, MatInputModule, MatTooltipModule,
    MatMenuModule, MatDividerModule,
  ],
  template: `
    <div class="page-wrapper">

      <div class="page-header">
        <div class="header-left">
          <div class="page-icon"><mat-icon>point_of_sale</mat-icon></div>
          <div class="header-text">
            <h1 class="page-title">Caisses</h1>
            <span class="page-subtitle">
              @if (loading()) { Chargement... }
              @else { {{ caisses().length }} caisse{{ caisses().length !== 1 ? 's' : '' }} }
            </span>
          </div>
        </div>
        <button mat-raised-button color="primary" class="action-btn" (click)="openCreate()">
          <mat-icon>add</mat-icon><span class="btn-label">Nouvelle caisse</span>
        </button>
      </div>

      <div class="stats-grid">
        @for (s of stats(); track s.label) {
          <div class="stat-card">
            <div class="stat-icon-wrap" [style.background]="s.color + '18'">
              <mat-icon [style.color]="s.color">{{ s.icon }}</mat-icon>
            </div>
            <div class="stat-body">
              @if (loading()) { <div class="sk sk-val"></div> }
              @else { <div class="stat-value">{{ s.value }}</div> }
              <div class="stat-label">{{ s.label }}</div>
            </div>
          </div>
        }
      </div>

      <div class="table-card">
        <div class="table-toolbar">
          <mat-form-field class="search-field" appearance="outline" subscriptSizing="dynamic">
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="searchValue" (ngModelChange)="applyFilter($event)" placeholder="Rechercher une caisse…" />
            @if (searchValue) {
              <button matSuffix mat-icon-button (click)="clearSearch()"><mat-icon>close</mat-icon></button>
            }
          </mat-form-field>
          <span class="row-count">{{ dataSource.filteredData.length }} résultat{{ dataSource.filteredData.length !== 1 ? 's' : '' }}</span>
        </div>

        <div class="table-scroll">
          @if (loading()) {
            @for (_ of sk; track $index) {
              <div class="sk-row">
                <div class="sk-info"><div class="sk" style="width:150px;height:14px"></div><div class="sk" style="width:80px;height:11px;margin-top:4px"></div></div>
                <div class="sk" style="width:100px;height:22px;border-radius:6px"></div>
                <div class="sk" style="width:140px;height:14px"></div>
                <div class="sk" style="width:120px;height:14px"></div>
                <div class="sk" style="width:70px;height:22px;border-radius:12px"></div>
                <div class="sk" style="width:90px;height:30px;border-radius:4px"></div>
              </div>
            }
          } @else {
            <table mat-table [dataSource]="dataSource" matSort class="hg-table">

              <ng-container matColumnDef="station">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Station</th>
                <td mat-cell *matCellDef="let c">
                  <div class="cell-main">{{ c.station?.libelle ?? 'Station #' + c.station_id }}</div>
                  <div class="cell-sub">{{ c.station?.reference }}</div>
                </td>
              </ng-container>

              <ng-container matColumnDef="reference">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Référence</th>
                <td mat-cell *matCellDef="let c">
                  <span class="ref-badge">{{ c.reference }}</span>
                </td>
              </ng-container>

              <ng-container matColumnDef="libelle">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Libellé</th>
                <td mat-cell *matCellDef="let c" class="cell-main">{{ c.libelle }}</td>
              </ng-container>

              <ng-container matColumnDef="solde_initial">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Solde initial</th>
                <td mat-cell *matCellDef="let c">
                  <span class="amount">{{ fmt(c.solde_initial ?? 0) }} GNF</span>
                </td>
              </ng-container>

              <ng-container matColumnDef="is_active">
                <th mat-header-cell *matHeaderCellDef>Statut</th>
                <td mat-cell *matCellDef="let c">
                  <span class="status-badge" [class.active]="c.is_active" [class.inactive]="!c.is_active">
                    {{ c.is_active ? 'Active' : 'Inactive' }}
                  </span>
                </td>
              </ng-container>

              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Actions</th>
                <td mat-cell *matCellDef="let c" class="actions-cell">
                  <button mat-raised-button class="btn-actions" [matMenuTriggerFor]="cMenu">
                    <mat-icon>more_vert</mat-icon><span class="btn-action-label">Actions</span>
                  </button>
                  <mat-menu #cMenu="matMenu" xPosition="before">
                    <button mat-menu-item (click)="openEdit(c)">
                      <mat-icon style="color:#0284c7">edit</mat-icon><span>Modifier</span>
                    </button>
                    <mat-divider></mat-divider>
                    <button mat-menu-item (click)="confirmDelete(c)">
                      <mat-icon color="warn">delete</mat-icon><span>Supprimer</span>
                    </button>
                  </mat-menu>
                </td>
              </ng-container>

              <tr class="mat-row" *matNoDataRow>
                <td [colSpan]="cols.length" class="empty-state">
                  <mat-icon class="empty-icon">search_off</mat-icon>
                  <p>Aucune caisse trouvée.</p>
                </td>
              </tr>
              <tr mat-header-row *matHeaderRowDef="cols; sticky: true"></tr>
              <tr mat-row *matRowDef="let row; columns: cols;" class="data-row"></tr>
            </table>
          }
        </div>
        @if (!loading()) {
          <mat-paginator [pageSize]="10" [pageSizeOptions]="[10,25,50]" showFirstLastButtons></mat-paginator>
        }
      </div>
    </div>
  `,
  styles: [`
    .page-wrapper{padding:1.5rem;max-width:1400px;margin:0 auto}
    .page-header{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;margin-bottom:1.5rem}
    .header-left{display:flex;align-items:center;gap:1rem}
    .page-icon{width:52px;height:52px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:#0284c7}
    .page-icon mat-icon{font-size:26px;width:26px;height:26px;color:#fff}
    .header-text{display:flex;flex-direction:column;gap:2px}
    .page-title{margin:0;font-size:1.4rem;font-weight:700;color:#0f172a;line-height:1.2}
    .page-subtitle{font-size:0.82rem;color:#64748b}
    .action-btn{display:flex;align-items:center;gap:4px}
    .stats-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:1rem;margin-bottom:1.5rem}
    @media(max-width:1024px){.stats-grid{grid-template-columns:repeat(2,1fr)}}
    .stat-card{background:#fff;border-radius:16px;box-shadow:0 1px 3px rgba(0,0,0,.08);padding:1.25rem;display:flex;align-items:flex-start;gap:1rem;transition:box-shadow .15s}
    .stat-card:hover{box-shadow:0 4px 12px rgba(0,0,0,.1)}
    .stat-icon-wrap{width:46px;height:46px;border-radius:12px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
    .stat-icon-wrap mat-icon{font-size:22px;width:22px;height:22px}
    .stat-body{display:flex;flex-direction:column;gap:2px}
    .stat-value{font-size:1.6rem;font-weight:700;color:#0f172a;line-height:1.1}
    .stat-label{font-size:0.78rem;color:#64748b;font-weight:500}
    .table-card{background:#fff;border-radius:16px;box-shadow:0 1px 3px rgba(0,0,0,.08);overflow:hidden}
    .table-toolbar{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.75rem;padding:1rem 1.5rem;border-bottom:1px solid #f1f5f9}
    .search-field{max-width:360px;width:100%}
    .row-count{font-size:0.82rem;color:#64748b;white-space:nowrap}
    .table-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch}
    .hg-table{width:100%;min-width:800px}
    ::ng-deep .hg-table .mat-mdc-header-row{background:#0284c7 !important}
    ::ng-deep .hg-table .mat-mdc-header-cell{color:#fff !important;font-size:0.73rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;border-bottom:none !important;border-right:1px solid rgba(255,255,255,.15) !important;padding:0 12px !important}
    ::ng-deep .hg-table .mat-mdc-header-cell:last-child{border-right:none !important}
    ::ng-deep .hg-table .mat-sort-header-arrow{color:rgba(255,255,255,.75) !important}
    ::ng-deep .hg-table .mat-sort-header-container{color:#fff !important}
    .data-row{height:60px;transition:background .12s}
    .data-row:hover{background:#f0f9ff !important}
    ::ng-deep .hg-table .mat-mdc-cell{font-size:0.875rem;color:#1e293b;border:1px solid #d1d5db !important;padding:0 12px !important}
    .cell-main{font-weight:600;font-size:0.85rem;color:#0f172a}
    .cell-sub{font-size:0.75rem;color:#94a3b8;margin-top:2px}
    .ref-badge{display:inline-flex;padding:3px 10px;border-radius:6px;font-size:0.78rem;font-weight:600;background:#dbeafe;color:#1d4ed8;font-family:monospace}
    .amount{font-size:0.85rem;font-weight:600;color:#0f172a;font-family:monospace}
    .status-badge{display:inline-flex;padding:3px 10px;border-radius:12px;font-size:0.75rem;font-weight:600}
    .status-badge.active{background:#dcfce7;color:#15803d}
    .status-badge.inactive{background:#fee2e2;color:#dc2626}
    .actions-cell{white-space:nowrap;display:flex;gap:4px;align-items:center;padding:8px 12px !important}
    .btn-actions{background:#0284c7 !important;color:#fff !important;font-size:0.72rem !important;height:32px !important;line-height:32px !important;min-width:0 !important}
    .btn-actions mat-icon{font-size:14px;width:14px;height:14px}
    .btn-action-label{font-size:0.72rem}
    .empty-state{text-align:center;padding:3rem 1rem}
    .empty-icon{font-size:3rem;width:3rem;height:3rem;color:#cbd5e1;display:block;margin:0 auto 1rem}
    .empty-state p{color:#94a3b8;margin:0}
    .sk{background:linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%);background-size:200% 100%;animation:shimmer 1.4s infinite;border-radius:6px}
    .sk-val{height:28px;width:60px;border-radius:8px}
    .sk-row{display:flex;align-items:center;gap:16px;padding:14px 16px;border-bottom:1px solid #f1f5f9;background:#fff}
    .sk-info{display:flex;flex-direction:column;gap:4px}
    @keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
    ::ng-deep .mat-mdc-paginator{border-top:1px solid #f1f5f9;background:#fff}
    @media(max-width:768px){
      .page-wrapper{padding:1rem}
      .btn-label{display:none}
      .action-btn{min-width:0;padding:0 8px}
      .btn-action-label{display:none}
      .table-toolbar{padding:.75rem 1rem}
      .search-field{max-width:100%}
    }
  `],
})
export class CaissesAdminPageComponent implements OnInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort)      sort!: MatSort;

  private caisseSvc  = inject(CaisseService);
  private stationSvc = inject(StationService);
  private dialog     = inject(MatDialog);
  private toast      = inject(ToastrService);

  loading  = signal(true);
  caisses  = signal<Caisse[]>([]);
  stations = signal<Station[]>([]);
  sk       = Array(6).fill(0);

  dataSource  = new MatTableDataSource<Caisse>([]);
  searchValue = '';
  cols        = ['station', 'reference', 'libelle', 'solde_initial', 'is_active', 'actions'];

  stats = computed(() => {
    const list     = this.caisses();
    const actives  = list.filter(c => c.is_active).length;
    const stations = new Set(list.map(c => c.station_id)).size;
    const total    = list.reduce((s, c) => s + (c.solde_initial ?? 0), 0);
    return [
      { label: 'Total caisses',       value: list.length.toString(),    icon: 'point_of_sale',           color: '#0284c7' },
      { label: 'Caisses actives',     value: actives.toString(),        icon: 'check_circle',            color: '#10b981' },
      { label: 'Stations couvertes',  value: stations.toString(),       icon: 'local_gas_station',       color: '#7c3aed' },
      { label: 'Solde initial total', value: this.fmt(total) + ' GNF', icon: 'account_balance_wallet',  color: '#f59e0b' },
    ];
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    forkJoin({
      caisses:  this.caisseSvc.list().pipe(catchError(() => of<Caisse[]>([]))),
      stations: this.stationSvc.list().pipe(catchError(() => of<Station[]>([]))),
    }).subscribe({
      next: ({ caisses, stations }) => {
        this.caisses.set(caisses);
        this.stations.set(stations);
        this.dataSource.data = caisses;
        this.loading.set(false);
        setTimeout(() => {
          this.dataSource.paginator = this.paginator;
          this.dataSource.sort      = this.sort;
        });
      },
      error: () => this.loading.set(false),
    });
  }

  applyFilter(v: string): void { this.dataSource.filter = v.trim().toLowerCase(); }
  clearSearch(): void { this.searchValue = ''; this.applyFilter(''); }

  fmt(n: number): string { return Math.round(n).toLocaleString('fr-GN'); }

  openCreate(): void {
    this.dialog.open(CaisseAdminFormDialogComponent, {
      width: '560px', maxWidth: '95vw',
      data: { caisse: null, stations: this.stations() } as CaisseDialogData,
    }).afterClosed().subscribe(r => { if (r) this.load(); });
  }

  openEdit(caisse: Caisse): void {
    this.dialog.open(CaisseAdminFormDialogComponent, {
      width: '560px', maxWidth: '95vw',
      data: { caisse, stations: this.stations() } as CaisseDialogData,
    }).afterClosed().subscribe(r => { if (r) this.load(); });
  }

  confirmDelete(caisse: Caisse): void {
    if (!confirm(`Supprimer la caisse "${caisse.libelle}" ?`)) return;
    this.caisseSvc.delete(caisse.id).subscribe({
      next: () => { this.toast.success('Caisse supprimée'); this.load(); },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }
}
