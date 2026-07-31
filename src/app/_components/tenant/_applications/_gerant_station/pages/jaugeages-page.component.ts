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
import { CuveJaugeageService, CreateCuveJaugeagePayload } from '../../../../../_shared/services/cuve-jaugeage.service';
import { CuveService } from '../../../../../_shared/services/cuve.service';
import { CuveJaugeage, Cuve } from '../../../../../_shared/api/models';
import { GnfPipe } from '../../../../../_shared/pipes/gnf.pipe';

const C = '#0891b2';

interface JaugeageDialogData {
  jaugeage: CuveJaugeage | null;
  cuves: Cuve[];
}

// ─── Dialog jaugeage ──────────────────────────────────────────────
@Component({
  selector: 'app-jaugeage-form-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatDialogModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatButtonModule, MatIconModule,
  ],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>water_drop</mat-icon></div>
      <div>
        <h2 mat-dialog-title>{{ data.jaugeage ? 'Modifier le jaugeage' : 'Nouveau jaugeage' }}</h2>
        <p class="dlg-sub">{{ data.jaugeage ? 'Modifiez les valeurs mesurées' : 'Enregistrez une mesure de jauge' }}</p>
      </div>
    </div>

    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">

        <mat-form-field appearance="outline" class="span2">
          <mat-label>Cuve *</mat-label>
          <mat-icon matPrefix>propane_tank</mat-icon>
          <mat-select formControlName="cuve_id">
            @for (c of data.cuves; track c.id) {
              <mat-option [value]="c.id">
                {{ c.libelle }} — {{ c.reference }} ({{ c.hydrocarbure?.libelle }})
              </mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Date de jaugeage *</mat-label>
          <mat-icon matPrefix>calendar_today</mat-icon>
          <input matInput formControlName="date_jauge" type="date" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Valeur jauge (m)</mat-label>
          <mat-icon matPrefix>straighten</mat-icon>
          <input matInput formControlName="valeur_jauge" type="number" step="0.01" placeholder="Ex: 1.25" />
          <span matSuffix>m</span>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Volume réel (L) *</mat-label>
          <mat-icon matPrefix>water_drop</mat-icon>
          <input matInput formControlName="volume_reel" type="number" step="1" placeholder="Ex: 12000" />
          <span matSuffix>L</span>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Volume théorique (L) *</mat-label>
          <mat-icon matPrefix>calculate</mat-icon>
          <input matInput formControlName="volume_theorique" type="number" step="1" placeholder="Ex: 12100" />
          <span matSuffix>L</span>
        </mat-form-field>

        <mat-form-field appearance="outline" class="span2">
          <mat-label>Commentaire</mat-label>
          <mat-icon matPrefix>notes</mat-icon>
          <textarea matInput formControlName="commentaire" rows="2" placeholder="Observations éventuelles"></textarea>
        </mat-form-field>

      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button mat-raised-button color="primary" (click)="submit()" [disabled]="form.invalid || saving()">
        @if (saving()) { <mat-icon class="spin">sync</mat-icon> } @else { <mat-icon>save</mat-icon> }
        {{ data.jaugeage ? 'Enregistrer' : 'Créer le jaugeage' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dlg-header { display:flex;align-items:center;gap:12px;padding:20px 24px 0; }
    .dlg-icon { width:44px;height:44px;border-radius:12px;background:#e0f7fa;display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .dlg-icon mat-icon { color:#0891b2; }
    h2[mat-dialog-title] { margin:0;font-size:1.1rem;font-weight:700;color:#0f172a; }
    .dlg-sub { margin:2px 0 0;font-size:0.78rem;color:#64748b; }
    .form-grid { display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;min-width:520px;padding-top:12px; }
    .span2 { grid-column:span 2; }
    mat-form-field { width:100%; }
    .spin { animation:spin 1s linear infinite; }
    @keyframes spin { from{transform:rotate(0deg)}to{transform:rotate(360deg)} }
  `],
})
export class JaugeageFormDialogComponent {
  private fb        = inject(FormBuilder);
  private jaugSvc   = inject(CuveJaugeageService);
  private dialogRef = inject(MatDialogRef<JaugeageFormDialogComponent>);
  private toast     = inject(ToastrService);
  data              = inject(MAT_DIALOG_DATA) as JaugeageDialogData;

  saving = signal(false);

  private today = new Date().toISOString().slice(0, 10);

  form = this.fb.group({
    cuve_id:          [this.data.jaugeage?.cuve_id ?? null,          Validators.required],
    date_jauge:       [this.data.jaugeage?.date_jauge ?? this.today,  Validators.required],
    valeur_jauge:     [this.data.jaugeage?.valeur_jauge ?? null],
    volume_reel:      [this.data.jaugeage?.volume_reel ?? null,       Validators.required],
    volume_theorique: [this.data.jaugeage?.volume_theorique ?? null,  Validators.required],
    commentaire:      [this.data.jaugeage?.commentaire ?? ''],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;

    const payload: CreateCuveJaugeagePayload = {
      cuve_id:          Number(v.cuve_id),
      date_jauge:       v.date_jauge!,
      valeur_jauge:     v.valeur_jauge ? Number(v.valeur_jauge) : undefined,
      volume_reel:      Number(v.volume_reel),
      volume_theorique: Number(v.volume_theorique),
      commentaire:      v.commentaire || undefined,
    };

    const req = this.data.jaugeage
      ? this.jaugSvc.update(this.data.jaugeage.id, payload).pipe(
          switchMap(() => this.jaugSvc.getOne(this.data.jaugeage!.id))
        )
      : this.jaugSvc.create(payload).pipe(
          switchMap(j => this.jaugSvc.getOne(j.id))
        );

    req.subscribe({
      next: (j) => {
        this.toast.success(this.data.jaugeage ? 'Jaugeage modifié' : 'Jaugeage créé');
        this.dialogRef.close(j);
      },
      error: (e) => { this.toast.error(e.message || 'Erreur'); this.saving.set(false); },
    });
  }
}

// ─── Page Jaugeages ────────────────────────────────────────────────
@Component({
  selector: 'app-jaugeages-page',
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
          <div class="page-icon" style="background:${C}"><mat-icon>water_drop</mat-icon></div>
          <div class="header-text">
            <h1 class="page-title">Jaugeages</h1>
            <span class="page-subtitle">
              @if (loading()) { Chargement... }
              @else { {{ jaugeages().length }} enregistrement{{ jaugeages().length !== 1 ? 's' : '' }} }
            </span>
          </div>
        </div>
        <button mat-raised-button color="primary" class="action-btn" (click)="openCreate()">
          <mat-icon>add</mat-icon><span class="btn-label">Nouveau jaugeage</span>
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
            <input matInput [(ngModel)]="searchValue" (ngModelChange)="applyFilter($event)"
              placeholder="Rechercher…" />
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
                <div class="sk" style="width:120px;height:14px"></div>
                <div class="sk" style="width:100px;height:14px"></div>
                <div class="sk" style="width:80px;height:14px"></div>
                <div class="sk" style="width:80px;height:14px"></div>
                <div class="sk" style="width:80px;height:14px"></div>
                <div class="sk" style="width:60px;height:22px;border-radius:999px"></div>
                <div class="sk" style="width:100px;height:30px;border-radius:4px"></div>
              </div>
            }
          } @else {
            <table mat-table [dataSource]="dataSource" matSort class="hg-table">

              <ng-container matColumnDef="cuve">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Cuve</th>
                <td mat-cell *matCellDef="let j">
                  <div class="cell-main">{{ cuveName(j.cuve_id) }}</div>
                  <div class="cell-sub">{{ cuveHydro(j.cuve_id) }}</div>
                </td>
              </ng-container>

              <ng-container matColumnDef="date_jauge">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Date</th>
                <td mat-cell *matCellDef="let j" class="cell-muted">{{ j.date_jauge }}</td>
              </ng-container>

              <ng-container matColumnDef="valeur_jauge">
                <th mat-header-cell *matHeaderCellDef class="align-right">Valeur (m)</th>
                <td mat-cell *matCellDef="let j" class="align-right">
                  {{ j.valeur_jauge != null ? (j.valeur_jauge | gnf:'m':2) : '—' }}
                </td>
              </ng-container>

              <ng-container matColumnDef="volume_reel">
                <th mat-header-cell *matHeaderCellDef class="align-right">Vol. réel</th>
                <td mat-cell *matCellDef="let j" class="align-right cell-main">
                  {{ j.volume_reel | gnf:'L' }}
                </td>
              </ng-container>

              <ng-container matColumnDef="volume_theorique">
                <th mat-header-cell *matHeaderCellDef class="align-right">Vol. théorique</th>
                <td mat-cell *matCellDef="let j" class="align-right cell-muted">
                  {{ j.volume_theorique | gnf:'L' }}
                </td>
              </ng-container>

              <ng-container matColumnDef="ecart">
                <th mat-header-cell *matHeaderCellDef class="align-right">Écart</th>
                <td mat-cell *matCellDef="let j" class="align-right">
                  <span [class]="ecartClass(j.ecart)">{{ j.ecart | gnf:'L' }}</span>
                </td>
              </ng-container>

              <ng-container matColumnDef="commentaire">
                <th mat-header-cell *matHeaderCellDef>Commentaire</th>
                <td mat-cell *matCellDef="let j" class="cell-muted">{{ j.commentaire || '—' }}</td>
              </ng-container>

              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Actions</th>
                <td mat-cell *matCellDef="let j" class="actions-cell">
                  <button mat-raised-button class="btn-actions" [matMenuTriggerFor]="jaugMenu">
                    <mat-icon>more_vert</mat-icon><span class="btn-action-label">Actions</span>
                  </button>
                  <mat-menu #jaugMenu="matMenu" xPosition="before">
                    <button mat-menu-item (click)="openEdit(j)">
                      <mat-icon class="mi-edit">edit</mat-icon><span>Modifier</span>
                    </button>
                    <mat-divider></mat-divider>
                    <button mat-menu-item class="mi-del-item" (click)="remove(j)">
                      <mat-icon class="mi-del">delete</mat-icon><span>Supprimer</span>
                    </button>
                  </mat-menu>
                </td>
              </ng-container>

              <tr class="mat-row" *matNoDataRow>
                <td [colSpan]="cols.length" class="empty-state">
                  <mat-icon class="empty-icon">search_off</mat-icon>
                  <p>Aucun jaugeage trouvé.</p>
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
    .table-scroll { overflow-x:auto; }
    .hg-table { width:100%;min-width:900px; }

    ::ng-deep .hg-table .mat-mdc-header-row { background:${C} !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell { color:#fff !important;font-size:0.73rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;border-bottom:none !important;border-right:1px solid rgba(255,255,255,.15) !important;padding:0 12px !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell:last-child { border-right:none !important; }
    ::ng-deep .hg-table .mat-sort-header-arrow { color:rgba(255,255,255,.75) !important; }
    ::ng-deep .hg-table .mat-sort-header-container { color:#fff !important; }

    .data-row { height:60px;transition:background .12s; }
    .data-row:hover { background:#e0f7fa !important; }
    .data-row:nth-child(even) { background:#f0fcff; }
    ::ng-deep .hg-table .mat-mdc-cell { font-size:0.875rem;color:#1e293b;border:1px solid #d1d5db !important;padding:0 12px !important; }

    .align-right { text-align:right !important; }
    .cell-main { font-weight:600;font-size:0.85rem;color:#0f172a; }
    .cell-sub { font-size:0.75rem;color:#94a3b8; }
    .cell-muted { color:#64748b;font-size:0.82rem; }

    .ecart-ok  { color:#15803d;font-weight:600; }
    .ecart-bad { color:#dc2626;font-weight:600; }

    .actions-cell { white-space:nowrap;display:flex;gap:4px;align-items:center;padding:8px 12px !important; }
    .btn-actions { background:${C} !important;color:#fff !important;font-size:0.72rem !important;height:32px !important;line-height:32px !important;min-width:0 !important; }
    .btn-actions mat-icon { font-size:14px;width:14px;height:14px; }
    ::ng-deep .mi-edit { color:#198754 !important; }
    ::ng-deep .mi-del  { color:#dc3545 !important; }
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
      .action-btn { min-width:0;padding:0 8px; }
      .btn-action-label { display:none; }
    }
  `],
})
export class JaugeagesPageComponent implements OnInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort)      sort!: MatSort;

  private jaugSvc  = inject(CuveJaugeageService);
  private cuveSvc  = inject(CuveService);
  private dialog   = inject(MatDialog);
  private toast    = inject(ToastrService);

  loading   = signal(true);
  jaugeages = signal<CuveJaugeage[]>([]);
  cuves     = signal<Cuve[]>([]);
  sk        = Array(6).fill(0);

  dataSource  = new MatTableDataSource<CuveJaugeage>([]);
  searchValue = '';
  cols        = ['cuve', 'date_jauge', 'valeur_jauge', 'volume_reel', 'volume_theorique', 'ecart', 'commentaire', 'actions'];

  private cuveMap = computed(() => Object.fromEntries(this.cuves().map(c => [c.id, c])));

  cuveName = (id: number) => this.cuveMap()[id]?.libelle ?? `Cuve #${id}`;
  cuveHydro = (id: number) => this.cuveMap()[id]?.hydrocarbure?.libelle ?? '';
  ecartClass = (ecart: number) => ecart === 0 ? 'ecart-ok' : 'ecart-bad';

  stats = computed(() => {
    const list = this.jaugeages();
    const totalEcart = list.reduce((s, j) => s + Math.abs(j.ecart), 0);
    const avgEcart = list.length ? Math.round(totalEcart / list.length) : 0;
    return [
      { label: 'Total jaugeages',  value: list.length.toString(),             icon: 'water_drop',  color: C         },
      { label: 'Écart cumulé (L)', value: totalEcart.toLocaleString('fr-GN'), icon: 'compare_arrows', color: '#f97316' },
      { label: 'Écart moyen (L)',  value: avgEcart.toLocaleString('fr-GN'),   icon: 'trending_flat',  color: '#64748b' },
      { label: 'Cuves jaugées',    value: new Set(list.map(j => j.cuve_id)).size.toString(), icon: 'propane_tank', color: '#10b981' },
    ];
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    forkJoin({
      jaugeages: this.jaugSvc.list(),
      cuves:     this.cuveSvc.list(),
    }).subscribe({
      next: ({ jaugeages, cuves }) => {
        const sorted = [...jaugeages].sort((a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        this.jaugeages.set(sorted);
        this.cuves.set(cuves);
        this.dataSource.data = sorted;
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

  private openDialog(jaugeage: CuveJaugeage | null): void {
    this.dialog.open(JaugeageFormDialogComponent, {
      width: '620px',
      maxWidth: '97vw',
      maxHeight: '92vh',
      data: { jaugeage, cuves: this.cuves() } as JaugeageDialogData,
    }).afterClosed().subscribe((j: CuveJaugeage | undefined) => {
      if (!j) return;
      if (jaugeage) {
        this.jaugeages.update(l => l.map(x => x.id === j.id ? j : x));
      } else {
        this.jaugeages.update(l => [j, ...l]);
      }
      this.dataSource.data = this.jaugeages();
    });
  }

  openCreate(): void          { this.openDialog(null); }
  openEdit(j: CuveJaugeage): void { this.openDialog(j); }

  remove(j: CuveJaugeage): void {
    if (!confirm(`Supprimer ce jaugeage du ${j.date_jauge} ?`)) return;
    this.jaugSvc.delete(j.id).subscribe({
      next: () => {
        this.jaugeages.update(l => l.filter(x => x.id !== j.id));
        this.dataSource.data = this.jaugeages();
        this.toast.success('Jaugeage supprimé');
      },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }
}
