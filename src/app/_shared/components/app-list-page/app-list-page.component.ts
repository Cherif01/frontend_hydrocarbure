import {
  Component, AfterViewInit, ViewChild,
  inject, effect
} from '@angular/core';
import { CommonModule }          from '@angular/common';
import { ActivatedRoute }        from '@angular/router';
import { FormsModule }           from '@angular/forms';
import { toSignal }              from '@angular/core/rxjs-interop';
import { map }                   from 'rxjs/operators';

import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator }   from '@angular/material/paginator';
import { MatSortModule, MatSort }             from '@angular/material/sort';
import { MatInputModule }                     from '@angular/material/input';
import { MatFormFieldModule }                 from '@angular/material/form-field';
import { MatIconModule }                      from '@angular/material/icon';
import { MatButtonModule }                    from '@angular/material/button';
import { MatMenuModule }                      from '@angular/material/menu';
import { MatTooltipModule }                   from '@angular/material/tooltip';
import { MatChipsModule }                     from '@angular/material/chips';
import { MatDividerModule }                   from '@angular/material/divider';
import { MatDialog, MatDialogModule }         from '@angular/material/dialog';

import { CrudDialogComponent, CrudDialogData, FormField } from '../crud-dialog/crud-dialog.component';

/* ─────────────────────────────────────────────────────────
   Public interfaces – also used by route data definitions
───────────────────────────────────────────────────────── */
export interface StatCard {
  label: string;
  value: string;
  icon: string;
  color: string;
  trend?: string;
  trendUp?: boolean;
}

export type ActionColor = 'success' | 'info' | 'warning' | 'danger' | 'secondary';

export interface PageAction {
  label:    string;
  icon:     string;
  primary?: boolean;
  warn?:    boolean;
  color?:   ActionColor;
}

export interface ColDef {
  key: string;
  header: string;
  type?: 'text' | 'status' | 'amount' | 'date' | 'badge';
  align?: 'left' | 'right' | 'center';
}

export interface ListPageData {
  title: string;
  icon: string;
  color?: string;
  stats: StatCard[];
  actions: PageAction[];
  columns: ColDef[];
  rows: Record<string, unknown>[];
}

