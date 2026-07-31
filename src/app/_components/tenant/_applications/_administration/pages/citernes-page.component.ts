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
  CiterneService,
  CreateCiternePayload,
} from '../../../../../_shared/services/citerne.service';
import {
  CiterneCompartimentService,
  CreateCiterneCompartimentPayload,
} from '../../../../../_shared/services/citerne-compartiment.service';
import {
  CiterneDocumentService,
  CreateCiterneDocumentPayload,
} from '../../../../../_shared/services/citerne-document.service';
import {
  MaintenanceCiterneService,
  CreateMaintenanceCiternePayload,
} from '../../../../../_shared/services/maintenance-citerne.service';
import {
  AffectationCiterneService,
  CreateAffectationCiternePayload,
} from '../../../../../_shared/services/affectation-citerne.service';
import { HydrocarbureService } from '../../../../../_shared/services/hydrocarbure.service';
import { EmployeeService } from '../../../../../_shared/services/employee.service';
import {
  Citerne,
  CiterneCompartiment,
  CiterneDocument,
  MaintenanceCiterne,
  Hydrocarbure,
  AffectationCiterne,
  Employee,
} from '../../../../../_shared/api/models';
import { GnfPipe } from '../../../../../_shared/pipes/gnf.pipe';
import { AuthService } from '../../../../../_shared/services/auth.service';

