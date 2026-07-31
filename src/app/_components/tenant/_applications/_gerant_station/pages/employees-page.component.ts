import { Component, inject, signal, computed, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogModule, MatDialog, MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { ToastrService } from 'ngx-toastr';
import { EmployeeService } from '../../../../../_shared/services/employee.service';
import { RhPostService } from '../../../../../_shared/services/rh-post.service';
import { Employee, Post, CreateEmployeePayload } from '../../../../../_shared/api/models';
import { GnfPipe } from '../../../../../_shared/pipes/gnf.pipe';

// ─── Dialog employé ────────────────────────────────────────────────
@Component({
  selector: 'app-employee-form-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatDialogModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatButtonModule, MatIconModule,
  ],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>badge</mat-icon></div>
      <div>
        <h2 mat-dialog-title>{{ data ? 'Modifier l\'employé' : 'Nouvel employé' }}</h2>
        <p class="dlg-sub">{{ data ? 'Modifiez les informations' : 'Créez un nouvel employé' }}</p>
      </div>
    </div>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Nom complet *</mat-label>
          <mat-icon matPrefix>person</mat-icon>
          <input matInput formControlName="name" placeholder="Ex: Alpha Diallo" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Téléphone *</mat-label>
          <mat-icon matPrefix>phone</mat-icon>
          <input matInput formControlName="telephone" placeholder="Ex: 620 000 000" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Poste</mat-label>
          <mat-icon matPrefix>work</mat-icon>
          <mat-select formControlName="post_id">
            <mat-option [value]="null">— Aucun —</mat-option>
            @for (p of posts(); track p.id) {
              <mat-option [value]="p.id">{{ p.libelle }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Adresse</mat-label>
          <mat-icon matPrefix>place</mat-icon>
          <input matInput formControlName="adresse" placeholder="Ex: Quartier Madina, Conakry" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Salaire de base (GNF)</mat-label>
          <mat-icon matPrefix>payments</mat-icon>
          <input matInput formControlName="salaire_base" type="number" placeholder="Ex: 2000000" />
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button mat-raised-button color="primary" (click)="submit()" [disabled]="form.invalid || saving()">
        @if (saving()) { <mat-icon class="spin">sync</mat-icon> } @else { <mat-icon>save</mat-icon> }
        {{ data ? 'Enregistrer' : 'Créer l\'employé' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dlg-header { display:flex;align-items:center;gap:12px;padding:20px 24px 0; }
    .dlg-icon { width:44px;height:44px;border-radius:12px;background:#e8f5e9;display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .dlg-icon mat-icon { color:#388e3c; }
    h2[mat-dialog-title] { margin:0;font-size:1.1rem;font-weight:700;color:#0f172a; }
    .dlg-sub { margin:2px 0 0;font-size:0.78rem;color:#64748b; }
    .form-grid { display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;min-width:500px;padding-top:12px; }
    .span2 { grid-column:span 2; }
    mat-form-field { width:100%; }
    .spin { animation:spin 1s linear infinite; }
    @keyframes spin { from{transform:rotate(0deg)}to{transform:rotate(360deg)} }
  `],
})
export class EmployeeFormDialogComponent implements OnInit {
  private fb        = inject(FormBuilder);
  private empSvc    = inject(EmployeeService);
  private postSvc   = inject(RhPostService);
  private dialogRef = inject(MatDialogRef<EmployeeFormDialogComponent>);
  private toast     = inject(ToastrService);
  data              = inject(MAT_DIALOG_DATA) as Employee | null;

  saving = signal(false);
  posts  = signal<Post[]>([]);

  form = this.fb.group({
    name:        [this.data?.name ?? '',              Validators.required],
    telephone:   [this.data?.telephone ?? '',         Validators.required],
    post_id:     [this.data?.post_id ?? null],
    adresse:     [this.data?.adresse ?? ''],
    salaire_base:[this.data?.salaire_base ?? null],
  });

  ngOnInit(): void {
    this.postSvc.list().subscribe({
      next: (p) => this.posts.set(p),
      error: ()  => {},
    });
  }

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;
    const payload: CreateEmployeePayload = {
      name:        v.name!,
      telephone:   v.telephone!,
      post_id:     v.post_id ? Number(v.post_id) : undefined,
      adresse:     v.adresse  || undefined,
      salaire_base:v.salaire_base ? Number(v.salaire_base) : undefined,
    };
    const req = this.data
      ? this.empSvc.update(this.data.id, payload).pipe(switchMap(() => this.empSvc.getOne(this.data!.id)))
      : this.empSvc.create(payload).pipe(switchMap(e => this.empSvc.getOne(e.id)));
    req.subscribe({
      next: (e) => {
        this.toast.success(this.data ? 'Employé modifié' : 'Employé créé');
        this.dialogRef.close(e);
      },
      error: (e) => { this.toast.error(e.message || 'Erreur'); this.saving.set(false); },
    });
  }
}

// ─── Page Employés ─────────────────────────────────────────────────
@Component({
  selector: 'app-employees-page',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatTableModule, MatPaginatorModule, MatSortModule,
    MatButtonModule, MatIconModule, MatDialogModule,
    MatFormFieldModule, MatInputModule, MatTooltipModule,
    MatMenuModule, MatDividerModule,
    GnfPipe,
  ],
  template: `
    <div class="page-wrapper">

      <div class="page-header">
        <div class="header-left">
          <div class="page-icon" style="background:#388e3c"><mat-icon>badge</mat-icon></div>
          <div class="header-text">
            <h1 class="page-title">Employés</h1>
            <span class="page-subtitle">
              @if (loading()) { Chargement... }
              @else { {{ employees().length }} employé{{ employees().length !== 1 ? 's' : '' }} }
            </span>
          </div>
        </div>
        <button mat-raised-button color="primary" class="action-btn" (click)="openCreate()">
          <mat-icon>person_add</mat-icon><span class="btn-label">Nouvel employé</span>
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
            <input matInput [(ngModel)]="searchValue" (ngModelChange)="applyFilter($event)" placeholder="Rechercher un employé…" />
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
                <div class="sk" style="width:40px;height:40px;border-radius:50%"></div>
                <div class="sk-info">
                  <div class="sk" style="width:160px;height:14px"></div>
                  <div class="sk" style="width:100px;height:11px"></div>
                </div>
                <div class="sk-info">
                  <div class="sk" style="width:100px;height:14px"></div>
                  <div class="sk" style="width:80px;height:11px"></div>
                </div>
                <div class="sk" style="width:110px;height:14px"></div>
                <div class="sk" style="width:90px;height:14px"></div>
                <div class="sk" style="width:70px;height:22px;border-radius:999px"></div>
                <div class="sk" style="width:100px;height:30px;border-radius:4px"></div>
              </div>
            }
          } @else {
            <table mat-table [dataSource]="dataSource" matSort class="hg-table">

              <ng-container matColumnDef="nom">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Nom</th>
                <td mat-cell *matCellDef="let e">
                  <div class="avatar-cell">
                    @if (e.avatar_url) {
                      <img class="avatar-img" [src]="e.avatar_url" [alt]="e.name" />
                    } @else {
                      <div class="avatar-placeholder"><mat-icon>person</mat-icon></div>
                    }
                    <span class="cell-main">{{ e.name }}</span>
                  </div>
                </td>
              </ng-container>

              <ng-container matColumnDef="poste">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Poste</th>
                <td mat-cell *matCellDef="let e">
                  @if (e.post) {
                    <span class="post-badge">{{ e.post.libelle }}</span>
                  } @else {
                    <span class="cell-muted">—</span>
                  }
                </td>
              </ng-container>

              <ng-container matColumnDef="telephone">
                <th mat-header-cell *matHeaderCellDef>Téléphone</th>
                <td mat-cell *matCellDef="let e" class="cell-main">{{ e.telephone }}</td>
              </ng-container>

              <ng-container matColumnDef="adresse">
                <th mat-header-cell *matHeaderCellDef>Adresse</th>
                <td mat-cell *matCellDef="let e" class="cell-muted">{{ e.adresse || '—' }}</td>
              </ng-container>

              <ng-container matColumnDef="salaire">
                <th mat-header-cell *matHeaderCellDef class="align-right">Salaire de base</th>
                <td mat-cell *matCellDef="let e" class="align-right cell-muted">
                  {{ e.salaire_base ? (e.salaire_base | gnf) : '—' }}
                </td>
              </ng-container>

              <ng-container matColumnDef="statut">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Statut</th>
                <td mat-cell *matCellDef="let e">
                  <span [class]="e.is_active ? 'chip chip-actif' : 'chip chip-inactif'">
                    {{ e.is_active ? 'Actif' : 'Inactif' }}
                  </span>
                </td>
              </ng-container>

              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Actions</th>
                <td mat-cell *matCellDef="let e" class="actions-cell">
                  <button mat-raised-button class="btn-actions" [matMenuTriggerFor]="empMenu">
                    <mat-icon>more_vert</mat-icon><span class="btn-action-label">Actions</span>
                  </button>
                  <mat-menu #empMenu="matMenu" xPosition="before">
                    <button mat-menu-item (click)="openEdit(e)">
                      <mat-icon class="mi-edit">edit</mat-icon><span>Modifier</span>
                    </button>
                    <button mat-menu-item (click)="toggleStatus(e)">
                      <mat-icon class="mi-toggle">swap_horiz</mat-icon><span>Changer statut</span>
                    </button>
                    <mat-divider></mat-divider>
                    <button mat-menu-item class="mi-del-item" (click)="remove(e)">
                      <mat-icon class="mi-del">delete</mat-icon><span>Supprimer</span>
                    </button>
                  </mat-menu>
                </td>
              </ng-container>

              <tr class="mat-row" *matNoDataRow>
                <td [colSpan]="cols.length" class="empty-state">
                  <mat-icon class="empty-icon">search_off</mat-icon>
                  <p>Aucun employé trouvé.</p>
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
    .hg-table { width:100%;min-width:900px; }

    ::ng-deep .hg-table .mat-mdc-header-row { background:#388e3c !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell { color:#fff !important;font-size:0.73rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;border-bottom:none !important;border-right:1px solid rgba(255,255,255,.15) !important;padding:0 12px !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell:last-child { border-right:none !important; }
    ::ng-deep .hg-table .mat-sort-header-arrow { color:rgba(255,255,255,.75) !important; }
    ::ng-deep .hg-table .mat-sort-header-container { color:#fff !important; }

    .data-row { height:60px;transition:background .12s; }
    .data-row:hover { background:#e8f5e9 !important; }
    .data-row:nth-child(even) { background:#f1f8e9; }
    ::ng-deep .hg-table .mat-mdc-cell { font-size:0.875rem;color:#1e293b;border:1px solid #d1d5db !important;padding:0 12px !important; }

    .avatar-cell { display:flex;align-items:center;gap:10px; }
    .avatar-img { width:36px;height:36px;border-radius:50%;object-fit:cover;border:2px solid #e8f5e9; }
    .avatar-placeholder { width:36px;height:36px;border-radius:50%;background:#e8f5e9;display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .avatar-placeholder mat-icon { font-size:20px;width:20px;height:20px;color:#388e3c; }

    .post-badge { background:#e8f5e9;color:#2e7d32;padding:3px 8px;border-radius:6px;font-size:0.78rem;font-weight:600; }
    .align-right { text-align:right !important; }
    .cell-main { font-weight:600;font-size:0.85rem;color:#0f172a; }
    .cell-sub  { font-size:0.75rem;color:#94a3b8; }
    .cell-muted { color:#64748b;font-size:0.82rem; }

    .chip { display:inline-flex;padding:3px 10px;border-radius:100px;font-size:0.72rem;font-weight:600;white-space:nowrap; }
    .chip-actif   { background:#dcfce7;color:#15803d; }
    .chip-inactif { background:#fee2e2;color:#dc2626; }

    .actions-cell { white-space:nowrap;display:flex;gap:4px;align-items:center;padding:8px 12px !important; }
    .btn-actions { background:#388e3c !important;color:#fff !important;font-size:0.72rem !important;height:32px !important;line-height:32px !important;min-width:0 !important; }
    .btn-actions mat-icon { font-size:14px;width:14px;height:14px; }
    ::ng-deep .mi-edit   { color:#198754 !important; }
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
export class EmployeesPageComponent implements OnInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort)      sort!: MatSort;

  private empSvc  = inject(EmployeeService);
  private postSvc = inject(RhPostService);
  private dialog  = inject(MatDialog);
  private toast   = inject(ToastrService);

  loading   = signal(true);
  employees = signal<Employee[]>([]);
  posts     = signal<Post[]>([]);
  sk        = Array(6).fill(0);

  dataSource  = new MatTableDataSource<Employee>([]);
  searchValue = '';
  cols        = ['nom', 'poste', 'telephone', 'adresse', 'salaire', 'statut', 'actions'];

  stats = computed(() => {
    const list = this.employees();
    const postIds = new Set(list.map(e => e.post_id).filter(id => id != null));
    return [
      { label: 'Total employés',    value: list.length.toString(),                          icon: 'badge',         color: '#388e3c' },
      { label: 'Actifs',            value: list.filter(e => e.is_active).length.toString(), icon: 'check_circle',  color: '#10b981' },
      { label: 'Inactifs',          value: list.filter(e => !e.is_active).length.toString(),icon: 'cancel',        color: '#ef4444' },
      { label: 'Postes distincts',  value: postIds.size.toString(),                         icon: 'work',          color: '#f97316' },
    ];
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    forkJoin({
      employees: this.empSvc.list(),
      posts:     this.postSvc.list(),
    }).subscribe({
      next: ({ employees, posts }) => {
        this.employees.set(employees);
        this.posts.set(posts);
        this.dataSource.data = employees;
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
    this.dialog.open(EmployeeFormDialogComponent, { width: '560px', maxWidth: '95vw', data: null })
      .afterClosed().subscribe((e: Employee | undefined) => {
        if (!e) return;
        this.employees.update(l => [e, ...l]);
        this.dataSource.data = this.employees();
      });
  }

  openEdit(employee: Employee): void {
    this.dialog.open(EmployeeFormDialogComponent, { width: '560px', maxWidth: '95vw', data: employee })
      .afterClosed().subscribe((e: Employee | undefined) => {
        if (!e) return;
        this.employees.update(l => l.map(x => x.id === e.id ? e : x));
        this.dataSource.data = this.employees();
      });
  }

  toggleStatus(employee: Employee): void {
    this.empSvc.update(employee.id, { is_active: !employee.is_active }).subscribe({
      next: (u) => {
        this.employees.update(l => l.map(e => e.id === u.id ? u : e));
        this.dataSource.data = this.employees();
        this.toast.success('Statut mis à jour');
      },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }

  remove(employee: Employee): void {
    if (!confirm(`Supprimer l'employé « ${employee.name} » ?`)) return;
    this.empSvc.delete(employee.id).subscribe({
      next: () => {
        this.employees.update(l => l.filter(e => e.id !== employee.id));
        this.dataSource.data = this.employees();
        this.toast.success('Employé supprimé');
      },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }
}
