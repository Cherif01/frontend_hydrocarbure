import { Component, inject, signal, computed, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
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
import { ToastrService } from 'ngx-toastr';
import { GnfPipe } from '../../../../../_shared/pipes/gnf.pipe';
import { NumberSpacingDirective } from '../../../../../_shared/directives/number-spacing.directive';
import { ApprovisionService } from '../../../../../_shared/services/approvision.service';
import { AffectationCiterneService } from '../../../../../_shared/services/affectation-citerne.service';
import { StationService } from '../../../../../_shared/services/station.service';
import { Approvision, AffectationCiterne, Station } from '../../../../../_shared/api/models';

const C = '#f57c00';

interface CreateApprovisionSimpleDialogData {
  stations: Station[];
  affectations: AffectationCiterne[];
}

@Component({
  selector: 'app-create-approvision-simple-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatDialogModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatButtonModule, MatIconModule,
    NumberSpacingDirective, GnfPipe
  ],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>inventory</mat-icon></div>
      <div>
        <h2 mat-dialog-title>Nouvelle réception carburant</h2>
        <p class="dlg-sub">Enregistrer un approvisionnement</p>
      </div>
    </div>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">
        <mat-form-field appearance="outline">
          <mat-label>Référence *</mat-label>
          <mat-icon matPrefix>tag</mat-icon>
          <input matInput formControlName="reference">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Date réception *</mat-label>
          <mat-icon matPrefix>calendar_today</mat-icon>
          <input matInput formControlName="date_approvision" type="date">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Station *</mat-label>
          <mat-icon matPrefix>store</mat-icon>
          <mat-select formControlName="station_id">
            @for (s of data.stations; track s.id) {
              <mat-option [value]="s.id">{{ s.libelle }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Affectation citerne *</mat-label>
          <mat-icon matPrefix>airport_shuttle</mat-icon>
          <mat-select formControlName="affectation_citerne_id">
            @for (a of data.affectations; track a.id) {
              <mat-option [value]="a.id">
                Citerne {{ a.citerne?.immatriculation ?? '#' + a.citerne_id }} — {{ a.date_affectation }}
              </mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Volume théorique (L) *</mat-label>
          <mat-icon matPrefix>science</mat-icon>
          <input matInput formControlName="total_litre_theorique" appNumberSpacing placeholder="Ex: 10 000">
          <span matSuffix>L</span>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Volume réel (L)</mat-label>
          <mat-icon matPrefix>water_drop</mat-icon>
          <input matInput formControlName="total_litre_reel" appNumberSpacing placeholder="0 si non mesuré">
          <span matSuffix>L</span>
        </mat-form-field>
        <div class="ecart-info span2">
          <mat-icon>compare_arrows</mat-icon>
          <span>Écart estimé :</span>
          <strong [class.ecart-red]="ecart() > 0" [class.ecart-ok]="ecart() === 0">{{ ecart() | gnf:'L':0 }}</strong>
        </div>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button mat-raised-button [style.background]="C" style="color:#fff" (click)="submit()" [disabled]="form.invalid || saving()">
        @if (saving()) { <mat-icon class="spin">sync</mat-icon> }
        @else { <mat-icon>save</mat-icon> }
        Enregistrer la réception
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    @keyframes spin { to { transform:rotate(360deg); } }
    .dlg-header { display:flex; align-items:center; gap:12px; padding:20px 24px 0; }
    .dlg-icon { width:44px; height:44px; border-radius:12px; background:#fff3e0; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .dlg-icon mat-icon { color:${C}; }
    h2[mat-dialog-title] { margin:0; font-size:1.1rem; font-weight:700; color:#0f172a; }
    .dlg-sub { margin:2px 0 0; font-size:0.78rem; color:#64748b; }
    .form-grid { display:grid; grid-template-columns:1fr 1fr; gap:4px 12px; min-width:580px; padding-top:12px; }
    .span2 { grid-column:span 2; }
    mat-form-field { width:100%; }
    .ecart-info { display:flex; align-items:center; gap:8px; padding:10px 12px; background:#f8fafc; border-radius:10px; border:1px solid #e2e8f0; font-size:0.85rem; }
    .ecart-info mat-icon { font-size:18px; width:18px; height:18px; color:#64748b; }
    .ecart-red { color:#dc2626; font-weight:700; }
    .ecart-ok { color:#15803d; font-weight:700; }
    .spin { animation:spin 1s linear infinite; }
  `]
})
export class CreateApprovisionSimpleDialog {
  private readonly fb = inject(FormBuilder);
  private readonly approvisionSvc = inject(ApprovisionService);
  private readonly dialogRef = inject(MatDialogRef<CreateApprovisionSimpleDialog>);
  private readonly toastr = inject(ToastrService);
  readonly data = inject(MAT_DIALOG_DATA) as CreateApprovisionSimpleDialogData;

  saving = signal(false);
  readonly C = C;
  private readonly today = new Date().toISOString().slice(0, 10);

  form = this.fb.group({
    reference: ['APP-' + Date.now(), Validators.required],
    date_approvision: [this.today, Validators.required],
    station_id: [null as number | null, Validators.required],
    affectation_citerne_id: [null as number | null, Validators.required],
    total_litre_theorique: [null as number | null, Validators.required],
    total_litre_reel: [0 as number | null]
  });

  ecart = computed(() => {
    const theo = Number(this.form.get('total_litre_theorique')?.value) || 0;
    const reel = Number(this.form.get('total_litre_reel')?.value) || 0;
    return theo - reel;
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;
    this.approvisionSvc.create({
      reference: v.reference!,
      station_id: Number(v.station_id),
      affectation_citerne_id: Number(v.affectation_citerne_id),
      date_approvision: v.date_approvision!,
      total_litre_theorique: Number(v.total_litre_theorique),
      total_litre_reel: Number(v.total_litre_reel) || 0,
      appro_compartiment_jauges: []
    }).subscribe({
      next: (result) => {
        this.toastr.success('Réception enregistrée');
        this.dialogRef.close(result);
      },
      error: (e) => {
        this.toastr.error(e?.error?.message || 'Erreur lors de l\'enregistrement');
        this.saving.set(false);
      }
    });
  }
}

interface StationSummary {
  stationId: number;
  stationLibelle: string;
  nbAppros: number;
  totalLitresReel: number;
  totalLitresTheorique: number;
  totalEcart: number;
}

@Component({
  selector: 'app-receptions-page',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatTableModule, MatPaginatorModule, MatSortModule,
    MatButtonModule, MatIconModule, MatDialogModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatTooltipModule, GnfPipe
  ],
  template: `
    <div class="page-wrapper">

      <div class="page-header">
        <div class="header-left">
          <div class="page-icon"><mat-icon>inventory</mat-icon></div>
          <div>
            <h1 class="page-title">Réceptions Carburant</h1>
            <span class="page-subtitle">
              @if (loading()) { Chargement... }
              @else { {{ approvisions().length }} approvisionnement{{ approvisions().length !== 1 ? 's' : '' }} }
            </span>
          </div>
        </div>
        <button mat-raised-button [style.background]="C" style="color:#fff" (click)="openCreateDialog()">
          <mat-icon>add</mat-icon>
          Nouvelle réception
        </button>
      </div>

      <div class="stats-grid">
        <div class="stat-card stat-orange">
          <div class="stat-icon"><mat-icon>inventory</mat-icon></div>
          <div class="stat-body">
            <div class="stat-value">{{ nbApprovisions() }}</div>
            <div class="stat-label">Total approvisions</div>
          </div>
        </div>
        <div class="stat-card stat-blue">
          <div class="stat-icon"><mat-icon>water_drop</mat-icon></div>
          <div class="stat-body">
            <div class="stat-value">{{ volumeLivre() | gnf:'L':0 }}</div>
            <div class="stat-label">Volume total livré</div>
          </div>
        </div>
        <div class="stat-card stat-teal">
          <div class="stat-icon"><mat-icon>science</mat-icon></div>
          <div class="stat-body">
            <div class="stat-value">{{ volumeTheorique() | gnf:'L':0 }}</div>
            <div class="stat-label">Volume théorique</div>
          </div>
        </div>
        <div class="stat-card" [class.stat-red]="ecartTotal() > 0" [class.stat-green]="ecartTotal() === 0">
          <div class="stat-icon"><mat-icon>compare_arrows</mat-icon></div>
          <div class="stat-body">
            <div class="stat-value">{{ ecartTotal() | gnf:'L':0 }}</div>
            <div class="stat-label">Écart total</div>
          </div>
        </div>
      </div>

      <div class="section-card">
        <div class="filter-bar">
          <mat-form-field appearance="outline" style="min-width:180px;" subscriptSizing="dynamic">
            <mat-label>Station</mat-label>
            <mat-select [(ngModel)]="filterStation" (ngModelChange)="applyFilters()">
              <mat-option [value]="0">Toutes les stations</mat-option>
              @for (s of stations(); track s.id) {
                <mat-option [value]="s.id">{{ s.libelle }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" style="min-width:150px;" subscriptSizing="dynamic">
            <mat-label>Du</mat-label>
            <input matInput type="date" [(ngModel)]="dateFrom" (ngModelChange)="applyFilters()">
          </mat-form-field>
          <mat-form-field appearance="outline" style="min-width:150px;" subscriptSizing="dynamic">
            <mat-label>Au</mat-label>
            <input matInput type="date" [(ngModel)]="dateTo" (ngModelChange)="applyFilters()">
          </mat-form-field>
          <mat-form-field appearance="outline" style="flex:1;min-width:200px;" subscriptSizing="dynamic">
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="searchText" (ngModelChange)="applyFilters()" placeholder="Référence, station…">
          </mat-form-field>
        </div>

        <div class="table-scroll">
          <table mat-table [dataSource]="dataSource" matSort class="hg-table">

            <ng-container matColumnDef="reference">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Référence</th>
              <td mat-cell *matCellDef="let a" class="cell-main">{{ a.reference }}</td>
            </ng-container>

            <ng-container matColumnDef="date_approvision">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Date</th>
              <td mat-cell *matCellDef="let a" class="cell-muted">{{ a.date_approvision }}</td>
            </ng-container>

            <ng-container matColumnDef="station">
              <th mat-header-cell *matHeaderCellDef>Station</th>
              <td mat-cell *matCellDef="let a" class="cell-muted">{{ a.station?.libelle ?? '—' }}</td>
            </ng-container>

            <ng-container matColumnDef="affectation">
              <th mat-header-cell *matHeaderCellDef>Citerne</th>
              <td mat-cell *matCellDef="let a" class="cell-muted">
                {{ a.affectation_citerne?.citerne?.immatriculation ?? '—' }}
              </td>
            </ng-container>

            <ng-container matColumnDef="total_litre_theorique">
              <th mat-header-cell *matHeaderCellDef style="text-align:right;" mat-sort-header>Vol. théorique</th>
              <td mat-cell *matCellDef="let a" style="text-align:right;" class="cell-muted">{{ a.total_litre_theorique | gnf:'L':0 }}</td>
            </ng-container>

            <ng-container matColumnDef="total_litre_reel">
              <th mat-header-cell *matHeaderCellDef style="text-align:right;" mat-sort-header>Vol. réel</th>
              <td mat-cell *matCellDef="let a" style="text-align:right;" class="cell-main">{{ a.total_litre_reel | gnf:'L':0 }}</td>
            </ng-container>

            <ng-container matColumnDef="ecart">
              <th mat-header-cell *matHeaderCellDef style="text-align:right;" mat-sort-header>Écart</th>
              <td mat-cell *matCellDef="let a" style="text-align:right;">
                @if (a.ecart > 0) {
                  <span class="ecart-bad">▼ {{ a.ecart | gnf:'L':0 }}</span>
                } @else {
                  <span class="ecart-ok">✓ Exact</span>
                }
              </td>
            </ng-container>

            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef>Actions</th>
              <td mat-cell *matCellDef="let a">
                <button mat-icon-button color="warn" matTooltip="Supprimer" (click)="deleteApprovision(a)">
                  <mat-icon>delete</mat-icon>
                </button>
              </td>
            </ng-container>

            <tr class="mat-row" *matNoDataRow>
              <td [colSpan]="cols.length" class="empty-state">
                <mat-icon class="empty-icon">search_off</mat-icon>
                <p>Aucun approvisionnement trouvé</p>
              </td>
            </tr>
            <tr mat-header-row *matHeaderRowDef="cols; sticky:true"></tr>
            <tr mat-row *matRowDef="let row; columns:cols" class="data-row"></tr>
          </table>
        </div>
        <mat-paginator [pageSize]="15" [pageSizeOptions]="[10,15,30,50]" showFirstLastButtons></mat-paginator>
      </div>

      @if (!loading() && stationSummaries().length > 0) {
        <div class="section-card">
          <div class="section-title">
            <mat-icon style="color:${C}">bar_chart</mat-icon>
            <span>Résumé par station</span>
            <span class="section-badge">{{ stationSummaries().length }}</span>
          </div>
          <div class="summary-list">
            @for (sg of stationSummaries(); track sg.stationId) {
              <div class="summary-card">
                <div class="summary-header">
                  <div class="summary-name">{{ sg.stationLibelle }}</div>
                  <span class="badge-appros">{{ sg.nbAppros }} appros</span>
                </div>
                <div class="summary-amounts">
                  <span class="s-reel">{{ sg.totalLitresReel | gnf:'L':0 }} réel</span>
                  <span class="s-theo">{{ sg.totalLitresTheorique | gnf:'L':0 }} théo.</span>
                  @if (sg.totalEcart > 0) {
                    <span class="s-ecart-bad">▼ {{ sg.totalEcart | gnf:'L':0 }}</span>
                  } @else {
                    <span class="s-ecart-ok">✓ Pas d'écart</span>
                  }
                </div>
                <div class="bar-wrap">
                  <div class="bar-inner" [style.width.%]="getBarPct(sg)" [class.bar-ok]="sg.totalEcart === 0" [class.bar-bad]="sg.totalEcart > 0"></div>
                </div>
              </div>
            }
          </div>
        </div>
      }

    </div>
  `,
  styles: [`
    .page-wrapper { padding:1.5rem; max-width:1400px; margin:0 auto; }
    .page-header { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:1rem; margin-bottom:1.5rem; }
    .header-left { display:flex; align-items:center; gap:1rem; }
    .page-icon { width:52px; height:52px; border-radius:14px; background:${C}; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .page-icon mat-icon { font-size:26px; width:26px; height:26px; color:#fff; }
    .page-title { margin:0; font-size:1.4rem; font-weight:700; color:#0f172a; line-height:1.2; }
    .page-subtitle { font-size:0.82rem; color:#64748b; }

    .stats-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:1rem; margin-bottom:1.5rem; }
    @media(max-width:1024px){ .stats-grid { grid-template-columns:repeat(2,1fr); } }

    .stat-card { background:#fff; border-radius:16px; box-shadow:0 1px 4px rgba(0,0,0,.07); padding:1.25rem; display:flex; align-items:center; gap:1rem; transition:box-shadow .15s; }
    .stat-card:hover { box-shadow:0 4px 12px rgba(0,0,0,.1); }
    .stat-icon { width:46px; height:46px; border-radius:12px; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .stat-icon mat-icon { font-size:22px; width:22px; height:22px; }
    .stat-value { font-size:1.4rem; font-weight:700; color:#0f172a; word-break:break-all; }
    .stat-label { font-size:0.78rem; color:#64748b; }

    .stat-orange .stat-icon { background:#fff3e0; } .stat-orange .stat-icon mat-icon { color:${C}; }
    .stat-blue .stat-icon { background:#dbeafe; } .stat-blue .stat-icon mat-icon { color:#1976d2; }
    .stat-teal .stat-icon { background:#ccfbf1; } .stat-teal .stat-icon mat-icon { color:#0d9488; }
    .stat-red .stat-icon { background:#fee2e2; } .stat-red .stat-icon mat-icon { color:#dc2626; }
    .stat-red .stat-value { color:#dc2626; }
    .stat-green .stat-icon { background:#dcfce7; } .stat-green .stat-icon mat-icon { color:#15803d; }
    .stat-green .stat-value { color:#15803d; }

    .section-card { background:#fff; border-radius:18px; box-shadow:0 1px 4px rgba(0,0,0,.07); padding:1.25rem; margin-bottom:1.5rem; }
    .filter-bar { display:flex; align-items:center; flex-wrap:wrap; gap:1rem; margin-bottom:1rem; }
    .section-title { display:flex; align-items:center; gap:8px; font-weight:700; font-size:0.95rem; color:#0f172a; margin-bottom:1rem; }
    .section-title mat-icon { font-size:20px; width:20px; height:20px; }
    .section-badge { background:#e2e8f0; color:#475569; font-size:0.72rem; padding:2px 8px; border-radius:100px; font-weight:700; }

    .table-scroll { overflow-x:auto; }
    .hg-table { width:100%; min-width:900px; }
    ::ng-deep .hg-table .mat-mdc-header-row { background:${C} !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell { color:#fff !important; font-size:0.72rem; font-weight:700; text-transform:uppercase; letter-spacing:.05em; border-bottom:none !important; border-right:1px solid rgba(255,255,255,.15) !important; padding:0 12px !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell:last-child { border-right:none !important; }
    ::ng-deep .hg-table .mat-sort-header-arrow { color:rgba(255,255,255,.75) !important; }
    ::ng-deep .hg-table .mat-sort-header-container { color:#fff !important; }
    .data-row { height:56px; transition:background .12s; }
    .data-row:hover td { background:#fff3e0 !important; }
    ::ng-deep .hg-table .mat-mdc-cell { font-size:0.875rem; color:#1e293b; border:1px solid #d1d5db !important; padding:0 12px !important; }

    .cell-main { font-weight:600; font-size:0.85rem; color:#0f172a; }
    .cell-muted { color:#64748b; font-size:0.82rem; }
    .ecart-bad { color:#dc2626; font-weight:700; font-size:0.85rem; }
    .ecart-ok { color:#15803d; font-weight:700; font-size:0.85rem; }

    .empty-state { text-align:center; padding:3rem 1rem; }
    .empty-icon { font-size:3rem; width:3rem; height:3rem; color:#cbd5e1; display:block; margin:0 auto 1rem; }
    .empty-state p { color:#94a3b8; margin:0; }

    ::ng-deep .mat-mdc-paginator { border-top:1px solid #f1f5f9; }

    .summary-list { display:flex; flex-direction:column; gap:10px; }
    .summary-card { border:1px solid #e2e8f0; border-radius:12px; padding:12px 14px; background:#f8fafc; transition:box-shadow .12s; }
    .summary-card:hover { box-shadow:0 2px 8px rgba(0,0,0,.08); background:#fff; }
    .summary-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; }
    .summary-name { font-weight:700; font-size:0.9rem; color:#0f172a; }
    .badge-appros { background:#fff3e0; color:${C}; font-size:0.72rem; padding:2px 8px; border-radius:100px; font-weight:700; }
    .summary-amounts { display:flex; align-items:center; gap:16px; margin-bottom:8px; flex-wrap:wrap; }
    .s-reel { font-size:0.82rem; font-weight:700; color:#0f172a; }
    .s-theo { font-size:0.78rem; color:#64748b; }
    .s-ecart-bad { font-size:0.8rem; font-weight:600; color:#dc2626; }
    .s-ecart-ok { font-size:0.8rem; font-weight:600; color:#15803d; }
    .bar-wrap { background:#e2e8f0; border-radius:6px; height:8px; overflow:hidden; }
    .bar-inner { height:100%; border-radius:6px; transition:width .4s ease; min-width:4px; }
    .bar-ok { background:linear-gradient(90deg,${C},#fb923c); }
    .bar-bad { background:linear-gradient(90deg,#dc2626,#f87171); }
  `]
})
export class ReceptionsPageComponent implements OnInit, AfterViewInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  private readonly approvisionSvc = inject(ApprovisionService);
  private readonly affectationSvc = inject(AffectationCiterneService);
  private readonly stationSvc = inject(StationService);
  private readonly dialog = inject(MatDialog);
  private readonly toastr = inject(ToastrService);

  readonly C = C;
  loading = signal(true);
  approvisions = signal<Approvision[]>([]);
  affectations = signal<AffectationCiterne[]>([]);
  stations = signal<Station[]>([]);

  filterStation = 0;
  dateFrom = '';
  dateTo = '';
  searchText = '';

  cols = ['reference', 'date_approvision', 'station', 'affectation', 'total_litre_theorique', 'total_litre_reel', 'ecart', 'actions'];
  dataSource = new MatTableDataSource<Approvision>([]);

  nbApprovisions = computed(() => this.approvisions().length);
  volumeLivre = computed(() => this.approvisions().reduce((s, a) => s + a.total_litre_reel, 0));
  volumeTheorique = computed(() => this.approvisions().reduce((s, a) => s + a.total_litre_theorique, 0));
  ecartTotal = computed(() => this.approvisions().reduce((s, a) => s + a.ecart, 0));

  stationSummaries = computed<StationSummary[]>(() => {
    const map = new Map<number, StationSummary>();
    for (const a of this.approvisions()) {
      const sid = a.station_id;
      if (!map.has(sid)) {
        map.set(sid, {
          stationId: sid,
          stationLibelle: a.station?.libelle ?? `Station #${sid}`,
          nbAppros: 0,
          totalLitresReel: 0,
          totalLitresTheorique: 0,
          totalEcart: 0
        });
      }
      const sg = map.get(sid)!;
      sg.nbAppros++;
      sg.totalLitresReel += a.total_litre_reel;
      sg.totalLitresTheorique += a.total_litre_theorique;
      sg.totalEcart += a.ecart;
    }
    return Array.from(map.values()).sort((a, b) => b.totalLitresReel - a.totalLitresReel);
  });

  getBarPct(sg: StationSummary): number {
    const maxReel = Math.max(...this.stationSummaries().map(s => s.totalLitresReel), 1);
    return Math.round((sg.totalLitresReel / maxReel) * 100);
  }

  ngOnInit(): void { this.load(); }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  load(): void {
    this.loading.set(true);
    forkJoin({
      approvisions: this.approvisionSvc.list().pipe(catchError(() => of([] as Approvision[]))),
      affectations: this.affectationSvc.list().pipe(catchError(() => of([] as AffectationCiterne[]))),
      stations: this.stationSvc.list().pipe(catchError(() => of([] as Station[])))
    }).subscribe({
      next: ({ approvisions, affectations, stations }) => {
        this.approvisions.set(approvisions);
        this.affectations.set(affectations);
        this.stations.set(stations);
        this.loading.set(false);
        this.applyFilters();
        setTimeout(() => {
          this.dataSource.paginator = this.paginator;
          this.dataSource.sort = this.sort;
        });
      },
      error: () => {
        this.toastr.error('Erreur lors du chargement');
        this.loading.set(false);
      }
    });
  }

  applyFilters(): void {
    let data = [...this.approvisions()].sort((a, b) =>
      new Date(b.date_approvision).getTime() - new Date(a.date_approvision).getTime()
    );
    if (this.filterStation > 0) {
      data = data.filter(a => a.station_id === this.filterStation);
    }
    if (this.dateFrom) {
      const from = new Date(this.dateFrom);
      data = data.filter(a => new Date(a.date_approvision) >= from);
    }
    if (this.dateTo) {
      const to = new Date(this.dateTo);
      data = data.filter(a => new Date(a.date_approvision) <= to);
    }
    if (this.searchText.trim()) {
      const q = this.searchText.trim().toLowerCase();
      data = data.filter(a =>
        a.reference.toLowerCase().includes(q) ||
        (a.station?.libelle ?? '').toLowerCase().includes(q) ||
        (a.affectation_citerne?.citerne?.immatriculation ?? '').toLowerCase().includes(q)
      );
    }
    this.dataSource.data = data;
  }

  openCreateDialog(): void {
    this.dialog.open(CreateApprovisionSimpleDialog, {
      width: '700px',
      maxWidth: '97vw',
      maxHeight: '92vh',
      data: { stations: this.stations(), affectations: this.affectations() } as CreateApprovisionSimpleDialogData
    }).afterClosed().subscribe((result: Approvision | undefined) => {
      if (result) this.load();
    });
  }

  deleteApprovision(a: Approvision): void {
    if (!confirm(`Supprimer l'approvisionnement « ${a.reference} » ?`)) return;
    this.approvisionSvc.delete(a.id).subscribe({
      next: () => {
        this.toastr.success('Approvisionnement supprimé');
        this.load();
      },
      error: (e) => this.toastr.error(e?.error?.message || 'Erreur lors de la suppression')
    });
  }
}
