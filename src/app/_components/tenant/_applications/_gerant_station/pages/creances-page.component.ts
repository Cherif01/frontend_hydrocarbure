import { Component, inject, signal, computed, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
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
import { CreanceService } from '../../../../../_shared/services/creance.service';
import { ClientService } from '../../../../../_shared/services/client.service';
import { PaiementCreanceService } from '../../../../../_shared/services/paiement-creance.service';
import { Creance, Client } from '../../../../../_shared/api/models';
import { GnfPipe } from '../../../../../_shared/pipes/gnf.pipe';

const C = '#f59e0b';

interface EncaisserDialogData {
  creance: Creance;
  client: Client | undefined;
  resteDu: number;
}

// ─── Dialog — Encaisser une créance ───────────────────────────────
@Component({
  selector: 'app-encaisser-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatDialogModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatButtonModule, MatIconModule,
    GnfPipe,
  ],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>payments</mat-icon></div>
      <div>
        <h2 mat-dialog-title>Encaisser une créance</h2>
        <p class="dlg-sub">Client : <strong>{{ data.client?.name ?? 'Client #' + data.creance.client_id }}</strong></p>
      </div>
    </div>

    <mat-dialog-content>
      <div class="creance-recap">
        <div class="recap-row">
          <span class="recap-label">Montant total</span>
          <span class="recap-val">{{ data.creance.montant | gnf }}</span>
        </div>
        <div class="recap-row">
          <span class="recap-label">Déjà payé</span>
          <span class="recap-val recap-paye">{{ dejaPaye | gnf }}</span>
        </div>
        <div class="recap-row recap-reste">
          <span class="recap-label">Reste dû</span>
          <span class="recap-val recap-due">{{ data.resteDu | gnf }}</span>
        </div>
      </div>

      <form [formGroup]="form" class="form-grid">
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Montant encaissé (GNF) *</mat-label>
          <mat-icon matPrefix>payments</mat-icon>
          <input matInput formControlName="montant" type="number" step="1"
            [placeholder]="'Max : ' + data.resteDu + ' GNF'" />
          @if (form.get('montant')?.errors?.['max']) {
            <mat-error>Ne peut pas dépasser le reste dû ({{ data.resteDu | gnf }})</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Mode de paiement</mat-label>
          <mat-icon matPrefix>credit_card</mat-icon>
          <mat-select formControlName="mode_paiement">
            <mat-option value="cash">Espèces</mat-option>
            <mat-option value="virement">Virement bancaire</mat-option>
            <mat-option value="cheque">Chèque</mat-option>
            <mat-option value="mobile">Mobile money</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Date du paiement</mat-label>
          <mat-icon matPrefix>calendar_today</mat-icon>
          <input matInput formControlName="date_paiement" type="date" />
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
        @if (saving()) { <mat-icon class="spin">sync</mat-icon> } @else { <mat-icon>check_circle</mat-icon> }
        Enregistrer le paiement
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dlg-header { display:flex;align-items:center;gap:12px;padding:20px 24px 0; }
    .dlg-icon { width:44px;height:44px;border-radius:12px;background:#fef3c7;display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .dlg-icon mat-icon { color:#d97706; }
    h2[mat-dialog-title] { margin:0;font-size:1.1rem;font-weight:700;color:#0f172a; }
    .dlg-sub { margin:2px 0 0;font-size:0.78rem;color:#64748b; }
    .dlg-sub strong { color:#0f172a; }

    .creance-recap { background:#f8fafc;border-radius:10px;padding:12px 16px;margin-bottom:8px;border:1px solid #e2e8f0; }
    .recap-row { display:flex;justify-content:space-between;align-items:center;padding:4px 0; }
    .recap-label { font-size:0.8rem;color:#64748b;font-weight:500; }
    .recap-val { font-size:0.9rem;font-weight:700;color:#0f172a; }
    .recap-paye { color:#15803d; }
    .recap-due { color:#dc2626;font-size:1rem; }
    .recap-reste { border-top:1px solid #e2e8f0;margin-top:4px;padding-top:8px; }

    .form-grid { display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;min-width:480px;padding-top:8px; }
    .span2 { grid-column:span 2; }
    mat-form-field { width:100%; }
    .spin { animation:spin 1s linear infinite; }
    @keyframes spin { from{transform:rotate(0deg)}to{transform:rotate(360deg)} }
  `],
})
export class EncaisserDialogComponent {
  private fb          = inject(FormBuilder);
  private paiSvc      = inject(PaiementCreanceService);
  private dialogRef   = inject(MatDialogRef<EncaisserDialogComponent>);
  private toast       = inject(ToastrService);
  data                = inject(MAT_DIALOG_DATA) as EncaisserDialogData;

  saving = signal(false);

  readonly dejaPaye = this.data.creance.montant - this.data.resteDu;

  private today = new Date().toISOString().slice(0, 10);

  form = this.fb.group({
    montant:        [null as number | null, [Validators.required, Validators.min(1), Validators.max(this.data.resteDu)]],
    mode_paiement:  ['cash'],
    date_paiement:  [this.today],
    commentaire:    [''],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;

    this.paiSvc.create({
      client_id:     this.data.creance.client_id,
      creance_id:    this.data.creance.id,
      montant:       Number(v.montant),
      mode_paiement: v.mode_paiement || undefined,
      date_paiement: v.date_paiement || undefined,
      commentaire:   v.commentaire || undefined,
    }).subscribe({
      next: (p) => {
        this.toast.success('Paiement enregistré');
        this.dialogRef.close(p);
      },
      error: (e: any) => { this.toast.error(e?.error?.message || 'Erreur lors de l\'enregistrement.'); this.saving.set(false); },
    });
  }
}

// ─── Page Créances ─────────────────────────────────────────────────
@Component({
  selector: 'app-creances-page',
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
          <div class="page-icon" style="background:${C}"><mat-icon>money_off</mat-icon></div>
          <div class="header-text">
            <h1 class="page-title">Créances clients</h1>
            <span class="page-subtitle">
              @if (loading()) { Chargement... }
              @else { {{ creances().length }} créance{{ creances().length !== 1 ? 's' : '' }} }
            </span>
          </div>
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
              placeholder="Rechercher un client, une date…" />
            @if (searchValue) {
              <button matSuffix mat-icon-button (click)="clearSearch()"><mat-icon>close</mat-icon></button>
            }
          </mat-form-field>
          <div class="filter-pills">
            <button [class.pill-active]="statusFilter === ''"        (click)="setFilter('')"       class="pill">Toutes</button>
            <button [class.pill-active]="statusFilter === 'impaye'"  (click)="setFilter('impaye')" class="pill pill-w">Impayées</button>
            <button [class.pill-active]="statusFilter === 'encours'" (click)="setFilter('encours')" class="pill pill-o">Partiel</button>
            <button [class.pill-active]="statusFilter === 'solde'"   (click)="setFilter('solde')"  class="pill pill-g">Soldées</button>
          </div>
          <span class="row-count">{{ dataSource.filteredData.length }} résultat{{ dataSource.filteredData.length !== 1 ? 's' : '' }}</span>
        </div>

        <div class="table-scroll">
          @if (loading()) {
            @for (_ of sk; track $index) {
              <div class="sk-row">
                <div class="sk" style="width:130px;height:14px"></div>
                <div class="sk" style="width:90px;height:14px"></div>
                <div class="sk" style="width:80px;height:14px"></div>
                <div class="sk" style="width:80px;height:14px"></div>
                <div class="sk" style="width:80px;height:14px"></div>
                <div class="sk" style="width:60px;height:22px;border-radius:999px"></div>
                <div class="sk" style="width:110px;height:30px;border-radius:4px"></div>
              </div>
            }
          } @else {
            <table mat-table [dataSource]="dataSource" matSort class="hg-table">

              <ng-container matColumnDef="client">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Client</th>
                <td mat-cell *matCellDef="let c" class="cell-main">
                  {{ clientName(c.client_id) }}
                </td>
              </ng-container>

              <ng-container matColumnDef="date_creance">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Date</th>
                <td mat-cell *matCellDef="let c" class="cell-muted">{{ c.date_creance }}</td>
              </ng-container>

              <ng-container matColumnDef="total_litre">
                <th mat-header-cell *matHeaderCellDef class="align-right">Litres</th>
                <td mat-cell *matCellDef="let c" class="align-right cell-muted">{{ c.total_litre | gnf:'L':1 }}</td>
              </ng-container>

              <ng-container matColumnDef="montant">
                <th mat-header-cell *matHeaderCellDef class="align-right">Montant</th>
                <td mat-cell *matCellDef="let c" class="align-right cell-main">{{ c.montant | gnf }}</td>
              </ng-container>

              <ng-container matColumnDef="paye">
                <th mat-header-cell *matHeaderCellDef class="align-right">Payé</th>
                <td mat-cell *matCellDef="let c" class="align-right">
                  <span class="amount-paye">{{ totalPaye(c) | gnf }}</span>
                </td>
              </ng-container>

              <ng-container matColumnDef="reste">
                <th mat-header-cell *matHeaderCellDef class="align-center">Reste dû</th>
                <td mat-cell *matCellDef="let c" class="align-center">
                  @if (restedu(c) > 0) {
                    <span class="reste-badge due">{{ restedu(c) | gnf }}</span>
                  } @else {
                    <span class="reste-badge ok"><mat-icon>check_circle</mat-icon>Soldé</span>
                  }
                </td>
              </ng-container>

              <ng-container matColumnDef="statut">
                <th mat-header-cell *matHeaderCellDef class="align-center">Statut</th>
                <td mat-cell *matCellDef="let c" class="align-center">
                  @let r = restedu(c);
                  @let p = totalPaye(c);
                  @let pct = pctPaye(c);
                  @if (r <= 0) {
                    <span class="chip chip-solde"><mat-icon>check_circle</mat-icon>Soldé</span>
                  } @else if (p > 0) {
                    <span class="chip chip-partiel"
                      [style.background]="'linear-gradient(90deg,#fed7aa ' + pct + '%,#fff7ed ' + pct + '%)'">
                      <mat-icon>hourglass_top</mat-icon>Partiel · {{ pct }}%
                    </span>
                  } @else {
                    <span class="chip chip-impaye"><mat-icon>cancel</mat-icon>Impayé</span>
                  }
                </td>
              </ng-container>

              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Actions</th>
                <td mat-cell *matCellDef="let c" class="actions-cell">
                  @if (restedu(c) > 0) {
                    <button mat-raised-button class="btn-encaisser"
                      (click)="encaisser(c)"
                      matTooltip="Enregistrer un paiement">
                      <mat-icon>payments</mat-icon>
                      <span class="btn-label">Encaisser</span>
                    </button>
                  } @else {
                    <span class="solde-label"><mat-icon>check_circle</mat-icon>Soldé</span>
                  }
                </td>
              </ng-container>

              <tr class="mat-row" *matNoDataRow>
                <td [colSpan]="cols.length" class="empty-state">
                  <mat-icon class="empty-icon">search_off</mat-icon>
                  <p>Aucune créance trouvée.</p>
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
    .page-icon { width:52px;height:52px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .page-icon mat-icon { font-size:26px;width:26px;height:26px;color:#fff; }
    .header-text { display:flex;flex-direction:column;gap:2px; }
    .page-title { margin:0;font-size:1.4rem;font-weight:700;color:#0f172a;line-height:1.2; }
    .page-subtitle { font-size:0.82rem;color:#64748b; }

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
    .search-field { max-width:300px;width:100%; }
    .row-count { font-size:0.82rem;color:#64748b;white-space:nowrap; }
    .table-scroll { overflow-x:auto; }
    .hg-table { width:100%;min-width:800px; }

    .filter-pills { display:flex;gap:4px;flex-wrap:wrap; }
    .pill { border:1px solid #e2e8f0;background:#fff;color:#64748b;padding:4px 12px;border-radius:100px;font-size:0.75rem;font-weight:600;cursor:pointer;transition:all .15s; }
    .pill:hover { background:#f8fafc; }
    .pill-active { background:${C} !important;color:#fff !important;border-color:${C} !important; }
    .pill-w { border-color:#fecaca;color:#dc2626; }
    .pill-w.pill-active { background:#dc2626 !important;border-color:#dc2626 !important; }
    .pill-o { border-color:#fed7aa;color:#ea580c; }
    .pill-o.pill-active { background:#ea580c !important;border-color:#ea580c !important; }
    .pill-g { border-color:#bbf7d0;color:#15803d; }
    .pill-g.pill-active { background:#15803d !important;border-color:#15803d !important; }

    ::ng-deep .hg-table .mat-mdc-header-row { background:${C} !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell { color:#fff !important;font-size:0.73rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;border-bottom:none !important;border-right:1px solid rgba(255,255,255,.15) !important;padding:0 12px !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell:last-child { border-right:none !important; }
    ::ng-deep .hg-table .mat-sort-header-arrow { color:rgba(255,255,255,.75) !important; }
    ::ng-deep .hg-table .mat-sort-header-container { color:#fff !important; }

    .data-row { height:56px;transition:background .12s; }
    .data-row:hover { background:#fffbeb !important; }
    .data-row:nth-child(even) { background:#fffef7; }
    ::ng-deep .hg-table .mat-mdc-cell { font-size:0.875rem;color:#1e293b;border:1px solid #d1d5db !important;padding:0 12px !important; }

    .align-right  { text-align:right !important; }
    .align-center { text-align:center !important; }
    .cell-main { font-weight:600;font-size:0.85rem;color:#0f172a; }
    .cell-muted { color:#64748b;font-size:0.82rem; }

    .amount-paye { color:#15803d;font-weight:600; }

    /* ── Badge "Reste dû" ── */
    .reste-badge {
      display: inline-flex; align-items: center; gap: 4px;
      padding: 4px 10px; border-radius: 8px;
      font-size: 0.75rem; font-weight: 700; white-space: nowrap;
      &.due {
        background: #fee2e2; color: #dc2626;
        border: 1px solid #fca5a5;
      }
      &.ok {
        background: #dcfce7; color: #15803d;
        border: 1px solid #86efac;
        mat-icon { font-size: 13px; width: 13px; height: 13px; }
      }
    }

    /* ── Chips statut ── */
    .chip {
      display: inline-flex; align-items: center; gap: 4px;
      padding: 4px 10px; border-radius: 100px;
      font-size: 0.72rem; font-weight: 700; white-space: nowrap;
      mat-icon { font-size: 13px; width: 13px; height: 13px; }
    }
    .chip-solde   { background:#dcfce7; color:#15803d; border:1px solid #86efac; }
    .chip-partiel {
      color: #92400e; border: 1px solid #fdba74;
      transition: background .3s;
    }
    .chip-impaye  { background:#fee2e2; color:#dc2626; border:1px solid #fca5a5; }

    .actions-cell { white-space:nowrap;display:flex;gap:4px;align-items:center;padding:8px 12px !important; }
    .btn-encaisser { background:${C} !important;color:#fff !important;font-size:0.75rem !important;height:34px !important;line-height:34px !important;min-width:0 !important;border-radius:8px !important; }
    .btn-encaisser mat-icon { font-size:16px;width:16px;height:16px; }
    .solde-label { display:flex;align-items:center;gap:4px;color:#15803d;font-size:0.75rem;font-weight:600; }
    .solde-label mat-icon { font-size:16px;width:16px;height:16px; }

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
      .table-toolbar { padding:.75rem 1rem; }
    }
  `],
})
export class CreancesPageComponent implements OnInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort)      sort!: MatSort;

  private creanceSvc = inject(CreanceService);
  private clientSvc  = inject(ClientService);
  private dialog     = inject(MatDialog);
  private toast      = inject(ToastrService);

  loading  = signal(true);
  creances = signal<Creance[]>([]);
  clients  = signal<Client[]>([]);
  sk       = Array(6).fill(0);

  dataSource   = new MatTableDataSource<Creance>([]);
  searchValue  = '';
  statusFilter = '';
  cols         = ['client', 'date_creance', 'total_litre', 'montant', 'paye', 'reste', 'statut', 'actions'];

  private clientMap = computed(() => Object.fromEntries(this.clients().map(c => [c.id, c])));

  clientName = (id: number) => this.clientMap()[id]?.name ?? `Client #${id}`;

  totalPaye = (c: Creance) =>
    (c.paiements ?? []).reduce((s, p) => s + p.montant, 0);

  restedu = (c: Creance) =>
    Math.max(0, c.montant - this.totalPaye(c));

  pctPaye = (c: Creance) =>
    c.montant > 0 ? Math.min(100, Math.round((this.totalPaye(c) / c.montant) * 100)) : 0;

  stats = computed(() => {
    const list      = this.creances();
    const totalMont = list.reduce((s, c) => s + c.montant, 0);
    const totalPaye = list.reduce((s, c) => s + this.totalPaye(c), 0);
    const impayees  = list.filter(c => this.totalPaye(c) === 0).length;
    const soldees   = list.filter(c => this.restedu(c) <= 0).length;
    return [
      { label: 'Total créances',  value: totalMont.toLocaleString('fr-GN') + ' GNF', icon: 'money_off',       color: C         },
      { label: 'Total payé',      value: totalPaye.toLocaleString('fr-GN') + ' GNF', icon: 'payments',         color: '#10b981' },
      { label: 'Impayées',        value: impayees.toString(),                          icon: 'warning',          color: '#ef4444' },
      { label: 'Soldées',         value: soldees.toString(),                           icon: 'check_circle',     color: '#3b82f6' },
    ];
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    forkJoin({
      creances: this.creanceSvc.list(),
      clients:  this.clientSvc.list(),
    }).subscribe({
      next: ({ creances, clients }) => {
        const sorted = [...creances].sort((a, b) =>
          new Date(b.date_creance).getTime() - new Date(a.date_creance).getTime()
        );
        this.creances.set(sorted);
        this.clients.set(clients);
        this.dataSource.data = sorted;
        this.loading.set(false);
        this.applyFilter(this.searchValue);
        setTimeout(() => {
          this.dataSource.paginator = this.paginator;
          this.dataSource.sort      = this.sort;
        });
      },
      error: (e) => { this.toast.error(e?.error?.message || e?.message || 'Erreur chargement'); this.loading.set(false); },
    });
  }

  applyFilter(v: string): void {
    this.dataSource.filterPredicate = (row: Creance, filter: string) => {
      const name = this.clientName(row.client_id).toLowerCase();
      const date = row.date_creance.toLowerCase();
      const matchText = !v.trim() || name.includes(v.trim().toLowerCase()) || date.includes(v.trim().toLowerCase());
      const reste = this.restedu(row);
      const paye  = this.totalPaye(row);
      const matchStatus =
        this.statusFilter === ''        ? true :
        this.statusFilter === 'impaye'  ? paye === 0 && reste > 0 :
        this.statusFilter === 'encours' ? paye > 0 && reste > 0 :
                                          reste <= 0;
      return matchText && matchStatus;
    };
    this.dataSource.filter = v + this.statusFilter;
  }

  setFilter(f: string): void { this.statusFilter = f; this.applyFilter(this.searchValue); }
  clearSearch(): void { this.searchValue = ''; this.applyFilter(''); }

  encaisser(creance: Creance): void {
    const r = this.restedu(creance);
    if (r <= 0) return;
    this.dialog.open(EncaisserDialogComponent, {
      width: '560px', maxWidth: '97vw', maxHeight: '92vh',
      data: {
        creance,
        client:  this.clientMap()[creance.client_id],
        resteDu: r,
      } as EncaisserDialogData,
    }).afterClosed().subscribe((paid: any) => {
      if (!paid) return;
      // Re-fetch créance to get updated paiements list
      this.creanceSvc.getOne(creance.id).subscribe({
        next: (updated) => {
          this.creances.update(l => l.map(x => x.id === updated.id ? updated : x));
          this.dataSource.data = this.creances();
          this.applyFilter(this.searchValue);
        },
        error: () => this.load(), // fallback: full reload
      });
    });
  }
}
