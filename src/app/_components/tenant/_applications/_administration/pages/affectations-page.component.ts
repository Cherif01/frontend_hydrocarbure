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
import { ToastrService } from 'ngx-toastr';
import { AffectationStationService } from '../../../../../_shared/services/affectation-station.service';
import { UserService } from '../../../../../_shared/services/user.service';
import { StationService } from '../../../../../_shared/services/station.service';
import { AffectationStation, User, Station } from '../../../../../_shared/api/models';
import { forkJoin } from 'rxjs';

// ─── Dialog affectation station ───────────────────────────────────
@Component({
  selector: 'app-affectation-form-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, MatFormFieldModule,
            MatInputModule, MatSelectModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>place</mat-icon></div>
      <div>
        <h2 mat-dialog-title>Nouvelle affectation station</h2>
        <p class="dlg-sub">Associer un gérant à une station</p>
      </div>
    </div>
    <mat-dialog-content>
      @if (loadingLists()) {
        <div class="loading-center"><mat-spinner diameter="36"></mat-spinner></div>
      } @else {
        <form [formGroup]="form" class="form-col">
          <mat-form-field appearance="outline">
            <mat-label>Gérant *</mat-label>
            <mat-icon matPrefix>person</mat-icon>
            <mat-select formControlName="user_id">
              @for (u of users(); track u.id) {
                <mat-option [value]="u.id">{{ u.name }} — {{ u.telephone }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Station *</mat-label>
            <mat-icon matPrefix>local_gas_station</mat-icon>
            <mat-select formControlName="station_id">
              @for (s of stations(); track s.id) {
                <mat-option [value]="s.id">{{ s.libelle }} — {{ s.ville }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <p class="hint-txt">
            <mat-icon>info</mat-icon>
            Un utilisateur ne peut avoir qu'une seule affectation active à la fois.
          </p>
        </form>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button mat-raised-button color="primary" (click)="submit()"
              [disabled]="form.invalid || saving() || loadingLists()">
        @if (saving()) { <mat-icon class="spin">sync</mat-icon> } @else { <mat-icon>place</mat-icon> }
        Affecter
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dlg-header { display:flex;align-items:center;gap:12px;padding:20px 24px 0; }
    .dlg-icon { width:44px;height:44px;border-radius:12px;background:#fef3c7;display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .dlg-icon mat-icon { color:#d97706; }
    h2[mat-dialog-title] { margin:0;font-size:1.1rem;font-weight:700;color:#0f172a; }
    .dlg-sub { margin:2px 0 0;font-size:0.78rem;color:#64748b; }
    .form-col { display:flex;flex-direction:column;gap:8px;min-width:440px;padding-top:12px; }
    mat-form-field { width:100%; }
    .loading-center { display:flex;justify-content:center;padding:2rem;min-width:440px; }
    .hint-txt { display:flex;align-items:center;gap:6px;font-size:0.78rem;color:#64748b;margin:0; }
    .hint-txt mat-icon { font-size:1rem;width:1rem;height:1rem;color:#94a3b8; }
    .spin { animation:spin 1s linear infinite; }
    @keyframes spin { from{transform:rotate(0deg)}to{transform:rotate(360deg)} }
  `],
})
export class AffectationFormDialogComponent implements OnInit {
  private fb          = inject(FormBuilder);
  private affSvc      = inject(AffectationStationService);
  private userSvc     = inject(UserService);
  private stationSvc  = inject(StationService);
  private dialogRef   = inject(MatDialogRef<AffectationFormDialogComponent>);
  private toast       = inject(ToastrService);

  saving       = signal(false);
  loadingLists = signal(true);
  users        = signal<User[]>([]);
  stations     = signal<Station[]>([]);

  form = this.fb.group({
    user_id:    [null as number | null, Validators.required],
    station_id: [null as number | null, Validators.required],
  });

  ngOnInit(): void {
    forkJoin({ users: this.userSvc.list(), stations: this.stationSvc.list() }).subscribe({
      next: ({ users, stations }) => { this.users.set(users); this.stations.set(stations); this.loadingLists.set(false); },
      error: () => { this.toast.error('Erreur chargement des listes'); this.loadingLists.set(false); },
    });
  }

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;
    this.affSvc.create({ user_id: v.user_id!, station_id: v.station_id! }).subscribe({
      next: (r) => { this.toast.success('Affectation créée'); this.dialogRef.close(r); },
      error: (e) => { this.toast.error(e.message || 'Erreur'); this.saving.set(false); },
    });
  }
}

// ─── Page Affectations Stations ───────────────────────────────────
@Component({
  selector: 'app-affectations-page',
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
          <div class="page-icon" style="background:#f59e0b"><mat-icon>place</mat-icon></div>
          <div class="header-text">
            <h1 class="page-title">Affectations stations</h1>
            <span class="page-subtitle">
              @if (loading()) { Chargement... }
              @else { {{ affectations().length }} affectation{{ affectations().length !== 1 ? 's' : '' }} }
            </span>
          </div>
        </div>
        <button mat-raised-button color="primary" class="action-btn" (click)="openCreate()">
          <mat-icon>add_location_alt</mat-icon><span class="btn-label">Nouvelle affectation</span>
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
                  <div class="sk" style="width:150px;height:14px"></div>
                  <div class="sk" style="width:100px;height:11px"></div>
                </div>
                <div class="sk-info">
                  <div class="sk" style="width:140px;height:14px"></div>
                  <div class="sk" style="width:90px;height:11px"></div>
                </div>
                <div class="sk" style="width:70px;height:22px;border-radius:999px"></div>
                <div class="sk" style="width:100px;height:14px"></div>
                <div class="sk" style="width:200px;height:30px;border-radius:4px"></div>
              </div>
            }
          } @else {
            <table mat-table [dataSource]="dataSource" matSort class="hg-table">

              <ng-container matColumnDef="gerant">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Gérant</th>
                <td mat-cell *matCellDef="let a">
                  <div class="cell-main">{{ a.user?.name || '—' }}</div>
                  <div class="cell-sub">{{ a.user?.telephone || '' }}</div>
                </td>
              </ng-container>

              <ng-container matColumnDef="station">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Station</th>
                <td mat-cell *matCellDef="let a">
                  <div class="cell-main">{{ a.station?.libelle || '—' }}</div>
                  <div class="cell-sub">{{ a.station?.ville || '' }}</div>
                </td>
              </ng-container>

              <ng-container matColumnDef="statut">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Statut</th>
                <td mat-cell *matCellDef="let a">
                  <span [class]="a.is_active ? 'chip chip-actif' : 'chip chip-inactif'">
                    {{ a.is_active ? 'Active' : 'Inactive' }}
                  </span>
                </td>
              </ng-container>

              <ng-container matColumnDef="created_by">
                <th mat-header-cell *matHeaderCellDef>Créé par</th>
                <td mat-cell *matCellDef="let a" class="cell-muted">{{ a.created_by?.name || '—' }}</td>
              </ng-container>

              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Actions</th>
                <td mat-cell *matCellDef="let a" class="actions-cell">
                  <button mat-raised-button class="btn-toggle" (click)="toggleStatus(a)">
                    <mat-icon>swap_horiz</mat-icon><span class="btn-action-label">Statut</span>
                  </button>
                  <button mat-raised-button class="btn-del" (click)="remove(a)">
                    <mat-icon>delete</mat-icon><span class="btn-action-label">Supprimer</span>
                  </button>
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
    .hg-table { width:100%;min-width:640px; }

    ::ng-deep .hg-table .mat-mdc-header-row { background:#1565c0 !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell { color:#fff !important;font-size:0.73rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;border-bottom:none !important;border-right:1px solid rgba(255,255,255,.15) !important;padding:0 12px !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell:last-child { border-right:none !important; }
    ::ng-deep .hg-table .mat-sort-header-arrow { color:rgba(255,255,255,.75) !important; }
    ::ng-deep .hg-table .mat-sort-header-container { color:#fff !important; }

    .data-row { height:60px;transition:background .12s; }
    .data-row:hover { background:#fffbeb !important; }
    .data-row:nth-child(even) { background:#fefce8; }
    ::ng-deep .hg-table .mat-mdc-cell { font-size:0.875rem;color:#1e293b;border:1px solid #d1d5db !important;padding:0 12px !important; }

    .cell-main { font-weight:600;font-size:0.85rem;color:#0f172a; }
    .cell-sub { font-size:0.75rem;color:#94a3b8; }
    .cell-muted { color:#64748b;font-size:0.82rem; }

    .chip { display:inline-flex;padding:3px 10px;border-radius:100px;font-size:0.72rem;font-weight:600;white-space:nowrap; }
    .chip-actif   { background:#dcfce7;color:#15803d; }
    .chip-inactif { background:#fee2e2;color:#dc2626; }

    .actions-cell { white-space:nowrap;display:flex;gap:6px;align-items:center;padding:8px 12px !important; }
    .btn-toggle { background:#f97316 !important;color:#fff !important;font-size:0.72rem !important;height:32px !important;line-height:32px !important;min-width:0 !important; }
    .btn-del    { background:#dc3545 !important;color:#fff !important;font-size:0.72rem !important;height:32px !important;line-height:32px !important;min-width:0 !important; }
    .btn-toggle mat-icon, .btn-del mat-icon { font-size:14px;width:14px;height:14px; }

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
export class AffectationsPageComponent implements OnInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort)      sort!: MatSort;

  private svc    = inject(AffectationStationService);
  private dialog = inject(MatDialog);
  private toast  = inject(ToastrService);

  loading      = signal(true);
  affectations = signal<AffectationStation[]>([]);
  sk           = Array(6).fill(0);

  dataSource  = new MatTableDataSource<AffectationStation>([]);
  searchValue = '';
  cols        = ['gerant', 'station', 'statut', 'created_by', 'actions'];

  stats = computed(() => {
    const list = this.affectations();
    const actives = list.filter(a => a.is_active).length;
    const stationsUniques = new Set(list.map(a => a.station_id)).size;
    return [
      { label: 'Total affectations', value: list.length.toString(),             icon: 'place',             color: '#f59e0b' },
      { label: 'Actives',            value: actives.toString(),                  icon: 'check_circle',      color: '#10b981' },
      { label: 'Inactives',          value: (list.length - actives).toString(),  icon: 'cancel',            color: '#ef4444' },
      { label: 'Stations affectées', value: stationsUniques.toString(),          icon: 'local_gas_station', color: '#0ea5e9' },
    ];
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.svc.list().subscribe({
      next: (a) => {
        this.affectations.set(a);
        this.dataSource.data = a;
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

  openCreate(): void {
    this.dialog.open(AffectationFormDialogComponent, { width: '480px', maxWidth: '95vw' })
      .afterClosed().subscribe(r => { if (r) this.load(); });
  }

  toggleStatus(aff: AffectationStation): void {
    this.svc.switchStatus(aff.id).subscribe({
      next: (updated) => {
        this.affectations.update(list => list.map(a => a.id === updated.id ? updated : a));
        this.dataSource.data = this.affectations();
        this.toast.success('Statut mis à jour');
      },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }

  remove(aff: AffectationStation): void {
    if (!confirm(`Supprimer l'affectation de « ${aff.user?.name} » à la station « ${aff.station?.libelle} » ?`)) return;
    this.svc.delete(aff.id).subscribe({
      next: () => {
        this.affectations.update(list => list.filter(a => a.id !== aff.id));
        this.dataSource.data = this.affectations();
        this.toast.success('Affectation supprimée');
      },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }
}
