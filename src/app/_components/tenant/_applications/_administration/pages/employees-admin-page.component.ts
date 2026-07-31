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
import { StationService } from '../../../../../_shared/services/station.service';
import { Employee, Post, Station, CreateEmployeePayload } from '../../../../../_shared/api/models';
import { GnfPipe } from '../../../../../_shared/pipes/gnf.pipe';

const C = '#0f766e';

interface EmployeeDialogData {
  employee: Employee | null;
  posts: Post[];
  stations: Station[];
}

// ─── Dialog Employé ──────────────────────────────────────────────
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
        <h2 mat-dialog-title>{{ data.employee ? 'Modifier l\'employé' : 'Nouvel employé' }}</h2>
        <p class="dlg-sub">{{ data.employee ? 'Modifiez les informations' : 'Enregistrez un nouvel employé dans l\'entreprise' }}</p>
      </div>
    </div>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">

        <mat-form-field appearance="outline" class="span2">
          <mat-label>Nom complet *</mat-label>
          <mat-icon matPrefix>person</mat-icon>
          <input matInput formControlName="name" placeholder="Ex: Mamadou Diallo" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Téléphone *</mat-label>
          <mat-icon matPrefix>phone</mat-icon>
          <input matInput formControlName="telephone" placeholder="Ex: 620000000" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Poste</mat-label>
          <mat-icon matPrefix>work</mat-icon>
          <mat-select formControlName="post_id">
            <mat-option [value]="null">— Aucun poste —</mat-option>
            @for (p of data.posts; track p.id) {
              <mat-option [value]="p.id">{{ p.libelle }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Station rattachée</mat-label>
          <mat-icon matPrefix>local_gas_station</mat-icon>
          <mat-select formControlName="station_id">
            <mat-option [value]="null">— Entreprise (aucune station) —</mat-option>
            @for (s of data.stations; track s.id) {
              <mat-option [value]="s.id">{{ s.libelle }} ({{ s.reference }})</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="span2">
          <mat-label>Adresse</mat-label>
          <mat-icon matPrefix>home</mat-icon>
          <input matInput formControlName="adresse" placeholder="Ex: Quartier Madina, Conakry" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Salaire de base (GNF)</mat-label>
          <mat-icon matPrefix>payments</mat-icon>
          <input matInput formControlName="salaire_base" type="number" placeholder="Ex: 1500000" />
          <span matSuffix>GNF</span>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Statut</mat-label>
          <mat-icon matPrefix>toggle_on</mat-icon>
          <mat-select formControlName="is_active">
            <mat-option [value]="true">Actif</mat-option>
            <mat-option [value]="false">Inactif</mat-option>
          </mat-select>
        </mat-form-field>

      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button mat-raised-button color="primary" (click)="submit()" [disabled]="form.invalid || saving()">
        @if (saving()) { <mat-icon class="spin">sync</mat-icon> } @else { <mat-icon>save</mat-icon> }
        {{ data.employee ? 'Enregistrer' : 'Créer l\'employé' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dlg-header { display:flex;align-items:center;gap:12px;padding:20px 24px 0; }
    .dlg-icon { width:44px;height:44px;border-radius:12px;background:#ccfbf1;display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .dlg-icon mat-icon { color:${C}; }
    h2[mat-dialog-title] { margin:0;font-size:1.1rem;font-weight:700;color:#0f172a; }
    .dlg-sub { margin:2px 0 0;font-size:0.78rem;color:#64748b; }
    .form-grid { display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;min-width:520px;padding-top:12px; }
    .span2 { grid-column:span 2; }
    mat-form-field { width:100%; }
    .spin { animation:spin 1s linear infinite; }
    @keyframes spin { from{transform:rotate(0deg)}to{transform:rotate(360deg)} }
  `],
})
export class EmployeeAdminFormDialogComponent {
  private fb       = inject(FormBuilder);
  private empSvc   = inject(EmployeeService);
  private dialogRef = inject(MatDialogRef<EmployeeAdminFormDialogComponent>);
  private toast    = inject(ToastrService);
  data             = inject(MAT_DIALOG_DATA) as EmployeeDialogData;

  saving = signal(false);
  e = this.data.employee;

  form = this.fb.group({
    name:        [this.e?.name ?? '',      Validators.required],
    telephone:   [this.e?.telephone ?? '', Validators.required],
    post_id:     [this.e?.post_id ?? null],
    station_id:  [this.e?.station_id ?? null],
    adresse:     [this.e?.adresse ?? ''],
    salaire_base:[this.e?.salaire_base ?? null],
    is_active:   [this.e?.is_active ?? true],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;

    const payload: CreateEmployeePayload = {
      name:        v.name!,
      telephone:   v.telephone!,
      post_id:     v.post_id ?? undefined,
      station_id:  v.station_id ?? undefined,
      adresse:     v.adresse || undefined,
      salaire_base: v.salaire_base ? Number(v.salaire_base) : undefined,
      is_active:   v.is_active as boolean,
    };

    const req$ = this.e
      ? this.empSvc.update(this.e.id, payload).pipe(
          switchMap(() => this.empSvc.getOne(this.e!.id))
        )
      : this.empSvc.create(payload).pipe(
          switchMap(created => this.empSvc.getOne(created.id))
        );

    req$.subscribe({
      next: (emp) => {
        if (this.e) this.toast.success('Employé modifié');
        this.dialogRef.close(emp);
      },
      error: (err) => { this.toast.error(err.message || 'Erreur'); this.saving.set(false); },
    });
  }
}

// ─── Page Employés (Admin) ───────────────────────────────────────
@Component({
  selector: 'app-employees-admin-page',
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
          <div class="page-icon"><mat-icon>badge</mat-icon></div>
          <div class="header-text">
            <h1 class="page-title">Employés</h1>
            <span class="page-subtitle">
              @if (loading()) { Chargement... }
              @else { {{ employees().length }} employé{{ employees().length !== 1 ? 's' : '' }} }
            </span>
          </div>
        </div>
        <button mat-raised-button class="btn-create" (click)="openCreate()">
          <mat-icon>person_add</mat-icon><span class="btn-label">Nouvel employé</span>
        </button>
      </div>

      <!-- Stats -->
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

      <!-- Table -->
      <div class="table-card">
        <div class="table-toolbar">
          <mat-form-field class="search-field" appearance="outline" subscriptSizing="dynamic">
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="searchValue" (ngModelChange)="applyFilter($event)"
              placeholder="Rechercher un employé…" />
            @if (searchValue) {
              <button matSuffix mat-icon-button (click)="clearSearch()"><mat-icon>close</mat-icon></button>
            }
          </mat-form-field>
          <div class="filter-pills">
            <button [class.pill-active]="scopeFilter === ''"      (click)="setScope('')"      class="pill">Tous</button>
            <button [class.pill-active]="scopeFilter === 'company'" (click)="setScope('company')" class="pill pill-t">Entreprise</button>
            <button [class.pill-active]="scopeFilter === 'station'" (click)="setScope('station')" class="pill pill-s">Stations</button>
          </div>
          <span class="row-count">{{ dataSource.filteredData.length }} résultat{{ dataSource.filteredData.length !== 1 ? 's' : '' }}</span>
        </div>

        <div class="table-scroll">
          @if (loading()) {
            @for (_ of sk; track $index) {
              <div class="sk-row">
                <div class="sk" style="width:140px;height:14px"></div>
                <div class="sk" style="width:100px;height:14px"></div>
                <div class="sk" style="width:90px;height:14px"></div>
                <div class="sk" style="width:110px;height:14px"></div>
                <div class="sk" style="width:90px;height:22px;border-radius:999px"></div>
                <div class="sk" style="width:70px;height:22px;border-radius:999px"></div>
                <div class="sk" style="width:90px;height:30px;border-radius:4px"></div>
              </div>
            }
          } @else {
            <table mat-table [dataSource]="dataSource" matSort class="hg-table">

              <ng-container matColumnDef="name">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Nom</th>
                <td mat-cell *matCellDef="let e" class="cell-main">{{ e.name }}</td>
              </ng-container>

              <ng-container matColumnDef="telephone">
                <th mat-header-cell *matHeaderCellDef>Téléphone</th>
                <td mat-cell *matCellDef="let e" class="cell-muted">{{ e.telephone }}</td>
              </ng-container>

              <ng-container matColumnDef="post">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Poste</th>
                <td mat-cell *matCellDef="let e">
                  @if (postName(e.post_id)) {
                    <span class="post-badge">{{ postName(e.post_id) }}</span>
                  } @else {
                    <span class="cell-muted">—</span>
                  }
                </td>
              </ng-container>

              <ng-container matColumnDef="scope">
                <th mat-header-cell *matHeaderCellDef>Affectation</th>
                <td mat-cell *matCellDef="let e">
                  @if (e.station_id) {
                    <span class="scope-station">
                      <mat-icon class="scope-icon">local_gas_station</mat-icon>
                      {{ stationName(e.station_id) }}
                    </span>
                  } @else {
                    <span class="scope-company">
                      <mat-icon class="scope-icon">business</mat-icon>
                      Entreprise
                    </span>
                  }
                </td>
              </ng-container>

              <ng-container matColumnDef="salaire_base">
                <th mat-header-cell *matHeaderCellDef class="align-right">Salaire base</th>
                <td mat-cell *matCellDef="let e" class="align-right cell-muted">
                  {{ e.salaire_base ? (e.salaire_base | gnf) : '—' }}
                </td>
              </ng-container>

              <ng-container matColumnDef="is_active">
                <th mat-header-cell *matHeaderCellDef>Statut</th>
                <td mat-cell *matCellDef="let e">
                  <span [class]="e.is_active ? 'chip chip-actif' : 'chip chip-inactif'">
                    {{ e.is_active ? 'Actif' : 'Inactif' }}
                  </span>
                </td>
              </ng-container>

              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Actions</th>
                <td mat-cell *matCellDef="let e" class="actions-cell">
                  <button mat-raised-button class="btn-actions" [matMenuTriggerFor]="eMenu">
                    <mat-icon>more_vert</mat-icon><span class="btn-action-label">Actions</span>
                  </button>
                  <mat-menu #eMenu="matMenu" xPosition="before">
                    <button mat-menu-item (click)="openEdit(e)">
                      <mat-icon class="mi-edit">edit</mat-icon><span>Modifier</span>
                    </button>
                    <button mat-menu-item (click)="toggleActive(e)">
                      <mat-icon class="mi-toggle">{{ e.is_active ? 'toggle_off' : 'toggle_on' }}</mat-icon>
                      <span>{{ e.is_active ? 'Désactiver' : 'Activer' }}</span>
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
          <mat-paginator [pageSize]="15" [pageSizeOptions]="[15,30,50]" showFirstLastButtons></mat-paginator>
        }
      </div>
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
    .btn-create { background:${C} !important;color:#fff !important;border-radius:10px !important; }

    .stats-grid { display:grid;grid-template-columns:repeat(4,1fr);gap:1rem;margin-bottom:1.5rem; }
    @media(max-width:1024px){ .stats-grid{grid-template-columns:repeat(2,1fr);} }

    .stat-card { background:#fff;border-radius:16px;box-shadow:0 1px 3px rgba(0,0,0,.08);padding:1.25rem;display:flex;flex-direction:row;align-items:flex-start;gap:1rem;transition:box-shadow .15s; }
    .stat-card:hover { box-shadow:0 4px 12px rgba(0,0,0,.1); }
    .stat-icon-wrap { width:46px;height:46px;border-radius:12px;display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .stat-icon-wrap mat-icon { font-size:22px;width:22px;height:22px; }
    .stat-body { display:flex;flex-direction:column;gap:2px; }
    .stat-value { font-size:1.75rem;font-weight:700;color:#0f172a;line-height:1.1; }
    .stat-label { font-size:0.78rem;color:#64748b;font-weight:500; }

    .table-card { background:#fff;border-radius:16px;box-shadow:0 1px 3px rgba(0,0,0,.08);overflow:hidden; }
    .table-toolbar { display:flex;align-items:center;flex-wrap:wrap;gap:.75rem;padding:1rem 1.5rem;border-bottom:1px solid #f1f5f9; }
    .search-field { max-width:280px;width:100%; }
    .row-count { font-size:0.82rem;color:#64748b;white-space:nowrap; }
    .table-scroll { overflow-x:auto; }
    .hg-table { width:100%;min-width:820px; }

    .filter-pills { display:flex;gap:4px;flex-wrap:wrap; }
    .pill { border:1px solid #e2e8f0;background:#fff;color:#64748b;padding:4px 12px;border-radius:100px;font-size:0.75rem;font-weight:600;cursor:pointer;transition:all .15s; }
    .pill:hover { background:#f8fafc; }
    .pill-active { background:${C} !important;color:#fff !important;border-color:${C} !important; }
    .pill-t { border-color:#a7f3d0;color:#047857; }
    .pill-t.pill-active { background:#047857 !important;border-color:#047857 !important; }
    .pill-s { border-color:#bfdbfe;color:#1d4ed8; }
    .pill-s.pill-active { background:#1d4ed8 !important;border-color:#1d4ed8 !important; }

    ::ng-deep .hg-table .mat-mdc-header-row { background:${C} !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell { color:#fff !important;font-size:0.73rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;border-bottom:none !important;border-right:1px solid rgba(255,255,255,.15) !important;padding:0 12px !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell:last-child { border-right:none !important; }
    ::ng-deep .hg-table .mat-sort-header-arrow { color:rgba(255,255,255,.75) !important; }
    ::ng-deep .hg-table .mat-sort-header-container { color:#fff !important; }

    .data-row { height:60px;transition:background .12s; }
    .data-row:hover { background:#f0fdfa !important; }
    .data-row:nth-child(even) { background:#f9fafb; }
    ::ng-deep .hg-table .mat-mdc-cell { font-size:0.875rem;color:#1e293b;border:1px solid #d1d5db !important;padding:0 12px !important; }

    .align-right { text-align:right !important; }
    .cell-main { font-weight:600;color:#0f172a; }
    .cell-muted { color:#64748b;font-size:0.82rem; }

    .post-badge { background:#f0fdf4;color:#16a34a;border:1px solid #86efac;padding:2px 10px;border-radius:100px;font-size:0.72rem;font-weight:600; }

    .scope-station,.scope-company { display:flex;align-items:center;gap:4px;font-size:0.8rem;font-weight:500; }
    .scope-station { color:#1d4ed8; }
    .scope-company { color:#047857; }
    .scope-icon { font-size:14px;width:14px;height:14px; }

    .chip { display:inline-flex;padding:3px 10px;border-radius:100px;font-size:0.72rem;font-weight:600; }
    .chip-actif   { background:#dcfce7;color:#15803d; }
    .chip-inactif { background:#f1f5f9;color:#64748b; }

    .actions-cell { white-space:nowrap;display:flex;gap:4px;align-items:center;padding:8px 12px !important; }
    .btn-actions { background:${C} !important;color:#fff !important;font-size:0.72rem !important;height:32px !important;line-height:32px !important;min-width:0 !important; }
    .btn-actions mat-icon { font-size:14px;width:14px;height:14px; }
    ::ng-deep .mi-edit   { color:#0f766e !important; }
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
    @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
    ::ng-deep .mat-mdc-paginator { border-top:1px solid #f1f5f9;background:#fff; }

    @media(max-width:768px){
      .page-wrapper { padding:1rem; }
      .page-title { font-size:1.1rem; }
      .btn-label { display:none; }
      .btn-action-label { display:none; }
    }
  `],
})
export class EmployeesAdminPageComponent implements OnInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort)      sort!: MatSort;

  private empSvc      = inject(EmployeeService);
  private postSvc     = inject(RhPostService);
  private stationSvc  = inject(StationService);
  private dialog      = inject(MatDialog);
  private toast       = inject(ToastrService);

  loading   = signal(true);
  employees = signal<Employee[]>([]);
  posts     = signal<Post[]>([]);
  stations  = signal<Station[]>([]);
  sk        = Array(6).fill(0);

  dataSource  = new MatTableDataSource<Employee>([]);
  searchValue = '';
  scopeFilter = '';
  cols        = ['name', 'telephone', 'post', 'scope', 'salaire_base', 'is_active', 'actions'];

  private postMap    = computed(() => Object.fromEntries(this.posts().map(p => [p.id, p])));
  private stationMap = computed(() => Object.fromEntries(this.stations().map(s => [s.id, s])));

  postName    = (id?: number | null) => id ? (this.postMap()[id]?.libelle ?? `#${id}`) : null;
  stationName = (id?: number | null) => id ? (this.stationMap()[id]?.libelle ?? `#${id}`) : null;

  stats = computed(() => {
    const list    = this.employees();
    const actifs  = list.filter(e => e.is_active).length;
    const company = list.filter(e => !e.station_id).length;
    const station = list.filter(e => !!e.station_id).length;
    return [
      { label: 'Total employés',  value: String(list.length), icon: 'badge',             color: C         },
      { label: 'Actifs',          value: String(actifs),       icon: 'check_circle',      color: '#10b981' },
      { label: 'Entreprise',      value: String(company),      icon: 'business',          color: '#047857' },
      { label: 'En station',      value: String(station),      icon: 'local_gas_station', color: '#1d4ed8' },
    ];
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    forkJoin({
      employees: this.empSvc.list(),
      posts:     this.postSvc.list(),
      stations:  this.stationSvc.list(),
    }).subscribe({
      next: ({ employees, posts, stations }) => {
        this.employees.set(employees);
        this.posts.set(posts);
        this.stations.set(stations);
        this.dataSource.data = employees;
        this.loading.set(false);
        this.applyFilter(this.searchValue);
        setTimeout(() => {
          this.dataSource.paginator = this.paginator;
          this.dataSource.sort      = this.sort;
        });
      },
      error: (e) => { this.toast.error(e.message || 'Erreur'); this.loading.set(false); },
    });
  }

  applyFilter(v: string): void {
    this.dataSource.filterPredicate = (row: Employee, _filter: string) => {
      const search = v.trim().toLowerCase();
      const matchText = !search
        || row.name.toLowerCase().includes(search)
        || row.telephone.toLowerCase().includes(search)
        || (this.postName(row.post_id) ?? '').toLowerCase().includes(search)
        || (this.stationName(row.station_id) ?? '').toLowerCase().includes(search);
      const matchScope = !this.scopeFilter
        || (this.scopeFilter === 'company' && !row.station_id)
        || (this.scopeFilter === 'station' && !!row.station_id);
      return matchText && matchScope;
    };
    this.dataSource.filter = v + this.scopeFilter;
  }

  setScope(s: string): void { this.scopeFilter = s; this.applyFilter(this.searchValue); }
  clearSearch(): void       { this.searchValue = ''; this.applyFilter(''); }

  openCreate(): void {
    this.dialog.open(EmployeeAdminFormDialogComponent, {
      width: '580px', maxWidth: '97vw',
      data: { employee: null, posts: this.posts(), stations: this.stations() } as EmployeeDialogData,
    }).afterClosed().subscribe((r: Employee) => {
      if (!r) return;
      this.employees.update(l => [r, ...l]);
      this.dataSource.data = this.employees();
      this.toast.success('Employé créé');
    });
  }

  openEdit(emp: Employee): void {
    this.dialog.open(EmployeeAdminFormDialogComponent, {
      width: '580px', maxWidth: '97vw',
      data: { employee: emp, posts: this.posts(), stations: this.stations() } as EmployeeDialogData,
    }).afterClosed().subscribe((r: Employee) => {
      if (!r) return;
      this.employees.update(l => l.map(e => e.id === r.id ? r : e));
      this.dataSource.data = this.employees();
    });
  }

  toggleActive(emp: Employee): void {
    this.empSvc.update(emp.id, { is_active: !emp.is_active }).pipe(
      switchMap(() => this.empSvc.getOne(emp.id))
    ).subscribe({
      next: (updated) => {
        this.employees.update(l => l.map(e => e.id === updated.id ? updated : e));
        this.dataSource.data = this.employees();
        this.toast.success(updated.is_active ? 'Employé activé' : 'Employé désactivé');
      },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }

  remove(emp: Employee): void {
    if (!confirm(`Supprimer l'employé « ${emp.name} » ?`)) return;
    this.empSvc.delete(emp.id).subscribe({
      next: () => {
        this.employees.update(l => l.filter(e => e.id !== emp.id));
        this.dataSource.data = this.employees();
        this.toast.success('Employé supprimé');
      },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }
}
