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
import { EmployeeService } from '../../../../../_shared/services/employee.service';
import { RhPostService } from '../../../../../_shared/services/rh-post.service';
import { StationService } from '../../../../../_shared/services/station.service';
import { Employee, Post, Station } from '../../../../../_shared/api/models';

interface StationSalaire {
  stationId: number;
  stationLibelle: string;
  nbEmployes: number;
  masseSalariale: number;
  employees: Employee[];
}

@Component({
  selector: 'app-rh-masse-salariale-page',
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
          <div class="page-icon"><mat-icon>people</mat-icon></div>
          <div>
            <div class="page-title">Masse salariale RH</div>
            <div style="color:#64748b;font-size:.875rem;">Répartition des salaires par station</div>
          </div>
        </div>
        <div style="display:flex;gap:.5rem;align-items:center;">
          @if (loading()) {
            <mat-icon style="animation:spin 1s linear infinite;color:#1976d2;">refresh</mat-icon>
          }
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon" style="background:#e3f2fd;"><mat-icon style="color:#1976d2;">badge</mat-icon></div>
          <div class="stat-body">
            <div class="stat-value">{{ nbActifs() }}</div>
            <div class="stat-label">Employés actifs</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:#e8f5e9;"><mat-icon style="color:#2e7d32;">payments</mat-icon></div>
          <div class="stat-body">
            <div class="stat-value">{{ masseTotale() | gnf }}</div>
            <div class="stat-label">Masse salariale totale</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:#fff3e0;"><mat-icon style="color:#e65100;">trending_up</mat-icon></div>
          <div class="stat-body">
            <div class="stat-value">{{ salaireMoyen() | gnf }}</div>
            <div class="stat-label">Salaire moyen</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:#fce4ec;"><mat-icon style="color:#c62828;">store</mat-icon></div>
          <div class="stat-body">
            <div class="stat-value">{{ nbStationsCouvertes() }}</div>
            <div class="stat-label">Stations couvertes</div>
          </div>
        </div>
      </div>

      <div class="section-card" style="margin-top:1.5rem;">
        <mat-tab-group>
          <mat-tab label="Résumé par station">
            <div style="padding:1rem 0;">
              @if (stationSalaires().length === 0 && !loading()) {
                <div class="empty-state"><mat-icon>info</mat-icon><span>Aucune donnée disponible</span></div>
              }
              @if (stationSalaires().length > 0) {
                <table mat-table [dataSource]="stationSalaires()" style="width:100%;">
                  <ng-container matColumnDef="station">
                    <th mat-header-cell *matHeaderCellDef>Station</th>
                    <td mat-cell *matCellDef="let row">{{ row.stationLibelle }}</td>
                    <td mat-footer-cell *matFooterCellDef><strong>TOTAL</strong></td>
                  </ng-container>
                  <ng-container matColumnDef="nb_employes">
                    <th mat-header-cell *matHeaderCellDef style="text-align:center;">Nb employés</th>
                    <td mat-cell *matCellDef="let row" style="text-align:center;">{{ row.nbEmployes }}</td>
                    <td mat-footer-cell *matFooterCellDef style="text-align:center;"><strong>{{ totalNbEmployes() }}</strong></td>
                  </ng-container>
                  <ng-container matColumnDef="masse_salariale">
                    <th mat-header-cell *matHeaderCellDef style="text-align:right;">Masse salariale</th>
                    <td mat-cell *matCellDef="let row" style="text-align:right;">{{ row.masseSalariale | gnf }}</td>
                    <td mat-footer-cell *matFooterCellDef style="text-align:right;"><strong>{{ masseTotale() | gnf }}</strong></td>
                  </ng-container>
                  <ng-container matColumnDef="pct_total">
                    <th mat-header-cell *matHeaderCellDef>% du total</th>
                    <td mat-cell *matCellDef="let row">
                      <div style="display:flex;align-items:center;gap:.5rem;">
                        <div style="flex:1;background:#e3f2fd;border-radius:4px;height:8px;overflow:hidden;">
                          <div [style.width.%]="masseTotale() > 0 ? (row.masseSalariale / masseTotale() * 100) : 0"
                               style="height:100%;background:#1976d2;border-radius:4px;transition:width .4s;"></div>
                        </div>
                        <span style="font-size:.8rem;color:#64748b;min-width:42px;">
                          {{ masseTotale() > 0 ? (row.masseSalariale / masseTotale() * 100 | number:'1.1-1') : 0 }}%
                        </span>
                      </div>
                    </td>
                    <td mat-footer-cell *matFooterCellDef>100%</td>
                  </ng-container>
                  <tr mat-header-row *matHeaderRowDef="resumeCols"></tr>
                  <tr mat-row *matRowDef="let row; columns: resumeCols;" class="table-row"></tr>
                  <tr mat-footer-row *matFooterRowDef="resumeCols" class="footer-row"></tr>
                </table>
              }
            </div>
          </mat-tab>

          <mat-tab label="Détail employés">
            <div style="padding:1rem 0;">
              <div class="filter-bar">
                <mat-form-field appearance="outline" style="min-width:180px;">
                  <mat-label>Station</mat-label>
                  <mat-select [(ngModel)]="filterStation" (ngModelChange)="applyFilters()">
                    <mat-option [value]="0">Toutes les stations</mat-option>
                    @for (s of stations(); track s.id) {
                      <mat-option [value]="s.id">{{ s.libelle }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline" style="flex:1;min-width:200px;">
                  <mat-label>Rechercher</mat-label>
                  <input matInput [(ngModel)]="searchText" (ngModelChange)="applyFilters()" placeholder="Nom, téléphone…">
                  <mat-icon matSuffix>search</mat-icon>
                </mat-form-field>
                <mat-form-field appearance="outline" style="min-width:160px;">
                  <mat-label>Statut</mat-label>
                  <mat-select [(ngModel)]="filterActif" (ngModelChange)="applyFilters()">
                    <mat-option value="all">Tous</mat-option>
                    <mat-option value="active">Actifs</mat-option>
                    <mat-option value="inactive">Inactifs</mat-option>
                  </mat-select>
                </mat-form-field>
              </div>

              <table mat-table [dataSource]="dataSource" matSort style="width:100%;">
                <ng-container matColumnDef="name">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Nom</th>
                  <td mat-cell *matCellDef="let e">{{ e.name }}</td>
                </ng-container>
                <ng-container matColumnDef="telephone">
                  <th mat-header-cell *matHeaderCellDef>Téléphone</th>
                  <td mat-cell *matCellDef="let e">{{ e.telephone }}</td>
                </ng-container>
                <ng-container matColumnDef="post">
                  <th mat-header-cell *matHeaderCellDef>Poste</th>
                  <td mat-cell *matCellDef="let e">{{ e.post?.libelle ?? '—' }}</td>
                </ng-container>
                <ng-container matColumnDef="station">
                  <th mat-header-cell *matHeaderCellDef>Station</th>
                  <td mat-cell *matCellDef="let e">{{ e.station?.libelle ?? '—' }}</td>
                </ng-container>
                <ng-container matColumnDef="salaire_base">
                  <th mat-header-cell *matHeaderCellDef style="text-align:right;">Salaire de base</th>
                  <td mat-cell *matCellDef="let e" style="text-align:right;">
                    {{ e.salaire_base != null ? (e.salaire_base | gnf) : '—' }}
                  </td>
                </ng-container>
                <ng-container matColumnDef="is_active">
                  <th mat-header-cell *matHeaderCellDef style="text-align:center;">Statut</th>
                  <td mat-cell *matCellDef="let e" style="text-align:center;">
                    <span [class]="e.is_active ? 'chip chip-active' : 'chip chip-inactive'">
                      {{ e.is_active ? 'Actif' : 'Inactif' }}
                    </span>
                  </td>
                </ng-container>
                <tr mat-header-row *matHeaderRowDef="detailCols"></tr>
                <tr mat-row *matRowDef="let row; columns: detailCols;" class="table-row"></tr>
                <tr class="mat-row" *matNoDataRow>
                  <td class="mat-cell" [attr.colspan]="detailCols.length" style="text-align:center;padding:2rem;color:#64748b;">
                    Aucun employé trouvé
                  </td>
                </tr>
              </table>
              <mat-paginator [pageSize]="20" [pageSizeOptions]="[10,20,50]" showFirstLastButtons></mat-paginator>
            </div>
          </mat-tab>
        </mat-tab-group>
      </div>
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
    .chip { display:inline-block; padding:2px 10px; border-radius:999px; font-size:.78rem; font-weight:600; }
    .chip-active { background:#e8f5e9; color:#2e7d32; }
    .chip-inactive { background:#f5f5f5; color:#757575; }
    .empty-state { display:flex; align-items:center; gap:.5rem; color:#64748b; padding:2rem; justify-content:center; }
    .footer-row { background:#f8fafc; font-weight:700; }
    th.mat-mdc-header-cell { background:#1976d2 !important; color:#fff !important; font-weight:600; }
    tr.table-row:hover td { background:#e3f2fd !important; }
  `]
})
export class RhMasseSalarialePageComponent implements OnInit, AfterViewInit {
  private employeeSvc = inject(EmployeeService);
  private postSvc = inject(RhPostService);
  private stationSvc = inject(StationService);
  private toastr = inject(ToastrService);

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  loading = signal(true);
  employees = signal<Employee[]>([]);
  posts = signal<Post[]>([]);
  stations = signal<Station[]>([]);

  filterStation = 0;
  searchText = '';
  filterActif: 'all' | 'active' | 'inactive' = 'all';

  resumeCols = ['station', 'nb_employes', 'masse_salariale', 'pct_total'];
  detailCols = ['name', 'telephone', 'post', 'station', 'salaire_base', 'is_active'];

  dataSource = new MatTableDataSource<Employee>([]);

  nbActifs = computed(() => this.employees().filter(e => e.is_active).length);
  masseTotale = computed(() => this.employees().reduce((s, e) => s + (e.salaire_base ?? 0), 0));
  salaireMoyen = computed(() => this.nbActifs() > 0 ? Math.round(this.masseTotale() / this.nbActifs()) : 0);
  nbStationsCouvertes = computed(() => new Set(this.employees().filter(e => e.station_id != null).map(e => e.station_id)).size);
  totalNbEmployes = computed(() => this.stationSalaires().reduce((s, r) => s + r.nbEmployes, 0));

  stationSalaires = computed<StationSalaire[]>(() => {
    const map = new Map<number, StationSalaire>();
    for (const e of this.employees()) {
      if (e.station_id == null) continue;
      if (!map.has(e.station_id)) {
        map.set(e.station_id, {
          stationId: e.station_id,
          stationLibelle: e.station?.libelle ?? `Station #${e.station_id}`,
          nbEmployes: 0,
          masseSalariale: 0,
          employees: []
        });
      }
      const entry = map.get(e.station_id)!;
      entry.nbEmployes++;
      entry.masseSalariale += e.salaire_base ?? 0;
      entry.employees.push(e);
    }
    return Array.from(map.values()).sort((a, b) => b.masseSalariale - a.masseSalariale);
  });

  ngOnInit(): void {
    forkJoin({
      employees: this.employeeSvc.list().pipe(catchError(() => of<Employee[]>([]))),
      posts: this.postSvc.list().pipe(catchError(() => of<Post[]>([]))),
      stations: this.stationSvc.list().pipe(catchError(() => of<Station[]>([])))
    }).subscribe({
      next: ({ employees, posts, stations }) => {
        this.employees.set(employees);
        this.posts.set(posts);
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
      if (col === 'name') return item.name.toLowerCase();
      return '';
    };
  }

  applyFilters(): void {
    let data = [...this.employees()];
    if (this.filterStation > 0) {
      data = data.filter(e => e.station_id === this.filterStation);
    }
    if (this.filterActif === 'active') data = data.filter(e => e.is_active);
    if (this.filterActif === 'inactive') data = data.filter(e => !e.is_active);
    if (this.searchText.trim()) {
      const q = this.searchText.trim().toLowerCase();
      data = data.filter(e => e.name.toLowerCase().includes(q) || e.telephone.includes(q));
    }
    data.sort((a, b) => a.name.localeCompare(b.name));
    this.dataSource.data = data;
  }
}
