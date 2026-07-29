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
import { ToastrService } from 'ngx-toastr';
import { ModuleService } from '../../../../../_shared/services/module.service';
import { Module, CreateModulePayload } from '../../../../../_shared/api/models';

@Component({
  selector: 'app-module-form-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, MatFormFieldModule,
            MatInputModule, MatButtonModule, MatIconModule],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>extension</mat-icon></div>
      <div>
        <h2 mat-dialog-title>{{ data ? 'Modifier le module' : 'Nouveau module' }}</h2>
        <p class="dlg-sub">Les modules définissent les accès applicatifs des utilisateurs</p>
      </div>
    </div>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-col">
        <mat-form-field appearance="outline">
          <mat-label>Nom du module *</mat-label>
          <mat-icon matPrefix>label</mat-icon>
          <input matInput formControlName="name" placeholder="Ex: gerant_station" />
          <mat-hint>Identifiant unique (ex: gerant_station, comptable)</mat-hint>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Description</mat-label>
          <mat-icon matPrefix>notes</mat-icon>
          <textarea matInput formControlName="description" rows="3" placeholder="Description du module…"></textarea>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button mat-raised-button color="primary" (click)="submit()" [disabled]="form.invalid || saving()">
        @if (saving()) { <mat-icon class="spin">sync</mat-icon> } @else { <mat-icon>save</mat-icon> }
        {{ data ? 'Enregistrer' : 'Créer le module' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dlg-header { display:flex;align-items:center;gap:12px;padding:20px 24px 0; }
    .dlg-icon { width:44px;height:44px;border-radius:12px;background:#ede9fe;display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .dlg-icon mat-icon { color:#7c3aed; }
    h2[mat-dialog-title] { margin:0;font-size:1.1rem;font-weight:700;color:#0f172a; }
    .dlg-sub { margin:2px 0 0;font-size:0.78rem;color:#64748b; }
    .form-col { display:flex;flex-direction:column;gap:8px;min-width:420px;padding-top:12px; }
    mat-form-field { width:100%; }
    .spin { animation:spin 1s linear infinite; }
    @keyframes spin { from{transform:rotate(0deg)}to{transform:rotate(360deg)} }
  `],
})
export class ModuleFormDialogComponent {
  private fb        = inject(FormBuilder);
  private svc       = inject(ModuleService);
  private dialogRef = inject(MatDialogRef<ModuleFormDialogComponent>);
  private toast     = inject(ToastrService);
  data              = inject(MAT_DIALOG_DATA) as Module | null;

  saving = signal(false);

  form = this.fb.group({
    name:        [this.data?.name ?? '',        Validators.required],
    description: [this.data?.description ?? ''],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const payload: CreateModulePayload = { name: this.form.value.name!, description: this.form.value.description || undefined };
    const req = this.data ? this.svc.update(this.data.id, payload) : this.svc.create(payload);
    req.subscribe({
      next: (m) => { this.toast.success(this.data ? 'Module modifié' : 'Module créé'); this.dialogRef.close(m); },
      error: (e) => { this.toast.error(e.message || 'Erreur'); this.saving.set(false); },
    });
  }
}

@Component({
  selector: 'app-modules-page',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatTableModule, MatPaginatorModule, MatSortModule,
    MatButtonModule, MatIconModule, MatDialogModule,
    MatFormFieldModule, MatInputModule, MatTooltipModule,
  ],
  template: `
    <div class="page-wrapper">

      <div class="page-header">
        <div class="header-left">
          <div class="page-icon" style="background:#7c3aed"><mat-icon>extension</mat-icon></div>
          <div class="header-text">
            <h1 class="page-title">Modules système</h1>
            <span class="page-subtitle">
              @if (loading()) { Chargement... } @else { {{ modules().length }} module{{ modules().length !== 1 ? 's' : '' }} configuré{{ modules().length !== 1 ? 's' : '' }} }
            </span>
          </div>
        </div>
        <button mat-raised-button color="primary" class="action-btn" (click)="openCreate()">
          <mat-icon>add</mat-icon><span class="btn-label">Nouveau module</span>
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
            <input matInput [(ngModel)]="searchValue" (ngModelChange)="applyFilter($event)" placeholder="Rechercher un module…" />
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
                <div class="sk" style="width:150px;height:14px;border-radius:6px"></div>
                <div class="sk" style="width:280px;height:14px;border-radius:6px"></div>
                <div class="sk" style="width:70px;height:22px;border-radius:999px"></div>
                <div class="sk" style="width:100px;height:14px;border-radius:6px"></div>
                <div class="sk" style="width:100px;height:32px;border-radius:6px"></div>
              </div>
            }
          } @else {
            <table mat-table [dataSource]="dataSource" matSort class="hg-table">

              <ng-container matColumnDef="name">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Nom du module</th>
                <td mat-cell *matCellDef="let m"><code class="ref-badge">{{ m.name }}</code></td>
              </ng-container>

              <ng-container matColumnDef="description">
                <th mat-header-cell *matHeaderCellDef>Description</th>
                <td mat-cell *matCellDef="let m" class="cell-muted">{{ m.description || '—' }}</td>
              </ng-container>

              <ng-container matColumnDef="statut">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Statut</th>
                <td mat-cell *matCellDef="let m">
                  <span [class]="m.is_active ? 'chip chip-actif' : 'chip chip-inactif'">
                    {{ m.is_active ? 'Actif' : 'Inactif' }}
                  </span>
                </td>
              </ng-container>

              <ng-container matColumnDef="created_at">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Créé le</th>
                <td mat-cell *matCellDef="let m" class="cell-muted">{{ m.created_at }}</td>
              </ng-container>

              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Actions</th>
                <td mat-cell *matCellDef="let m" class="actions-cell">
                  <button mat-raised-button class="btn-edit" matTooltip="Modifier" (click)="openEdit(m)">
                    <mat-icon>edit</mat-icon> Modifier
                  </button>
                  <button mat-raised-button class="btn-del" matTooltip="Supprimer" (click)="remove(m)">
                    <mat-icon>delete</mat-icon> Supprimer
                  </button>
                </td>
              </ng-container>

              <tr class="mat-row" *matNoDataRow>
                <td [colSpan]="cols.length" class="empty-state">
                  <mat-icon class="empty-icon">search_off</mat-icon>
                  <p>Aucun module trouvé.</p>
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
    .stat-card { background:#fff;border-radius:16px;box-shadow:0 1px 3px rgba(0,0,0,.08),0 1px 2px rgba(0,0,0,.04);padding:1.25rem 1.25rem 1rem;display:flex;align-items:flex-start;gap:1rem;transition:box-shadow .15s; }
    .stat-card:hover { box-shadow:0 4px 12px rgba(0,0,0,.1); }
    .stat-icon-wrap { width:46px;height:46px;border-radius:12px;display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .stat-icon-wrap mat-icon { font-size:22px;width:22px;height:22px; }
    .stat-body { display:flex;flex-direction:column;gap:2px; }
    .stat-value { font-size:1.75rem;font-weight:700;color:#0f172a;line-height:1.1; }
    .stat-label { font-size:0.78rem;color:#64748b;font-weight:500; }
    .table-card { background:#fff;border-radius:16px;box-shadow:0 1px 3px rgba(0,0,0,.08),0 1px 2px rgba(0,0,0,.04);overflow:hidden; }
    .table-toolbar { display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.75rem;padding:1rem 1.5rem;border-bottom:1px solid #f1f5f9; }
    .search-field { max-width:360px;width:100%; }
    .row-count { font-size:0.82rem;color:#64748b;white-space:nowrap; }
    .table-scroll { overflow-x:auto; }
    .hg-table { width:100%;border-collapse:collapse; }

    /* Header bleu */
    ::ng-deep .hg-table .mat-mdc-header-row { background:#1565c0 !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell {
      color:#fff !important;font-size:0.73rem;font-weight:700;text-transform:uppercase;
      letter-spacing:.05em;border:1px solid rgba(255,255,255,.2) !important;padding:0 16px;
    }
    ::ng-deep .hg-table .mat-sort-header-arrow { color:rgba(255,255,255,.75) !important; }
    ::ng-deep .hg-table .mat-sort-header-container { color:#fff !important; }

    /* Rows + bordures visibles sur toutes les cellules */
    .data-row { height:52px;transition:background .12s; }
    .data-row:hover { background:#eff6ff !important; }
    .data-row:nth-child(odd) { background:#fff; }
    .data-row:nth-child(even) { background:#f8fafc; }
    ::ng-deep .hg-table .mat-mdc-cell {
      font-size:0.875rem;color:#1e293b;
      border:1px solid #d1d5db !important;
      padding:0 14px;
    }

    .ref-badge { background:#ede9fe;color:#7c3aed;padding:3px 10px;border-radius:6px;font-size:0.78rem;font-family:monospace; }
    .cell-muted { color:#64748b;font-size:0.82rem; }
    .chip { display:inline-flex;padding:3px 10px;border-radius:100px;font-size:0.72rem;font-weight:600;white-space:nowrap; }
    .chip-actif   { background:#dcfce7;color:#15803d; }
    .chip-inactif { background:#fee2e2;color:#dc2626; }

    /* Boutons d'action inline */
    .actions-cell { white-space:nowrap; display:flex; align-items:center; gap:6px; padding:8px 14px !important; }
    .btn-edit { background:#198754 !important;color:#fff !important;font-size:0.75rem;padding:0 10px;height:32px;display:inline-flex;align-items:center;gap:4px; }
    .btn-edit mat-icon { font-size:1rem;width:1rem;height:1rem; }
    .btn-del  { background:#dc3545 !important;color:#fff !important;font-size:0.75rem;padding:0 10px;height:32px;display:inline-flex;align-items:center;gap:4px; }
    .btn-del mat-icon { font-size:1rem;width:1rem;height:1rem; }

    .empty-state { text-align:center;padding:3rem 1rem; }
    .empty-icon { font-size:3rem;width:3rem;height:3rem;color:#cbd5e1;display:block;margin:0 auto 1rem; }
    .empty-state p { color:#94a3b8;margin:0; }

    /* Skeleton */
    .sk-row { display:flex;align-items:center;gap:24px;padding:14px 16px;border-bottom:1px solid #f1f5f9;background:#fff; }
    .sk { background:linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%);background-size:200% 100%;animation:shimmer 1.4s infinite; }
    .sk-val { height:28px;width:60px;border-radius:8px; }
    @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }

    ::ng-deep .mat-mdc-paginator { border-top:1px solid #f1f5f9;background:#fff; }
    @media(max-width:768px){ .page-wrapper{padding:1rem;} .btn-label{display:none;} .action-btn{min-width:0;padding:0 8px;} }
  `],
})
export class ModulesPageComponent implements OnInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort)      sort!: MatSort;

  private svc    = inject(ModuleService);
  private dialog = inject(MatDialog);
  private toast  = inject(ToastrService);

  loading = signal(true);
  modules = signal<Module[]>([]);
  sk      = Array(6).fill(0);

  dataSource  = new MatTableDataSource<Module>([]);
  searchValue = '';
  cols        = ['name', 'description', 'statut', 'created_at', 'actions'];

  stats = computed(() => {
    const list = this.modules();
    return [
      { label: 'Total modules',  value: list.length.toString(),                        icon: 'extension',   color: '#7c3aed' },
      { label: 'Actifs',         value: list.filter(m => m.is_active).length.toString(), icon: 'check_circle', color: '#10b981' },
      { label: 'Inactifs',       value: list.filter(m => !m.is_active).length.toString(), icon: 'cancel',      color: '#ef4444' },
      { label: 'Configurés',     value: list.length.toString(),                         icon: 'settings',    color: '#f97316' },
    ];
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.svc.list().subscribe({
      next: (m) => {
        this.modules.set(m);
        this.dataSource.data = m;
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

  openCreate(): void {
    this.dialog.open(ModuleFormDialogComponent, { width: '460px', maxWidth: '95vw', data: null })
      .afterClosed().subscribe(r => { if (r) this.load(); });
  }

  openEdit(mod: Module): void {
    this.dialog.open(ModuleFormDialogComponent, { width: '460px', maxWidth: '95vw', data: mod })
      .afterClosed().subscribe(r => { if (r) this.load(); });
  }

  remove(mod: Module): void {
    if (!confirm(`Supprimer le module « ${mod.name} » ?`)) return;
    this.svc.delete(mod.id).subscribe({
      next: () => { this.modules.update(l => l.filter(m => m.id !== mod.id)); this.dataSource.data = this.modules(); this.toast.success('Module supprimé'); },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }
}