// ─── Dialog Citerne ──────────────────────────────────────────────
@Component({
  selector: 'app-citerne-form-dialog',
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
      <div class="dlg-icon"><mat-icon>local_shipping</mat-icon></div>
      <div>
        <h2 mat-dialog-title>
          {{ data ? 'Modifier la citerne' : 'Nouvelle citerne' }}
        </h2>
        <p class="dlg-sub">
          {{
            data
              ? 'Modifiez les informations'
              : 'Enregistrez une nouvelle citerne'
          }}
        </p>
      </div>
    </div>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Immatriculation *</mat-label>
          <mat-icon matPrefix>directions_car</mat-icon>
          <input
            matInput
            formControlName="immatriculation"
            placeholder="Ex: AB-123-CD"
          />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Type de citerne *</mat-label>
          <mat-icon matPrefix>category</mat-icon>
          <mat-select formControlName="type_citerne">
            <mat-option value="camion_citerne">Camion citerne</mat-option>
            <mat-option value="remorque">Remorque</mat-option>
            <mat-option value="semi_remorque">Semi-remorque</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>État *</mat-label>
          <mat-icon matPrefix>info</mat-icon>
          <mat-select formControlName="etat">
            <mat-option value="interne">Interne</mat-option>
            <mat-option value="externe">Externe</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Marque</mat-label>
          <mat-icon matPrefix>branding_watermark</mat-icon>
          <input matInput formControlName="marque" placeholder="Ex: Mercedes" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Modèle</mat-label>
          <mat-icon matPrefix>model_training</mat-icon>
          <input matInput formControlName="modele" placeholder="Ex: Actros" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Statut *</mat-label>
          <mat-icon matPrefix>swap_horiz</mat-icon>
          <mat-select formControlName="statut">
            <mat-option value="disponible">Disponible</mat-option>
            <mat-option value="en_mission">En mission</mat-option>
            <mat-option value="en_maintenance">En maintenance</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Année de fabrication</mat-label>
          <mat-icon matPrefix>calendar_today</mat-icon>
          <input
            matInput
            formControlName="annee_fabrication"
            type="number"
            placeholder="Ex: 2018"
          />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Capacité nominale * (L)</mat-label>
          <mat-icon matPrefix>local_gas_station</mat-icon>
          <input
            matInput
            formControlName="capacite_nominale_litres"
            type="number"
            placeholder="Ex: 30000"
          />
          <span matSuffix>L</span>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Capacité utile (L)</mat-label>
          <mat-icon matPrefix>local_gas_station</mat-icon>
          <input
            matInput
            formControlName="capacite_utile_litres"
            type="number"
            placeholder="Ex: 29500"
          />
          <span matSuffix>L</span>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Actif</mat-label>
          <mat-icon matPrefix>toggle_on</mat-icon>
          <mat-select formControlName="is_active">
            <mat-option [value]="true">Oui</mat-option>
            <mat-option [value]="false">Non</mat-option>
          </mat-select>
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
        {{ data ? 'Enregistrer' : 'Créer la citerne' }}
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
    `,
  ],
})
export class CiterneFormDialogComponent {
  private fb = inject(FormBuilder);
  private citerneSvc = inject(CiterneService);
  private dialogRef = inject(MatDialogRef<CiterneFormDialogComponent>);
  private toast = inject(ToastrService);
  data = inject(MAT_DIALOG_DATA) as Citerne | null;

  saving = signal(false);

  form = this.fb.group({
    immatriculation: [this.data?.immatriculation ?? '', Validators.required],
    type_citerne: [
      this.data?.type_citerne ?? 'camion_citerne',
      Validators.required,
    ],
    marque: [this.data?.marque ?? ''],
    modele: [this.data?.modele ?? ''],
    etat: [this.data?.etat ?? 'interne', Validators.required],
    statut: [this.data?.statut ?? 'disponible', Validators.required],
    annee_fabrication: [this.data?.annee_fabrication ?? null],
    capacite_nominale_litres: [
      this.data?.capacite_nominale_litres ?? null,
      [Validators.required, Validators.min(1)],
    ],
    capacite_utile_litres: [this.data?.capacite_utile_litres ?? null],
    is_active: [this.data?.is_active ?? true, Validators.required],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;
    const payload: CreateCiternePayload = {
      immatriculation: v.immatriculation!,
      type_citerne: v.type_citerne!,
      marque: v.marque || undefined,
      modele: v.modele || undefined,
      etat: v.etat!,
      statut: v.statut!,
      annee_fabrication: v.annee_fabrication
        ? Number(v.annee_fabrication)
        : undefined,
      capacite_nominale_litres: Number(v.capacite_nominale_litres),
      capacite_utile_litres: v.capacite_utile_litres
        ? Number(v.capacite_utile_litres)
        : undefined,
      is_active: v.is_active as boolean,
    };

    const req$ = this.data
      ? this.citerneSvc
          .update(this.data.id, payload)
          .pipe(switchMap(() => this.citerneSvc.getOne(this.data!.id)))
      : this.citerneSvc
          .create(payload)
          .pipe(switchMap((created) => this.citerneSvc.getOne(created.id)));

    req$.subscribe({
      next: (c) => {
        if (this.data) this.toast.success('Citerne modifiée');
        this.dialogRef.close(c);
      },
      error: (e) => {
        this.toast.error(e?.error?.message || e?.message || 'Erreur');
        this.saving.set(false);
      },
    });
  }
}

// ─── Dialog Compartiments ─────────────────────────────────────────
@Component({
  selector: 'app-citerne-compartiments-dialog',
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
    MatDividerModule,
    GnfPipe,
  ],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>view_module</mat-icon></div>
      <div>
        <h2 mat-dialog-title>
          Compartiments de {{ data.citerne.immatriculation }}
        </h2>
        <p class="dlg-sub">Gérez les compartiments de cette citerne</p>
      </div>
      <button mat-icon-button mat-dialog-close class="dlg-close">
        <mat-icon>close</mat-icon>
      </button>
    </div>
    <mat-dialog-content>
      <div class="sub-list">
        @if (loadingList()) {
          <div class="empty-state">
            <mat-icon class="empty-icon">hourglass_empty</mat-icon>
            <p>Chargement…</p>
          </div>
        } @else if (items().length === 0) {
          <div class="empty-state">
            <mat-icon class="empty-icon">search_off</mat-icon>
            <p>Aucun compartiment enregistré.</p>
          </div>
        } @else {
          @for (item of items(); track item.id) {
            <div class="sub-row">
              <span class="cpt-badge">N° {{ item.numero_compartiment }}</span>
              <span class="sub-main">{{
                hydroName(item.hydrocarbure_id)
              }}</span>
              <span class="sub-muted">{{
                item.capacite_litres | gnf: 'L' : 0
              }}</span>
              <div class="sub-actions">
                <button
                  mat-icon-button
                  (click)="editItem(item)"
                  matTooltip="Modifier"
                >
                  <mat-icon style="color:#198754;font-size:18px">edit</mat-icon>
                </button>
                <button
                  mat-icon-button
                  (click)="deleteItem(item)"
                  matTooltip="Supprimer"
                >
                  <mat-icon style="color:#dc3545;font-size:18px"
                    >delete</mat-icon
                  >
                </button>
              </div>
            </div>
          }
        }
      </div>

      <mat-divider></mat-divider>

      <div class="sub-form">
        <p class="form-title">
          {{
            editing() ? 'Modifier le compartiment' : 'Ajouter un compartiment'
          }}
        </p>
        <form [formGroup]="form" class="form-grid">
          <mat-form-field appearance="outline">
            <mat-label>N° compartiment *</mat-label>
            <input
              matInput
              formControlName="numero_compartiment"
              type="number"
              placeholder="Ex: 1"
            />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Hydrocarbure *</mat-label>
            <mat-select formControlName="hydrocarbure_id">
              @for (h of data.hydros; track h.id) {
                <mat-option [value]="h.id">{{ h.libelle }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" class="span2">
            <mat-label>Capacité (L) *</mat-label>
            <input
              matInput
              formControlName="capacite_litres"
              type="number"
              placeholder="Ex: 10000"
            />
            <span matSuffix>L</span>
          </mat-form-field>
        </form>
        <div class="form-actions">
          @if (editing()) {
            <button mat-button (click)="cancelEdit()">Annuler</button>
          }
          <button
            mat-raised-button
            color="primary"
            (click)="submit()"
            [disabled]="form.invalid || saving()"
          >
            @if (saving()) {
              <mat-icon class="spin">sync</mat-icon>
            } @else {
              <mat-icon>{{ editing() ? 'save' : 'add' }}</mat-icon>
            }
            {{ editing() ? 'Enregistrer' : 'Ajouter' }}
          </button>
        </div>
      </div>
    </mat-dialog-content>
  `,
  styles: [
    `
      .dlg-header {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 20px 24px 0;
        position: relative;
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
      .dlg-close {
        margin-left: auto;
      }
      mat-dialog-content {
        max-height: 70vh;
      }
      .sub-list {
        min-height: 80px;
        padding: 8px 0;
      }
      .sub-row {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 10px 12px;
        border-bottom: 1px solid #f1f5f9;
      }
      .sub-row:last-child {
        border-bottom: none;
      }
      .cpt-badge {
        background: #e0f2fe;
        color: #0369a1;
        padding: 2px 8px;
        border-radius: 6px;
        font-size: 0.78rem;
        font-weight: 700;
        white-space: nowrap;
      }
      .sub-main {
        font-weight: 600;
        font-size: 0.85rem;
        color: #0f172a;
        flex: 1;
      }
      .sub-muted {
        font-size: 0.82rem;
        color: #64748b;
        white-space: nowrap;
      }
      .sub-actions {
        display: flex;
        gap: 2px;
        margin-left: auto;
      }
      .empty-state {
        text-align: center;
        padding: 1.5rem 1rem;
      }
      .empty-icon {
        font-size: 2.5rem;
        width: 2.5rem;
        height: 2.5rem;
        color: #cbd5e1;
        display: block;
        margin: 0 auto 0.5rem;
      }
      .empty-state p {
        color: #94a3b8;
        margin: 0;
        font-size: 0.85rem;
      }
      .sub-form {
        padding: 12px 0 0;
      }
      .form-title {
        font-size: 0.85rem;
        font-weight: 600;
        color: #0f172a;
        margin: 0 0 8px;
      }
      .form-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 4px 12px;
      }
      .span2 {
        grid-column: span 2;
      }
      mat-form-field {
        width: 100%;
      }
      .form-actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        padding-top: 4px;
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
export class CiterneCompartimentsDialogComponent implements OnInit {
  private svc = inject(CiterneCompartimentService);
  private toast = inject(ToastrService);
  private fb = inject(FormBuilder);
  data = inject(MAT_DIALOG_DATA) as {
    citerne: Citerne;
    hydros: Hydrocarbure[];
  };

  loadingList = signal(true);
  saving = signal(false);
  items = signal<CiterneCompartiment[]>([]);
  editing = signal<CiterneCompartiment | null>(null);

  form = this.fb.group({
    numero_compartiment: [
      null as number | null,
      [Validators.required, Validators.min(1)],
    ],
    hydrocarbure_id: [null as number | null, Validators.required],
    capacite_litres: [
      null as number | null,
      [Validators.required, Validators.min(1)],
    ],
  });

  ngOnInit(): void {
    this.svc.list().subscribe({
      next: (all) => {
        this.items.set(
          all.filter((x) => x.citerne_id === this.data.citerne.id),
        );
        this.loadingList.set(false);
      },
      error: (e) => {
        this.toast.error(e?.error?.message || e?.message || 'Erreur');
        this.loadingList.set(false);
      },
    });
  }

  hydroName(id: number): string {
    return this.data.hydros.find((h) => h.id === id)?.libelle ?? '—';
  }

  editItem(item: CiterneCompartiment): void {
    this.editing.set(item);
    this.form.setValue({
      numero_compartiment: item.numero_compartiment,
      hydrocarbure_id: item.hydrocarbure_id,
      capacite_litres: item.capacite_litres,
    });
  }

  cancelEdit(): void {
    this.editing.set(null);
    this.form.reset();
  }

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;
    const editingItem = this.editing();

    if (editingItem) {
      const payload: Partial<CreateCiterneCompartimentPayload> = {
        numero_compartiment: Number(v.numero_compartiment),
        hydrocarbure_id: Number(v.hydrocarbure_id),
        capacite_litres: Number(v.capacite_litres),
      };
      this.svc
        .update(editingItem.id, payload)
        .pipe(switchMap((updated) => this.svc.getOne(updated.id)))
        .subscribe({
          next: (updated) => {
            this.items.update((l) =>
              l.map((i) => (i.id === updated.id ? updated : i)),
            );
            this.editing.set(null);
            this.form.reset();
            this.saving.set(false);
            this.toast.success('Compartiment modifié');
          },
          error: (e) => {
            this.toast.error(e?.error?.message || e?.message || 'Erreur');
            this.saving.set(false);
          },
        });
    } else {
      const payload: CreateCiterneCompartimentPayload = {
        citerne_id: this.data.citerne.id,
        numero_compartiment: Number(v.numero_compartiment),
        hydrocarbure_id: Number(v.hydrocarbure_id),
        capacite_litres: Number(v.capacite_litres),
      };
      this.svc
        .create(payload)
        .pipe(switchMap((created) => this.svc.getOne(created.id)))
        .subscribe({
          next: (created) => {
            this.items.update((l) => [...l, created]);
            this.form.reset();
            this.saving.set(false);
            this.toast.success('Compartiment ajouté');
          },
          error: (e) => {
            this.toast.error(e?.error?.message || e?.message || 'Erreur');
            this.saving.set(false);
          },
        });
    }
  }

  deleteItem(item: CiterneCompartiment): void {
    if (!confirm(`Supprimer le compartiment N° ${item.numero_compartiment} ?`))
      return;
    this.svc.delete(item.id).subscribe({
      next: () => {
        this.items.update((l) => l.filter((i) => i.id !== item.id));
        this.toast.success('Compartiment supprimé');
      },
      error: (e) =>
        this.toast.error(e?.error?.message || e?.message || 'Erreur'),
    });
  }
}

// ─── Dialog Documents ─────────────────────────────────────────────
@Component({
  selector: 'app-citerne-documents-dialog',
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
    MatDividerModule,
  ],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>description</mat-icon></div>
      <div>
        <h2 mat-dialog-title>Documents de {{ data.immatriculation }}</h2>
        <p class="dlg-sub">
          Gérez les documents administratifs de cette citerne
        </p>
      </div>
      <button mat-icon-button mat-dialog-close class="dlg-close">
        <mat-icon>close</mat-icon>
      </button>
    </div>
    <mat-dialog-content>
      <div class="sub-list">
        @if (loadingList()) {
          <div class="empty-state">
            <mat-icon class="empty-icon">hourglass_empty</mat-icon>
            <p>Chargement…</p>
          </div>
        } @else if (items().length === 0) {
          <div class="empty-state">
            <mat-icon class="empty-icon">search_off</mat-icon>
            <p>Aucun document enregistré.</p>
          </div>
        } @else {
          <table class="doc-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Numéro</th>
                <th>Émission</th>
                <th>Expiration</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (item of items(); track item.id) {
                <tr>
                  <td>
                    <span [class]="'doc-badge doc-' + item.type_document">{{
                      typeLabel(item.type_document)
                    }}</span>
                  </td>
                  <td class="sub-main">{{ item.numero_document }}</td>
                  <td class="sub-muted">{{ item.date_emission }}</td>
                  <td class="sub-muted">{{ item.date_expiration }}</td>
                  <td class="sub-actions">
                    <button
                      mat-icon-button
                      (click)="editItem(item)"
                      matTooltip="Modifier"
                    >
                      <mat-icon style="color:#198754;font-size:18px"
                        >edit</mat-icon
                      >
                    </button>
                    <button
                      mat-icon-button
                      (click)="deleteItem(item)"
                      matTooltip="Supprimer"
                    >
                      <mat-icon style="color:#dc3545;font-size:18px"
                        >delete</mat-icon
                      >
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>

      <mat-divider></mat-divider>

      <div class="sub-form">
        <p class="form-title">
          {{ editing() ? 'Modifier le document' : 'Ajouter un document' }}
        </p>
        <form [formGroup]="form" class="form-grid">
          <mat-form-field appearance="outline">
            <mat-label>Type de document *</mat-label>
            <mat-select formControlName="type_document">
              <mat-option value="assurance">Assurance</mat-option>
              <mat-option value="vignette">Vignette</mat-option>
              <mat-option value="visite_technique">Visite technique</mat-option>
              <mat-option value="autre">Autre</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Numéro de document *</mat-label>
            <input
              matInput
              formControlName="numero_document"
              placeholder="Ex: ASS-2024-001"
            />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Date d'émission</mat-label>
            <input matInput formControlName="date_emission" type="date" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Date d'expiration</mat-label>
            <input matInput formControlName="date_expiration" type="date" />
          </mat-form-field>
        </form>
        <div class="form-actions">
          @if (editing()) {
            <button mat-button (click)="cancelEdit()">Annuler</button>
          }
          <button
            mat-raised-button
            color="primary"
            (click)="submit()"
            [disabled]="form.invalid || saving()"
          >
            @if (saving()) {
              <mat-icon class="spin">sync</mat-icon>
            } @else {
              <mat-icon>{{ editing() ? 'save' : 'add' }}</mat-icon>
            }
            {{ editing() ? 'Enregistrer' : 'Ajouter' }}
          </button>
        </div>
      </div>
    </mat-dialog-content>
  `,
  styles: [
    `
      .dlg-header {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 20px 24px 0;
        position: relative;
      }
      .dlg-icon {
        width: 44px;
        height: 44px;
        border-radius: 12px;
        background: #f3e8ff;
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
      .dlg-close {
        margin-left: auto;
      }
      mat-dialog-content {
        max-height: 70vh;
      }
      .sub-list {
        min-height: 80px;
        padding: 8px 0;
        overflow-x: auto;
      }
      .doc-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.83rem;
      }
      .doc-table th {
        text-align: left;
        padding: 6px 10px;
        font-size: 0.72rem;
        font-weight: 700;
        text-transform: uppercase;
        color: #64748b;
        border-bottom: 2px solid #f1f5f9;
      }
      .doc-table td {
        padding: 8px 10px;
        border-bottom: 1px solid #f1f5f9;
      }
      .doc-table tr:last-child td {
        border-bottom: none;
      }
      .doc-badge {
        display: inline-flex;
        padding: 2px 8px;
        border-radius: 6px;
        font-size: 0.72rem;
        font-weight: 700;
        white-space: nowrap;
      }
      .doc-assurance {
        background: #dcfce7;
        color: #15803d;
      }
      .doc-vignette {
        background: #fef9c3;
        color: #a16207;
      }
      .doc-visite_technique {
        background: #e0f2fe;
        color: #0369a1;
      }
      .doc-autre {
        background: #f1f5f9;
        color: #475569;
      }
      .sub-main {
        font-weight: 600;
        color: #0f172a;
      }
      .sub-muted {
        color: #64748b;
      }
      .sub-actions {
        white-space: nowrap;
      }
      .empty-state {
        text-align: center;
        padding: 1.5rem 1rem;
      }
      .empty-icon {
        font-size: 2.5rem;
        width: 2.5rem;
        height: 2.5rem;
        color: #cbd5e1;
        display: block;
        margin: 0 auto 0.5rem;
      }
      .empty-state p {
        color: #94a3b8;
        margin: 0;
        font-size: 0.85rem;
      }
      .sub-form {
        padding: 12px 0 0;
      }
      .form-title {
        font-size: 0.85rem;
        font-weight: 600;
        color: #0f172a;
        margin: 0 0 8px;
      }
      .form-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 4px 12px;
      }
      mat-form-field {
        width: 100%;
      }
      .form-actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        padding-top: 4px;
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
export class CiterneDocumentsDialogComponent implements OnInit {
  private svc = inject(CiterneDocumentService);
  private toast = inject(ToastrService);
  private fb = inject(FormBuilder);
  data = inject(MAT_DIALOG_DATA) as Citerne;

  loadingList = signal(true);
  saving = signal(false);
  items = signal<CiterneDocument[]>([]);
  editing = signal<CiterneDocument | null>(null);

  form = this.fb.group({
    type_document: ['', Validators.required],
    numero_document: ['', Validators.required],
    date_emission: ['' as string | null],
    date_expiration: ['' as string | null],
  });

  ngOnInit(): void {
    this.svc.list().subscribe({
      next: (all) => {
        this.items.set(all.filter((x) => x.citerne_id === this.data.id));
        this.loadingList.set(false);
      },
      error: (e) => {
        this.toast.error(e?.error?.message || e?.message || 'Erreur');
        this.loadingList.set(false);
      },
    });
  }

  typeLabel(type: string): string {
    const map: Record<string, string> = {
      assurance: 'Assurance',
      vignette: 'Vignette',
      visite_technique: 'Visite technique',
      autre: 'Autre',
    };
    return map[type] ?? type;
  }

  editItem(item: CiterneDocument): void {
    this.editing.set(item);
    this.form.setValue({
      type_document: item.type_document,
      numero_document: item.numero_document,
      date_emission: item.date_emission ?? '',
      date_expiration: item.date_expiration ?? '',
    });
  }

  cancelEdit(): void {
    this.editing.set(null);
    this.form.reset();
  }

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;
    const editingItem = this.editing();

    if (editingItem) {
      const payload: Partial<CreateCiterneDocumentPayload> = {
        type_document: v.type_document!,
        numero_document: v.numero_document!,
        date_emission: v.date_emission || undefined,
        date_expiration: v.date_expiration || undefined,
      };
      this.svc
        .update(editingItem.id, payload)
        .pipe(switchMap((updated) => this.svc.getOne(updated.id)))
        .subscribe({
          next: (updated) => {
            this.items.update((l) =>
              l.map((i) => (i.id === updated.id ? updated : i)),
            );
            this.editing.set(null);
            this.form.reset();
            this.saving.set(false);
            this.toast.success('Document modifié');
          },
          error: (e) => {
            this.toast.error(e?.error?.message || e?.message || 'Erreur');
            this.saving.set(false);
          },
        });
    } else {
      const payload: CreateCiterneDocumentPayload = {
        citerne_id: this.data.id,
        type_document: v.type_document!,
        numero_document: v.numero_document!,
        date_emission: v.date_emission || undefined,
        date_expiration: v.date_expiration || undefined,
      };
      this.svc
        .create(payload)
        .pipe(switchMap((created) => this.svc.getOne(created.id)))
        .subscribe({
          next: (created) => {
            this.items.update((l) => [...l, created]);
            this.form.reset();
            this.saving.set(false);
            this.toast.success('Document ajouté');
          },
          error: (e) => {
            this.toast.error(e?.error?.message || e?.message || 'Erreur');
            this.saving.set(false);
          },
        });
    }
  }

  deleteItem(item: CiterneDocument): void {
    if (!confirm(`Supprimer le document « ${item.numero_document} » ?`)) return;
    this.svc.delete(item.id).subscribe({
      next: () => {
        this.items.update((l) => l.filter((i) => i.id !== item.id));
        this.toast.success('Document supprimé');
      },
      error: (e) =>
        this.toast.error(e?.error?.message || e?.message || 'Erreur'),
    });
  }
}

// ─── Dialog Maintenances ──────────────────────────────────────────
@Component({
  selector: 'app-citerne-maintenances-dialog',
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
    MatDividerModule,
    GnfPipe,
  ],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>build</mat-icon></div>
      <div>
        <h2 mat-dialog-title>Maintenances de {{ data.immatriculation }}</h2>
        <p class="dlg-sub">Gérez les maintenances de cette citerne</p>
      </div>
      <button mat-icon-button mat-dialog-close class="dlg-close">
        <mat-icon>close</mat-icon>
      </button>
    </div>
    <mat-dialog-content>
      <div class="sub-list">
        @if (loadingList()) {
          <div class="empty-state">
            <mat-icon class="empty-icon">hourglass_empty</mat-icon>
            <p>Chargement…</p>
          </div>
        } @else if (items().length === 0) {
          <div class="empty-state">
            <mat-icon class="empty-icon">search_off</mat-icon>
            <p>Aucune maintenance enregistrée.</p>
          </div>
        } @else {
          <table class="maint-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Nature</th>
                <th>Date prévue</th>
                <th>Coût</th>
                <th>Statut</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (item of items(); track item.id) {
                <tr>
                  <td>
                    <span
                      [class]="'type-badge type-' + item.type_maintenance"
                      >{{
                        item.type_maintenance === 'preventive'
                          ? 'Préventive'
                          : 'Corrective'
                      }}</span
                    >
                  </td>
                  <td class="sub-main">{{ item.nature }}</td>
                  <td class="sub-muted">{{ item.date_prevue }}</td>
                  <td class="sub-muted">{{ item.cout | gnf }}</td>
                  <td>
                    <span [class]="'status-chip status-' + item.status">{{
                      statusLabel(item.status)
                    }}</span>
                  </td>
                  <td class="sub-actions">
                    <button
                      mat-icon-button
                      (click)="editItem(item)"
                      matTooltip="Modifier"
                    >
                      <mat-icon style="color:#198754;font-size:18px"
                        >edit</mat-icon
                      >
                    </button>
                    <button
                      mat-icon-button
                      (click)="deleteItem(item)"
                      matTooltip="Supprimer"
                    >
                      <mat-icon style="color:#dc3545;font-size:18px"
                        >delete</mat-icon
                      >
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>

      <mat-divider></mat-divider>

      <div class="sub-form">
        <p class="form-title">
          {{
            editing() ? 'Modifier la maintenance' : 'Ajouter une maintenance'
          }}
        </p>
        <form [formGroup]="form" class="form-grid">
          <mat-form-field appearance="outline">
            <mat-label>Type *</mat-label>
            <mat-select formControlName="type_maintenance">
              <mat-option value="preventive">Préventive</mat-option>
              <mat-option value="corrective">Corrective</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Nature *</mat-label>
            <input
              matInput
              formControlName="nature"
              placeholder="Ex: Vidange"
            />
          </mat-form-field>
          <mat-form-field appearance="outline" class="span2">
            <mat-label>Description</mat-label>
            <input
              matInput
              formControlName="description"
              placeholder="Détails optionnels"
            />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Date prévue</mat-label>
            <input matInput formControlName="date_prevue" type="date" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Coût (GNF)</mat-label>
            <input
              matInput
              formControlName="cout"
              type="number"
              placeholder="Ex: 500000"
            />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Prestataire</mat-label>
            <input
              matInput
              formControlName="prestataire"
              placeholder="Ex: Garage XYZ"
            />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Statut *</mat-label>
            <mat-select formControlName="status">
              <mat-option value="planifiee">Planifiée</mat-option>
              <mat-option value="en_cours">En cours</mat-option>
              <mat-option value="terminee">Terminée</mat-option>
              <mat-option value="annulee">Annulée</mat-option>
            </mat-select>
          </mat-form-field>
        </form>
        <div class="form-actions">
          @if (editing()) {
            <button mat-button (click)="cancelEdit()">Annuler</button>
          }
          <button
            mat-raised-button
            color="primary"
            (click)="submit()"
            [disabled]="form.invalid || saving()"
          >
            @if (saving()) {
              <mat-icon class="spin">sync</mat-icon>
            } @else {
              <mat-icon>{{ editing() ? 'save' : 'add' }}</mat-icon>
            }
            {{ editing() ? 'Enregistrer' : 'Ajouter' }}
          </button>
        </div>
      </div>
    </mat-dialog-content>
  `,
  styles: [
    `
      .dlg-header {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 20px 24px 0;
        position: relative;
      }
      .dlg-icon {
        width: 44px;
        height: 44px;
        border-radius: 12px;
        background: #fef3c7;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .dlg-icon mat-icon {
        color: #f59e0b;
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
      .dlg-close {
        margin-left: auto;
      }
      mat-dialog-content {
        max-height: 70vh;
      }
      .sub-list {
        min-height: 80px;
        padding: 8px 0;
        overflow-x: auto;
      }
      .maint-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.83rem;
      }
      .maint-table th {
        text-align: left;
        padding: 6px 10px;
        font-size: 0.72rem;
        font-weight: 700;
        text-transform: uppercase;
        color: #64748b;
        border-bottom: 2px solid #f1f5f9;
      }
      .maint-table td {
        padding: 8px 10px;
        border-bottom: 1px solid #f1f5f9;
      }
      .maint-table tr:last-child td {
        border-bottom: none;
      }
      .type-badge {
        display: inline-flex;
        padding: 2px 8px;
        border-radius: 6px;
        font-size: 0.72rem;
        font-weight: 700;
        white-space: nowrap;
      }
      .type-preventive {
        background: #dcfce7;
        color: #15803d;
      }
      .type-corrective {
        background: #fee2e2;
        color: #dc2626;
      }
      .status-chip {
        display: inline-flex;
        padding: 2px 8px;
        border-radius: 100px;
        font-size: 0.72rem;
        font-weight: 600;
        white-space: nowrap;
      }
      .status-planifiee {
        background: #e0f2fe;
        color: #0369a1;
      }
      .status-en_cours {
        background: #fef9c3;
        color: #a16207;
      }
      .status-terminee {
        background: #dcfce7;
        color: #15803d;
      }
      .status-annulee {
        background: #f1f5f9;
        color: #475569;
      }
      .sub-main {
        font-weight: 600;
        color: #0f172a;
      }
      .sub-muted {
        color: #64748b;
      }
      .sub-actions {
        white-space: nowrap;
      }
      .empty-state {
        text-align: center;
        padding: 1.5rem 1rem;
      }
      .empty-icon {
        font-size: 2.5rem;
        width: 2.5rem;
        height: 2.5rem;
        color: #cbd5e1;
        display: block;
        margin: 0 auto 0.5rem;
      }
      .empty-state p {
        color: #94a3b8;
        margin: 0;
        font-size: 0.85rem;
      }
      .sub-form {
        padding: 12px 0 0;
      }
      .form-title {
        font-size: 0.85rem;
        font-weight: 600;
        color: #0f172a;
        margin: 0 0 8px;
      }
      .form-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 4px 12px;
      }
      .span2 {
        grid-column: span 2;
      }
      mat-form-field {
        width: 100%;
      }
      .form-actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        padding-top: 4px;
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
export class CiterneMaintenancesDialogComponent implements OnInit {
  private svc = inject(MaintenanceCiterneService);
  private toast = inject(ToastrService);
  private fb = inject(FormBuilder);
  data = inject(MAT_DIALOG_DATA) as Citerne;

  loadingList = signal(true);
  saving = signal(false);
  items = signal<MaintenanceCiterne[]>([]);
  editing = signal<MaintenanceCiterne | null>(null);

  form = this.fb.group({
    type_maintenance: ['', Validators.required],
    nature: ['', Validators.required],
    description: ['' as string | null],
    date_prevue: ['' as string | null],
    cout: [null as number | null],
    prestataire: ['' as string | null],
    status: ['planifiee', Validators.required],
  });

  ngOnInit(): void {
    this.svc.list().subscribe({
      next: (all) => {
        this.items.set(all.filter((x) => x.citerne_id === this.data.id));
        this.loadingList.set(false);
      },
      error: (e) => {
        this.toast.error(e?.error?.message || e?.message || 'Erreur');
        this.loadingList.set(false);
      },
    });
  }

  statusLabel(status: string): string {
    const map: Record<string, string> = {
      planifiee: 'Planifiée',
      en_cours: 'En cours',
      terminee: 'Terminée',
      annulee: 'Annulée',
    };
    return map[status] ?? status;
  }

  editItem(item: MaintenanceCiterne): void {
    this.editing.set(item);
    this.form.setValue({
      type_maintenance: item.type_maintenance,
      nature: item.nature,
      description: item.description ?? '',
      date_prevue: item.date_prevue ?? '',
      cout: item.cout ?? null,
      prestataire: item.prestataire ?? '',
      status: item.status,
    });
  }

  cancelEdit(): void {
    this.editing.set(null);
    this.form.reset({ status: 'planifiee' });
  }

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;
    const editingItem = this.editing();

    if (editingItem) {
      const payload: Partial<CreateMaintenanceCiternePayload> = {
        type_maintenance: v.type_maintenance!,
        nature: v.nature!,
        description: v.description || undefined,
        date_prevue: v.date_prevue || undefined,
        cout: v.cout ? Number(v.cout) : undefined,
        prestataire: v.prestataire || undefined,
        status: v.status!,
      };
      this.svc
        .update(editingItem.id, payload)
        .pipe(switchMap((updated) => this.svc.getOne(updated.id)))
        .subscribe({
          next: (updated) => {
            this.items.update((l) =>
              l.map((i) => (i.id === updated.id ? updated : i)),
            );
            this.editing.set(null);
            this.form.reset({ status: 'planifiee' });
            this.saving.set(false);
            this.toast.success('Maintenance modifiée');
          },
          error: (e) => {
            this.toast.error(e?.error?.message || e?.message || 'Erreur');
            this.saving.set(false);
          },
        });
    } else {
      const payload: CreateMaintenanceCiternePayload = {
        citerne_id: this.data.id,
        type_maintenance: v.type_maintenance!,
        nature: v.nature!,
        description: v.description || undefined,
        date_prevue: v.date_prevue || undefined,
        cout: v.cout ? Number(v.cout) : undefined,
        prestataire: v.prestataire || undefined,
        status: v.status!,
      };
      this.svc
        .create(payload)
        .pipe(switchMap((created) => this.svc.getOne(created.id)))
        .subscribe({
          next: (created) => {
            this.items.update((l) => [...l, created]);
            this.form.reset({ status: 'planifiee' });
            this.saving.set(false);
            this.toast.success('Maintenance ajoutée');
          },
          error: (e) => {
            this.toast.error(e?.error?.message || e?.message || 'Erreur');
            this.saving.set(false);
          },
        });
    }
  }

  deleteItem(item: MaintenanceCiterne): void {
    if (!confirm(`Supprimer la maintenance « ${item.nature} » ?`)) return;
    this.svc.delete(item.id).subscribe({
      next: () => {
        this.items.update((l) => l.filter((i) => i.id !== item.id));
        this.toast.success('Maintenance supprimée');
      },
      error: (e) =>
        this.toast.error(e?.error?.message || e?.message || 'Erreur'),
    });
  }
}

// ─── Dialog Affectations Citerne ─────────────────────────────────
@Component({
  selector: 'app-citerne-affectations-dialog',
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
    MatDividerModule,
  ],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>assignment_ind</mat-icon></div>
      <div>
        <h2 mat-dialog-title>Affectations — {{ data.immatriculation }}</h2>
        <p class="dlg-sub">Historique des missions de cette citerne</p>
      </div>
      <button mat-icon-button mat-dialog-close class="dlg-close">
        <mat-icon>close</mat-icon>
      </button>
    </div>

    <mat-dialog-content>
      <div class="sub-list">
        @if (loadingList()) {
          <div class="empty-state">
            <mat-icon class="empty-icon">hourglass_empty</mat-icon>
            <p>Chargement…</p>
          </div>
        } @else if (!items().length) {
          <div class="empty-state">
            <mat-icon class="empty-icon">assignment_ind</mat-icon>
            <p>Aucune affectation pour cette citerne.</p>
          </div>
        } @else {
          <table class="aff-table">
            <thead>
              <tr>
                <th>Chauffeur</th>
                <th>Date</th>
                <th>Trajet</th>
                <th>Statut</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (a of items(); track a.id) {
                <tr>
                  <td class="sub-main">{{ getEmployeeName(a.employee_id) }}</td>
                  <td class="sub-muted">{{ a.date_affectation }}</td>
                  <td class="sub-muted">
                    @if (a.ville_depart || a.ville_destination) {
                      {{ a.ville_depart || '?' }} →
                      {{ a.ville_destination || '?' }}
                    } @else {
                      —
                    }
                  </td>
                  <td>
                    <span [class]="'aff-chip aff-' + a.status">
                      @if (a.status === 'en_cours') {
                        En cours
                      } @else if (a.status === 'terminer') {
                        Terminée
                      } @else {
                        Annulée
                      }
                    </span>
                  </td>
                  <td class="sub-actions">
                    <button
                      mat-icon-button
                      (click)="deleteItem(a)"
                      matTooltip="Supprimer"
                    >
                      <mat-icon style="color:#dc3545;font-size:18px"
                        >delete</mat-icon
                      >
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>

      <mat-divider></mat-divider>

      <div class="sub-form">
        <p class="form-title">Nouvelle affectation</p>
        <form [formGroup]="form" class="form-grid">
          <mat-form-field appearance="outline" class="span2">
            <mat-label>Chauffeur *</mat-label>
            <mat-icon matPrefix>person</mat-icon>
            <mat-select formControlName="employee_id">
              @for (e of employees(); track e.id) {
                <mat-option [value]="e.id">{{ e.name }}</mat-option>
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
            <mat-icon matPrefix>flag</mat-icon>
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
        </form>
        <div class="form-actions">
          <button
            mat-raised-button
            color="primary"
            (click)="submit()"
            [disabled]="form.invalid || saving()"
          >
            @if (saving()) {
              <mat-icon class="spin">sync</mat-icon>
            } @else {
              <mat-icon>add</mat-icon>
            }
            Affecter
          </button>
        </div>
      </div>
    </mat-dialog-content>
  `,
  styles: [
    `
      .dlg-header {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 20px 24px 0;
        position: relative;
      }
      .dlg-icon {
        width: 44px;
        height: 44px;
        border-radius: 12px;
        background: #fef9c3;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .dlg-icon mat-icon {
        color: #a16207;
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
      .dlg-close {
        margin-left: auto;
      }
      mat-dialog-content {
        max-height: 70vh;
      }
      .sub-list {
        min-height: 80px;
        padding: 8px 0;
        overflow-x: auto;
      }
      .aff-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.83rem;
      }
      .aff-table th {
        text-align: left;
        padding: 6px 10px;
        font-size: 0.72rem;
        font-weight: 700;
        text-transform: uppercase;
        color: #64748b;
        border-bottom: 2px solid #f1f5f9;
      }
      .aff-table td {
        padding: 8px 10px;
        border-bottom: 1px solid #f1f5f9;
      }
      .aff-table tr:last-child td {
        border-bottom: none;
      }
      .sub-main {
        font-weight: 600;
        color: #0f172a;
      }
      .sub-muted {
        color: #64748b;
      }
      .sub-actions {
        white-space: nowrap;
      }
      .aff-chip {
        display: inline-flex;
        padding: 2px 8px;
        border-radius: 100px;
        font-size: 0.72rem;
        font-weight: 600;
        white-space: nowrap;
      }
      .aff-en_cours {
        background: #fef9c3;
        color: #a16207;
      }
      .aff-terminer {
        background: #dcfce7;
        color: #15803d;
      }
      .aff-annuler {
        background: #fee2e2;
        color: #dc2626;
      }
      .empty-state {
        text-align: center;
        padding: 1.5rem 1rem;
      }
      .empty-icon {
        font-size: 2.5rem;
        width: 2.5rem;
        height: 2.5rem;
        color: #cbd5e1;
        display: block;
        margin: 0 auto 0.5rem;
      }
      .empty-state p {
        color: #94a3b8;
        margin: 0;
        font-size: 0.85rem;
      }
      .sub-form {
        padding: 12px 0 0;
      }
      .form-title {
        font-size: 0.85rem;
        font-weight: 600;
        color: #0f172a;
        margin: 0 0 8px;
      }
      .form-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 4px 12px;
      }
      .span2 {
        grid-column: span 2;
      }
      mat-form-field {
        width: 100%;
      }
      .form-actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        padding-top: 4px;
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
export class CiterneAffectationsDialogComponent implements OnInit {
  private affSvc = inject(AffectationCiterneService);
  private empSvc = inject(EmployeeService);
  private auth = inject(AuthService);
  private toast = inject(ToastrService);
  private fb = inject(FormBuilder);
  data = inject(MAT_DIALOG_DATA) as Citerne;

  loadingList = signal(true);
  saving = signal(false);
  items = signal<AffectationCiterne[]>([]);
  employees = signal<Employee[]>([]);

  form = this.fb.group({
    employee_id: [null as number | null, Validators.required],
    date_affectation: ['', Validators.required],
    status: ['en_cours', Validators.required],
    ville_depart: [''],
    ville_destination: [''],
  });

  ngOnInit(): void {
    forkJoin({
      affectations: this.affSvc
        .list()
        .pipe(catchError(() => of([] as AffectationCiterne[]))),
      employees: this.empSvc
        .list()
        .pipe(catchError(() => of([] as Employee[]))),
    }).subscribe({
      next: ({ affectations, employees }) => {
        this.items.set(
          affectations.filter((a) => a.citerne_id === this.data.id),
        );
        this.employees.set(employees);
        this.loadingList.set(false);
      },
      error: () => this.loadingList.set(false),
    });
  }

  getEmployeeName(id: number): string {
    return this.employees().find((e) => e.id === id)?.name ?? `Employé #${id}`;
  }

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;
    const payload: CreateAffectationCiternePayload = {
      station_id: this.auth.activeStationId() ?? 0,
      employee_id: Number(v.employee_id),
      citerne_id: this.data.id,
      date_affectation: v.date_affectation!,
      status: v.status!,
      ville_depart: v.ville_depart || undefined,
      ville_destination: v.ville_destination || undefined,
    };
    this.affSvc
      .create(payload)
      .pipe(switchMap((a) => this.affSvc.getOne(a.id)))
      .subscribe({
        next: (a) => {
          this.items.update((l) => [a, ...l]);
          this.form.patchValue({
            employee_id: null,
            date_affectation: '',
            ville_depart: '',
            ville_destination: '',
            status: 'en_cours',
          });
          this.saving.set(false);
          this.toast.success('Affectation créée');
        },
        error: (e) => {
          this.toast.error(e?.error?.message || e?.message || 'Erreur');
          this.saving.set(false);
        },
      });
  }

  deleteItem(a: AffectationCiterne): void {
    if (!confirm(`Supprimer cette affectation ?`)) return;
    this.affSvc.delete(a.id).subscribe({
      next: () => {
        this.items.update((l) => l.filter((i) => i.id !== a.id));
        this.toast.success('Affectation supprimée');
      },
      error: (e) =>
        this.toast.error(e?.error?.message || e?.message || 'Erreur'),
    });
  }
}

// ─── Page Citernes ───────────────────────────────────────────────
@Component({
  selector: 'app-citernes-page',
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
          <div class="page-icon" style="background:#0369a1">
            <mat-icon>local_shipping</mat-icon>
          </div>
          <div class="header-text">
            <h1 class="page-title">Citernes</h1>
            <span class="page-subtitle">
              @if (loading()) {
                Chargement...
              } @else {
                {{ citernes().length }} citerne{{
                  citernes().length !== 1 ? 's' : ''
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
          ><span class="btn-label">Nouvelle citerne</span>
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
              placeholder="Rechercher une citerne…"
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
                <div class="sk" style="width:120px;height:14px"></div>
                <div class="sk" style="width:100px;height:14px"></div>
                <div class="sk" style="width:90px;height:14px"></div>
                <div class="sk" style="width:80px;height:14px"></div>
                <div
                  class="sk"
                  style="width:80px;height:22px;border-radius:999px"
                ></div>
                <div
                  class="sk"
                  style="width:80px;height:22px;border-radius:999px"
                ></div>
                <div class="sk" style="width:100px;height:14px"></div>
                <div
                  class="sk"
                  style="width:90px;height:30px;border-radius:4px"
                ></div>
              </div>
            }
          } @else {
            <table mat-table [dataSource]="dataSource" matSort class="hg-table">
              <ng-container matColumnDef="immatriculation">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>
                  Immatriculation
                </th>
                <td mat-cell *matCellDef="let c">
                  <span class="cell-main">{{ c.immatriculation }}</span>
                </td>
              </ng-container>

              <ng-container matColumnDef="type">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Type</th>
                <td mat-cell *matCellDef="let c">
                  <span class="type-badge">{{
                    c.type_citerne | titlecase
                  }}</span>
                </td>
              </ng-container>

              <ng-container matColumnDef="marque">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>
                  Marque / Modèle
                </th>
                <td mat-cell *matCellDef="let c">
                  @if (c.marque) {
                    <span class="cell-main">{{ c.marque }}</span>
                    @if (c.modele) {
                      <span class="cell-muted"> — {{ c.modele }}</span>
                    }
                  } @else {
                    <span class="cell-muted">—</span>
                  }
                </td>
              </ng-container>

              <ng-container matColumnDef="capacite">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>
                  Capacité
                </th>
                <td mat-cell *matCellDef="let c">
                  <span class="cell-main">{{
                    c.capacite_nominale_litres | gnf: 'L' : 0
                  }}</span>
                  @if (c.capacite_utile_litres) {
                    <span class="cell-muted">
                      / {{ c.capacite_utile_litres | gnf: 'L' : 0 }}</span
                    >
                  }
                </td>
              </ng-container>

              <ng-container matColumnDef="statut">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>
                  Statut
                </th>
                <td mat-cell *matCellDef="let c">
                  <span [class]="'chip chip-' + c.statut">
                    @if (c.statut === 'disponible') {
                      Disponible
                    } @else if (c.statut === 'en_mission') {
                      En mission
                    } @else {
                      En maintenance
                    }
                  </span>
                </td>
              </ng-container>

              <ng-container matColumnDef="etat">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>État</th>
                <td mat-cell *matCellDef="let c">
                  <span
                    [class]="
                      c.etat === 'interne'
                        ? 'chip chip-interne'
                        : 'chip chip-externe'
                    "
                  >
                    {{ c.etat === 'interne' ? 'Interne' : 'Externe' }}
                  </span>
                </td>
              </ng-container>

              <ng-container matColumnDef="created_at">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>
                  Créée le
                </th>
                <td mat-cell *matCellDef="let c" class="cell-muted">
                  {{ c.created_at }}
                </td>
              </ng-container>

              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Actions</th>
                <td mat-cell *matCellDef="let c" class="actions-cell">
                  <button
                    mat-raised-button
                    class="btn-actions"
                    [matMenuTriggerFor]="cMenu"
                  >
                    <mat-icon>more_vert</mat-icon
                    ><span class="btn-action-label">Actions</span>
                  </button>
                  <mat-menu #cMenu="matMenu" xPosition="before">
                    <button mat-menu-item (click)="openEdit(c)">
                      <mat-icon class="mi-edit">edit</mat-icon
                      ><span>Modifier</span>
                    </button>
                    <button mat-menu-item (click)="toggleStatut(c)">
                      <mat-icon class="mi-toggle">swap_horiz</mat-icon
                      ><span>Changer statut</span>
                    </button>
                    <button mat-menu-item (click)="openCompartiments(c)">
                      <mat-icon class="mi-compart">view_module</mat-icon
                      ><span>Compartiments</span>
                    </button>
                    <button mat-menu-item (click)="openDocuments(c)">
                      <mat-icon class="mi-doc">description</mat-icon
                      ><span>Documents</span>
                    </button>
                    <button mat-menu-item (click)="openMaintenances(c)">
                      <mat-icon class="mi-maint">build</mat-icon
                      ><span>Maintenances</span>
                    </button>
                    <button mat-menu-item (click)="openAffectations(c)">
                      <mat-icon class="mi-aff">assignment_ind</mat-icon
                      ><span>Affectations</span>
                    </button>
                    <mat-divider></mat-divider>
                    <button
                      mat-menu-item
                      class="mi-del-item"
                      (click)="remove(c)"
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
                  <p>Aucune citerne trouvée.</p>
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
        min-width: 820px;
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

      .type-badge {
        background: #e0f2fe;
        color: #0369a1;
        padding: 3px 8px;
        border-radius: 6px;
        font-size: 0.78rem;
        font-weight: 600;
      }

      .chip {
        display: inline-flex;
        padding: 3px 10px;
        border-radius: 100px;
        font-size: 0.72rem;
        font-weight: 600;
        white-space: nowrap;
      }
      .chip-disponible {
        background: #dcfce7;
        color: #15803d;
      }
      .chip-en_mission {
        background: #fef9c3;
        color: #a16207;
      }
      .chip-en_maintenance {
        background: #fee2e2;
        color: #dc2626;
      }
      .chip-interne {
        background: #e0f2fe;
        color: #0369a1;
      }
      .chip-externe {
        background: #f3e8ff;
        color: #7c3aed;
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
      ::ng-deep .mi-toggle {
        color: #f97316 !important;
      }
      ::ng-deep .mi-compart {
        color: #0369a1 !important;
      }
      ::ng-deep .mi-doc {
        color: #7c3aed !important;
      }
      ::ng-deep .mi-maint {
        color: #f59e0b !important;
      }
      ::ng-deep .mi-aff {
        color: #a16207 !important;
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
export class CiternesPageComponent implements OnInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  private citerneSvc = inject(CiterneService);
  private hydrocarbureService = inject(HydrocarbureService);
  private dialog = inject(MatDialog);
  private toast = inject(ToastrService);

  loading = signal(true);
  citernes = signal<Citerne[]>([]);
  hydros = signal<Hydrocarbure[]>([]);
  sk = Array(6).fill(0);

  dataSource = new MatTableDataSource<Citerne>([]);
  searchValue = '';
  cols = [
    'immatriculation',
    'type',
    'marque',
    'capacite',
    'statut',
    'etat',
    'created_at',
    'actions',
  ];

  stats = computed(() => {
    const list = this.citernes();
    return [
      {
        label: 'Total citernes',
        value: list.length.toString(),
        icon: 'local_shipping',
        color: '#0369a1',
      },
      {
        label: 'Disponibles',
        value: list.filter((c) => c.statut === 'disponible').length.toString(),
        icon: 'check_circle',
        color: '#10b981',
      },
      {
        label: 'En mission',
        value: list.filter((c) => c.statut === 'en_mission').length.toString(),
        icon: 'local_shipping',
        color: '#f59e0b',
      },
      {
        label: 'En maintenance',
        value: list
          .filter((c) => c.statut === 'en_maintenance')
          .length.toString(),
        icon: 'build',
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
      citernes: this.citerneSvc.list(),
      hydros: this.hydrocarbureService
        .list()
        .pipe(catchError(() => of([] as Hydrocarbure[]))),
    }).subscribe({
      next: ({ citernes, hydros }) => {
        this.citernes.set(citernes);
        this.hydros.set(hydros);
        this.dataSource.data = citernes;
        this.loading.set(false);
        setTimeout(() => {
          this.dataSource.paginator = this.paginator;
          this.dataSource.sort = this.sort;
        });
      },
      error: (e) => {
        this.toast.error(e?.error?.message || e?.message || 'Erreur');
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

  openCreate(): void {
    this.dialog
      .open(CiterneFormDialogComponent, {
        width: '600px',
        maxWidth: '95vw',
        data: null,
      })
      .afterClosed()
      .subscribe((r: Citerne) => {
        if (!r) return;
        this.citernes.update((l) => [r, ...l]);
        this.dataSource.data = this.citernes();
        this.toast.success('Citerne créée');
      });
  }

  openEdit(citerne: Citerne): void {
    this.dialog
      .open(CiterneFormDialogComponent, {
        width: '600px',
        maxWidth: '95vw',
        data: citerne,
      })
      .afterClosed()
      .subscribe((r) => {
        if (r) {
          this.citernes.update((l) => l.map((c) => (c.id === r.id ? r : c)));
          this.dataSource.data = this.citernes();
        }
      });
  }

  openCompartiments(citerne: Citerne): void {
    this.dialog.open(CiterneCompartimentsDialogComponent, {
      width: '700px',
      maxWidth: '95vw',
      data: { citerne, hydros: this.hydros() },
    });
  }

  openDocuments(citerne: Citerne): void {
    this.dialog.open(CiterneDocumentsDialogComponent, {
      width: '700px',
      maxWidth: '95vw',
      data: citerne,
    });
  }

  openMaintenances(citerne: Citerne): void {
    this.dialog.open(CiterneMaintenancesDialogComponent, {
      width: '700px',
      maxWidth: '95vw',
      data: citerne,
    });
  }

  openAffectations(citerne: Citerne): void {
    this.dialog.open(CiterneAffectationsDialogComponent, {
      width: '700px',
      maxWidth: '95vw',
      data: citerne,
    });
  }

  toggleStatut(citerne: Citerne): void {
    const nextStatut =
      citerne.statut === 'disponible' ? 'en_maintenance' : 'disponible';
    this.citerneSvc
      .update(citerne.id, { statut: nextStatut })
      .pipe(switchMap(() => this.citerneSvc.getOne(citerne.id)))
      .subscribe({
        next: (updated) => {
          this.citernes.update((l) =>
            l.map((c) => (c.id === updated.id ? updated : c)),
          );
          this.dataSource.data = this.citernes();
          this.toast.success('Statut mis à jour');
        },
        error: (e) =>
          this.toast.error(e?.error?.message || e?.message || 'Erreur'),
      });
  }

  remove(citerne: Citerne): void {
    if (!confirm(`Supprimer la citerne « ${citerne.immatriculation} » ?`))
      return;
    this.citerneSvc.delete(citerne.id).subscribe({
      next: () => {
        this.citernes.update((l) => l.filter((c) => c.id !== citerne.id));
        this.dataSource.data = this.citernes();
        this.toast.success('Citerne supprimée');
      },
      error: (e) =>
        this.toast.error(e?.error?.message || e?.message || 'Erreur'),
    });
  }
}
