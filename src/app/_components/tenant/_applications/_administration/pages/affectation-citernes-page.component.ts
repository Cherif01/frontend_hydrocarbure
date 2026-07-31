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
import { forkJoin, of } from 'rxjs';
import { switchMap, catchError } from 'rxjs/operators';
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
import {
  AffectationCiterneService,
  CreateAffectationCiternePayload,
} from '../../../../../_shared/services/affectation-citerne.service';
import { CiterneService } from '../../../../../_shared/services/citerne.service';
import { EmployeeService } from '../../../../../_shared/services/employee.service';
import { StationService } from '../../../../../_shared/services/station.service';
import {
  AffectationCiterne,
  Citerne,
  Employee,
  Station,
} from '../../../../../_shared/api/models';
import { AuthService } from '../../../../../_shared/services/auth.service';

// ─── Dialog AffectationCiterne ───────────────────────────────────
@Component({
  selector: 'app-affectation-citerne-form-dialog',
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
  ],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>assignment_ind</mat-icon></div>
      <div>
        <h2 mat-dialog-title>
          {{ data.affectation ? 'Modifier l'affectation' : 'Nouvelle affectation citerne' }}
        </h2>
        <p class="dlg-sub">
          {{
            data.affectation
              ? 'Modifiez les informations'
              : 'Affectez une citerne à un chauffeur'
          }}
        </p>
      </div>
    </div>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">

        <!-- Station de destination -->
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Station de destination *</mat-label>
          <mat-icon matPrefix>store</mat-icon>
          <mat-select formControlName="station_id">
            @for (s of stations(); track s.id) {
              <mat-option [value]="s.id">
                <span class="stn-ref">{{ s.reference }}</span>
                {{ s.libelle }}
              </mat-option>
            }
            @if (!stations().length) {
              <mat-option [value]="null" disabled>Aucune station disponible</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <!-- Chauffeur -->
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Chauffeur *</mat-label>
          <mat-icon matPrefix>person</mat-icon>
          <mat-select formControlName="employee_id">
            @for (e of employees(); track e.id) {
              <mat-option [value]="e.id">
                <span class="emp-type-badge">{{ e.post?.libelle ?? '—' }}</span>
                {{ e.name }}
              </mat-option>
            }
          </mat-select>
        </mat-form-field>

        <!-- Citerne -->
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Citerne *</mat-label>
          <mat-icon matPrefix>local_shipping</mat-icon>
          <mat-select formControlName="citerne_id">
            @for (c of citernes(); track c.id) {
              <mat-option [value]="c.id">
                {{ c.immatriculation }}
                @if (c.capacite_nominale_litres) {
                  <span class="ctr-cap"> — {{ c.capacite_nominale_litres | number }} L</span>
                }
              </mat-option>
            }
            @if (!citernes().length) {
              <mat-option [value]="null" disabled>Aucune citerne disponible</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Date d'affectation *</mat-label>
          <mat-icon matPrefix>calendar_today</mat-icon>
          <input matInput formControlName="date_affectation" type="date" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Statut *</mat-label>
          <mat-icon matPrefix>swap_horiz</mat-icon>
          <mat-select formControlName="status">
            <mat-option value="en_cours">En cours</mat-option>
            <mat-option value="terminer">Terminée</mat-option>
            <mat-option value="annuler">Annulée</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Ville de départ</mat-label>
          <mat-icon matPrefix>place</mat-icon>
          <input
            matInput
            formControlName="ville_depart"
            placeholder="Ex: Conakry"
          />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Ville de destination</mat-label>
          <mat-icon matPrefix>flag</mat-icon>
          <input
            matInput
            formControlName="ville_destination"
            placeholder="Ex: Kindia"
          />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Date retour prévu</mat-label>
          <mat-icon matPrefix>event</mat-icon>
          <input matInput formControlName="date_retour_prevu" type="date" />
        </mat-form-field>
      </form>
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
        {{ data.affectation ? 'Enregistrer' : 'Créer l'affectation' }}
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
        background: #e0f2fe;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .dlg-icon mat-icon {
        color: #0369a1;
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
        min-width: 520px;
        padding-top: 12px;
      }
      .span2 {
        grid-column: span 2;
      }
      mat-form-field {
        width: 100%;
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
      .emp-type-badge {
        display: inline-flex;
        align-items: center;
        background: #dbeafe;
        color: #1d4ed8;
        border-radius: 100px;
        font-size: 0.6rem;
        font-weight: 700;
        padding: 1px 7px;
        margin-right: 6px;
        text-transform: uppercase;
        letter-spacing: 0.4px;
      }
      .stn-ref {
        display: inline-flex;
        align-items: center;
        background: #dcfce7;
        color: #15803d;
        border-radius: 100px;
        font-size: 0.6rem;
        font-weight: 700;
        padding: 1px 7px;
        margin-right: 6px;
        text-transform: uppercase;
        letter-spacing: 0.4px;
      }
      .ctr-cap {
        font-size: 0.75rem;
        color: #64748b;
      }
    `,
  ],
})
export class AffectationCiterneFormDialogComponent {
  private fb = inject(FormBuilder);
  private affectationSvc = inject(AffectationCiterneService);
  private dialogRef = inject(
    MatDialogRef<AffectationCiterneFormDialogComponent>,
  );
  private toast = inject(ToastrService);
  data = inject(MAT_DIALOG_DATA) as {
    affectation: AffectationCiterne | null;
    citernes: Citerne[];
    employees: Employee[];
    stations: Station[];
    station_id: number;
  };

  saving = signal(false);
  citernes = signal<Citerne[]>(this.data.citernes);
  stations = signal<Station[]>(this.data.stations);
  employees = signal<Employee[]>(
    (() => {
      const filtered = this.data.employees.filter((e) =>
        e.post?.libelle?.toLowerCase().includes('chauffeur'),
      );
      return filtered.length ? filtered : this.data.employees;
    })(),
  );

  form = this.fb.group({
    station_id: [
      this.data.affectation?.station_id ?? this.data.station_id ?? null,
      Validators.required,
    ],
    employee_id: [
      this.data.affectation?.employee_id ?? null,
      Validators.required,
    ],
    citerne_id: [
      this.data.affectation?.citerne_id ?? null,
      Validators.required,
    ],
    date_affectation: [
      this.data.affectation?.date_affectation ?? '',
      Validators.required,
    ],
    ville_depart: [this.data.affectation?.ville_depart ?? ''],
    ville_destination: [this.data.affectation?.ville_destination ?? ''],
    date_retour_prevu: [this.data.affectation?.date_retour_prevu ?? ''],
    status: [this.data.affectation?.status ?? 'en_cours', Validators.required],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;
    const payload: CreateAffectationCiternePayload = {
      station_id: Number(v.station_id),
      employee_id: Number(v.employee_id),
      citerne_id: Number(v.citerne_id),
      date_affectation: v.date_affectation!,
      ville_depart: v.ville_depart || undefined,
      ville_destination: v.ville_destination || undefined,
      date_retour_prevu: v.date_retour_prevu || undefined,
      status: v.status!,
    };

    const req$ = this.data.affectation
      ? this.affectationSvc
          .update(this.data.affectation.id, payload)
          .pipe(
            switchMap(() =>
              this.affectationSvc.getOne(this.data.affectation!.id),
            ),
          )
      : this.affectationSvc
          .create(payload)
          .pipe(switchMap((a) => this.affectationSvc.getOne(a.id)));

    req$.subscribe({
      next: (a) => {
        this.toast.success(
          this.data.affectation ? 'Affectation modifiée' : 'Affectation créée',
        );
        this.dialogRef.close(a);
      },
      error: (e) => {
        this.toast.error(e.message || 'Erreur');
        this.saving.set(false);
      },
    });
  }
}

// ─── Page Affectation Citernes ──────────────────────────────────
@Component({
  selector: 'app-affectation-citernes-page',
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
  ],
  template: `
    <div class="page-wrapper">
      <div class="page-header">
        <div class="header-left">
          <div class="page-icon" style="background:#0369a1">
            <mat-icon>assignment_ind</mat-icon>
          </div>
          <div class="header-text">
            <h1 class="page-title">Affectations citernes</h1>
            <span class="page-subtitle">
              @if (loading()) {
                Chargement...
              } @else {
                {{ affectations().length }} affectation{{
                  affectations().length !== 1 ? 's' : ''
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
          ><span class="btn-label">Nouvelle affectation</span>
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
              placeholder="Rechercher une affectation…"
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
                <div class="sk" style="width:110px;height:14px"></div>
                <div class="sk" style="width:90px;height:14px"></div>
                <div class="sk" style="width:120px;height:14px"></div>
                <div
                  class="sk"
                  style="width:80px;height:22px;border-radius:999px"
                ></div>
                <div class="sk" style="width:90px;height:14px"></div>
                <div class="sk" style="width:100px;height:14px"></div>
                <div
                  class="sk"
                  style="width:90px;height:30px;border-radius:4px"
                ></div>
              </div>
            }
          } @else {
            <table mat-table [dataSource]="dataSource" matSort class="hg-table">
              <ng-container matColumnDef="chauffeur">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>
                  Chauffeur
                </th>
                <td mat-cell *matCellDef="let a">
                  <span class="cell-main">{{
                    getEmployeeName(a.employee_id)
                  }}</span>
                </td>
              </ng-container>

              <ng-container matColumnDef="citerne">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>
                  Citerne
                </th>
                <td mat-cell *matCellDef="let a">
                  <span class="cell-main">{{
                    getCiterneName(a.citerne_id)
                  }}</span>
                </td>
              </ng-container>

              <ng-container matColumnDef="date_affectation">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>
                  Date affectation
                </th>
                <td mat-cell *matCellDef="let a" class="cell-muted">
                  {{ a.date_affectation }}
                </td>
              </ng-container>

              <ng-container matColumnDef="trajet">
                <th mat-header-cell *matHeaderCellDef>Trajet</th>
                <td mat-cell *matCellDef="let a">
                  @if (a.ville_depart || a.ville_destination) {
                    <span class="cell-main"
                      >{{ a.ville_depart || '?' }} →
                      {{ a.ville_destination || '?' }}</span
                    >
                  } @else {
                    <span class="cell-muted">—</span>
                  }
                </td>
              </ng-container>

              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>
                  Statut
                </th>
                <td mat-cell *matCellDef="let a">
                  <span [class]="'chip chip-' + a.status">
                    @if (a.status === 'en_cours') {
                      En cours
                    } @else if (a.status === 'terminer') {
                      Terminée
                    } @else {
                      Annulée
                    }
                  </span>
                </td>
              </ng-container>

              <ng-container matColumnDef="date_retour">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>
                  Retour prévu
                </th>
                <td mat-cell *matCellDef="let a" class="cell-muted">
                  {{ a.date_retour_prevu ? a.date_retour_prevu : '—' }}
                </td>
              </ng-container>

              <ng-container matColumnDef="created_at">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>
                  Créée le
                </th>
                <td mat-cell *matCellDef="let a" class="cell-muted">
                  {{ a.created_at }}
                </td>
              </ng-container>

              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Actions</th>
                <td mat-cell *matCellDef="let a" class="actions-cell">
                  <button
                    mat-raised-button
                    class="btn-actions"
                    [matMenuTriggerFor]="aMenu"
                  >
                    <mat-icon>more_vert</mat-icon
                    ><span class="btn-action-label">Actions</span>
                  </button>
                  <mat-menu #aMenu="matMenu" xPosition="before">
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
                  <p>Aucune affectation trouvée.</p>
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
      @media (max-width: 480px) {
        .stats-grid {
          grid-template-columns: 1fr 1fr;
          gap: 0.5rem;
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
        -webkit-overflow-scrolling: touch;
      }
      .hg-table {
        width: 100%;
        min-width: 900px;
      }

      ::ng-deep .hg-table .mat-mdc-header-row {
        background: #0369a1 !important;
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
        background: #e0f2fe !important;
      }
      .data-row:nth-child(even) {
        background: #f0f9ff;
      }
      ::ng-deep .hg-table .mat-mdc-cell {
        font-size: 0.875rem;
        color: #1e293b;
        border: 1px solid #d1d5db !important;
        padding: 0 12px !important;
      }

      .cell-main {
        font-weight: 600;
        font-size: 0.85rem;
        color: #0f172a;
      }
      .cell-muted {
        color: #64748b;
        font-size: 0.82rem;
      }

      .chip {
        display: inline-flex;
        padding: 3px 10px;
        border-radius: 100px;
        font-size: 0.72rem;
        font-weight: 600;
        white-space: nowrap;
      }
      .chip-en_cours {
        background: #fef9c3;
        color: #a16207;
      }
      .chip-terminer {
        background: #dcfce7;
        color: #15803d;
      }
      .chip-annuler {
        background: #fee2e2;
        color: #dc2626;
      }

      .actions-cell {
        white-space: nowrap;
        display: flex;
        gap: 4px;
        align-items: center;
        padding: 8px 12px !important;
      }
      .btn-actions {
        background: #0369a1 !important;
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
        .stat-value {
          font-size: 1.35rem;
        }
        .stat-card {
          padding: 0.875rem;
          gap: 0.75rem;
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
        .table-toolbar {
          padding: 0.75rem 1rem;
        }
        .search-field {
          max-width: 100%;
        }
      }
    `,
  ],
})
export class AffectationCiternesPageComponent implements OnInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  private affectationSvc = inject(AffectationCiterneService);
  private citerneSvc = inject(CiterneService);
  private employeeSvc = inject(EmployeeService);
  private stationSvc = inject(StationService);
  private auth = inject(AuthService);
  private dialog = inject(MatDialog);
  private toast = inject(ToastrService);

  loading = signal(true);
  affectations = signal<AffectationCiterne[]>([]);
  citernes = signal<Citerne[]>([]);
  employees = signal<Employee[]>([]);
  stations = signal<Station[]>([]);
  sk = Array(6).fill(0);

  dataSource = new MatTableDataSource<AffectationCiterne>([]);
  searchValue = '';
  cols = [
    'chauffeur',
    'citerne',
    'date_affectation',
    'trajet',
    'status',
    'date_retour',
    'created_at',
    'actions',
  ];

  stats = computed(() => {
    const list = this.affectations();
    return [
      {
        label: 'Total',
        value: list.length.toString(),
        icon: 'assignment_ind',
        color: '#0369a1',
      },
      {
        label: 'En cours',
        value: list.filter((a) => a.status === 'en_cours').length.toString(),
        icon: 'directions_car',
        color: '#f59e0b',
      },
      {
        label: 'Terminées',
        value: list.filter((a) => a.status === 'terminer').length.toString(),
        icon: 'check_circle',
        color: '#10b981',
      },
      {
        label: 'Annulées',
        value: list.filter((a) => a.status === 'annuler').length.toString(),
        icon: 'cancel',
        color: '#ef4444',
      },
    ];
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    forkJoin({
      affectations: this.affectationSvc.list(),
      citernes: this.citerneSvc.list().pipe(catchError(() => of<Citerne[]>([]))),
      employees: this.employeeSvc.list().pipe(catchError(() => of<Employee[]>([]))),
      stations: this.stationSvc.list().pipe(catchError(() => of<Station[]>([]))),
    }).subscribe({
      next: ({ affectations, citernes, employees, stations }) => {
        this.affectations.set(affectations);
        this.citernes.set(citernes);
        this.employees.set(employees);
        this.stations.set(stations);
        this.dataSource.data = affectations;
        this.loading.set(false);
        setTimeout(() => {
          this.dataSource.paginator = this.paginator;
          this.dataSource.sort = this.sort;
        });
      },
      error: (e) => {
        this.toast.error(e.message || 'Erreur');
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

  getEmployeeName(id: number): string {
    return this.employees().find((e) => e.id === id)?.name ?? `Employé #${id}`;
  }
  getCiterneName(id: number): string {
    return (
      this.citernes().find((c) => c.id === id)?.immatriculation ??
      `Citerne #${id}`
    );
  }

  openCreate(): void {
    this.dialog
      .open(AffectationCiterneFormDialogComponent, {
        width: '600px',
        maxWidth: '95vw',
        data: {
          affectation: null,
          citernes: this.citernes(),
          employees: this.employees(),
          stations: this.stations(),
          station_id: this.auth.activeStationId() ?? 0,
        },
      })
      .afterClosed()
      .subscribe((r: AffectationCiterne) => {
        if (!r) return;
        this.affectations.update((l) => [r, ...l]);
        this.dataSource.data = this.affectations();
      });
  }

  openEdit(affectation: AffectationCiterne): void {
    this.dialog
      .open(AffectationCiterneFormDialogComponent, {
        width: '600px',
        maxWidth: '95vw',
        data: {
          affectation,
          citernes: this.citernes(),
          employees: this.employees(),
          stations: this.stations(),
          station_id: this.auth.activeStationId() ?? affectation.station_id ?? 0,
        },
      })
      .afterClosed()
      .subscribe((r) => {
        if (r) {
          this.affectations.update((l) =>
            l.map((a) => (a.id === r.id ? r : a)),
          );
          this.dataSource.data = this.affectations();
        }
      });
  }

  remove(affectation: AffectationCiterne): void {
    const label =
      affectation.employee?.name ?? `Employé #${affectation.employee_id}`;
    if (!confirm(`Supprimer l'affectation de « ${label} » ?`)) return;
    this.affectationSvc.delete(affectation.id).subscribe({
      next: () => {
        this.affectations.update((l) =>
          l.filter((a) => a.id !== affectation.id),
        );
        this.dataSource.data = this.affectations();
        this.toast.success('Affectation supprimée');
      },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }
}
