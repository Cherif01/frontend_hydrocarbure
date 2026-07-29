import { Component, inject, signal, computed, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogModule, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { ToastrService } from 'ngx-toastr';
import { UserModuleService } from '../../../../../_shared/services/user-module.service';
import { UserService } from '../../../../../_shared/services/user.service';
import { ModuleService } from '../../../../../_shared/services/module.service';
import { UserModuleRecord, User, Module } from '../../../../../_shared/api/models';
import { forkJoin } from 'rxjs';

// ─── Dialog affectation module ────────────────────────────────────
@Component({
  selector: 'app-user-module-form-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, MatFormFieldModule,
            MatInputModule, MatSelectModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>assignment_ind</mat-icon></div>
      <div>
        <h2 mat-dialog-title>Nouvelle affectation module</h2>
        <p class="dlg-sub">Associer un utilisateur à un module système</p>
      </div>
    </div>
    <mat-dialog-content>
      @if (loadingLists()) {
        <div class="loading-center"><mat-spinner diameter="36"></mat-spinner></div>
      } @else {
        <form [formGroup]="form" class="form-col">
          <mat-form-field appearance="outline">
            <mat-label>Utilisateur *</mat-label>
            <mat-icon matPrefix>person</mat-icon>
            <mat-select formControlName="user_id">
              @for (u of users(); track u.id) {
                <mat-option [value]="u.id">{{ u.name }} — {{ u.telephone }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Module *</mat-label>
            <mat-icon matPrefix>extension</mat-icon>
            <mat-select formControlName="module_id">
              @for (m of modules(); track m.id) {
                <mat-option [value]="m.id">{{ m.name }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <p class="hint-txt">
            <mat-icon>info</mat-icon>
            Le code d'accès sera généré automatiquement par le serveur.
          </p>
        </form>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button mat-raised-button color="primary" (click)="submit()"
              [disabled]="form.invalid || saving() || loadingLists()">
        @if (saving()) { <mat-icon class="spin">sync</mat-icon> } @else { <mat-icon>assignment_ind</mat-icon> }
        Affecter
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
    .loading-center { display:flex;justify-content:center;padding:2rem;min-width:420px; }
    .hint-txt { display:flex;align-items:center;gap:6px;font-size:0.78rem;color:#64748b;margin:0; }
    .hint-txt mat-icon { font-size:1rem;width:1rem;height:1rem;color:#94a3b8; }
    .spin { animation:spin 1s linear infinite; }
    @keyframes spin { from{transform:rotate(0deg)}to{transform:rotate(360deg)} }
  `],
})
export class UserModuleFormDialogComponent implements OnInit {
  private fb        = inject(FormBuilder);
  private umSvc     = inject(UserModuleService);
  private userSvc   = inject(UserService);
  private modSvc    = inject(ModuleService);
  private dialogRef = inject(MatDialogRef<UserModuleFormDialogComponent>);
  private toast     = inject(ToastrService);

  saving       = signal(false);
  loadingLists = signal(true);
  users        = signal<User[]>([]);
  modules      = signal<Module[]>([]);

  form = this.fb.group({
    user_id:   [null as number | null, Validators.required],
    module_id: [null as number | null, Validators.required],
  });

  ngOnInit(): void {
    forkJoin({ users: this.userSvc.list(), modules: this.modSvc.list() }).subscribe({
      next: ({ users, modules }) => { this.users.set(users); this.modules.set(modules); this.loadingLists.set(false); },
      error: () => { this.toast.error('Erreur chargement des listes'); this.loadingLists.set(false); },
    });
  }

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;
    this.umSvc.create({ user_id: v.user_id!, module_id: v.module_id! }).subscribe({
      next: (r) => { this.toast.success('Affectation créée'); this.dialogRef.close(r); },
      error: (e) => { this.toast.error(e.message || 'Erreur'); this.saving.set(false); },
    });
  }
}

// ─── Page Affectations Modules ────────────────────────────────────
@Component({
  selector: 'app-user-modules-page',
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
          <div class="page-icon" style="background:#7c3aed"><mat-icon>assignment_ind</mat-icon></div>
          <div class="header-text">
            <h1 class="page-title">Affectations modules</h1>
            <span class="page-subtitle">
              @if (loading()) { Chargement... }
              @else { {{ records().length }} affectation{{ records().length !== 1 ? 's' : '' }} }
            </span>
          </div>
        </div>
        <button mat-raised-button color="primary" class="action-btn" (click)="openCreate()">
          <mat-icon>add</mat-icon><span class="btn-label">Nouvelle affectation</span>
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
            <input matInput [(ngModel)]="searchValue" (ngModelChange)="applyFilter($event)" placeholder="Rechercher…" />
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
                  <div class="sk" style="width:140px;height:14px"></div>
                  <div class="sk" style="width:90px;height:11px"></div>
                </div>
                <div class="sk" style="width:110px;height:20px;border-radius:6px"></div>
                <div class="sk" style="width:90px;height:14px"></div>
                <div class="sk" style="width:70px;height:22px;border-radius:999px"></div>
                <div class="sk" style="width:240px;height:30px;border-radius:4px"></div>
              </div>
            }
          } @else {
            <table mat-table [dataSource]="dataSource" matSort class="hg-table">

              <ng-container matColumnDef="user">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Utilisateur</th>
                <td mat-cell *matCellDef="let r">
                  <div class="cell-main">{{ r.user?.name || '—' }}</div>
                </td>
              </ng-container>

              <ng-container matColumnDef="module">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Module</th>
                <td mat-cell *matCellDef="let r">
                  <code class="mod-badge">{{ r.module?.name || '—' }}</code>
                </td>
              </ng-container>

              <ng-container matColumnDef="code_acces">
                <th mat-header-cell *matHeaderCellDef>Code d'accès</th>
                <td mat-cell *matCellDef="let r">
                  <div class="code-wrap">
                    @if (showCode()[r.id]) {
                      <code class="code-val">{{ r.code_acces }}</code>
                    } @else {
                      <span class="masked">••••••</span>
                    }
                    <button mat-icon-button class="eye-btn"
                            [matTooltip]="showCode()[r.id] ? 'Masquer' : 'Afficher'"
                            (click)="toggleCode(r.id)">
                      <mat-icon>{{ showCode()[r.id] ? 'visibility_off' : 'visibility' }}</mat-icon>
                    </button>
                  </div>
                </td>
              </ng-container>

              <ng-container matColumnDef="statut">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Statut</th>
                <td mat-cell *matCellDef="let r">
                  <span [class]="r.is_active ? 'chip chip-actif' : 'chip chip-inactif'">
                    {{ r.is_active ? 'Actif' : 'Inactif' }}
                  </span>
                </td>
              </ng-container>

              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Actions</th>
                <td mat-cell *matCellDef="let r" class="actions-cell">
                  <button mat-raised-button class="btn-actions" [matMenuTriggerFor]="umMenu">
                    <mat-icon>more_vert</mat-icon><span class="btn-action-label">Actions</span>
                  </button>
                  <mat-menu #umMenu="matMenu" xPosition="before">
                    <button mat-menu-item (click)="sendCode(r)">
                      <mat-icon class="mi-send">send</mat-icon><span>Envoyer code</span>
                    </button>
                    <button mat-menu-item (click)="toggleStatus(r)">
                      <mat-icon class="mi-toggle">swap_horiz</mat-icon><span>Changer statut</span>
                    </button>
                    <mat-divider></mat-divider>
                    <button mat-menu-item class="mi-del-item" (click)="remove(r)">
                      <mat-icon class="mi-del">delete</mat-icon><span>Supprimer</span>
                    </button>
                  </mat-menu>
                </td>
              </ng-container>

              <tr class="mat-row" *matNoDataRow>
                <td [colSpan]="cols.length" class="empty-state">
                  <mat-icon class="empty-icon">search_off</mat-icon>
                  <p>Aucune affectation trouvée.</p>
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
    .hg-table { width:100%;min-width:700px; }

    ::ng-deep .hg-table .mat-mdc-header-row { background:#1565c0 !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell { color:#fff !important;font-size:0.73rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;border-bottom:none !important;border-right:1px solid rgba(255,255,255,.15) !important;padding:0 12px !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell:last-child { border-right:none !important; }
    ::ng-deep .hg-table .mat-sort-header-arrow { color:rgba(255,255,255,.75) !important; }
    ::ng-deep .hg-table .mat-sort-header-container { color:#fff !important; }

    .data-row { height:60px;transition:background .12s; }
    .data-row:hover { background:#f5f3ff !important; }
    .data-row:nth-child(even) { background:#faf5ff; }
    ::ng-deep .hg-table .mat-mdc-cell { font-size:0.875rem;color:#1e293b;border:1px solid #d1d5db !important;padding:0 12px !important; }

    .cell-main { font-weight:600;font-size:0.85rem;color:#0f172a; }
    .mod-badge { background:#ede9fe;color:#6d28d9;padding:3px 8px;border-radius:6px;font-size:0.78rem;font-family:monospace;font-weight:600; }
    .code-wrap { display:flex;align-items:center;gap:4px; }
    .code-val { background:#f8fafc;color:#0f172a;padding:2px 8px;border-radius:4px;font-size:0.82rem;border:1px solid #e2e8f0; }
    .masked { color:#cbd5e1;letter-spacing:3px;font-size:1rem; }
    .eye-btn { width:28px;height:28px;line-height:28px; }
    .eye-btn mat-icon { font-size:1.1rem;width:1.1rem;height:1.1rem; }

    .chip { display:inline-flex;padding:3px 10px;border-radius:100px;font-size:0.72rem;font-weight:600;white-space:nowrap; }
    .chip-actif   { background:#dcfce7;color:#15803d; }
    .chip-inactif { background:#fee2e2;color:#dc2626; }

    .actions-cell { white-space:nowrap;display:flex;gap:4px;align-items:center;padding:8px 12px !important; }
    .btn-actions { background:#1565c0 !important;color:#fff !important;font-size:0.72rem !important;height:32px !important;line-height:32px !important;min-width:0 !important; }
    .btn-actions mat-icon { font-size:14px;width:14px;height:14px; }
    ::ng-deep .mi-send   { color:#1565c0 !important; }
    ::ng-deep .mi-toggle { color:#f97316 !important; }
    ::ng-deep .mi-del    { color:#dc3545 !important; }
    ::ng-deep .mi-del-item { color:#dc3545 !important; }
    ::ng-deep .mi-del-item .mdc-list-item__primary-text { color:#dc3545 !important; }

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
export class UserModulesPageComponent implements OnInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort)      sort!: MatSort;

  private svc    = inject(UserModuleService);
  private dialog = inject(MatDialog);
  private toast  = inject(ToastrService);

  loading  = signal(true);
  records  = signal<UserModuleRecord[]>([]);
  showCode = signal<Record<number, boolean>>({});
  sk       = Array(6).fill(0);

  dataSource  = new MatTableDataSource<UserModuleRecord>([]);
  searchValue = '';
  cols        = ['user', 'module', 'code_acces', 'statut', 'actions'];

  stats = computed(() => {
    const list = this.records();
    const actifs = list.filter(r => r.is_active).length;
    const usersUniques = new Set(list.map(r => r.user_id)).size;
    return [
      { label: 'Total affectations', value: list.length.toString(),          icon: 'assignment_ind', color: '#7c3aed' },
      { label: 'Actives',            value: actifs.toString(),               icon: 'check_circle',   color: '#10b981' },
      { label: 'Inactives',          value: (list.length - actifs).toString(), icon: 'cancel',       color: '#ef4444' },
      { label: 'Utilisateurs',       value: usersUniques.toString(),         icon: 'group',          color: '#3b82f6' },
    ];
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.svc.list().subscribe({
      next: (r) => {
        this.records.set(r);
        this.dataSource.data = r;
        this.loading.set(false);
        setTimeout(() => {
          this.dataSource.paginator = this.paginator;
          this.dataSource.sort      = this.sort;
        });
      },
      error: (e) => { this.toast.error(e.message || 'Erreur chargement'); this.loading.set(false); },
    });
  }

  applyFilter(v: string): void { this.dataSource.filter = v.trim().toLowerCase(); }
  clearSearch(): void { this.searchValue = ''; this.applyFilter(''); }

  toggleCode(id: number): void {
    this.showCode.update(s => ({ ...s, [id]: !s[id] }));
  }

  openCreate(): void {
    this.dialog.open(UserModuleFormDialogComponent, { width: '480px', maxWidth: '95vw' })
      .afterClosed().subscribe(r => { if (r) this.load(); });
  }

  toggleStatus(record: UserModuleRecord): void {
    this.svc.switchStatus(record.id).subscribe({
      next: (updated) => {
        this.records.update(list => list.map(r => r.id === updated.id ? updated : r));
        this.dataSource.data = this.records();
        this.toast.success('Statut mis à jour');
      },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }

  sendCode(record: UserModuleRecord): void {
    this.svc.sendAccessCode(record.id).subscribe({
      next: () => this.toast.success('Code d\'accès envoyé'),
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }

  remove(record: UserModuleRecord): void {
    if (!confirm(`Supprimer l'affectation module de « ${record.user?.name} » ?`)) return;
    this.svc.delete(record.id).subscribe({
      next: () => {
        this.records.update(list => list.filter(r => r.id !== record.id));
        this.dataSource.data = this.records();
        this.toast.success('Affectation supprimée');
      },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }
}
