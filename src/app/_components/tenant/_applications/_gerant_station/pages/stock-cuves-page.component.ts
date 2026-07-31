import { Component, inject, signal, computed, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ToastrService } from 'ngx-toastr';
import { CuveService } from '../../../../../_shared/services/cuve.service';
import { CuveJaugeageService } from '../../../../../_shared/services/cuve-jaugeage.service';
import { Cuve, CuveJaugeage } from '../../../../../_shared/api/models';
import { GnfPipe } from '../../../../../_shared/pipes/gnf.pipe';

const C = '#388e3c';

interface CuveRow {
  id: number;
  libelle: string;
  reference: string;
  produit: string;
  capacite: number;
  stockActuel: number;
  taux: number;
  dernierJauge: string | null;
  isActive: boolean;
  statut: 'Normal' | 'Faible' | 'Critique' | 'Inactif';
}

@Component({
  selector: 'app-stock-cuves-page',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatTableModule, MatPaginatorModule, MatSortModule,
    MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatTooltipModule,
    GnfPipe,
  ],
  template: `
    <div class="page-wrapper">

      <div class="page-header">
        <div class="header-left">
          <div class="page-icon"><mat-icon>propane_tank</mat-icon></div>
          <div class="header-text">
            <h1 class="page-title">Niveaux des cuves</h1>
            <span class="page-subtitle">
              @if (loading()) { Chargement... }
              @else { {{ rows().length }} cuve{{ rows().length !== 1 ? 's' : '' }} }
            </span>
          </div>
        </div>
        <div class="header-actions">
          <button mat-raised-button class="btn-jaugeage" (click)="goJaugeage()"
            matTooltip="Saisir un nouveau jaugeage">
            <mat-icon>water_drop</mat-icon>
            Nouveau jaugeage
          </button>
          <button mat-raised-button class="btn-appro" (click)="goApprovision()"
            matTooltip="Enregistrer un approvisionnement">
            <mat-icon>local_shipping</mat-icon>
            Approvisionnement
          </button>
          <button mat-icon-button (click)="load()" matTooltip="Actualiser" [disabled]="loading()">
            <mat-icon [class.spin]="loading()">refresh</mat-icon>
          </button>
        </div>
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
              placeholder="Rechercher une cuve, un produit…" />
            @if (searchValue) {
              <button matSuffix mat-icon-button (click)="clearSearch()"><mat-icon>close</mat-icon></button>
            }
          </mat-form-field>
          <div class="filter-pills">
            <button [class.pill-active]="statusFilter === ''"        (click)="setFilter('')"        class="pill">Toutes</button>
            <button [class.pill-active]="statusFilter === 'Normal'"   (click)="setFilter('Normal')"  class="pill pill-g">Normales</button>
            <button [class.pill-active]="statusFilter === 'Faible'"   (click)="setFilter('Faible')"  class="pill pill-o">Faibles</button>
            <button [class.pill-active]="statusFilter === 'Critique'" (click)="setFilter('Critique')" class="pill pill-r">Critiques</button>
          </div>
          <span class="row-count">{{ dataSource.filteredData.length }} résultat{{ dataSource.filteredData.length !== 1 ? 's' : '' }}</span>
        </div>

        <div class="table-scroll">
          @if (loading()) {
            @for (_ of sk; track $index) {
              <div class="sk-row">
                <div class="sk" style="width:120px;height:14px"></div>
                <div class="sk" style="width:80px;height:14px"></div>
                <div class="sk" style="width:90px;height:14px"></div>
                <div class="sk" style="width:120px;height:10px;border-radius:999px"></div>
                <div class="sk" style="width:80px;height:14px"></div>
                <div class="sk" style="width:80px;height:22px;border-radius:999px"></div>
              </div>
            }
          } @else {
            <table mat-table [dataSource]="dataSource" matSort class="hg-table">

              <ng-container matColumnDef="libelle">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Cuve</th>
                <td mat-cell *matCellDef="let r" class="cell-main">{{ r.libelle }}</td>
              </ng-container>

              <ng-container matColumnDef="reference">
                <th mat-header-cell *matHeaderCellDef>Référence</th>
                <td mat-cell *matCellDef="let r" class="cell-muted">{{ r.reference }}</td>
              </ng-container>

              <ng-container matColumnDef="produit">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Produit</th>
                <td mat-cell *matCellDef="let r">
                  <span class="produit-badge">{{ r.produit }}</span>
                </td>
              </ng-container>

              <ng-container matColumnDef="stockActuel">
                <th mat-header-cell *matHeaderCellDef mat-sort-header class="align-right">Stock actuel</th>
                <td mat-cell *matCellDef="let r" class="align-right">
                  <span class="stock-val" [class.stock-low]="r.statut === 'Faible'" [class.stock-crit]="r.statut === 'Critique'">
                    {{ r.stockActuel | gnf:'L':1 }}
                  </span>
                </td>
              </ng-container>

              <ng-container matColumnDef="capacite">
                <th mat-header-cell *matHeaderCellDef mat-sort-header class="align-right">Capacité</th>
                <td mat-cell *matCellDef="let r" class="align-right cell-muted">{{ r.capacite | gnf:'L' }}</td>
              </ng-container>

              <ng-container matColumnDef="taux">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Remplissage</th>
                <td mat-cell *matCellDef="let r" class="taux-cell">
                  <div class="progress-wrap">
                    <div class="progress-bar-bg">
                      <div class="progress-bar-fill"
                        [style.width.%]="r.taux"
                        [class.fill-low]="r.taux < 20"
                        [class.fill-medium]="r.taux >= 20 && r.taux < 40"
                        [class.fill-good]="r.taux >= 40"></div>
                    </div>
                    <span class="taux-label">{{ r.taux }}%</span>
                  </div>
                </td>
              </ng-container>

              <ng-container matColumnDef="dernierJauge">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Dernier jaugeage</th>
                <td mat-cell *matCellDef="let r" class="cell-muted">{{ r.dernierJauge ?? '—' }}</td>
              </ng-container>

              <ng-container matColumnDef="statut">
                <th mat-header-cell *matHeaderCellDef>Statut</th>
                <td mat-cell *matCellDef="let r">
                  <span class="chip" [ngClass]="chipClass(r.statut)">{{ r.statut }}</span>
                </td>
              </ng-container>

              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Actions</th>
                <td mat-cell *matCellDef="let r" class="actions-cell">
                  <button mat-icon-button class="act-jauge" (click)="goJaugeage()"
                    matTooltip="Saisir un jaugeage pour cette cuve">
                    <mat-icon>water_drop</mat-icon>
                  </button>
                  <button mat-icon-button class="act-appro" (click)="goApprovision()"
                    matTooltip="Nouvel approvisionnement">
                    <mat-icon>local_shipping</mat-icon>
                  </button>
                </td>
              </ng-container>

              <tr class="mat-row" *matNoDataRow>
                <td [colSpan]="cols.length" class="empty-state">
                  <mat-icon class="empty-icon">search_off</mat-icon>
                  <p>Aucune cuve trouvée.</p>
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
    .header-actions { display:flex;align-items:center;gap:.5rem;flex-wrap:wrap; }
    .btn-jaugeage { background:#1976d2 !important;color:#fff !important;border-radius:10px !important; }
    .btn-appro    { background:${C} !important;color:#fff !important;border-radius:10px !important; }

    .stats-grid { display:grid;grid-template-columns:repeat(4,1fr);gap:1rem;margin-bottom:1.5rem; }
    @media(max-width:1024px){ .stats-grid{grid-template-columns:repeat(2,1fr);} }

    .stat-card { background:#fff;border-radius:16px;box-shadow:0 1px 3px rgba(0,0,0,.08);padding:1.25rem;display:flex;flex-direction:row;align-items:flex-start;gap:1rem; }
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
    .hg-table { width:100%;min-width:860px; }

    .filter-pills { display:flex;gap:4px;flex-wrap:wrap; }
    .pill { border:1px solid #e2e8f0;background:#fff;color:#64748b;padding:4px 12px;border-radius:100px;font-size:0.75rem;font-weight:600;cursor:pointer;transition:all .15s; }
    .pill:hover { background:#f8fafc; }
    .pill-active { background:${C} !important;color:#fff !important;border-color:${C} !important; }
    .pill-g { border-color:#bbf7d0;color:#15803d; }
    .pill-g.pill-active { background:#15803d !important;border-color:#15803d !important; }
    .pill-o { border-color:#fed7aa;color:#ea580c; }
    .pill-o.pill-active { background:#ea580c !important;border-color:#ea580c !important; }
    .pill-r { border-color:#fecaca;color:#dc2626; }
    .pill-r.pill-active { background:#dc2626 !important;border-color:#dc2626 !important; }

    ::ng-deep .hg-table .mat-mdc-header-row { background:${C} !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell { color:#fff !important;font-size:0.73rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;border-bottom:none !important;border-right:1px solid rgba(255,255,255,.15) !important;padding:0 12px !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell:last-child { border-right:none !important; }
    ::ng-deep .hg-table .mat-sort-header-arrow { color:rgba(255,255,255,.75) !important; }
    ::ng-deep .hg-table .mat-sort-header-container { color:#fff !important; }

    .data-row { height:60px;transition:background .12s; }
    .data-row:hover { background:#f0fdf4 !important; }
    .data-row:nth-child(even) { background:#f9fafb; }
    ::ng-deep .hg-table .mat-mdc-cell { font-size:0.875rem;color:#1e293b;border:1px solid #d1d5db !important;padding:0 12px !important; }

    .align-right { text-align:right !important; }
    .cell-main { font-weight:600;color:#0f172a; }
    .cell-muted { color:#64748b;font-size:0.82rem; }

    .produit-badge { background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;padding:2px 10px;border-radius:100px;font-size:0.72rem;font-weight:600; }

    .stock-val { font-weight:700;color:#0f172a; }
    .stock-low  { color:#ea580c; }
    .stock-crit { color:#dc2626; }

    .taux-cell { min-width:140px; }
    .progress-wrap { display:flex;align-items:center;gap:8px; }
    .progress-bar-bg { flex:1;height:8px;background:#e2e8f0;border-radius:999px;overflow:hidden; }
    .progress-bar-fill { height:100%;border-radius:999px;transition:width .3s; }
    .fill-good   { background:#22c55e; }
    .fill-medium { background:#f97316; }
    .fill-low    { background:#ef4444; }
    .taux-label { font-size:0.78rem;font-weight:600;color:#374151;white-space:nowrap;min-width:36px; }

    .chip { display:inline-flex;padding:3px 10px;border-radius:100px;font-size:0.72rem;font-weight:600; }
    .chip-normal  { background:#dcfce7;color:#15803d; }
    .chip-faible  { background:#ffedd5;color:#ea580c; }
    .chip-crit    { background:#fee2e2;color:#dc2626; }
    .chip-inactif { background:#f1f5f9;color:#64748b; }

    .actions-cell { display:flex;gap:4px;align-items:center;padding:4px 8px !important; }
    .act-jauge { color:#1976d2 !important; }
    .act-appro { color:${C} !important; }

    .empty-state { text-align:center;padding:3rem 1rem; }
    .empty-icon { font-size:3rem;width:3rem;height:3rem;color:#cbd5e1;display:block;margin:0 auto 1rem; }
    .empty-state p { color:#94a3b8;margin:0; }

    .sk { background:linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%);background-size:200% 100%;animation:shimmer 1.4s infinite;border-radius:6px; }
    .sk-val { height:28px;width:60px;border-radius:8px; }
    .sk-row { display:flex;align-items:center;gap:16px;padding:14px 16px;border-bottom:1px solid #f1f5f9;background:#fff; }
    @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
    .spin { animation:spin 1s linear infinite; }
    @keyframes spin { from{transform:rotate(0deg)}to{transform:rotate(360deg)} }
    ::ng-deep .mat-mdc-paginator { border-top:1px solid #f1f5f9;background:#fff; }

    @media(max-width:768px){
      .page-wrapper { padding:1rem; }
      .page-title { font-size:1.1rem; }
      .header-actions .btn-jaugeage span, .header-actions .btn-appro span { display:none; }
      .table-toolbar { padding:.75rem 1rem; }
    }
  `],
})
export class StockCuvesPageComponent implements OnInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort)      sort!: MatSort;

  private cuveSvc  = inject(CuveService);
  private jaugSvc  = inject(CuveJaugeageService);
  private router   = inject(Router);
  private route    = inject(ActivatedRoute);
  private toast    = inject(ToastrService);

  loading  = signal(true);
  rows     = signal<CuveRow[]>([]);
  sk       = Array(5).fill(0);

  dataSource   = new MatTableDataSource<CuveRow>([]);
  searchValue  = '';
  statusFilter = '';
  cols         = ['libelle', 'reference', 'produit', 'stockActuel', 'capacite', 'taux', 'dernierJauge', 'statut', 'actions'];

  stats = computed(() => {
    const list     = this.rows();
    const actives  = list.filter(r => r.isActive).length;
    const critiques = list.filter(r => r.statut === 'Critique').length;
    const totalStock = list.reduce((s, r) => s + r.stockActuel, 0);
    const totalCap   = list.reduce((s, r) => s + r.capacite, 0);
    return [
      { label: 'Cuves totales',     value: String(list.length),                  icon: 'propane_tank',   color: C         },
      { label: 'Actives',           value: String(actives),                       icon: 'check_circle',   color: '#10b981' },
      { label: 'Stock total',       value: totalStock.toLocaleString('fr-GN') + ' L', icon: 'water_drop', color: '#1976d2' },
      { label: 'Niveaux critiques', value: String(critiques),                    icon: 'warning',        color: '#ef4444' },
    ];
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    forkJoin({
      cuves:     this.cuveSvc.list(),
      jaugeages: this.jaugSvc.list(),
    }).subscribe({
      next: ({ cuves, jaugeages }) => {
        const lastJauge = (cuveId: number): CuveJaugeage | null => {
          const relevant = jaugeages.filter(j => j.cuve_id === cuveId);
          if (!relevant.length) return null;
          return relevant.sort((a, b) =>
            new Date(b.date_jauge).getTime() - new Date(a.date_jauge).getTime()
          )[0];
        };

        const mapped: CuveRow[] = cuves.map(c => {
          const j     = lastJauge(c.id);
          const stock = j?.volume_reel ?? 0;
          const taux  = c.capacite > 0 ? Math.round((stock / c.capacite) * 100) : 0;
          const statut: CuveRow['statut'] = !c.is_active
            ? 'Inactif'
            : taux < 20 ? 'Critique'
            : taux < 40 ? 'Faible'
            : 'Normal';
          return {
            id:           c.id,
            libelle:      c.libelle,
            reference:    c.reference,
            produit:      c.hydrocarbure?.libelle ?? '—',
            capacite:     c.capacite,
            stockActuel:  stock,
            taux,
            dernierJauge: j?.date_jauge ?? null,
            isActive:     c.is_active,
            statut,
          };
        });

        this.rows.set(mapped);
        this.dataSource.data = mapped;
        this.loading.set(false);
        this.applyFilter(this.searchValue);
        setTimeout(() => {
          this.dataSource.paginator = this.paginator;
          this.dataSource.sort      = this.sort;
        });
      },
      error: (e) => { this.toast.error(e.message || 'Erreur chargement'); this.loading.set(false); },
    });
  }

  applyFilter(v: string): void {
    this.dataSource.filterPredicate = (row: CuveRow, _filter: string) => {
      const search = v.trim().toLowerCase();
      const matchText = !search
        || row.libelle.toLowerCase().includes(search)
        || row.reference.toLowerCase().includes(search)
        || row.produit.toLowerCase().includes(search);
      const matchStatus = !this.statusFilter || row.statut === this.statusFilter;
      return matchText && matchStatus;
    };
    this.dataSource.filter = v + this.statusFilter;
  }

  setFilter(f: string): void { this.statusFilter = f; this.applyFilter(this.searchValue); }
  clearSearch(): void        { this.searchValue = ''; this.applyFilter(''); }

  chipClass(statut: string): Record<string, boolean> {
    return {
      'chip-normal':  statut === 'Normal',
      'chip-faible':  statut === 'Faible',
      'chip-crit':    statut === 'Critique',
      'chip-inactif': statut === 'Inactif',
    };
  }

  goJaugeage():    void { this.router.navigate(['../jaugeages'],          { relativeTo: this.route }); }
  goApprovision(): void { this.router.navigate(['../approvisionnements'], { relativeTo: this.route }); }
}
