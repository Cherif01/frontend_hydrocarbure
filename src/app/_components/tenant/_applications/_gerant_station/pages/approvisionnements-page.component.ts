import {
  Component,
  inject,
  signal,
  computed,
  OnInit,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormsModule,
  ReactiveFormsModule,
  FormBuilder,
  Validators,
} from '@angular/forms';
import { forkJoin } from 'rxjs';
import { switchMap } from 'rxjs/operators';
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
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { ToastrService } from 'ngx-toastr';
import { catchError, of } from 'rxjs';
import {
  ApprovisionService,
  CreateApprovisionPayload,
} from '../../../../../_shared/services/approvision.service';
import { AffectationCiterneService } from '../../../../../_shared/services/affectation-citerne.service';
import { HydrocarbureService } from '../../../../../_shared/services/hydrocarbure.service';
import { AuthService } from '../../../../../_shared/services/auth.service';
import {
  Approvision,
  AffectationCiterne,
  Hydrocarbure,
} from '../../../../../_shared/api/models';
import { GnfPipe } from '../../../../../_shared/pipes/gnf.pipe';
import { NumberSpacingDirective } from '../../../../../_shared/directives/number-spacing.directive';

const C = '#7c3aed';

interface CompartimentRow {
  hydrocarbure_id: number | null;
  num_compartiment: number;
  valeur_jauge: number | null;
  volume_reel: number | null;
  volume_theorique: number | null;
}

interface ApprovisionDialogData {
  approvision: Approvision | null;
  affectations: AffectationCiterne[];
  hydros: Hydrocarbure[];
  station_id: number;
}