/* ─────────────────────────────────────────────────────────
   Component
───────────────────────────────────────────────────────── */
@Component({
  selector: 'app-list-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatInputModule,
    MatFormFieldModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatTooltipModule,
    MatChipsModule,
    MatDividerModule,
    MatDialogModule,
  ],
  template: `
<div class="page-wrapper">

  <!-- ── HEADER ─────────────────────────────────────────── -->
  @if (pageData(); as pd) {
    <div class="page-header">
      <div class="header-left">
        <div class="page-icon" [style.background]="iconBg(pd.color)">
          <mat-icon [style.color]="pd.color ?? '#3b82f6'">{{ pd.icon }}</mat-icon>
        </div>
        <div class="header-text">
          <h1 class="page-title">{{ pd.title }}</h1>
          <span class="page-subtitle">{{ pd.rows.length }} enregistrement{{ pd.rows.length !== 1 ? 's' : '' }}</span>
        </div>
      </div>
      <div class="header-actions">
        @for (action of pd.actions; track action.label) {
          @if (action.primary) {
            <button mat-raised-button class="action-btn btn-primary-app"
                    [style.background]="pd.color ?? '#1565c0'"
                    [matTooltip]="action.label"
                    (click)="onActionClick(action, pd)">
              <mat-icon>{{ action.icon }}</mat-icon>
              <span class="btn-label">{{ action.label }}</span>
            </button>
          } @else if (action.warn || action.color === 'danger') {
            <button mat-raised-button class="action-btn btn-danger"
                    [matTooltip]="action.label"
                    (click)="onActionClick(action, pd)">
              <mat-icon>{{ action.icon }}</mat-icon>
              <span class="btn-label">{{ action.label }}</span>
            </button>
          } @else if (action.color === 'success') {
            <button mat-raised-button class="action-btn btn-success"
                    [matTooltip]="action.label"
                    (click)="onActionClick(action, pd)">
              <mat-icon>{{ action.icon }}</mat-icon>
              <span class="btn-label">{{ action.label }}</span>
            </button>
          } @else if (action.color === 'info') {
            <button mat-raised-button class="action-btn btn-info"
                    [matTooltip]="action.label"
                    (click)="onActionClick(action, pd)">
              <mat-icon>{{ action.icon }}</mat-icon>
              <span class="btn-label">{{ action.label }}</span>
            </button>
          } @else if (action.color === 'warning') {
            <button mat-raised-button class="action-btn btn-warning"
                    [matTooltip]="action.label"
                    (click)="onActionClick(action, pd)">
              <mat-icon>{{ action.icon }}</mat-icon>
              <span class="btn-label">{{ action.label }}</span>
            </button>
          } @else if (action.color === 'secondary') {
            <button mat-stroked-button class="action-btn btn-secondary"
                    [matTooltip]="action.label"
                    (click)="onActionClick(action, pd)">
              <mat-icon>{{ action.icon }}</mat-icon>
              <span class="btn-label">{{ action.label }}</span>
            </button>
          } @else {
            <button mat-stroked-button class="action-btn"
                    [matTooltip]="action.label"
                    (click)="onActionClick(action, pd)">
              <mat-icon>{{ action.icon }}</mat-icon>
              <span class="btn-label">{{ action.label }}</span>
            </button>
          }
        }
      </div>
    </div>

    <!-- ── STATS GRID ──────────────────────────────────── -->
    <div class="stats-grid">
      @for (stat of pd.stats; track stat.label) {
        <div class="stat-card">
          <div class="stat-icon-wrap" [style.background]="hexAlpha(stat.color)">
            <mat-icon [style.color]="stat.color">{{ stat.icon }}</mat-icon>
          </div>
          <div class="stat-body">
            <div class="stat-value">{{ stat.value }}</div>
            <div class="stat-label">{{ stat.label }}</div>
            @if (stat.trend) {
              <span class="trend-badge" [class.trend-up]="stat.trendUp" [class.trend-down]="stat.trendUp === false">
                <mat-icon class="trend-icon">{{ stat.trendUp ? 'trending_up' : (stat.trendUp === false ? 'trending_down' : 'trending_flat') }}</mat-icon>
                {{ stat.trend }}
              </span>
            }
          </div>
        </div>
      }
    </div>

    <!-- ── TABLE CARD ──────────────────────────────────── -->
    <div class="table-card">
      <div class="table-toolbar">
        <mat-form-field class="search-field" appearance="outline" subscriptSizing="dynamic">
          <mat-icon matPrefix>search</mat-icon>
          <input matInput [(ngModel)]="searchValue" (ngModelChange)="applyFilter($event)" placeholder="Rechercher…" />
          @if (searchValue) {
            <button matSuffix mat-icon-button (click)="clearSearch()">
              <mat-icon>close</mat-icon>
            </button>
          }
        </mat-form-field>
        <span class="row-count">{{ dataSource.filteredData.length }} résultat{{ dataSource.filteredData.length !== 1 ? 's' : '' }}</span>
      </div>

      <div class="table-scroll">
        <table mat-table [dataSource]="dataSource" matSort class="list-table">

          <!-- Dynamic columns -->
          @for (col of pd.columns; track col.key) {
            <ng-container [matColumnDef]="col.key">
              <th mat-header-cell *matHeaderCellDef mat-sort-header [style.text-align]="col.align ?? 'left'">
                {{ col.header }}
              </th>
              <td mat-cell *matCellDef="let row" [style.text-align]="col.align ?? 'left'">
                @if (col.type === 'status') {
                  <span class="chip" [ngClass]="statusClass(row[col.key])">{{ row[col.key] }}</span>
                } @else if (col.type === 'amount') {
                  <span class="amount-cell">{{ row[col.key] }}</span>
                } @else if (col.type === 'badge') {
                  <span class="chip status-info">{{ row[col.key] }}</span>
                } @else {
                  {{ row[col.key] }}
                }
              </td>
            </ng-container>
          }

          <!-- Actions column -->
          <ng-container matColumnDef="_actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let row" class="actions-cell">
              <button mat-icon-button class="action-view-btn" [matTooltip]="'Voir'"
                      (click)="openViewDialog(pd, row)">
                <mat-icon>visibility</mat-icon>
              </button>
              <button mat-icon-button class="action-edit-btn" [matTooltip]="'Modifier'"
                      (click)="openEditDialog(pd, row)">
                <mat-icon>edit</mat-icon>
              </button>
              <button mat-icon-button class="action-del-btn" [matTooltip]="'Supprimer'"
                      [matMenuTriggerFor]="delMenu">
                <mat-icon>delete</mat-icon>
              </button>
              <mat-menu #delMenu="matMenu">
                <div class="del-confirm-menu">
                  <p class="del-confirm-text">Supprimer cet enregistrement ?</p>
                  <div class="del-confirm-btns">
                    <button mat-button>Annuler</button>
                    <button mat-raised-button class="btn-danger" style="font-size:0.8rem;padding:0 10px;height:32px;">
                      Supprimer
                    </button>
                  </div>
                </div>
              </mat-menu>
            </td>
          </ng-container>

          <!-- No data row -->
          <tr class="mat-row" *matNoDataRow>
            <td [colSpan]="displayedColumns.length" class="empty-state">
              <mat-icon class="empty-icon">search_off</mat-icon>
              <p>Aucun résultat pour « {{ searchValue }} »</p>
            </td>
          </tr>

          <tr mat-header-row *matHeaderRowDef="displayedColumns; sticky: true"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns;" class="data-row"></tr>
        </table>
      </div>

      <mat-paginator
        [pageSize]="10"
        [pageSizeOptions]="[10, 25, 50]"
        showFirstLastButtons
        aria-label="Sélectionner la page">
      </mat-paginator>
    </div>
  }

</div>
  `,
  styles: [`
    /* ── Wrapper ────────────────────────────────────────── */
    .page-wrapper {
      padding: 1.5rem;
      max-width: 1400px;
      margin: 0 auto;
    }

    /* ── Header ─────────────────────────────────────────── */
    .page-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 1rem;
      margin-bottom: 1.5rem;
    }
    .header-left {
      display: flex;
      align-items: center;
      gap: 1rem;
    }
    .page-icon {
      width: 52px;
      height: 52px;
      border-radius: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      mat-icon { font-size: 26px; width: 26px; height: 26px; }
    }
    .header-text { display: flex; flex-direction: column; gap: 2px; }
    .page-title  { margin: 0; font-size: 1.4rem; font-weight: 700; color: #0f172a; line-height: 1.2; }
    .page-subtitle { font-size: 0.82rem; color: #64748b; }

    .header-actions {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.5rem;
    }
    .action-btn {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    /* ── Stats grid ─────────────────────────────────────── */
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 1rem;
      margin-bottom: 1.5rem;
    }
    @media (max-width: 1024px) {
      .stats-grid { grid-template-columns: repeat(2, 1fr); }
    }
    @media (max-width: 600px) {
      .stats-grid { grid-template-columns: repeat(2, 1fr); gap: 0.75rem; }
    }

    .stat-card {
      background: #fff;
      border-radius: 16px;
      box-shadow: 0 1px 3px rgba(0,0,0,.08), 0 1px 2px rgba(0,0,0,.04);
      padding: 1.25rem 1.25rem 1rem;
      display: flex;
      flex-direction: row;
      align-items: flex-start;
      gap: 1rem;
      transition: box-shadow .15s;
      &:hover { box-shadow: 0 4px 12px rgba(0,0,0,.1); }
    }
    .stat-icon-wrap {
      width: 46px;
      height: 46px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      mat-icon { font-size: 22px; width: 22px; height: 22px; }
    }
    .stat-body { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .stat-value {
      font-size: 1.75rem;
      font-weight: 700;
      color: #0f172a;
      line-height: 1.1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .stat-label { font-size: 0.78rem; color: #64748b; font-weight: 500; }

    .trend-badge {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      margin-top: 4px;
      padding: 2px 8px;
      border-radius: 100px;
      font-size: 0.7rem;
      font-weight: 600;
      background: #f1f5f9;
      color: #64748b;
      .trend-icon { font-size: 13px; width: 13px; height: 13px; }
      &.trend-up   { background: #dcfce7; color: #16a34a; }
      &.trend-down { background: #fee2e2; color: #dc2626; }
    }

    /* ── Table card ─────────────────────────────────────── */
    .table-card {
      background: #fff;
      border-radius: 16px;
      box-shadow: 0 1px 3px rgba(0,0,0,.08), 0 1px 2px rgba(0,0,0,.04);
      overflow: hidden;
    }
    .table-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 0.75rem;
      padding: 1rem 1.5rem;
      border-bottom: 1px solid #f1f5f9;
    }
    .search-field { max-width: 360px; width: 100%; }
    .row-count { font-size: 0.82rem; color: #64748b; white-space: nowrap; }

    .table-scroll { overflow-x: auto; }

    .list-table { width: 100%; }

    /* Header — bleu foncé, texte blanc */
    ::ng-deep .list-table .mat-mdc-header-row {
      background: #1565c0 !important;
    }
    ::ng-deep .list-table .mat-mdc-header-cell {
      color: #ffffff !important;
      font-size: 0.73rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: .05em;
      border-bottom: none !important;
      border-right: 1px solid rgba(255,255,255,.15) !important;
    }
    ::ng-deep .list-table .mat-mdc-header-cell:last-child {
      border-right: none !important;
    }
    /* Sort header arrow — blanc */
    ::ng-deep .list-table .mat-sort-header-arrow { color: rgba(255,255,255,.75) !important; }
    ::ng-deep .list-table .mat-sort-header-container { color: #fff !important; }

    /* Rows */
    .list-table .data-row {
      height: 52px;
      transition: background .12s;
      &:hover { background: #eff6ff; }
    }
    .list-table .data-row:nth-child(even) { background: #f8fafc; }
    .list-table .data-row:nth-child(even):hover { background: #eff6ff; }

    ::ng-deep .list-table .mat-mdc-cell {
      font-size: 0.875rem;
      color: #1e293b;
      border-bottom: 1px solid #e2e8f0 !important;
      border-right: 1px solid #f1f5f9 !important;
    }
    ::ng-deep .list-table .mat-mdc-cell:last-child {
      border-right: none !important;
    }

    /* Chips / status */
    .chip {
      display: inline-flex;
      align-items: center;
      padding: 3px 10px;
      border-radius: 100px;
      font-size: 0.72rem;
      font-weight: 600;
      white-space: nowrap;
    }
    .status-success { background: #dcfce7; color: #15803d; }
    .status-error   { background: #fee2e2; color: #dc2626; }
    .status-warning { background: #fef9c3; color: #a16207; }
    .status-info    { background: #dbeafe; color: #1d4ed8; }
    .status-neutral { background: #f1f5f9; color: #475569; }

    /* Amount cells */
    .amount-cell { font-weight: 600; color: #1e293b; }

    /* Empty state */
    .empty-state {
      text-align: center;
      padding: 3rem 1rem;
      .empty-icon { font-size: 3rem; width: 3rem; height: 3rem; color: #cbd5e1; display: block; margin: 0 auto 1rem; }
      p { color: #94a3b8; margin: 0; }
    }

    /* ── Bootstrap-like button variants ─────────────────── */
    .btn-primary-app { color: #fff !important; }
    .btn-danger   { background: #dc3545 !important; color: #fff !important; }
    .btn-success  { background: #198754 !important; color: #fff !important; }
    .btn-info     { background: #0dcaf0 !important; color: #000 !important; }
    .btn-warning  { background: #ffc107 !important; color: #000 !important; }
    .btn-secondary { color: #6c757d !important; border-color: #6c757d !important; }

    /* ── Row action buttons ─────────────────────────────── */
    .actions-cell {
      display: flex;
      align-items: center;
      gap: 2px;
      white-space: nowrap;
    }
    .action-view-btn { color: #1565c0 !important; }
    .action-edit-btn { color: #198754 !important; }
    .action-del-btn  { color: #dc3545 !important; }

    /* Delete confirm mini-panel */
    .del-confirm-menu {
      padding: 0.75rem 1rem;
      min-width: 200px;
    }
    .del-confirm-text {
      margin: 0 0 0.75rem;
      font-size: 0.85rem;
      color: #374151;
      font-weight: 500;
    }
    .del-confirm-btns {
      display: flex;
      gap: 0.5rem;
      justify-content: flex-end;
    }

    /* Paginator */
    ::ng-deep .mat-mdc-paginator {
      border-top: 1px solid #f1f5f9;
      background: #fff;
    }

    /* ── Responsive ─────────────────────────────────────── */
    @media (max-width: 768px) {
      .page-wrapper  { padding: 1rem; }
      .page-title    { font-size: 1.1rem; }
      .stat-value    { font-size: 1.35rem; }
      .btn-label     { display: none; }
      .action-btn    { min-width: 0; padding: 0 8px; }
      .table-toolbar { padding: 0.75rem 1rem; }
    }
    @media (max-width: 480px) {
      .page-icon  { width: 40px; height: 40px; border-radius: 10px; }
      .stat-card  { padding: 0.875rem; gap: 0.625rem; }
      .stat-value { font-size: 1.1rem; }
    }
  `],
})
export class AppListPageComponent implements AfterViewInit {

