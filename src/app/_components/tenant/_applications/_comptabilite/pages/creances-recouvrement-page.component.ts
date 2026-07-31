import {
  Component,
  inject,
  signal,
  computed,
  OnInit,
  DoCheck,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormsModule,
  ReactiveFormsModule,
  FormBuilder,
  Validators,
} from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import {
  MatDialogModule,
  MatDialog,
  MAT_DIALOG_DATA,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatTabsModule } from '@angular/material/tabs';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ToastrService } from 'ngx-toastr';
import { GnfPipe } from '../../../../../_shared/pipes/gnf.pipe';
import { NumberSpacingDirective } from '../../../../../_shared/directives/number-spacing.directive';
import { CreanceService } from '../../../../../_shared/services/creance.service';
import { PaiementCreanceService } from '../../../../../_shared/services/paiement-creance.service';
import { ClientService } from '../../../../../_shared/services/client.service';
import {
  Creance,
  PaiementCreance,
  Client,
} from '../../../../../_shared/api/models';

const C = '#1976d2';

interface EnrichedCreance {
  creance: Creance;
  clientName: string;
  totalPaye: number;
  restant: number;
  pctRegle: number;
  paiements: PaiementCreance[];
}

@Component({
  selector: 'app-paiement-form-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    NumberSpacingDirective,
  ],
  template: `
    <h2 mat-dialog-title>Enregistrer un paiement</h2>
    <mat-dialog-content>
      <p class="dialog-subtitle">
        Créance #{{ data.creance.id }} —
        <strong>{{ data.creance.montant | number: '1.0-0' : 'fr' }} GNF</strong>
      </p>
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Référence</mat-label>
          <input matInput formControlName="reference" readonly />
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Montant (GNF)</mat-label>
          <input
            matInput
            appNumberSpacing
            formControlName="montant"
            placeholder="Ex: 500 000"
          />
          @if (form.get('montant')?.invalid && form.get('montant')?.touched) {
            <mat-error>Montant requis</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Mode de paiement</mat-label>
          <mat-select formControlName="mode_paiement">
            <mat-option value="cash">Espèces</mat-option>
            <mat-option value="virement">Virement</mat-option>
            <mat-option value="mobile">Mobile Money</mat-option>
            <mat-option value="cheque">Chèque</mat-option>
          </mat-select>
          @if (
            form.get('mode_paiement')?.invalid &&
            form.get('mode_paiement')?.touched
          ) {
            <mat-error>Mode requis</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Date de paiement</mat-label>
          <input matInput type="date" formControlName="date_paiement" />
          @if (
            form.get('date_paiement')?.invalid &&
            form.get('date_paiement')?.touched
          ) {
            <mat-error>Date requise</mat-error>
          }
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button
        mat-flat-button
        color="primary"
        [disabled]="form.invalid || saving"
        (click)="submit()"
      >
        @if (saving) {
          <span>Enregistrement…</span>
        } @else {
          <span>Enregistrer</span>
        }
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .dialog-subtitle {
        color: #64748b;
        font-size: 0.9rem;
        margin: 0 0 16px;
      }
      .dialog-form {
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-width: 360px;
      }
      .full-width {
        width: 100%;
      }
    `,
  ],
})
export class PaiementFormDialogComponent {
  readonly data = inject<{ creance: Creance; client_id: number }>(
    MAT_DIALOG_DATA,
  );
  private readonly dialogRef = inject(
    MatDialogRef<PaiementFormDialogComponent>,
  );
  private readonly paiementSvc = inject(PaiementCreanceService);
  private readonly toast = inject(ToastrService);
  private readonly fb = inject(FormBuilder);

  saving = false;

