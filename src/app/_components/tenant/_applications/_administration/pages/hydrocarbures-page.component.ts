import { Component, inject, signal, computed, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogModule, MatDialog, MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { ToastrService } from 'ngx-toastr';
import { HydrocarbureService } from '../../../../../_shared/services/hydrocarbure.service';
import { Hydrocarbure, CreateHydrocarburePayload } from '../../../../../_shared/api/models';

// ─── Dialog hydrocarbure ──────────────────────────────────────────
@Component({
  selector: 'app-hydrocarbure-form-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, MatFormFieldModule,
            MatInputModule, MatButtonModule, MatIconModule],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>local_gas_station</mat-icon></div>
      <div>
        <h2 mat-dialog-title>{{ data ? 'Modifier l\'hydrocarbure' : 'Nouvel hydrocarbure' }}</h2>
        <p class="dlg-sub">{{ data ? 'Modifiez les informations' : 'Créez un nouvel hydrocarbure' }}</p>
      </div>
    </div>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Libellé *</mat-label>
          <mat-icon matPrefix>oil_barrel</mat-icon>
          <input matInput formControlName="libelle" placeholder="Ex: Gasoil, Essence Super…" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Prix d'achat (GNF) *</mat-label>
          <mat-icon matPrefix>shopping_cart</mat-icon>
          <input matInput formControlName="prix_achat" type="number" placeholder="Ex: 12000" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Prix de vente (GNF) *</mat-label>
          <mat-icon matPrefix>sell</mat-icon>
          <input matInput formControlName="prix_vente" type="number" placeholder="Ex: 13500" />
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button mat-raised-button color="primary" (click)="submit()" [disabled]="form.invalid || saving()">
        @if (saving()) { <mat-icon class="spin">sync</mat-icon> } @else { <mat-icon>save</mat-icon> }
        {{ data ? 'Enregistrer' : 'Créer l\'hydrocarbure' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dlg-header { display:flex;align-items:center;gap:12px;padding:20px 24px 0; }
    .dlg-icon { width:44px;height:44px;border-radius:12px;background:#fff7ed;display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .dlg-icon mat-icon { color:#f97316; }
    h2[mat-dialog-title] { margin:0;font-size:1.1rem;font-weight:700;color:#0f172a; }
    .dlg-sub { margin:2px 0 0;font-size:0.78rem;color:#64748b; }
    .form-grid { display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;min-width:500px;padding-top:12px; }
    .span2 { grid-column:span 2; }
    mat-form-field { width:100%; }
    .spin { animation:spin 1s linear infinite; }
    @keyframes spin { from{transform:rotate(0deg)}to{transform:rotate(360deg)} }
  `],
})
export class HydrocarbureFormDialogComponent {
  private fb        = inject(FormBuilder);
  private svc       = inject(HydrocarbureService);
  private dialogRef = inject(MatDialogRef<HydrocarbureFormDialogComponent>);
  private toast     = inject(ToastrService);
  data              = inject(MAT_DIALOG_DATA) as Hydrocarbure | null;

  saving = signal(false);

  form = this.fb.group({
    libelle:    [this.data?.libelle ?? '',                                   Validators.required],
    prix_achat: [this.data ? parseFloat(this.data.prix_achat) : null as number | null, Validators.required],
    prix_vente: [this.data ? parseFloat(this.data.prix_vente) : null as number | null, Validators.required],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;
    const payload: CreateHydrocarburePayload = {
      libelle:    v.libelle!,
      prix_achat: Number(v.prix_achat),
      prix_vente: Number(v.prix_vente),
    };
    const req = this.data ? this.svc.update(this.data.id, payload) : this.svc.create(payload);
    req.subscribe({
      next: (h) => { this.toast.success(this.data ? 'Hydrocarbure modifié' : 'Hydrocarbure créé'); this.dialogRef.close(h); },
      error: (e) => { this.toast.error(e.message || 'Erreur'); this.saving.set(false); },
    });
  }
}

// ─── Page Hydrocarbures ───────────────────────────────────────────
@Component({
  selector: 'app-hydrocarbures-page',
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
          <div class="page-icon" style="background:#f97316"><mat-icon>local_gas_station</mat-icon></div>
          <div class="header-text">
            <h1 class="page-title">Hydrocarbures</h1>
            <span class="page-subtitle">
              @if (loading()) { Chargement... }
              @else { {{ hydrocarbures().length }} hydrocarbure{{ hydrocarbures().length !== 1 ? 's' : '' }} }
            </span>
          </div>
        </div>
        <button mat-raised-button color="primary" class="action-btn" (click)="openCreate()">
          <mat-icon>add</mat-icon><span class="btn-label">Nouvel hydrocarbure</span>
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
            <input matInput [(ngModel)]="searchValue" (ngModelChange)="applyFilter($event)" placeholder="Rechercher un hydrocarbure…" />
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
                <div class="sk-info">
                  <div class="sk" style="width:160px;height:14px"></div>
                  <div class="sk" style="width:100px;height:11px"></div>
                </div>
                <div class="sk" style="width:120px;height:14px"></div>
                <div class="sk" style="width:120px;height:14px"></div>
                <div class="sk" style="width:100px;height:14px"></div>
                <div class="sk" style="width:90px;height:30px;border-radius:4px"></div>
              </div>
            }
          } @else {
            <table mat-table [dataSource]="dataSource" matSort class="hg-table">

              <ng-container matColumnDef="libelle">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Libellé</th>
                <td mat-cell *matCellDef="let h">
                  <div class="cell-main">{{ h.libelle }}</div>
                </td>
              </ng-container>

              <ng-container matColumnDef="prix_achat">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Prix d'achat</th>
                <td mat-cell *matCellDef="let h">
                  <div class="price-badge price-achat">{{ formatPrix(h.prix_achat) }} GNF</div>
                </td>
              </ng-container>

              <ng-container matColumnDef="prix_vente">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Prix de vente</th>
                <td mat-cell *matCellDef="let h">
                  <div class="price-badge price-vente">{{ formatPrix(h.prix_vente) }} GNF</div>
                </td>
              </ng-container>

              <ng-container matColumnDef="date_creation">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Date de création</th>
                <td mat-cell *matCellDef="let h" class="cell-muted">{{ h.created_at }}</td>
              </ng-container>

              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Actions</th>
                <td mat-cell *matCellDef="let h" class="actions-cell">
                  <button mat-raised-button class="btn-actions" [matMenuTriggerFor]="hMenu">
                    <mat-icon>more_vert</mat-icon><span class="btn-action-label">Actions</span>
                  </button>
                  <mat-menu #hMenu="matMenu" xPosition="before">
                    <button mat-menu-item (click)="openEdit(h)">
                      <mat-icon class="mi-edit">edit</mat-icon><span>Modifier</span>
                    </button>
                  </mat-menu>
                </td>
              </ng-container>

              <tr class="mat-row" *matNoDataRow>
                <td [colSpan]="cols.length" class="empty-state">
                  <mat-icon class="empty-icon">search_off</mat-icon>
                  <p>Aucun hydrocarbure trouvé.</p>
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
    .page-wrapper { padding:1.5rem;max-width:1400px;margin:0 auto; }

    .page-header { display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;margin-bottom:1.5rem; }
    .header-left { display:flex;align-items:center;gap:1rem; }
    .page-icon { width:52px;height:52px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .page-icon mat-icon { font-size:26px;width:26px;height:26px;color:#fff; }
    .header-text { display:flex;flex-direction:column;gap:2px; }
    .page-title { margin:0;font-size:1.4rem;font-weight:700;color:#0f172a;line-height:1.2; }
    .page-subtitle { font-size:0.82rem;color:#64748b; }
    .action-btn { display:flex;align-items:center;gap:4px; }

    .stats-grid { display:grid;grid-template-columns:repeat(4,1fr);gap:1rem;margin-bottom:1.5rem; }
    @media(max-width:1024px){ .stats-grid{grid-template-columns:repeat(2,1fr);} }
    @media(max-width:480px){ .stats-grid{grid-template-columns:1fr 1fr;gap:.5rem;} }

    .stat-card { background:#fff;border-radius:16px;box-shadow:0 1px 3px rgba(0,0,0,.08);padding:1.25rem;display:flex;flex-direction:row;align-items:flex-start;gap:1rem;transition:box-shadow .15s; }
    .stat-card:hover { box-shadow:0 4px 12px rgba(0,0,0,.1); }
    .stat-icon-wrap { width:46px;height:46px;border-radius:12px;display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .stat-icon-wrap mat-icon { font-size:22px;width:22px;height:22px; }
    .stat-body { display:flex;flex-direction:column;gap:2px; }
    .stat-value { font-size:1.75rem;font-weight:700;color:#0f172a;line-height:1.1; }
    .stat-label { font-size:0.78rem;color:#64748b;font-weight:500; }

    .table-card { background:#fff;border-radius:16px;box-shadow:0 1px 3px rgba(0,0,0,.08);overflow:hidden; }
    .table-toolbar { display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.75rem;padding:1rem 1.5rem;border-bottom:1px solid #f1f5f9; }
    .search-field { max-width:360px;width:100%; }
    .row-count { font-size:0.82rem;color:#64748b;white-space:nowrap; }
    .table-scroll { overflow-x:auto;-webkit-overflow-scrolling:touch; }
    .hg-table { width:100%;min-width:760px; }

    ::ng-deep .hg-table .mat-mdc-header-row { background:#1565c0 !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell { color:#fff !important;font-size:0.73rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;border-bottom:none !important;border-right:1px solid rgba(255,255,255,.15) !important;padding:0 12px !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell:last-child { border-right:none !important; }
    ::ng-deep .hg-table .mat-sort-header-arrow { color:rgba(255,255,255,.75) !important; }
    ::ng-deep .hg-table .mat-sort-header-container { color:#fff !important; }

    .data-row { height:60px;transition:background .12s; }
    .data-row:hover { background:#fff7ed !important; }
    .data-row:nth-child(even) { background:#fff7ed26; }
    ::ng-deep .hg-table .mat-mdc-cell { font-size:0.875rem;color:#1e293b;border:1px solid #d1d5db !important;padding:0 12px !important; }

    .cell-main { font-weight:600;font-size:0.85rem;color:#0f172a; }
    .cell-sub  { font-size:0.75rem;color:#94a3b8; }
    .cell-muted { color:#64748b;font-size:0.82rem; }

    .price-badge { display:inline-flex;padding:3px 10px;border-radius:6px;font-size:0.78rem;font-weight:600;white-space:nowrap;font-family:monospace; }
    .price-achat { background:#fef3c7;color:#92400e; }
    .price-vente { background:#dcfce7;color:#15803d; }

    .actions-cell { white-space:nowrap;display:flex;gap:4px;align-items:center;padding:8px 12px !important; }
    .btn-actions { background:#1565c0 !important;color:#fff !important;font-size:0.72rem !important;height:32px !important;line-height:32px !important;min-width:0 !important; }
    .btn-actions mat-icon { font-size:14px;width:14px;height:14px; }
    ::ng-deep .mi-edit { color:#198754 !important; }

    .empty-state { text-align:center;padding:3rem 1rem; }
    .empty-icon { font-size:3rem;width:3rem;height:3rem;color:#cbd5e1;display:block;margin:0 auto 1rem; }
    .empty-state p { color:#94a3b8;margin:0; }

    .sk { background:linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%);background-size:200% 100%;animation:shimmer 1.4s infinite;border-radius:6px; }
    .sk-val { height:28px;width:60px;border-radius:8px; }
    .sk-row { display:flex;align-items:center;gap:16px;padding:14px 16px;border-bottom:1px solid #f1f5f9;background:#fff; }
    .sk-info { display:flex;flex-direction:column;gap:4px; }
    @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }

    ::ng-deep .mat-mdc-paginator { border-top:1px solid #f1f5f9;background:#fff; }

    @media(max-width:768px){
      .page-wrapper { padding:1rem; }
      .page-title { font-size:1.1rem; }
      .stat-value { font-size:1.35rem; }
      .stat-card { padding:.875rem;gap:.75rem; }
      .btn-label { display:none; }
      .action-btn { min-width:0;padding:0 8px; }
      .btn-action-label { display:none; }
      .table-toolbar { padding:.75rem 1rem; }
      .search-field { max-width:100%; }
    }
  `],
})
export class HydrocarburesPageComponent implements OnInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort)      sort!: MatSort;

  private svc    = inject(HydrocarbureService);
  private dialog = inject(MatDialog);
  private toast  = inject(ToastrService);

  loading       = signal(true);
  hydrocarbures = signal<Hydrocarbure[]>([]);
  sk            = Array(6).fill(0);

  dataSource  = new MatTableDataSource<Hydrocarbure>([]);
  searchValue = '';
  cols        = ['libelle', 'prix_achat', 'prix_vente', 'date_creation', 'actions'];

  stats = computed(() => {
    const list = this.hydrocarbures();
    const distinctLibelles = new Set(list.map(h => h.libelle.trim().toLowerCase())).size;
    return [
      { label: 'Total hydrocarbures',   value: list.length.toString(),       icon: 'local_gas_station', color: '#f97316' },
      { label: 'Libellés distincts',    value: distinctLibelles.toString(),   icon: 'label',             color: '#3b82f6' },
    ];
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.svc.list().subscribe({
      next: (h) => {
        this.hydrocarbures.set(h);
        this.dataSource.data = h;
        this.loading.set(false);
        setTimeout(() => {
          this.dataSource.paginator = this.paginator;
          this.dataSource.sort      = this.sort;
        });
      },
      error: (e) => { this.toast.error(e.message || 'Erreur'); this.loading.set(false); },
    });
  }

  applyFilter(v: string): void { this.dataSource.filter = v.trim().toLowerCase(); }
  clearSearch(): void { this.searchValue = ''; this.applyFilter(''); }

  formatPrix(val: string): string {
    const n = parseFloat(val);
    if (isNaN(n)) return val;
    return n.toLocaleString('fr-GN');
  }


  openCreate(): void {
    this.dialog.open(HydrocarbureFormDialogComponent, { width: '560px', maxWidth: '95vw', data: null })
      .afterClosed().subscribe(r => { if (r) this.load(); });
  }

  openEdit(hydrocarbure: Hydrocarbure): void {
    this.dialog.open(HydrocarbureFormDialogComponent, { width: '560px', maxWidth: '95vw', data: hydrocarbure })
      .afterClosed().subscribe(r => { if (r) this.load(); });
  }
}