  private readonly route  = inject(ActivatedRoute);
  private readonly dialog = inject(MatDialog);

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort)      sort!: MatSort;

  readonly pageData = toSignal(
    this.route.data.pipe(map(d => (d['_page'] as ListPageData) ?? (d as ListPageData)))
  );

  readonly dataSource = new MatTableDataSource<Record<string, unknown>>([]);

  searchValue = '';
  displayedColumns: string[] = [];

  constructor() {
    effect(() => {
      const pd = this.pageData();
      if (!pd) return;
      this.dataSource.data = pd.rows;
      this.displayedColumns = [...pd.columns.map(c => c.key), '_actions'];
    });
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort      = this.sort;
  }

  /* ── Search ──────────────────────────────────────────── */

  applyFilter(value: string): void {
    this.dataSource.filter = value.trim().toLowerCase();
    if (this.dataSource.paginator) this.dataSource.paginator.firstPage();
  }

  clearSearch(): void {
    this.searchValue = '';
    this.applyFilter('');
  }

  /* ── Header action buttons ───────────────────────────── */

  onActionClick(action: PageAction, pd: ListPageData): void {
    const lbl = action.label.toLowerCase();
    const isCreate = ['nouveau','créer','ajouter','ouvrir','émettre','new'].some(k => lbl.includes(k));
    if (isCreate) {
      this.openCreateDialog(pd);
    }
  }

  /* ── Dialog helpers ──────────────────────────────────── */

  openCreateDialog(pd: ListPageData): void {
    this.dialog.open(CrudDialogComponent, {
      data: {
        mode:        'create',
        title:       pd.title,
        icon:        pd.icon,
        color:       pd.color ?? '#1565c0',
        entityLabel: this.entityLabel(pd.title),
        fields:      this.colsToFields(pd.columns),
      } satisfies CrudDialogData,
      width: '680px',
      maxWidth: '95vw',
      autoFocus: 'first-tabbable',
    });
  }

  openEditDialog(pd: ListPageData, row: Record<string, unknown>): void {
    this.dialog.open(CrudDialogComponent, {
      data: {
        mode:        'edit',
        title:       pd.title,
        icon:        pd.icon,
        color:       pd.color ?? '#1565c0',
        entityLabel: this.entityLabel(pd.title),
        fields:      this.colsToFields(pd.columns),
        values:      row,
      } satisfies CrudDialogData,
      width: '680px',
      maxWidth: '95vw',
      autoFocus: 'first-tabbable',
    });
  }

  openViewDialog(pd: ListPageData, row: Record<string, unknown>): void {
    this.dialog.open(CrudDialogComponent, {
      data: {
        mode:        'view',
        title:       pd.title,
        icon:        pd.icon,
        color:       pd.color ?? '#1565c0',
        entityLabel: this.entityLabel(pd.title),
        fields:      this.colsToFields(pd.columns),
        values:      row,
      } satisfies CrudDialogData,
      width: '680px',
      maxWidth: '95vw',
    });
  }

  /* ── Utilities ───────────────────────────────────────── */

  private colsToFields(cols: ColDef[]): FormField[] {
    return cols.map(c => {
      const field: FormField = {
        key:      c.key,
        label:    c.header,
        type:     c.type === 'status' ? 'select' :
                  c.type === 'date'   ? 'date'   :
                  c.type === 'amount' ? 'number' : 'text',
        required: false,
        cols:     1,
      };
      if (c.type === 'status') {
        field.options = ['Actif', 'Inactif', 'En cours', 'Validé', 'Annulé', 'Payé', 'Livré'];
      }
      return field;
    });
  }

  private entityLabel(title: string): string {
    const words = title.split(' ');
    return words[words.length - 1] ?? title;
  }

  statusClass(val: unknown): string {
    const v = String(val ?? '').toLowerCase();
    if (['actif','payé','livré','validé','confirmé','clôturé','approuvé'].some(s => v.includes(s))) return 'chip status-success';
    if (['inactif','annulé','rejeté','refusé','impayé'].some(s => v.includes(s)))                  return 'chip status-error';
    if (['en cours','en attente','brouillon','partiel'].some(s => v.includes(s)))                   return 'chip status-warning';
    if (['info','soumis','planifié','programmé'].some(s => v.includes(s)))                          return 'chip status-info';
    return 'chip status-neutral';
  }

  iconBg(color?: string): string  { return color ? color + '18' : '#3b82f618'; }
  hexAlpha(color: string): string { return color + '18'; }
}