// ─── Dialog approvisionnement ──────────────────────────────────────
@Component({
  selector: 'app-approvision-form-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
    NumberSpacingDirective,
  ],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>local_shipping</mat-icon></div>
      <div>
        <h2 mat-dialog-title>
          {{
            data.approvision
              ? 'Modifier Approvisionnement'
              : 'Nouvel approvisionnement'
          }}
        </h2>
        <p class="dlg-sub">
          {{
            data.approvision
              ? 'Modifiez les données de livraison'
              : 'Enregistrez une nouvelle livraison de carburant'
          }}
        </p>
      </div>
    </div>

    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">
        <mat-form-field appearance="outline">
          <mat-label>Référence *</mat-label>
          <mat-icon matPrefix>tag</mat-icon>
          <input
            matInput
            formControlName="reference"
            placeholder="Ex: APP-2026-001"
          />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Date de livraison *</mat-label>
          <mat-icon matPrefix>calendar_today</mat-icon>
          <input matInput formControlName="date_approvision" type="date" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="span2">
          <mat-label>Affectation citerne *</mat-label>
          <mat-icon matPrefix>local_shipping</mat-icon>
          <mat-select formControlName="affectation_citerne_id">
            @for (a of data.affectations; track a.id) {
              <mat-option [value]="a.id">
                {{ a.citerne?.immatriculation ?? 'Citerne #' + a.citerne_id }}
                — {{ a.employee?.name ?? 'Chauffeur #' + a.employee_id }} ({{
                  a.date_affectation
                }})
              </mat-option>
            }
            @if (!data.affectations.length) {
              <mat-option [value]="null" disabled
                >Aucune affectation disponible</mat-option
              >
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Volume théorique total (L) *</mat-label>
          <mat-icon matPrefix>science</mat-icon>
          <input
            matInput
            formControlName="total_litre_theorique"
            appNumberSpacing
            placeholder="Ex: 10 000"
          />
          <span matSuffix>L</span>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Volume réel total (L)</mat-label>
          <mat-icon matPrefix>water_drop</mat-icon>
          <input
            matInput
            formControlName="total_litre_reel"
            appNumberSpacing
            placeholder="0 = calculé auto"
          />
          <span matSuffix>L</span>
        </mat-form-field>
      </form>

      @if (!data.approvision) {
        <div class="compartiments-section">
          <div class="section-header">
            <div class="section-title">
              <mat-icon style="color:${C}">propane_tank</mat-icon>
              <span>Compartiments jaugés</span>
            </div>
            <button
              mat-stroked-button
              color="primary"
              type="button"
              (click)="addCompartiment()"
            >
              <mat-icon>add</mat-icon> Ajouter compartiment
            </button>
          </div>

          @if (compartiments().length === 0) {
            <p class="section-empty">
              Aucun compartiment — le volume réel sera saisi manuellement.
            </p>
          }

          @for (row of compartiments(); track $index; let i = $index) {
            <div class="comp-row">
              <span class="comp-num">C{{ row.num_compartiment }}</span>

              <mat-form-field appearance="outline" class="comp-hydro">
                <mat-label>Hydrocarbure</mat-label>
                <mat-select
                  [value]="row.hydrocarbure_id"
                  (selectionChange)="
                    updateComp(i, 'hydrocarbure_id', $event.value)
                  "
                >
                  @for (h of data.hydros; track h.id) {
                    <mat-option [value]="h.id">{{ h.libelle }}</mat-option>
                  }
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline" class="comp-num-field">
                <mat-label>Jauge (m)</mat-label>
                <input
                  matInput
                  [appNumberSpacing]="2"
                  [ngModel]="row.valeur_jauge"
                  (ngModelChange)="updateComp(i, 'valeur_jauge', $event)"
                />
              </mat-form-field>

              <mat-form-field appearance="outline" class="comp-num-field">
                <mat-label>Vol. réel (L)</mat-label>
                <input
                  matInput
                  appNumberSpacing
                  [ngModel]="row.volume_reel"
                  (ngModelChange)="updateComp(i, 'volume_reel', $event)"
                />
              </mat-form-field>

              <mat-form-field appearance="outline" class="comp-num-field">
                <mat-label>Vol. théo. (L)</mat-label>
                <input
                  matInput
                  appNumberSpacing
                  [ngModel]="row.volume_theorique"
                  (ngModelChange)="updateComp(i, 'volume_theorique', $event)"
                />
              </mat-form-field>

              <button
                mat-icon-button
                color="warn"
                type="button"
                (click)="removeComp(i)"
              >
                <mat-icon>delete</mat-icon>
              </button>
            </div>
          }
        </div>
      }
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button
        mat-raised-button
        color="primary"
        (click)="submit()"
        [disabled]="form.invalid || saving()"
      >
        @if (saving()) {
          <mat-icon class="spin">sync</mat-icon>
        } @else {
          <mat-icon>save</mat-icon>
        }
        {{ data.approvision ? 'Enregistrer' : 'Créer l'approvisionnement' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .dlg-header {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 20px 24px 0;
      }
      .dlg-icon {
        width: 44px;
        height: 44px;
        border-radius: 12px;
        background: #ede9fe;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .dlg-icon mat-icon {
        color: #7c3aed;
      }
      h2[mat-dialog-title] {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 700;
        color: #0f172a;
      }
      .dlg-sub {
        margin: 2px 0 0;
        font-size: 0.78rem;
        color: #64748b;
      }
      .form-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 4px 12px;
        min-width: 580px;
        padding-top: 12px;
      }
      .span2 {
        grid-column: span 2;
      }
      mat-form-field {
        width: 100%;
      }

      .compartiments-section {
        margin-top: 8px;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 16px;
      }
      .section-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 12px;
      }
      .section-title {
        display: flex;
        align-items: center;
        gap: 8px;
        font-weight: 700;
        font-size: 0.92rem;
        color: #0f172a;
      }
      .section-title mat-icon {
        font-size: 20px;
        width: 20px;
        height: 20px;
      }
      .section-empty {
        color: #94a3b8;
        font-size: 0.82rem;
        text-align: center;
        padding: 8px 0 0;
        margin: 0;
      }

      .comp-row {
        display: grid;
        grid-template-columns: 32px 1fr 90px 100px 100px 40px;
        gap: 8px;
        align-items: flex-start;
        margin-bottom: 4px;
      }
      .comp-num {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 32px;
        height: 40px;
        background: #ede9fe;
        color: #7c3aed;
        border-radius: 8px;
        font-weight: 700;
        font-size: 0.82rem;
        margin-top: 4px;
        flex-shrink: 0;
      }

      .spin {
        animation: spin 1s linear infinite;
      }
      @keyframes spin {
        from {
          transform: rotate(0deg);
        }
        to {
          transform: rotate(360deg);
        }
      }
    `,
  ],
})
export class ApprovisionFormDialogComponent {
  private fb = inject(FormBuilder);
  private approSvc = inject(ApprovisionService);
  private dialogRef = inject(MatDialogRef<ApprovisionFormDialogComponent>);
  private toast = inject(ToastrService);
  data = inject(MAT_DIALOG_DATA) as ApprovisionDialogData;

  saving = signal(false);
  compartiments = signal<CompartimentRow[]>([]);

  private today = new Date().toISOString().slice(0, 10);

  form = this.fb.group({
    reference: [this.data.approvision?.reference ?? '', Validators.required],
    date_approvision: [
      this.data.approvision?.date_approvision ?? this.today,
      Validators.required,
    ],
    affectation_citerne_id: [
      this.data.approvision?.affectation_citerne_id ?? null,
      Validators.required,
    ],
    total_litre_theorique: [
      this.data.approvision?.total_litre_theorique ?? null,
      Validators.required,
    ],
    total_litre_reel: [this.data.approvision?.total_litre_reel ?? 0],
  });

  addCompartiment(): void {
    const nextNum = this.compartiments().length + 1;
    this.compartiments.update((r) => [
      ...r,
      {
        hydrocarbure_id: null,
        num_compartiment: nextNum,
        valeur_jauge: null,
        volume_reel: null,
        volume_theorique: null,
      },
    ]);
  }

  removeComp(i: number): void {
    this.compartiments.update((r) =>
      r
        .filter((_, idx) => idx !== i)
        .map((row, idx) => ({
          ...row,
          num_compartiment: idx + 1,
        })),
    );
  }

  updateComp(
    i: number,
    field: keyof CompartimentRow,
    val: number | null,
  ): void {
    this.compartiments.update((r) =>
      r.map((row, idx) => (idx === i ? { ...row, [field]: val } : row)),
    );
  }

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;

    const validComps = this.compartiments().filter(
      (c) =>
        c.hydrocarbure_id != null &&
        c.volume_reel != null &&
        c.volume_theorique != null,
    );

    const payload: CreateApprovisionPayload = {
      reference: v.reference!,
      station_id: this.data.station_id,
      affectation_citerne_id: Number(v.affectation_citerne_id),
      date_approvision: v.date_approvision!,
      total_litre_theorique: Number(v.total_litre_theorique),
      total_litre_reel: Number(v.total_litre_reel) || 0,
      appro_compartiment_jauges: validComps.map((c) => ({
        hydrocarbure_id: Number(c.hydrocarbure_id),
        num_compartiment: Number(c.num_compartiment),
        valeur_jauge: c.valeur_jauge != null ? Number(c.valeur_jauge) : null,
        volume_reel: Number(c.volume_reel),
        volume_theorique: Number(c.volume_theorique),
      })),
    };

    const req = this.data.approvision
      ? this.approSvc
          .update(this.data.approvision.id, {
            total_litre_theorique: payload.total_litre_theorique,
            total_litre_reel: payload.total_litre_reel,
          })
          .pipe(
            switchMap(() => this.approSvc.getOne(this.data.approvision!.id)),
          )
      : this.approSvc
          .create(payload)
          .pipe(switchMap((a) => this.approSvc.getOne(a.id)));

    req.subscribe({
      next: (a) => {
        this.toast.success(
          this.data.approvision
            ? 'Approvisionnement modifié'
            : 'Approvisionnement créé',
        );
        this.dialogRef.close(a);
      },
      error: (e) => {
        this.toast.error(e?.error?.message || 'Erreur lors de l\'enregistrement');
        this.saving.set(false);
      },
    });
  }
}

// ─── Page Approvisionnements ───────────────────────────────────────
@Component({
  selector: 'app-approvisionnements-page',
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
    MatTooltipModule,
    MatMenuModule,
    MatDividerModule,
    GnfPipe,
  ],
  template: `
    <div class="page-wrapper">
      <div class="page-header">
        <div class="header-left">
          <div class="page-icon" style="background:${C}">
            <mat-icon>local_shipping</mat-icon>
          </div>
          <div class="header-text">
            <h1 class="page-title">Approvisionnements</h1>
            <span class="page-subtitle">
              @if (loading()) {
                Chargement...
              } @else {
                {{ appros().length }} livraison{{
                  appros().length !== 1 ? 's' : ''
                }}
              }
            </span>
          </div>
        </div>
        <button
          mat-raised-button
          color="primary"
          class="action-btn"
          (click)="openCreate()"
        >
          <mat-icon>add</mat-icon
          ><span class="btn-label">Nouvelle livraison</span>
        </button>
      </div>

      <div class="stats-grid">
        @for (s of stats(); track s.label) {
          <div class="stat-card">
            <div class="stat-icon-wrap" [style.background]="s.color + '18'">
              <mat-icon [style.color]="s.color">{{ s.icon }}</mat-icon>
            </div>
            <div class="stat-body">
              @if (loading()) {
                <div class="sk sk-val"></div>
              } @else {
                <div class="stat-value">{{ s.value }}</div>
              }
              <div class="stat-label">{{ s.label }}</div>
            </div>
          </div>
        }
      </div>

      <div class="table-card">
        <div class="table-toolbar">
          <mat-form-field
            class="search-field"
            appearance="outline"
            subscriptSizing="dynamic"
          >
            <mat-icon matPrefix>search</mat-icon>
            <input
              matInput
              [(ngModel)]="searchValue"
              (ngModelChange)="applyFilter($event)"
              placeholder="Rechercher par référence…"
            />
            @if (searchValue) {
              <button matSuffix mat-icon-button (click)="clearSearch()">
                <mat-icon>close</mat-icon>
              </button>
            }
          </mat-form-field>
          <span class="row-count"
            >{{ dataSource.filteredData.length }} résultat{{
              dataSource.filteredData.length !== 1 ? 's' : ''
            }}</span
          >
        </div>

        <div class="table-scroll">
          @if (loading()) {
            @for (_ of sk; track $index) {
              <div class="sk-row">
                <div class="sk" style="width:130px;height:14px"></div>
                <div class="sk" style="width:100px;height:14px"></div>
                <div class="sk" style="width:120px;height:14px"></div>
                <div class="sk" style="width:80px;height:14px"></div>
                <div class="sk" style="width:80px;height:14px"></div>
                <div
                  class="sk"
                  style="width:60px;height:22px;border-radius:6px"
                ></div>
                <div
                  class="sk"
                  style="width:100px;height:30px;border-radius:4px"
                ></div>
              </div>
            }
          } @else {
            <table mat-table [dataSource]="dataSource" matSort class="hg-table">
              <ng-container matColumnDef="reference">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>
                  Référence
                </th>
                <td mat-cell *matCellDef="let a" class="cell-main">
                  {{ a.reference }}
                </td>
              </ng-container>

              <ng-container matColumnDef="date_approvision">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Date</th>
                <td mat-cell *matCellDef="let a" class="cell-muted">
                  {{ a.date_approvision }}
                </td>
              </ng-container>

              <ng-container matColumnDef="citerne">
                <th mat-header-cell *matHeaderCellDef>Citerne / Chauffeur</th>
                <td mat-cell *matCellDef="let a">
                  @if (a.affectation_citerne?.citerne) {
                    <div class="cell-main">
                      {{ a.affectation_citerne.citerne.immatriculation }}
                    </div>
                    @if (a.affectation_citerne?.employee) {
                      <div class="cell-sub">
                        {{ a.affectation_citerne.employee.name }}
                      </div>
                    }
                  } @else {
                    <span class="cell-muted"
                      >Affectation #{{ a.affectation_citerne_id }}</span
                    >
                  }
                </td>
              </ng-container>

              <ng-container matColumnDef="total_litre_theorique">
                <th mat-header-cell *matHeaderCellDef class="align-right">
                  Vol. théorique
                </th>
                <td mat-cell *matCellDef="let a" class="align-right cell-muted">
                  {{ a.total_litre_theorique | gnf: 'L' }}
                </td>
              </ng-container>

              <ng-container matColumnDef="total_litre_reel">
                <th mat-header-cell *matHeaderCellDef class="align-right">
                  Vol. réel
                </th>
                <td mat-cell *matCellDef="let a" class="align-right cell-main">
                  {{ a.total_litre_reel | gnf: 'L' }}
                </td>
              </ng-container>

              <ng-container matColumnDef="ecart">
                <th mat-header-cell *matHeaderCellDef class="align-right">
                  Écart
                </th>
                <td mat-cell *matCellDef="let a" class="align-right">
                  <span [class]="ecartClass(a.ecart)">{{
                    a.ecart | gnf: 'L'
                  }}</span>
                </td>
              </ng-container>

              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Actions</th>
                <td mat-cell *matCellDef="let a" class="actions-cell">
                  <button
                    mat-raised-button
                    class="btn-actions"
                    [matMenuTriggerFor]="approMenu"
                  >
                    <mat-icon>more_vert</mat-icon
                    ><span class="btn-action-label">Actions</span>
                  </button>
                  <mat-menu #approMenu="matMenu" xPosition="before">
                    <button mat-menu-item (click)="openEdit(a)">
                      <mat-icon class="mi-edit">edit</mat-icon
                      ><span>Modifier</span>
                    </button>
                    <mat-divider></mat-divider>
                    <button
                      mat-menu-item
                      class="mi-del-item"
                      (click)="remove(a)"
                    >
                      <mat-icon class="mi-del">delete</mat-icon
                      ><span>Supprimer</span>
                    </button>
                  </mat-menu>
                </td>
              </ng-container>

              <tr class="mat-row" *matNoDataRow>
                <td [colSpan]="cols.length" class="empty-state">
                  <mat-icon class="empty-icon">search_off</mat-icon>
                  <p>Aucun approvisionnement trouvé.</p>
                </td>
              </tr>
              <tr mat-header-row *matHeaderRowDef="cols; sticky: true"></tr>
              <tr
                mat-row
                *matRowDef="let row; columns: cols"
                class="data-row"
              ></tr>
            </table>
          }
        </div>
        @if (!loading()) {
          <mat-paginator
            [pageSize]="10"
            [pageSizeOptions]="[10, 25, 50]"
            showFirstLastButtons
          ></mat-paginator>
        }
      </div>
    </div>
  `,
  styles: [
    `
      .page-wrapper {
        padding: 1.5rem;
        max-width: 1400px;
        margin: 0 auto;
      }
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
      }
      .page-icon mat-icon {
        font-size: 26px;
        width: 26px;
        height: 26px;
        color: #fff;
      }
      .header-text {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .page-title {
        margin: 0;
        font-size: 1.4rem;
        font-weight: 700;
        color: #0f172a;
        line-height: 1.2;
      }
      .page-subtitle {
        font-size: 0.82rem;
        color: #64748b;
      }
      .action-btn {
        display: flex;
        align-items: center;
        gap: 4px;
      }

      .stats-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 1rem;
        margin-bottom: 1.5rem;
      }
      @media (max-width: 1024px) {
        .stats-grid {
          grid-template-columns: repeat(2, 1fr);
        }
      }

      .stat-card {
        background: #fff;
        border-radius: 16px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
        padding: 1.25rem;
        display: flex;
        flex-direction: row;
        align-items: flex-start;
        gap: 1rem;
        transition: box-shadow 0.15s;
      }
      .stat-card:hover {
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
      }
      .stat-icon-wrap {
        width: 46px;
        height: 46px;
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .stat-icon-wrap mat-icon {
        font-size: 22px;
        width: 22px;
        height: 22px;
      }
      .stat-body {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .stat-value {
        font-size: 1.75rem;
        font-weight: 700;
        color: #0f172a;
        line-height: 1.1;
      }
      .stat-label {
        font-size: 0.78rem;
        color: #64748b;
        font-weight: 500;
      }

      .table-card {
        background: #fff;
        border-radius: 16px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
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
      .search-field {
        max-width: 360px;
        width: 100%;
      }
      .row-count {
        font-size: 0.82rem;
        color: #64748b;
        white-space: nowrap;
      }
      .table-scroll {
        overflow-x: auto;
      }
      .hg-table {
        width: 100%;
        min-width: 900px;
      }

      ::ng-deep .hg-table .mat-mdc-header-row {
        background: ${C} !important;
      }
      ::ng-deep .hg-table .mat-mdc-header-cell {
        color: #fff !important;
        font-size: 0.73rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        border-bottom: none !important;
        border-right: 1px solid rgba(255, 255, 255, 0.15) !important;
        padding: 0 12px !important;
      }
      ::ng-deep .hg-table .mat-mdc-header-cell:last-child {
        border-right: none !important;
      }
      ::ng-deep .hg-table .mat-sort-header-arrow {
        color: rgba(255, 255, 255, 0.75) !important;
      }
      ::ng-deep .hg-table .mat-sort-header-container {
        color: #fff !important;
      }

      .data-row {
        height: 60px;
        transition: background 0.12s;
      }
      .data-row:hover {
        background: #ede9fe !important;
      }
      .data-row:nth-child(even) {
        background: #f5f3ff;
      }
      ::ng-deep .hg-table .mat-mdc-cell {
        font-size: 0.875rem;
        color: #1e293b;
        border: 1px solid #d1d5db !important;
        padding: 0 12px !important;
      }

      .align-right {
        text-align: right !important;
      }
      .cell-main {
        font-weight: 600;
        font-size: 0.85rem;
        color: #0f172a;
      }
      .cell-sub {
        font-size: 0.75rem;
        color: #94a3b8;
      }
      .cell-muted {
        color: #64748b;
        font-size: 0.82rem;
      }

      .ecart-ok {
        color: #15803d;
        font-weight: 600;
      }
      .ecart-bad {
        color: #dc2626;
        font-weight: 600;
      }

      .actions-cell {
        white-space: nowrap;
        display: flex;
        gap: 4px;
        align-items: center;
        padding: 8px 12px !important;
      }
      .btn-actions {
        background: ${C} !important;
        color: #fff !important;
        font-size: 0.72rem !important;
        height: 32px !important;
        line-height: 32px !important;
        min-width: 0 !important;
      }
      .btn-actions mat-icon {
        font-size: 14px;
        width: 14px;
        height: 14px;
      }
      ::ng-deep .mi-edit {
        color: #198754 !important;
      }
      ::ng-deep .mi-del {
        color: #dc3545 !important;
      }
      ::ng-deep .mi-del-item {
        color: #dc3545 !important;
      }
      ::ng-deep .mi-del-item .mdc-list-item__primary-text {
        color: #dc3545 !important;
      }

      .empty-state {
        text-align: center;
        padding: 3rem 1rem;
      }
      .empty-icon {
        font-size: 3rem;
        width: 3rem;
        height: 3rem;
        color: #cbd5e1;
        display: block;
        margin: 0 auto 1rem;
      }
      .empty-state p {
        color: #94a3b8;
        margin: 0;
      }

      .sk {
        background: linear-gradient(
          90deg,
          #f0f0f0 25%,
          #e0e0e0 50%,
          #f0f0f0 75%
        );
        background-size: 200% 100%;
        animation: shimmer 1.4s infinite;
        border-radius: 6px;
      }
      .sk-val {
        height: 28px;
        width: 60px;
        border-radius: 8px;
      }
      .sk-row {
        display: flex;
        align-items: center;
        gap: 16px;
        padding: 14px 16px;
        border-bottom: 1px solid #f1f5f9;
        background: #fff;
      }
      @keyframes shimmer {
        0% {
          background-position: 200% 0;
        }
        100% {
          background-position: -200% 0;
        }
      }
      ::ng-deep .mat-mdc-paginator {
        border-top: 1px solid #f1f5f9;
        background: #fff;
      }

      @media (max-width: 768px) {
        .page-wrapper {
          padding: 1rem;
        }
        .page-title {
          font-size: 1.1rem;
        }
        .btn-label {
          display: none;
        }
        .action-btn {
          min-width: 0;
          padding: 0 8px;
        }
        .btn-action-label {
          display: none;
        }
      }
    `,
  ],
})
export class ApprovissonnementsPageComponent implements OnInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  private approSvc = inject(ApprovisionService);
  private affSvc = inject(AffectationCiterneService);
  private hydroSvc = inject(HydrocarbureService);
  private auth = inject(AuthService);
  private dialog = inject(MatDialog);
  private toast = inject(ToastrService);

  loading = signal(true);
  appros = signal<Approvision[]>([]);
  affectations = signal<AffectationCiterne[]>([]);
  hydros = signal<Hydrocarbure[]>([]);
  sk = Array(6).fill(0);

  dataSource = new MatTableDataSource<Approvision>([]);
  searchValue = '';
  cols = [
    'reference',
    'date_approvision',
    'citerne',
    'total_litre_theorique',
    'total_litre_reel',
    'ecart',
    'actions',
  ];

  ecartClass = (ecart: number) => (ecart === 0 ? 'ecart-ok' : 'ecart-bad');

  stats = computed(() => {
    const list = this.appros();
    const totalReel = list.reduce((s, a) => s + a.total_litre_reel, 0);
    const totalTheorique = list.reduce(
      (s, a) => s + a.total_litre_theorique,
      0,
    );
    const totalEcart = list.reduce((s, a) => s + Math.abs(a.ecart), 0);
    return [
      {
        label: 'Total livraisons',
        value: list.length.toString(),
        icon: 'local_shipping',
        color: C,
      },
      {
        label: 'Vol. total réel (L)',
        value: totalReel.toLocaleString('fr-GN'),
        icon: 'water_drop',
        color: '#1976d2',
      },
      {
        label: 'Vol. théorique (L)',
        value: totalTheorique.toLocaleString('fr-GN'),
        icon: 'science',
        color: '#64748b',
      },
      {
        label: 'Écart cumulé (L)',
        value: totalEcart.toLocaleString('fr-GN'),
        icon: 'compare_arrows',
        color: '#f97316',
      },
    ];
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    forkJoin({
      appros: this.approSvc.list(),
      affectations: this.affSvc
        .list()
        .pipe(catchError(() => of([] as AffectationCiterne[]))),
      hydros: this.hydroSvc.list(),
    }).subscribe({
      next: ({ appros, affectations, hydros }) => {
        const stationId = this.auth.activeStationId();
        const filtered = stationId
          ? appros.filter((a) => a.station_id === stationId)
          : appros;
        const sorted = [...filtered].sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        );
        this.appros.set(sorted);
        this.affectations.set(affectations);
        this.hydros.set(hydros);
        this.dataSource.data = sorted;
        this.loading.set(false);
        setTimeout(() => {
          this.dataSource.paginator = this.paginator;
          this.dataSource.sort = this.sort;
        });
      },
      error: (e) => {
        this.toast.error(e?.error?.message || 'Erreur de chargement');
        this.loading.set(false);
      },
    });
  }

  applyFilter(v: string): void {
    this.dataSource.filter = v.trim().toLowerCase();
  }
  clearSearch(): void {
    this.searchValue = '';
    this.applyFilter('');
  }

  private openDialog(approvision: Approvision | null): void {
    this.dialog
      .open(ApprovisionFormDialogComponent, {
        width: '780px',
        maxWidth: '97vw',
        maxHeight: '92vh',
        data: {
          approvision,
          affectations: this.affectations(),
          hydros: this.hydros(),
          station_id: this.auth.activeStationId() ?? 0,
        } as ApprovisionDialogData,
      })
      .afterClosed()
      .subscribe((a: Approvision | undefined) => {
        if (!a) return;
        if (approvision) {
          this.appros.update((l) => l.map((x) => (x.id === a.id ? a : x)));
        } else {
          this.appros.update((l) => [a, ...l]);
        }
        this.dataSource.data = this.appros();
      });
  }

  openCreate(): void {
    this.openDialog(null);
  }
  openEdit(a: Approvision): void {
    this.openDialog(a);
  }

  remove(a: Approvision): void {
    if (!confirm(`Supprimer l'approvisionnement « ${a.reference} » ?`)) return;
    this.approSvc.delete(a.id).subscribe({
      next: () => {
        this.appros.update((l) => l.filter((x) => x.id !== a.id));
        this.dataSource.data = this.appros();
        this.toast.success('Approvisionnement supprimé');
      },
      error: (e) => this.toast.error(e?.error?.message || 'Erreur de suppression'),
    });
  }
}