  form = this.fb.group({
    reference: ['PC-' + Date.now()],
    montant: [null as number | null, [Validators.required, Validators.min(1)]],
    mode_paiement: ['', Validators.required],
    date_paiement: [
      new Date().toISOString().split('T')[0],
      Validators.required,
    ],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    const val = this.form.value;
    this.paiementSvc
      .create({
        client_id: this.data.client_id,
        creance_id: this.data.creance.id,
        montant: Number(val.montant),
        mode_paiement: val.mode_paiement ?? undefined,
        date_paiement: val.date_paiement ?? undefined,
        commentaire: undefined,
      })
      .subscribe({
        next: () => {
          this.toast.success('Paiement enregistré');
          this.dialogRef.close(true);
        },
        error: (e) => {
          this.toast.error(e?.error?.message ?? e?.message ?? 'Erreur');
          this.saving = false;
        },
      });
  }
}

@Component({
  selector: 'app-creances-recouvrement-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatTooltipModule,
    MatTabsModule,
    MatDividerModule,
    MatProgressSpinnerModule,
    GnfPipe,
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="page-icon-wrap">
          <mat-icon>account_balance_wallet</mat-icon>
        </div>
        <div>
          <h1 class="page-title">Créances & Recouvrements</h1>
          <p class="page-subtitle">
            Suivi des créances clients et des paiements reçus
          </p>
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon" style="background:#1976d2">
            <mat-icon>receipt_long</mat-icon>
          </div>
          <div class="stat-body">
            <span class="stat-label">Total créances</span>
            <span class="stat-value">{{ globalStats().total }}</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:#ef4444">
            <mat-icon>trending_down</mat-icon>
          </div>
          <div class="stat-body">
            <span class="stat-label">Montant total dû</span>
            <span class="stat-value stat-value--sm">{{
              globalStats().totalDu | gnf
            }}</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:#10b981">
            <mat-icon>check_circle</mat-icon>
          </div>
          <div class="stat-body">
            <span class="stat-label">Montant recouvré</span>
            <span class="stat-value stat-value--sm">{{
              globalStats().totalRecouvre | gnf
            }}</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:#f59e0b">
            <mat-icon>hourglass_empty</mat-icon>
          </div>
          <div class="stat-body">
            <span class="stat-label">Restant à recouvrer</span>
            <span class="stat-value stat-value--sm">{{
              globalStats().restant | gnf
            }}</span>
          </div>
        </div>
      </div>

      @if (loading()) {
        <div class="loading-center">
          <mat-spinner diameter="48"></mat-spinner>
        </div>
      } @else {
        <mat-tab-group animationDuration="200ms" class="tabs-card">
          <mat-tab label="Créances">
            <div class="tab-content">
              <div class="tab-toolbar">
                <div class="pill-group">
                  @for (pill of creancePills; track pill.value) {
                    <button
                      class="pill"
                      [class.pill--active]="creanceFilter() === pill.value"
                      (click)="creanceFilter.set(pill.value)"
                    >
                      {{ pill.label }}
                    </button>
                  }
                </div>
              </div>

              <div class="table-card">
                <table
                  mat-table
                  [dataSource]="creanceDataSource"
                  matSort
                  #creanceSort="matSort"
                  class="data-table"
                >
                  <ng-container matColumnDef="client">
                    <th mat-header-cell *matHeaderCellDef mat-sort-header>
                      Client
                    </th>
                    <td mat-cell *matCellDef="let row">
                      <span class="cell-main">{{ row.clientName }}</span>
                      <span class="cell-sub"
                        >Créance #{{ row.creance.id }}</span
                      >
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="montant_total">
                    <th
                      mat-header-cell
                      *matHeaderCellDef
                      mat-sort-header
                      class="text-right"
                    >
                      Montant total
                    </th>
                    <td
                      mat-cell
                      *matCellDef="let row"
                      class="text-right font-mono"
                    >
                      {{ row.creance.montant | gnf }}
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="montant_paye">
                    <th
                      mat-header-cell
                      *matHeaderCellDef
                      mat-sort-header
                      class="text-right"
                    >
                      Payé
                    </th>
                    <td
                      mat-cell
                      *matCellDef="let row"
                      class="text-right font-mono"
                    >
                      {{ row.totalPaye | gnf }}
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="restant">
                    <th
                      mat-header-cell
                      *matHeaderCellDef
                      mat-sort-header
                      class="text-right"
                    >
                      Restant
                    </th>
                    <td
                      mat-cell
                      *matCellDef="let row"
                      class="text-right font-mono"
                    >
                      @if (row.restant === 0) {
                        <span class="badge-soldee">Soldée</span>
                      } @else {
                        <span class="text-red font-mono">{{
                          row.restant | gnf
                        }}</span>
                      }
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="progress">
                    <th mat-header-cell *matHeaderCellDef>Recouvrement</th>
                    <td mat-cell *matCellDef="let row">
                      <div class="progress-wrap">
                        <div class="progress-bar">
                          <div
                            class="progress-fill"
                            [style.width.%]="row.pctRegle"
                          ></div>
                        </div>
                        <span class="progress-pct">{{ row.pctRegle }}%</span>
                      </div>
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="echeance">
                    <th mat-header-cell *matHeaderCellDef mat-sort-header>
                      Date créance
                    </th>
                    <td mat-cell *matCellDef="let row">
                      {{ row.creance.date_creance }}
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="actions">
                    <th mat-header-cell *matHeaderCellDef class="text-center">
                      Actions
                    </th>
                    <td mat-cell *matCellDef="let row" class="text-center">
                      @if (row.restant > 0) {
                        <button
                          mat-flat-button
                          color="primary"
                          class="btn-sm"
                          (click)="openPaiementDialog(row)"
                        >
                          <mat-icon>add</mat-icon>
                          Paiement
                        </button>
                      }
                    </td>
                  </ng-container>

                  <tr
                    mat-header-row
                    *matHeaderRowDef="creanceColumns"
                    class="table-header-row"
                  ></tr>
                  <tr
                    mat-row
                    *matRowDef="let row; columns: creanceColumns"
                    class="table-row"
                  ></tr>
                  <tr class="mat-row" *matNoDataRow>
                    <td
                      class="mat-cell no-data-cell"
                      [attr.colspan]="creanceColumns.length"
                    >
                      <mat-icon>inbox</mat-icon>
                      <span>Aucune créance trouvée</span>
                    </td>
                  </tr>
                </table>
                <mat-paginator
                  #creancePaginator
                  [pageSize]="15"
                  [pageSizeOptions]="[10, 15, 25]"
                  showFirstLastButtons
                ></mat-paginator>
              </div>
            </div>
          </mat-tab>

          <mat-tab label="Paiements">
            <div class="tab-content">
              <div class="tab-toolbar">
                <mat-form-field appearance="outline" class="filter-search">
                  <mat-label>Filtrer par client</mat-label>
                  <mat-icon matPrefix>search</mat-icon>
                  <input
                    matInput
                    [value]="paiementSearch()"
                    (input)="paiementSearch.set($any($event.target).value)"
                    placeholder="Nom du client…"
                  />
                </mat-form-field>
              </div>

              <div class="table-card">
                <table
                  mat-table
                  [dataSource]="paiementDataSource"
                  matSort
                  #paiementSort="matSort"
                  class="data-table"
                >
                  <ng-container matColumnDef="date_paiement">
                    <th mat-header-cell *matHeaderCellDef mat-sort-header>
                      Date
                    </th>
                    <td mat-cell *matCellDef="let p">
                      {{ p.date_paiement ? p.date_paiement : '—' }}
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="reference">
                    <th mat-header-cell *matHeaderCellDef mat-sort-header>
                      Référence
                    </th>
                    <td mat-cell *matCellDef="let p">
                      <span class="cell-ref">{{ p.reference ?? '—' }}</span>
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="client">
                    <th mat-header-cell *matHeaderCellDef mat-sort-header>
                      Client
                    </th>
                    <td mat-cell *matCellDef="let p">
                      <span class="cell-main">{{
                        p.client?.name ?? clientName(p.client_id)
                      }}</span>
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="creance_id">
                    <th mat-header-cell *matHeaderCellDef mat-sort-header>
                      Créance
                    </th>
                    <td mat-cell *matCellDef="let p">
                      <span class="cell-sub">Créance #{{ p.creance_id }}</span>
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="montant">
                    <th
                      mat-header-cell
                      *matHeaderCellDef
                      mat-sort-header
                      class="text-right"
                    >
                      Montant
                    </th>
                    <td
                      mat-cell
                      *matCellDef="let p"
                      class="text-right font-mono"
                    >
                      {{ p.montant | gnf }}
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="mode_paiement">
                    <th mat-header-cell *matHeaderCellDef mat-sort-header>
                      Mode
                    </th>
                    <td mat-cell *matCellDef="let p">
                      @if (p.mode_paiement) {
                        <span
                          class="badge-mode"
                          [ngClass]="modeClass(p.mode_paiement)"
                          >{{ modeLabel(p.mode_paiement) }}</span
                        >
                      } @else {
                        <span class="cell-sub">—</span>
                      }
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="paiement_actions">
                    <th mat-header-cell *matHeaderCellDef class="text-center">
                      Actions
                    </th>
                    <td mat-cell *matCellDef="let p" class="text-center">
                      <button
                        mat-icon-button
                        color="warn"
                        matTooltip="Supprimer"
                        (click)="deletePaiement(p)"
                      >
                        <mat-icon>delete</mat-icon>
                      </button>
                    </td>
                  </ng-container>

                  <tr
                    mat-header-row
                    *matHeaderRowDef="paiementColumns"
                    class="table-header-row"
                  ></tr>
                  <tr
                    mat-row
                    *matRowDef="let row; columns: paiementColumns"
                    class="table-row"
                  ></tr>
                  <tr class="mat-row" *matNoDataRow>
                    <td
                      class="mat-cell no-data-cell"
                      [attr.colspan]="paiementColumns.length"
                    >
                      <mat-icon>inbox</mat-icon>
                      <span>Aucun paiement trouvé</span>
                    </td>
                  </tr>
                </table>
                <mat-paginator
                  #paiementPaginator
                  [pageSize]="15"
                  [pageSizeOptions]="[10, 15, 25]"
                  showFirstLastButtons
                ></mat-paginator>
              </div>
            </div>
          </mat-tab>
        </mat-tab-group>
      }
    </div>
  `,
  styles: [
    `
      .page-container {
        padding: 24px;
        max-width: 1400px;
        margin: 0 auto;
      }

      .page-header {
        display: flex;
        align-items: center;
        gap: 16px;
        margin-bottom: 28px;
      }
      .page-icon-wrap {
        width: 52px;
        height: 52px;
        border-radius: 14px;
        background: ${C};
        display: flex;
        align-items: center;
        justify-content: center;
        mat-icon {
          color: #fff;
          font-size: 28px;
          width: 28px;
          height: 28px;
        }
      }
      .page-title {
        margin: 0;
        font-size: 1.6rem;
        font-weight: 700;
        color: #1e293b;
      }
      .page-subtitle {
        margin: 4px 0 0;
        color: #64748b;
        font-size: 0.9rem;
      }

      .stats-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 16px;
        margin-bottom: 24px;
      }
      .stat-card {
        background: #fff;
        border-radius: 18px;
        box-shadow: 0 2px 12px rgba(0, 0, 0, 0.07);
        padding: 18px 20px;
        display: flex;
        align-items: center;
        gap: 16px;
      }
      .stat-icon {
        width: 48px;
        height: 48px;
        border-radius: 12px;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        mat-icon {
          color: #fff;
          font-size: 24px;
          width: 24px;
          height: 24px;
        }
      }
      .stat-body {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }
      .stat-label {
        font-size: 0.78rem;
        color: #64748b;
        font-weight: 500;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
      .stat-value {
        font-size: 1.5rem;
        font-weight: 700;
        color: #1e293b;
        line-height: 1.2;
      }
      .stat-value--sm {
        font-size: 1.1rem;
      }

      .loading-center {
        display: flex;
        justify-content: center;
        padding: 80px 0;
      }

      .tabs-card {
        background: #fff;
        border-radius: 18px;
        box-shadow: 0 2px 12px rgba(0, 0, 0, 0.07);
        overflow: hidden;
      }
      .tab-content {
        padding: 20px;
      }
      .tab-toolbar {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        margin-bottom: 16px;
      }

      .pill-group {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
      }
      .pill {
        border: 1.5px solid #e2e8f0;
        border-radius: 20px;
        padding: 5px 14px;
        font-size: 0.82rem;
        font-weight: 500;
        background: #fff;
        color: #475569;
        cursor: pointer;
        transition: all 0.15s;
      }
      .pill--active {
        background: ${C};
        border-color: ${C};
        color: #fff;
      }
      .filter-search {
        width: 280px;
      }

      .table-card {
        background: #fff;
        border-radius: 12px;
        overflow: hidden;
        border: 1px solid #e2e8f0;
      }
      .data-table {
        width: 100%;
      }
      .table-header-row th {
        background: ${C} !important;
        color: #fff !important;
        font-weight: 600;
        font-size: 0.82rem;
        letter-spacing: 0.4px;
      }
      .table-row:hover {
        background: #e3f2fd !important;
      }

      .text-right {
        text-align: right !important;
      }
      .text-center {
        text-align: center !important;
      }
      .font-mono {
        font-family: 'Roboto Mono', monospace;
        font-size: 0.88rem;
        font-weight: 600;
      }
      .text-red {
        color: #b91c1c;
      }

      .cell-main {
        display: block;
        font-weight: 500;
        color: #1e293b;
      }
      .cell-sub {
        display: block;
        font-size: 0.75rem;
        color: #64748b;
      }
      .cell-ref {
        font-family: monospace;
        font-size: 0.82rem;
        color: #475569;
      }

      .badge-soldee {
        display: inline-block;
        padding: 3px 10px;
        border-radius: 12px;
        background: #d1fae5;
        color: #065f46;
        font-size: 0.75rem;
        font-weight: 600;
      }

      .progress-wrap {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 120px;
      }
      .progress-bar {
        flex: 1;
        height: 8px;
        background: #e2e8f0;
        border-radius: 4px;
        overflow: hidden;
      }
      .progress-fill {
        height: 100%;
        background: #10b981;
        border-radius: 4px;
        transition: width 0.3s;
      }
      .progress-pct {
        font-size: 0.78rem;
        font-weight: 600;
        color: #475569;
        min-width: 34px;
      }

      .badge-mode {
        display: inline-block;
        padding: 3px 10px;
        border-radius: 12px;
        font-size: 0.75rem;
        font-weight: 600;
      }
      .mode-cash {
        background: #d1fae5;
        color: #065f46;
      }
      .mode-virement {
        background: #dbeafe;
        color: #1d4ed8;
      }
      .mode-mobile {
        background: #ede9fe;
        color: #7c3aed;
      }
      .mode-cheque {
        background: #fef3c7;
        color: #b45309;
      }
      .mode-default {
        background: #f1f5f9;
        color: #64748b;
      }

      .btn-sm {
        font-size: 0.78rem;
        padding: 4px 12px;
        height: 32px;
      }
      .btn-sm mat-icon {
        font-size: 16px;
        width: 16px;
        height: 16px;
        margin-right: 4px;
      }

      .no-data-cell {
        text-align: center !important;
        padding: 48px 0 !important;
        color: #94a3b8;
      }
      .no-data-cell mat-icon {
        font-size: 40px;
        width: 40px;
        height: 40px;
        display: block;
        margin: 0 auto 8px;
      }
    `,
  ],
})
export class CreancesRecouvrementPageComponent implements OnInit, DoCheck {
  @ViewChild('creancePaginator') creancePaginator!: MatPaginator;
  @ViewChild('paiementPaginator') paiementPaginator!: MatPaginator;
  @ViewChild('creanceSort') creanceSort!: MatSort;
  @ViewChild('paiementSort') paiementSort!: MatSort;

  private readonly creanceSvc = inject(CreanceService);
  private readonly paiementSvc = inject(PaiementCreanceService);
  private readonly clientSvc = inject(ClientService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastrService);

  loading = signal(true);
  creances = signal<Creance[]>([]);
  paiements = signal<PaiementCreance[]>([]);
  clients = signal<Client[]>([]);

  creanceFilter = signal<'all' | 'encours' | 'soldee'>('all');
  paiementSearch = signal('');

  creanceColumns = [
    'client',
    'montant_total',
    'montant_paye',
    'restant',
    'progress',
    'echeance',
    'actions',
  ];
  paiementColumns = [
    'date_paiement',
    'reference',
    'client',
    'creance_id',
    'montant',
    'mode_paiement',
    'paiement_actions',
  ];

  creancePills = [
    { label: 'Toutes', value: 'all' as const },
    { label: 'En cours', value: 'encours' as const },
    { label: 'Soldées', value: 'soldee' as const },
  ];

  creanceDataSource = new MatTableDataSource<EnrichedCreance>([]);
  paiementDataSource = new MatTableDataSource<PaiementCreance>([]);

  enriched = computed<EnrichedCreance[]>(() => {
    const ps = this.paiements();
    const cs = this.clients();
    return this.creances().map((c) => {
      const related = ps.filter((p) => p.creance_id === c.id);
      const totalPaye = related.reduce((s, p) => s + p.montant, 0);
      const restant = Math.max(0, c.montant - totalPaye);
      const pctRegle =
        c.montant > 0
          ? Math.min(100, Math.round((totalPaye / c.montant) * 100))
          : 0;
      const cl = cs.find((x) => x.id === c.client_id);
      return {
        creance: c,
        clientName: cl?.name ?? `Client #${c.client_id}`,
        totalPaye,
        restant,
        pctRegle,
        paiements: related,
      };
    });
  });

  globalStats = computed(() => {
    const total = this.creances().length;
    const totalDu = this.creances().reduce((s, c) => s + c.montant, 0);
    const totalRecouvre = this.paiements().reduce((s, p) => s + p.montant, 0);
    const restant = Math.max(0, totalDu - totalRecouvre);
    return { total, totalDu, totalRecouvre, restant };
  });

  private filteredCreances = computed<EnrichedCreance[]>(() => {
    const f = this.creanceFilter();
    return this.enriched().filter((row) => {
      if (f === 'encours') return row.restant > 0;
      if (f === 'soldee') return row.restant === 0;
      return true;
    });
  });

  private filteredPaiements = computed<PaiementCreance[]>(() => {
    const q = this.paiementSearch().toLowerCase().trim();
    if (!q) return this.paiements();
    return this.paiements().filter((p) => {
      const name = p.client?.name ?? this.clientName(p.client_id);
      return name.toLowerCase().includes(q);
    });
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    forkJoin({
      creances: this.creanceSvc.list().pipe(catchError(() => of([]))),
      paiements: this.paiementSvc.list().pipe(catchError(() => of([]))),
      clients: this.clientSvc.list().pipe(catchError(() => of([]))),
    }).subscribe(({ creances, paiements, clients }) => {
      this.creances.set(creances);
      this.paiements.set(paiements);
      this.clients.set(clients);
      this.updateTables();
      this.loading.set(false);
    });
  }

  private updateTables(): void {
    this.creanceDataSource.data = this.filteredCreances();
    this.paiementDataSource.data = this.filteredPaiements();
    if (this.creancePaginator) {
      this.creanceDataSource.paginator = this.creancePaginator;
      this.creancePaginator.firstPage();
    }
    if (this.paiementPaginator) {
      this.paiementDataSource.paginator = this.paiementPaginator;
      this.paiementPaginator.firstPage();
    }
    if (this.creanceSort) this.creanceDataSource.sort = this.creanceSort;
    if (this.paiementSort) this.paiementDataSource.sort = this.paiementSort;
  }

  ngDoCheck(): void {
    const fc = this.filteredCreances();
    if (this.creanceDataSource.data !== fc) {
      this.creanceDataSource.data = fc;
    }
    const fp = this.filteredPaiements();
    if (this.paiementDataSource.data !== fp) {
      this.paiementDataSource.data = fp;
    }
  }

  openPaiementDialog(row: EnrichedCreance): void {
    const ref = this.dialog.open(PaiementFormDialogComponent, {
      width: '460px',
      data: { creance: row.creance, client_id: row.creance.client_id },
    });
    ref.afterClosed().subscribe((result) => {
      if (result) this.load();
    });
  }

  deletePaiement(p: PaiementCreance): void {
    if (
      !confirm(
        `Supprimer ce paiement de ${p.montant.toLocaleString('fr-GN')} GNF ?`,
      )
    )
      return;
    this.paiementSvc.delete(p.id).subscribe({
      next: () => {
        this.toast.success('Paiement supprimé');
        this.load();
      },
      error: (e) =>
        this.toast.error(e?.error?.message ?? e?.message ?? 'Erreur'),
    });
  }

  clientName(id: number): string {
    const c = this.clients().find((x) => x.id === id);
    return c?.name ?? `Client #${id}`;
  }

  modeLabel(m: string): string {
    const map: Record<string, string> = {
      cash: 'Espèces',
      virement: 'Virement',
      mobile: 'Mobile Money',
      cheque: 'Chèque',
    };
    return map[m] ?? m;
  }

  modeClass(m: string): string {
    const map: Record<string, string> = {
      cash: 'mode-cash',
      virement: 'mode-virement',
      mobile: 'mode-mobile',
      cheque: 'mode-cheque',
    };
    return map[m] ?? 'mode-default';
  }
}
