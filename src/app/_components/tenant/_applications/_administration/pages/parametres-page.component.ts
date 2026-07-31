import { Component, inject, signal, computed, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { switchMap } from 'rxjs/operators';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatDialogModule, MatDialog, MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { ToastrService } from 'ngx-toastr';
import { TypeOperationService } from '../../../../../_shared/services/type-operation.service';
import { TypeOperation } from '../../../../../_shared/api/models';

const C = '#7c3aed';

// ─── Dialog TypeOperation ────────────────────────────────────────
@Component({
  selector: 'app-type-operation-form-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatDialogModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatButtonModule, MatIconModule,
  ],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>category</mat-icon></div>
      <div>
        <h2 mat-dialog-title>{{ data ? 'Modifier le type' : 'Nouveau type d\'opération' }}</h2>
        <p class="dlg-sub">{{ data ? 'Modifiez les informations' : 'Définissez un nouveau type de mouvement de caisse' }}</p>
      </div>
    </div>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">

        <mat-form-field appearance="outline" class="span2">
          <mat-label>Libellé *</mat-label>
          <mat-icon matPrefix>label</mat-icon>
          <input matInput formControlName="libelle" placeholder="Ex: Vente carburant" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Nature *</mat-label>
          <mat-icon matPrefix>swap_vert</mat-icon>
          <mat-select formControlName="nature">
            <mat-option [value]="true">↑ Entrée (recette)</mat-option>
            <mat-option [value]="false">↓ Sortie (dépense)</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Statut</mat-label>
          <mat-icon matPrefix>toggle_on</mat-icon>
          <mat-select formControlName="is_active">
            <mat-option [value]="true">Actif</mat-option>
            <mat-option [value]="false">Inactif</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="span2">
          <mat-label>Description</mat-label>
          <mat-icon matPrefix>notes</mat-icon>
          <textarea matInput formControlName="description" rows="2" placeholder="Description facultative"></textarea>
        </mat-form-field>

      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button mat-raised-button color="primary" (click)="submit()" [disabled]="form.invalid || saving()">
        @if (saving()) { <mat-icon class="spin">sync</mat-icon> } @else { <mat-icon>save</mat-icon> }
        {{ data ? 'Enregistrer' : 'Créer' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dlg-header { display:flex;align-items:center;gap:12px;padding:20px 24px 0; }
    .dlg-icon { width:44px;height:44px;border-radius:12px;background:#f3e8ff;display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .dlg-icon mat-icon { color:${C}; }
    h2[mat-dialog-title] { margin:0;font-size:1.1rem;font-weight:700;color:#0f172a; }
    .dlg-sub { margin:2px 0 0;font-size:0.78rem;color:#64748b; }
    .form-grid { display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;min-width:440px;padding-top:12px; }
    .span2 { grid-column:span 2; }
    mat-form-field { width:100%; }
    .spin { animation:spin 1s linear infinite; }
    @keyframes spin { from{transform:rotate(0deg)}to{transform:rotate(360deg)} }
  `],
})
export class TypeOperationFormDialogComponent {
  private fb        = inject(FormBuilder);
  private typeOpSvc = inject(TypeOperationService);
  private dialogRef = inject(MatDialogRef<TypeOperationFormDialogComponent>);
  private toast     = inject(ToastrService);
  data              = inject(MAT_DIALOG_DATA) as TypeOperation | null;

  saving = signal(false);

  form = this.fb.group({
    libelle:     [this.data?.libelle ?? '',    Validators.required],
    nature:      [this.data?.nature ?? true,  Validators.required],
    description: [this.data?.description ?? ''],
    is_active:   [this.data?.is_active ?? true],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;
    const payload = {
      libelle:     v.libelle!,
      nature:      v.nature as boolean,
      description: v.description || undefined,
      is_active:   v.is_active as boolean,
    };

    const req$ = this.data
      ? this.typeOpSvc.update(this.data.id, payload).pipe(
          switchMap(() => this.typeOpSvc.getOne(this.data!.id))
        )
      : this.typeOpSvc.create(payload).pipe(
          switchMap(created => this.typeOpSvc.getOne(created.id))
        );

    req$.subscribe({
      next: (t) => {
        if (this.data) this.toast.success('Type modifié');
        this.dialogRef.close(t);
      },
      error: (e) => { this.toast.error(e.message || 'Erreur'); this.saving.set(false); },
    });
  }
}

// ─── Page Paramètres ─────────────────────────────────────────────
@Component({
  selector: 'app-parametres-page',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatTableModule, MatPaginatorModule, MatSortModule,
    MatTabsModule, MatButtonModule, MatIconModule, MatDialogModule,
    MatFormFieldModule, MatInputModule, MatTooltipModule,
    MatChipsModule, MatMenuModule, MatDividerModule,
  ],
  template: `
    <div class="page-wrapper">

      <div class="page-header">
        <div class="header-left">
          <div class="page-icon"><mat-icon>tune</mat-icon></div>
          <div class="header-text">
            <h1 class="page-title">Paramètres</h1>
            <span class="page-subtitle">Configuration générale de l'application</span>
          </div>
        </div>
      </div>

      <mat-tab-group animationDuration="200ms" class="params-tabs">

        <!-- ── Tab 1 : Types d'opérations ──────────────────────── -->
        <mat-tab>
          <ng-template mat-tab-label>
            <mat-icon class="tab-icon">category</mat-icon>
            Types d'opérations
          </ng-template>

          <div class="tab-content">

            <div class="section-header">
              <div class="section-left">
                <h2 class="section-title">Types d'opérations de caisse</h2>
                <span class="section-sub">Définissez les catégories de mouvements (entrées / sorties)</span>
              </div>
              <button mat-raised-button class="btn-create" (click)="openCreate()">
                <mat-icon>add</mat-icon> Nouveau type
              </button>
            </div>

            <!-- Stats -->
            <div class="stats-row">
              <div class="stat-pill">
                <mat-icon style="color:${C}">category</mat-icon>
                <span><strong>{{ typeOps().length }}</strong> types</span>
              </div>
              <div class="stat-pill">
                <mat-icon style="color:#10b981">trending_up</mat-icon>
                <span><strong>{{ entrees() }}</strong> entrées</span>
              </div>
              <div class="stat-pill">
                <mat-icon style="color:#ef4444">trending_down</mat-icon>
                <span><strong>{{ sorties() }}</strong> sorties</span>
              </div>
              <div class="stat-pill">
                <mat-icon style="color:#64748b">toggle_off</mat-icon>
                <span><strong>{{ inactifs() }}</strong> inactifs</span>
              </div>
            </div>

            <div class="table-card">
              <div class="table-toolbar">
                <mat-form-field class="search-field" appearance="outline" subscriptSizing="dynamic">
                  <mat-icon matPrefix>search</mat-icon>
                  <input matInput [(ngModel)]="searchValue" (ngModelChange)="applyFilter($event)"
                    placeholder="Rechercher un type…" />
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
                      <div class="sk" style="width:160px;height:14px"></div>
                      <div class="sk" style="width:200px;height:14px"></div>
                      <div class="sk" style="width:80px;height:22px;border-radius:999px"></div>
                      <div class="sk" style="width:70px;height:22px;border-radius:999px"></div>
                      <div class="sk" style="width:90px;height:30px;border-radius:4px"></div>
                    </div>
                  }
                } @else {
                  <table mat-table [dataSource]="dataSource" matSort class="hg-table">

                    <ng-container matColumnDef="libelle">
                      <th mat-header-cell *matHeaderCellDef mat-sort-header>Libellé</th>
                      <td mat-cell *matCellDef="let t" class="cell-main">{{ t.libelle }}</td>
                    </ng-container>

                    <ng-container matColumnDef="description">
                      <th mat-header-cell *matHeaderCellDef>Description</th>
                      <td mat-cell *matCellDef="let t" class="cell-muted">{{ t.description || '—' }}</td>
                    </ng-container>

                    <ng-container matColumnDef="nature">
                      <th mat-header-cell *matHeaderCellDef mat-sort-header>Nature</th>
                      <td mat-cell *matCellDef="let t">
                        @if (t.nature) {
                          <span class="chip chip-entree"><mat-icon class="chip-icon">trending_up</mat-icon>Entrée</span>
                        } @else {
                          <span class="chip chip-sortie"><mat-icon class="chip-icon">trending_down</mat-icon>Sortie</span>
                        }
                      </td>
                    </ng-container>

                    <ng-container matColumnDef="is_active">
                      <th mat-header-cell *matHeaderCellDef>Statut</th>
                      <td mat-cell *matCellDef="let t">
                        <span [class]="t.is_active ? 'chip chip-active' : 'chip chip-inactive'">
                          {{ t.is_active ? 'Actif' : 'Inactif' }}
                        </span>
                      </td>
                    </ng-container>

                    <ng-container matColumnDef="actions">
                      <th mat-header-cell *matHeaderCellDef>Actions</th>
                      <td mat-cell *matCellDef="let t" class="actions-cell">
                        <button mat-icon-button class="act-edit" (click)="openEdit(t)" matTooltip="Modifier">
                          <mat-icon>edit</mat-icon>
                        </button>
                        <button mat-icon-button class="act-toggle" (click)="toggleActive(t)"
                          [matTooltip]="t.is_active ? 'Désactiver' : 'Activer'">
                          <mat-icon>{{ t.is_active ? 'toggle_on' : 'toggle_off' }}</mat-icon>
                        </button>
                        <button mat-icon-button class="act-del" (click)="remove(t)" matTooltip="Supprimer">
                          <mat-icon>delete</mat-icon>
                        </button>
                      </td>
                    </ng-container>

                    <tr class="mat-row" *matNoDataRow>
                      <td [colSpan]="cols.length" class="empty-state">
                        <mat-icon class="empty-icon">search_off</mat-icon>
                        <p>Aucun type trouvé.</p>
                      </td>
                    </tr>
                    <tr mat-header-row *matHeaderRowDef="cols; sticky: true"></tr>
                    <tr mat-row *matRowDef="let row; columns: cols;" class="data-row"></tr>
                  </table>
                }
              </div>
              @if (!loading()) {
                <mat-paginator [pageSize]="15" [pageSizeOptions]="[15,30,50]" showFirstLastButtons></mat-paginator>
              }
            </div>

          </div>
        </mat-tab>

        <!-- ── Tab 2 : Devises (placeholder) ────────────────────── -->
        <mat-tab>
          <ng-template mat-tab-label>
            <mat-icon class="tab-icon">currency_exchange</mat-icon>
            Devises
          </ng-template>
          <div class="tab-content">
            <div class="placeholder-card">
              <mat-icon class="ph-icon">currency_exchange</mat-icon>
              <h3>Gestion des devises</h3>
              <p>Cette section sera disponible dans une prochaine version.</p>
            </div>
          </div>
        </mat-tab>

        <!-- ── Tab 3 : Unités (placeholder) ─────────────────────── -->
        <mat-tab>
          <ng-template mat-tab-label>
            <mat-icon class="tab-icon">straighten</mat-icon>
            Unités de mesure
          </ng-template>
          <div class="tab-content">
            <div class="placeholder-card">
              <mat-icon class="ph-icon">straighten</mat-icon>
              <h3>Unités de mesure</h3>
              <p>Cette section sera disponible dans une prochaine version.</p>
            </div>
          </div>
        </mat-tab>

        <!-- ── Tab 4 : Notifications (placeholder) ──────────────── -->
        <mat-tab>
          <ng-template mat-tab-label>
            <mat-icon class="tab-icon">notifications</mat-icon>
            Notifications
          </ng-template>
          <div class="tab-content">
            <div class="placeholder-card">
              <mat-icon class="ph-icon">notifications</mat-icon>
              <h3>Paramètres de notifications</h3>
              <p>Cette section sera disponible dans une prochaine version.</p>
            </div>
          </div>
        </mat-tab>

      </mat-tab-group>
    </div>
  `,
  styles: [`
    .page-wrapper { padding:1.5rem;max-width:1400px;margin:0 auto; }
    .page-header { display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;margin-bottom:1.5rem; }
    .header-left { display:flex;align-items:center;gap:1rem; }
    .page-icon { width:52px;height:52px;border-radius:14px;background:${C};display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .page-icon mat-icon { font-size:26px;width:26px;height:26px;color:#fff; }
    .header-text { display:flex;flex-direction:column;gap:2px; }
    .page-title { margin:0;font-size:1.4rem;font-weight:700;color:#0f172a;line-height:1.2; }
    .page-subtitle { font-size:0.82rem;color:#64748b; }

    .params-tabs { background:#fff;border-radius:16px;box-shadow:0 1px 3px rgba(0,0,0,.08); }
    ::ng-deep .params-tabs .mat-mdc-tab-header { border-bottom:1px solid #e2e8f0; }
    ::ng-deep .params-tabs .mdc-tab__text-label { display:flex;align-items:center;gap:6px;font-size:0.85rem;font-weight:600; }
    ::ng-deep .params-tabs .mat-mdc-tab.mdc-tab--active .mdc-tab__text-label { color:${C} !important; }
    ::ng-deep .params-tabs .mdc-tab-indicator__content--underline { border-color:${C} !important; }
    .tab-icon { font-size:18px;width:18px;height:18px; }

    .tab-content { padding:1.5rem; }

    .section-header { display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:1rem;margin-bottom:1.25rem; }
    .section-left { display:flex;flex-direction:column;gap:2px; }
    .section-title { margin:0;font-size:1.1rem;font-weight:700;color:#0f172a; }
    .section-sub { font-size:0.8rem;color:#64748b; }
    .btn-create { background:${C} !important;color:#fff !important;border-radius:10px !important; }

    .stats-row { display:flex;gap:.75rem;flex-wrap:wrap;margin-bottom:1.25rem; }
    .stat-pill { display:flex;align-items:center;gap:6px;background:#fff;border:1px solid #e2e8f0;border-radius:100px;padding:6px 14px;font-size:0.82rem;color:#374151;box-shadow:0 1px 2px rgba(0,0,0,.04); }
    .stat-pill mat-icon { font-size:16px;width:16px;height:16px; }

    .table-card { background:#f8fafc;border-radius:12px;border:1px solid #e2e8f0;overflow:hidden; }
    .table-toolbar { display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.75rem;padding:1rem 1.25rem;border-bottom:1px solid #e2e8f0;background:#fff; }
    .search-field { max-width:320px;width:100%; }
    .row-count { font-size:0.82rem;color:#64748b;white-space:nowrap; }
    .table-scroll { overflow-x:auto; }
    .hg-table { width:100%;min-width:600px; }

    ::ng-deep .hg-table .mat-mdc-header-row { background:${C} !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell { color:#fff !important;font-size:0.73rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;border-bottom:none !important;border-right:1px solid rgba(255,255,255,.15) !important;padding:0 12px !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell:last-child { border-right:none !important; }
    ::ng-deep .hg-table .mat-sort-header-arrow { color:rgba(255,255,255,.75) !important; }
    ::ng-deep .hg-table .mat-sort-header-container { color:#fff !important; }

    .data-row { height:52px;transition:background .12s; }
    .data-row:hover { background:#faf5ff !important; }
    .data-row:nth-child(even) { background:#fdf4ff; }
    ::ng-deep .hg-table .mat-mdc-cell { font-size:0.875rem;color:#1e293b;border:1px solid #d1d5db !important;padding:0 12px !important; }

    .cell-main { font-weight:600;color:#0f172a; }
    .cell-muted { color:#64748b;font-size:0.82rem; }

    .chip { display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:100px;font-size:0.72rem;font-weight:600; }
    .chip-icon { font-size:14px;width:14px;height:14px; }
    .chip-entree  { background:#dcfce7;color:#15803d; }
    .chip-sortie  { background:#fee2e2;color:#dc2626; }
    .chip-active  { background:#dcfce7;color:#15803d; }
    .chip-inactive { background:#f1f5f9;color:#64748b; }

    .actions-cell { display:flex;gap:4px;align-items:center;padding:4px 8px !important; }
    .act-edit   { color:#7c3aed !important; }
    .act-toggle { color:#f97316 !important; }
    .act-del    { color:#dc2626 !important; }

    .empty-state { text-align:center;padding:3rem 1rem; }
    .empty-icon { font-size:3rem;width:3rem;height:3rem;color:#cbd5e1;display:block;margin:0 auto 1rem; }
    .empty-state p { color:#94a3b8;margin:0; }

    .sk { background:linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%);background-size:200% 100%;animation:shimmer 1.4s infinite;border-radius:6px; }
    .sk-row { display:flex;align-items:center;gap:16px;padding:14px 16px;border-bottom:1px solid #f1f5f9;background:#fff; }
    @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
    ::ng-deep .mat-mdc-paginator { border-top:1px solid #e2e8f0;background:#fff; }

    .placeholder-card { display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1rem;padding:4rem 2rem;text-align:center;background:#f8fafc;border-radius:12px;border:2px dashed #e2e8f0;margin-top:1rem; }
    .ph-icon { font-size:3.5rem;width:3.5rem;height:3.5rem;color:#cbd5e1; }
    .placeholder-card h3 { margin:0;font-size:1.1rem;font-weight:600;color:#64748b; }
    .placeholder-card p { margin:0;font-size:0.85rem;color:#94a3b8; }
  `],
})
export class ParametresPageComponent implements OnInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort)      sort!: MatSort;

  private typeOpSvc = inject(TypeOperationService);
  private dialog    = inject(MatDialog);
  private toast     = inject(ToastrService);

  loading  = signal(true);
  typeOps  = signal<TypeOperation[]>([]);
  sk       = Array(5).fill(0);

  dataSource  = new MatTableDataSource<TypeOperation>([]);
  searchValue = '';
  cols        = ['libelle', 'description', 'nature', 'is_active', 'actions'];

  entrees  = computed(() => this.typeOps().filter(t => t.nature).length);
  sorties  = computed(() => this.typeOps().filter(t => !t.nature).length);
  inactifs = computed(() => this.typeOps().filter(t => !t.is_active).length);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.typeOpSvc.list().subscribe({
      next: (list) => {
        this.typeOps.set(list);
        this.dataSource.data = list;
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
    this.dialog.open(TypeOperationFormDialogComponent, { width: '520px', maxWidth: '95vw', data: null })
      .afterClosed().subscribe((r: TypeOperation) => {
        if (!r) return;
        this.typeOps.update(l => [r, ...l]);
        this.dataSource.data = this.typeOps();
        this.toast.success('Type créé');
      });
  }

  openEdit(t: TypeOperation): void {
    this.dialog.open(TypeOperationFormDialogComponent, { width: '520px', maxWidth: '95vw', data: t })
      .afterClosed().subscribe((r: TypeOperation) => {
        if (!r) return;
        this.typeOps.update(l => l.map(x => x.id === r.id ? r : x));
        this.dataSource.data = this.typeOps();
      });
  }

  toggleActive(t: TypeOperation): void {
    this.typeOpSvc.update(t.id, { is_active: !t.is_active }).pipe(
      switchMap(() => this.typeOpSvc.getOne(t.id))
    ).subscribe({
      next: (updated) => {
        this.typeOps.update(l => l.map(x => x.id === updated.id ? updated : x));
        this.dataSource.data = this.typeOps();
        this.toast.success(updated.is_active ? 'Type activé' : 'Type désactivé');
      },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }

  remove(t: TypeOperation): void {
    if (!confirm(`Supprimer le type « ${t.libelle} » ? Cette action est irréversible.`)) return;
    this.typeOpSvc.delete(t.id).subscribe({
      next: () => {
        this.typeOps.update(l => l.filter(x => x.id !== t.id));
        this.dataSource.data = this.typeOps();
        this.toast.success('Type supprimé');
      },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }
}
