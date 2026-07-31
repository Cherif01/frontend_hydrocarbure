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
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { ToastrService } from 'ngx-toastr';
import { GnfPipe } from '../../../../../_shared/pipes/gnf.pipe';
import { NumberSpacingDirective } from '../../../../../_shared/directives/number-spacing.directive';
import { AffectationCiterneService, CreateAffectationCiternePayload } from '../../../../../_shared/services/affectation-citerne.service';
import { AffectationCiterneDepenseService } from '../../../../../_shared/services/affectation-citerne-depense.service';
import { ApprovisionService } from '../../../../../_shared/services/approvision.service';
import { CiterneService } from '../../../../../_shared/services/citerne.service';
import { EmployeeService } from '../../../../../_shared/services/employee.service';
import { StationService } from '../../../../../_shared/services/station.service';
import { AffectationCiterne, AffectationCiterneDepense, Approvision, Citerne, Employee, Station } from '../../../../../_shared/api/models';

const C = '#f57c00';

// ─── Mission Form Dialog ───────────────────────────────────────────

interface MissionDialogData {
  stations: Station[];
  citernes: Citerne[];
  employees: Employee[];
}

@Component({
  selector: 'app-mission-form-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatIconModule],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>route</mat-icon></div>
      <div>
        <h2 mat-dialog-title>Nouvelle mission fournisseur</h2>
        <p class="dlg-sub">Créer un bon de commande / affectation citerne</p>
      </div>
    </div>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Station *</mat-label>
          <mat-icon matPrefix>store</mat-icon>
          <mat-select formControlName="station_id">
            @for (s of data.stations; track s.id) {
              <mat-option [value]="s.id">{{ s.libelle }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Citerne *</mat-label>
          <mat-icon matPrefix>airport_shuttle</mat-icon>
          <mat-select formControlName="citerne_id">
            @for (c of data.citernes; track c.id) {
              <mat-option [value]="c.id">{{ c.immatriculation }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Chauffeur / Employé *</mat-label>
          <mat-icon matPrefix>person</mat-icon>
          <mat-select formControlName="employee_id">
            @for (e of data.employees; track e.id) {
              <mat-option [value]="e.id">{{ e.name }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Date affectation *</mat-label>
          <mat-icon matPrefix>calendar_today</mat-icon>
          <input matInput formControlName="date_affectation" type="date">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Date retour prévue</mat-label>
          <mat-icon matPrefix>event</mat-icon>
          <input matInput formControlName="date_retour_prevu" type="date">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Ville de départ</mat-label>
          <mat-icon matPrefix>place</mat-icon>
          <input matInput formControlName="ville_depart" placeholder="Ex: Conakry">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Ville de destination</mat-label>
          <mat-icon matPrefix>flag</mat-icon>
          <input matInput formControlName="ville_destination" placeholder="Ex: Labé">
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button mat-raised-button [style.background]="C" style="color:#fff" (click)="submit()" [disabled]="form.invalid || saving()">
        @if (saving()) { <mat-icon class="spin">sync</mat-icon> }
        @else { <mat-icon>add</mat-icon> }
        Créer la mission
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
    .form-grid { display:grid; grid-template-columns:1fr 1fr; gap:4px 12px; min-width:560px; padding-top:12px; }
    .span2 { grid-column:span 2; }
    mat-form-field { width:100%; }
    .spin { animation:spin 1s linear infinite; }
  `]
})
export class MissionFormDialogComponent {
  private fb = inject(FormBuilder);
  private affectationSvc = inject(AffectationCiterneService);
  private dialogRef = inject(MatDialogRef<MissionFormDialogComponent>);
  private toastr = inject(ToastrService);
  data = inject(MAT_DIALOG_DATA) as MissionDialogData;

  saving = signal(false);
  C = C;

  private today = new Date().toISOString().slice(0, 10);

  form = this.fb.group({
    station_id: [null as number | null, Validators.required],
    citerne_id: [null as number | null, Validators.required],
    employee_id: [null as number | null, Validators.required],
    date_affectation: [this.today, Validators.required],
    date_retour_prevu: [''],
    ville_depart: [''],
    ville_destination: ['']
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;
    const payload: CreateAffectationCiternePayload = {
      station_id: Number(v.station_id),
      citerne_id: Number(v.citerne_id),
      employee_id: Number(v.employee_id),
      date_affectation: v.date_affectation!,
      status: 'en_cours',
      ...(v.ville_depart ? { ville_depart: v.ville_depart } : {}),
      ...(v.ville_destination ? { ville_destination: v.ville_destination } : {}),
      ...(v.date_retour_prevu ? { date_retour_prevu: v.date_retour_prevu } : {})
    };
    this.affectationSvc.create(payload).subscribe({
      next: (result) => {
        this.toastr.success('Mission créée avec succès');
        this.dialogRef.close(result);
      },
      error: (e) => {
        this.toastr.error(e?.error?.message || 'Erreur lors de la création');
        this.saving.set(false);
      }
    });
  }
}

// ─── Add Depense Dialog ───────────────────────────────────────────

interface AddDepenseDialogData {
  affectation: AffectationCiterne;
}

const LIBELLE_OPTIONS = ['Facture proforma', 'Bon de livraison', 'Carburant', 'Péage', 'Autre'];

@Component({
  selector: 'app-add-depense-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatIconModule, NumberSpacingDirective],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>receipt_long</mat-icon></div>
      <div>
        <h2 mat-dialog-title>Ajouter une dépense / document</h2>
        <p class="dlg-sub">Mission : {{ data.affectation.citerne?.immatriculation ?? '#' + data.affectation.id }}</p>
      </div>
    </div>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Libellé *</mat-label>
          <mat-icon matPrefix>label</mat-icon>
          <mat-select formControlName="libelleSelect" (selectionChange)="onLibelleChange($event.value)">
            @for (opt of libelleOptions; track opt) {
              <mat-option [value]="opt">{{ opt }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        @if (showCustomLibelle) {
          <mat-form-field appearance="outline" class="span2">
            <mat-label>Libellé personnalisé *</mat-label>
            <input matInput formControlName="libelle" placeholder="Saisir le libellé">
          </mat-form-field>
        }
        <mat-form-field appearance="outline">
          <mat-label>Date dépense *</mat-label>
          <mat-icon matPrefix>calendar_today</mat-icon>
          <input matInput formControlName="date_depense" type="date">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Montant (GNF)</mat-label>
          <mat-icon matPrefix>payments</mat-icon>
          <input matInput formControlName="montant" appNumberSpacing placeholder="0">
          <span matSuffix>GNF</span>
        </mat-form-field>
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Description</mat-label>
          <textarea matInput formControlName="description" rows="2" placeholder="Détails optionnels…"></textarea>
        </mat-form-field>
        <div class="file-field span2">
          <label class="file-label">
            <mat-icon>attach_file</mat-icon>
            Pièce jointe (facture, document)
          </label>
          <input type="file" (change)="onFileChange($event)" accept=".pdf,.jpg,.jpeg,.png">
          @if (selectedFile) {
            <span class="file-name">{{ selectedFile.name }}</span>
          }
        </div>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button mat-raised-button [style.background]="C" style="color:#fff" (click)="submit()" [disabled]="form.invalid || saving()">
        @if (saving()) { <mat-icon class="spin">sync</mat-icon> }
        @else { <mat-icon>save</mat-icon> }
        Enregistrer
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
    .form-grid { display:grid; grid-template-columns:1fr 1fr; gap:4px 12px; min-width:520px; padding-top:12px; }
    .span2 { grid-column:span 2; }
    mat-form-field { width:100%; }
    .file-field { display:flex; flex-direction:column; gap:6px; margin-top:4px; }
    .file-label { display:flex; align-items:center; gap:6px; font-size:0.82rem; color:#475569; font-weight:600; }
    .file-label mat-icon { font-size:18px; width:18px; height:18px; }
    .file-name { font-size:0.78rem; color:${C}; font-weight:600; }
    .spin { animation:spin 1s linear infinite; }
  `]
})
export class AddDepenseDialog {
  private fb = inject(FormBuilder);
  private depenseSvc = inject(AffectationCiterneDepenseService);
  private dialogRef = inject(MatDialogRef<AddDepenseDialog>);
  private toastr = inject(ToastrService);
  data = inject(MAT_DIALOG_DATA) as AddDepenseDialogData;

  saving = signal(false);
  C = C;
  libelleOptions = LIBELLE_OPTIONS;
  showCustomLibelle = false;
  selectedFile: File | null = null;

  private today = new Date().toISOString().slice(0, 10);

  form = this.fb.group({
    libelleSelect: ['' as string, Validators.required],
    libelle: ['' as string],
    description: ['' as string],
    montant: [0 as number | null],
    date_depense: [this.today, Validators.required]
  });

  onLibelleChange(val: string): void {
    if (val === 'Autre') {
      this.showCustomLibelle = true;
      this.form.get('libelle')!.setValidators(Validators.required);
    } else {
      this.showCustomLibelle = false;
      this.form.get('libelle')!.clearValidators();
      this.form.patchValue({ libelle: val });
    }
    this.form.get('libelle')!.updateValueAndValidity();
  }

  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFile = input.files?.[0] ?? null;
  }

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;
    const libelle = this.showCustomLibelle ? v.libelle! : v.libelleSelect!;
    const affId = this.data.affectation.id;

    if (this.selectedFile) {
      const fd = new FormData();
      fd.append('affectation_citerne_id', String(affId));
      fd.append('libelle', libelle);
      fd.append('montant', String(Number(v.montant) || 0));
      fd.append('date_depense', v.date_depense!);
      if (v.description) fd.append('description', v.description);
      fd.append('facture', this.selectedFile);
      this.depenseSvc.createWithFile(fd).subscribe({
        next: (result) => {
          this.toastr.success('Dépense enregistrée');
          this.dialogRef.close(result);
        },
        error: (e) => {
          this.toastr.error(e?.error?.message || 'Erreur');
          this.saving.set(false);
        }
      });
    } else {
      this.depenseSvc.create({
        affectation_citerne_id: affId,
        libelle,
        montant: Number(v.montant) || 0,
        date_depense: v.date_depense!,
        ...(v.description ? { description: v.description } : {})
      }).subscribe({
        next: (result) => {
          this.toastr.success('Dépense enregistrée');
          this.dialogRef.close(result);
        },
        error: (e) => {
          this.toastr.error(e?.error?.message || 'Erreur');
          this.saving.set(false);
        }
      });
    }
  }
}

// ─── View Documents Dialog ─────────────────────────────────────────

interface ViewDocumentsDialogData {
  affectation: AffectationCiterne;
  depenses: AffectationCiterneDepense[];
}

@Component({
  selector: 'app-view-documents-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule, GnfPipe],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>folder_open</mat-icon></div>
      <div>
        <h2 mat-dialog-title>Documents & Dépenses</h2>
        <p class="dlg-sub">Mission : {{ data.affectation.citerne?.immatriculation ?? '#' + data.affectation.id }}</p>
      </div>
    </div>
    <mat-dialog-content>
      @if (depenses.length === 0) {
        <div class="empty-docs">
          <mat-icon>folder_open</mat-icon>
          <p>Aucune dépense enregistrée</p>
        </div>
      } @else {
        <div class="docs-list">
          @for (d of depenses; track d.id) {
            <div class="doc-row">
              <div class="doc-info">
                <div class="doc-libelle">{{ d.libelle }}</div>
                <div class="doc-meta">{{ d.date_depense }} • {{ d.montant | gnf }}</div>
              </div>
              <div class="doc-actions">
                @if (d.facture) {
                  <a [href]="d.facture" target="_blank" class="chip-pdf">
                    <mat-icon style="font-size:14px;width:14px;height:14px;">picture_as_pdf</mat-icon>
                    PDF
                  </a>
                } @else {
                  <span class="chip-no">—</span>
                }
                <button mat-icon-button color="warn" (click)="deleteDepense(d)" [disabled]="deleting()">
                  <mat-icon>delete</mat-icon>
                </button>
              </div>
            </div>
          }
        </div>
        <div class="docs-total">
          <span>Total dépenses</span>
          <strong>{{ totalMontant | gnf }}</strong>
        </div>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button [mat-dialog-close]="changed">Fermer</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dlg-header { display:flex; align-items:center; gap:12px; padding:20px 24px 0; }
    .dlg-icon { width:44px; height:44px; border-radius:12px; background:#fff3e0; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .dlg-icon mat-icon { color:${C}; }
    h2[mat-dialog-title] { margin:0; font-size:1.1rem; font-weight:700; color:#0f172a; }
    .dlg-sub { margin:2px 0 0; font-size:0.78rem; color:#64748b; }
    .docs-list { display:flex; flex-direction:column; gap:8px; min-width:420px; padding-top:8px; }
    .doc-row { display:flex; justify-content:space-between; align-items:center; padding:10px 12px; border:1px solid #e2e8f0; border-radius:10px; background:#f8fafc; }
    .doc-info { display:flex; flex-direction:column; gap:3px; }
    .doc-libelle { font-weight:600; font-size:0.88rem; color:#0f172a; }
    .doc-meta { font-size:0.75rem; color:#64748b; }
    .doc-actions { display:flex; align-items:center; gap:6px; }
    .chip-pdf { display:inline-flex; align-items:center; gap:3px; padding:3px 8px; border-radius:100px; font-size:0.72rem; font-weight:600; background:#dcfce7; color:#15803d; text-decoration:none; }
    .chip-no { font-size:0.78rem; color:#94a3b8; }
    .docs-total { display:flex; justify-content:space-between; align-items:center; padding:12px; margin-top:8px; border-top:2px solid #f1f5f9; font-size:0.9rem; }
    .docs-total strong { font-size:1rem; color:#0f172a; }
    .empty-docs { display:flex; flex-direction:column; align-items:center; gap:8px; padding:2rem; color:#cbd5e1; min-width:360px; }
    .empty-docs mat-icon { font-size:2.5rem; width:2.5rem; height:2.5rem; }
    .empty-docs p { color:#94a3b8; margin:0; }
  `]
})
export class ViewDocumentsDialog {
  private depenseSvc = inject(AffectationCiterneDepenseService);
  private dialogRef = inject(MatDialogRef<ViewDocumentsDialog>);
  private toastr = inject(ToastrService);
  data = inject(MAT_DIALOG_DATA) as ViewDocumentsDialogData;

  depenses = [...this.data.depenses];
  deleting = signal(false);
  changed = false;

  get totalMontant(): number {
    return this.depenses.reduce((s, d) => s + d.montant, 0);
  }

  deleteDepense(d: AffectationCiterneDepense): void {
    if (!confirm(`Supprimer la dépense « ${d.libelle} » ?`)) return;
    this.deleting.set(true);
    this.depenseSvc.delete(d.id).subscribe({
      next: () => {
        this.depenses = this.depenses.filter(x => x.id !== d.id);
        this.changed = true;
        this.deleting.set(false);
        this.toastr.success('Dépense supprimée');
      },
      error: (e) => {
        this.toastr.error(e?.error?.message || 'Erreur lors de la suppression');
        this.deleting.set(false);
      }
    });
  }
}

// ─── Create Approvision Dialog ─────────────────────────────────────

interface CreateApprovisionDialogData {
  affectation: AffectationCiterne;
  stations: Station[];
}

@Component({
  selector: 'app-create-approvision-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatIconModule, NumberSpacingDirective, GnfPipe],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>inventory</mat-icon></div>
      <div>
        <h2 mat-dialog-title>Confirmer la réception</h2>
        <p class="dlg-sub">Créer l'approvisionnement lié à la mission</p>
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
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Station *</mat-label>
          <mat-icon matPrefix>store</mat-icon>
          <mat-select formControlName="station_id">
            @for (s of data.stations; track s.id) {
              <mat-option [value]="s.id">{{ s.libelle }}</mat-option>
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
        @else { <mat-icon>check_circle</mat-icon> }
        Confirmer la réception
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
    .form-grid { display:grid; grid-template-columns:1fr 1fr; gap:4px 12px; min-width:520px; padding-top:12px; }
    .span2 { grid-column:span 2; }
    mat-form-field { width:100%; }
    .ecart-info { display:flex; align-items:center; gap:8px; padding:10px 12px; background:#f8fafc; border-radius:10px; border:1px solid #e2e8f0; font-size:0.85rem; }
    .ecart-info mat-icon { font-size:18px; width:18px; height:18px; color:#64748b; }
    .ecart-red { color:#dc2626; font-weight:700; }
    .ecart-ok { color:#15803d; font-weight:700; }
    .spin { animation:spin 1s linear infinite; }
  `]
})
export class CreateApprovisionDialog {
  private fb = inject(FormBuilder);
  private approvisionSvc = inject(ApprovisionService);
  private dialogRef = inject(MatDialogRef<CreateApprovisionDialog>);
  private toastr = inject(ToastrService);
  data = inject(MAT_DIALOG_DATA) as CreateApprovisionDialogData;

  saving = signal(false);
  C = C;

  private today = new Date().toISOString().slice(0, 10);

  form = this.fb.group({
    reference: ['APP-' + Date.now(), Validators.required],
    date_approvision: [this.today, Validators.required],
    station_id: [this.data.affectation.station_id ?? null as number | null, Validators.required],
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
      affectation_citerne_id: this.data.affectation.id,
      date_approvision: v.date_approvision!,
      total_litre_theorique: Number(v.total_litre_theorique),
      total_litre_reel: Number(v.total_litre_reel) || 0,
      appro_compartiment_jauges: []
    }).subscribe({
      next: (result) => {
        this.toastr.success('Approvisionnement créé');
        this.dialogRef.close(result);
      },
      error: (e) => {
        this.toastr.error(e?.error?.message || 'Erreur lors de la création');
        this.saving.set(false);
      }
    });
  }
}

// ─── Missions Fournisseur Page ─────────────────────────────────────

interface MissionRow extends AffectationCiterne {
  nbDepenses: number;
  hasApprovision: boolean;
  stationLibelle: string;
}

@Component({
  selector: 'app-missions-fournisseur-page',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatTableModule, MatPaginatorModule, MatSortModule,
    MatButtonModule, MatIconModule, MatDialogModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatTooltipModule, MatMenuModule, MatDividerModule,
    GnfPipe
  ],
  template: `
    <div class="page-wrapper">

      <div class="page-header">
        <div class="header-left">
          <div class="page-icon"><mat-icon>route</mat-icon></div>
          <div>
            <h1 class="page-title">Missions Fournisseur</h1>
            <span class="page-subtitle">
              @if (loading()) { Chargement... }
              @else { {{ affectations().length }} mission{{ affectations().length !== 1 ? 's' : '' }} }
            </span>
          </div>
        </div>
        <button mat-raised-button [style.background]="C" style="color:#fff" (click)="openCreateMission()">
          <mat-icon>add</mat-icon>
          Nouvelle mission
        </button>
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon" style="background:#fff3e0;"><mat-icon style="color:${C}">route</mat-icon></div>
          <div class="stat-body">
            <div class="stat-value">{{ nbEnCours() }}</div>
            <div class="stat-label">Missions en cours</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:#dcfce7;"><mat-icon style="color:#15803d;">check_circle</mat-icon></div>
          <div class="stat-body">
            <div class="stat-value">{{ nbTerminees() }}</div>
            <div class="stat-label">Missions terminées</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:#fce7f3;"><mat-icon style="color:#be185d;">payments</mat-icon></div>
          <div class="stat-body">
            <div class="stat-value">{{ totalDepenses() | gnf }}</div>
            <div class="stat-label">Total dépenses</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:#dbeafe;"><mat-icon style="color:#1976d2;">water_drop</mat-icon></div>
          <div class="stat-body">
            <div class="stat-value">{{ carburantRecu() | gnf:'L':0 }}</div>
            <div class="stat-label">Carburant reçu</div>
          </div>
        </div>
      </div>

      <div class="section-card">
        <div class="filter-pills">
          @for (f of filters; track f.value) {
            <button class="pill" [class.pill-active]="activeFilter() === f.value" (click)="setFilter(f.value)">
              {{ f.label }}
            </button>
          }
          <mat-form-field appearance="outline" style="flex:1;min-width:200px;" subscriptSizing="dynamic">
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="searchText" (ngModelChange)="applyFilters()" placeholder="Rechercher…">
          </mat-form-field>
        </div>

        <div class="table-scroll">
          <table mat-table [dataSource]="dataSource" matSort class="hg-table">

            <ng-container matColumnDef="date_affectation">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Date</th>
              <td mat-cell *matCellDef="let m" class="cell-muted">{{ m.date_affectation }}</td>
            </ng-container>

            <ng-container matColumnDef="mission">
              <th mat-header-cell *matHeaderCellDef>Mission</th>
              <td mat-cell *matCellDef="let m">
                <div class="cell-main">{{ m.citerne?.immatriculation ?? '—' }}</div>
                <div class="cell-sub">{{ m.employee?.name ?? '—' }}</div>
              </td>
            </ng-container>

            <ng-container matColumnDef="trajet">
              <th mat-header-cell *matHeaderCellDef>Trajet</th>
              <td mat-cell *matCellDef="let m" class="cell-muted">
                @if (m.ville_depart || m.ville_destination) {
                  {{ m.ville_depart ?? '—' }} → {{ m.ville_destination ?? '—' }}
                } @else {
                  —
                }
              </td>
            </ng-container>

            <ng-container matColumnDef="station">
              <th mat-header-cell *matHeaderCellDef>Station</th>
              <td mat-cell *matCellDef="let m" class="cell-muted">{{ m.stationLibelle }}</td>
            </ng-container>

            <ng-container matColumnDef="depenses">
              <th mat-header-cell *matHeaderCellDef style="text-align:center;">Dépenses</th>
              <td mat-cell *matCellDef="let m" style="text-align:center;">
                <span class="badge-count">{{ m.nbDepenses }}</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="approvision">
              <th mat-header-cell *matHeaderCellDef style="text-align:center;">Réception</th>
              <td mat-cell *matCellDef="let m" style="text-align:center;">
                @if (m.hasApprovision) {
                  <span class="chip chip-ok"><mat-icon style="font-size:13px;width:13px;height:13px;">check</mat-icon> Reçu</span>
                } @else {
                  <span class="chip chip-no">—</span>
                }
              </td>
            </ng-container>

            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>Statut</th>
              <td mat-cell *matCellDef="let m">
                <span [class]="'chip chip-' + m.status">{{ m.status === 'en_cours' ? 'En cours' : 'Terminée' }}</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef>Actions</th>
              <td mat-cell *matCellDef="let m">
                <button mat-raised-button class="btn-actions" [matMenuTriggerFor]="rowMenu">
                  <mat-icon>more_vert</mat-icon>
                </button>
                <mat-menu #rowMenu="matMenu" xPosition="before">
                  <button mat-menu-item (click)="openAddDepense(m)">
                    <mat-icon style="color:#1976d2;">receipt_long</mat-icon>
                    <span>Ajouter dépense / document</span>
                  </button>
                  <button mat-menu-item (click)="openViewDocuments(m)">
                    <mat-icon style="color:#7c3aed;">folder_open</mat-icon>
                    <span>Voir documents</span>
                  </button>
                  @if (!m.hasApprovision) {
                    <button mat-menu-item (click)="openCreateApprovision(m)">
                      <mat-icon style="color:#0d9488;">inventory</mat-icon>
                      <span>Confirmer réception</span>
                    </button>
                  }
                  <mat-divider></mat-divider>
                  @if (m.status === 'en_cours') {
                    <button mat-menu-item (click)="terminerMission(m)">
                      <mat-icon style="color:#15803d;">task_alt</mat-icon>
                      <span>Terminer mission</span>
                    </button>
                  }
                  <button mat-menu-item class="mi-del-item" (click)="deleteMission(m)">
                    <mat-icon style="color:#dc2626;">delete</mat-icon>
                    <span>Supprimer</span>
                  </button>
                </mat-menu>
              </td>
            </ng-container>

            <tr class="mat-row" *matNoDataRow>
              <td [colSpan]="cols.length" class="empty-state">
                <mat-icon class="empty-icon">search_off</mat-icon>
                <p>Aucune mission trouvée</p>
              </td>
            </tr>
            <tr mat-header-row *matHeaderRowDef="cols; sticky:true"></tr>
            <tr mat-row *matRowDef="let row; columns:cols" class="data-row"></tr>
          </table>
        </div>
        <mat-paginator [pageSize]="15" [pageSizeOptions]="[10,15,30,50]" showFirstLastButtons></mat-paginator>
      </div>

    </div>
  `,
  styles: [`
    @keyframes spin { to { transform:rotate(360deg); } }
    @keyframes shimmer { 0%{background-position:200% 0}100%{background-position:-200% 0} }

    .page-wrapper { padding:1.5rem; max-width:1400px; margin:0 auto; }
    .page-header { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:1rem; margin-bottom:1.5rem; }
    .header-left { display:flex; align-items:center; gap:1rem; }
    .page-icon { width:52px; height:52px; border-radius:14px; background:${C}; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .page-icon mat-icon { font-size:26px; width:26px; height:26px; color:#fff; }
    .page-title { margin:0; font-size:1.4rem; font-weight:700; color:#0f172a; line-height:1.2; }
    .page-subtitle { font-size:0.82rem; color:#64748b; }

    .stats-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:1rem; margin-bottom:1.5rem; }
    @media(max-width:1024px){ .stats-grid { grid-template-columns:repeat(2,1fr); } }
    .stat-card { background:#fff; border-radius:16px; box-shadow:0 1px 3px rgba(0,0,0,.08); padding:1.25rem; display:flex; align-items:center; gap:1rem; transition:box-shadow .15s; }
    .stat-card:hover { box-shadow:0 4px 12px rgba(0,0,0,.1); }
    .stat-icon { width:46px; height:46px; border-radius:12px; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .stat-icon mat-icon { font-size:22px; width:22px; height:22px; }
    .stat-value { font-size:1.5rem; font-weight:700; color:#0f172a; }
    .stat-label { font-size:0.78rem; color:#64748b; }

    .section-card { background:#fff; border-radius:18px; box-shadow:0 1px 4px rgba(0,0,0,.07); padding:1.25rem; }
    .filter-pills { display:flex; align-items:center; gap:.75rem; flex-wrap:wrap; margin-bottom:1rem; }
    .pill { background:#f1f5f9; color:#64748b; border:none; padding:6px 18px; border-radius:100px; font-size:0.82rem; font-weight:600; cursor:pointer; transition:all .15s; }
    .pill:hover { background:#e2e8f0; }
    .pill-active { background:${C}; color:#fff; }

    .table-scroll { overflow-x:auto; }
    .hg-table { width:100%; min-width:900px; }
    ::ng-deep .hg-table .mat-mdc-header-row { background:${C} !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell { color:#fff !important; font-size:0.72rem; font-weight:700; text-transform:uppercase; letter-spacing:.05em; border-bottom:none !important; border-right:1px solid rgba(255,255,255,.15) !important; padding:0 12px !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell:last-child { border-right:none !important; }
    ::ng-deep .hg-table .mat-sort-header-arrow { color:rgba(255,255,255,.75) !important; }
    ::ng-deep .hg-table .mat-sort-header-container { color:#fff !important; }
    .data-row { height:60px; transition:background .12s; }
    .data-row:hover td { background:#fff3e0 !important; }
    ::ng-deep .hg-table .mat-mdc-cell { font-size:0.875rem; color:#1e293b; border:1px solid #d1d5db !important; padding:0 12px !important; }

    .cell-main { font-weight:600; font-size:0.85rem; color:#0f172a; }
    .cell-sub { font-size:0.75rem; color:#94a3b8; }
    .cell-muted { color:#64748b; font-size:0.82rem; }

    .chip { display:inline-flex; align-items:center; gap:3px; padding:3px 10px; border-radius:100px; font-size:0.72rem; font-weight:600; white-space:nowrap; }
    .chip-en_cours { background:#fff3e0; color:${C}; }
    .chip-terminer { background:#dcfce7; color:#15803d; }
    .chip-ok { background:#dcfce7; color:#15803d; }
    .chip-no { background:#f5f5f5; color:#757575; }
    .badge-count { display:inline-block; background:#fff3e0; color:${C}; font-size:0.75rem; font-weight:700; padding:2px 8px; border-radius:100px; }

    .btn-actions { background:${C} !important; color:#fff !important; font-size:0.72rem !important; height:32px !important; min-width:0 !important; }
    .btn-actions mat-icon { font-size:14px; width:14px; height:14px; }

    .empty-state { text-align:center; padding:3rem 1rem; }
    .empty-icon { font-size:3rem; width:3rem; height:3rem; color:#cbd5e1; display:block; margin:0 auto 1rem; }
    .empty-state p { color:#94a3b8; margin:0; }

    ::ng-deep .mat-mdc-paginator { border-top:1px solid #f1f5f9; }
  `]
})
export class MissionsFournisseurPageComponent implements OnInit, AfterViewInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  private affectationSvc = inject(AffectationCiterneService);
  private depenseSvc = inject(AffectationCiterneDepenseService);
  private approvisionSvc = inject(ApprovisionService);
  private citernesSvc = inject(CiterneService);
  private employeeSvc = inject(EmployeeService);
  private stationSvc = inject(StationService);
  private dialog = inject(MatDialog);
  private toastr = inject(ToastrService);

  C = C;
  loading = signal(true);
  affectations = signal<AffectationCiterne[]>([]);
  depenses = signal<AffectationCiterneDepense[]>([]);
  approvisions = signal<Approvision[]>([]);
  citernes = signal<Citerne[]>([]);
  employees = signal<Employee[]>([]);
  stations = signal<Station[]>([]);

  activeFilter = signal<string>('all');
  searchText = '';

  cols = ['date_affectation', 'mission', 'trajet', 'station', 'depenses', 'approvision', 'status', 'actions'];
  dataSource = new MatTableDataSource<MissionRow>([]);

  filters = [
    { label: 'Toutes', value: 'all' },
    { label: 'En cours', value: 'en_cours' },
    { label: 'Terminées', value: 'terminer' }
  ];

  nbEnCours = computed(() => this.affectations().filter(a => a.status === 'en_cours').length);
  nbTerminees = computed(() => this.affectations().filter(a => a.status === 'terminer').length);
  totalDepenses = computed(() => this.depenses().reduce((s, d) => s + d.montant, 0));
  carburantRecu = computed(() => this.approvisions().reduce((s, a) => s + a.total_litre_reel, 0));

  enrichedRows = computed<MissionRow[]>(() => {
    return this.affectations().map(a => {
      const stationObj = this.stations().find(s => s.id === a.station_id);
      return {
        ...a,
        nbDepenses: this.depenses().filter(d => d.affectation_citerne_id === a.id).length,
        hasApprovision: this.approvisions().some(ap => ap.affectation_citerne_id === a.id),
        stationLibelle: stationObj?.libelle ?? (a.station_id ? `Station #${a.station_id}` : '—')
      };
    }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  });

  ngOnInit(): void { this.load(); }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  load(): void {
    this.loading.set(true);
    forkJoin({
      affectations: this.affectationSvc.list().pipe(catchError(() => of([] as AffectationCiterne[]))),
      depenses: this.depenseSvc.list().pipe(catchError(() => of([] as AffectationCiterneDepense[]))),
      approvisions: this.approvisionSvc.list().pipe(catchError(() => of([] as Approvision[]))),
      citernes: this.citernesSvc.list().pipe(catchError(() => of([] as Citerne[]))),
      employees: this.employeeSvc.list().pipe(catchError(() => of([] as Employee[]))),
      stations: this.stationSvc.list().pipe(catchError(() => of([] as Station[])))
    }).subscribe({
      next: ({ affectations, depenses, approvisions, citernes, employees, stations }) => {
        this.affectations.set(affectations);
        this.depenses.set(depenses);
        this.approvisions.set(approvisions);
        this.citernes.set(citernes);
        this.employees.set(employees);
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

  setFilter(val: string): void {
    this.activeFilter.set(val);
    this.applyFilters();
  }

  applyFilters(): void {
    let data = [...this.enrichedRows()];
    if (this.activeFilter() !== 'all') {
      data = data.filter(r => r.status === this.activeFilter());
    }
    if (this.searchText.trim()) {
      const q = this.searchText.trim().toLowerCase();
      data = data.filter(r =>
        (r.citerne?.immatriculation ?? '').toLowerCase().includes(q) ||
        (r.employee?.name ?? '').toLowerCase().includes(q) ||
        (r.ville_depart ?? '').toLowerCase().includes(q) ||
        (r.ville_destination ?? '').toLowerCase().includes(q) ||
        r.stationLibelle.toLowerCase().includes(q)
      );
    }
    this.dataSource.data = data;
  }

  openCreateMission(): void {
    this.dialog.open(MissionFormDialogComponent, {
      width: '680px', maxWidth: '97vw', maxHeight: '92vh',
      data: { stations: this.stations(), citernes: this.citernes(), employees: this.employees() } as MissionDialogData
    }).afterClosed().subscribe((result: AffectationCiterne | undefined) => {
      if (result) this.load();
    });
  }

  openAddDepense(m: MissionRow): void {
    this.dialog.open(AddDepenseDialog, {
      width: '620px', maxWidth: '97vw', maxHeight: '92vh',
      data: { affectation: m } as AddDepenseDialogData
    }).afterClosed().subscribe((result: AffectationCiterneDepense | undefined) => {
      if (result) this.load();
    });
  }

  openViewDocuments(m: MissionRow): void {
    const depensesForMission = this.depenses().filter(d => d.affectation_citerne_id === m.id);
    this.dialog.open(ViewDocumentsDialog, {
      width: '560px', maxWidth: '97vw', maxHeight: '92vh',
      data: { affectation: m, depenses: depensesForMission } as ViewDocumentsDialogData
    }).afterClosed().subscribe((changed: boolean | undefined) => {
      if (changed) this.load();
    });
  }

  openCreateApprovision(m: MissionRow): void {
    this.dialog.open(CreateApprovisionDialog, {
      width: '620px', maxWidth: '97vw', maxHeight: '92vh',
      data: { affectation: m, stations: this.stations() } as CreateApprovisionDialogData
    }).afterClosed().subscribe((result: Approvision | undefined) => {
      if (result) this.load();
    });
  }

  terminerMission(m: MissionRow): void {
    if (!confirm(`Terminer la mission de « ${m.citerne?.immatriculation ?? '#' + m.id} » ?`)) return;
    this.affectationSvc.update(m.id, { status: 'terminer' }).subscribe({
      next: () => {
        this.toastr.success('Mission terminée');
        this.load();
      },
      error: (e) => this.toastr.error(e?.error?.message || 'Erreur')
    });
  }

  deleteMission(m: MissionRow): void {
    if (!confirm(`Supprimer la mission « ${m.citerne?.immatriculation ?? '#' + m.id} » ?`)) return;
    this.affectationSvc.delete(m.id).subscribe({
      next: () => {
        this.toastr.success('Mission supprimée');
        this.load();
      },
      error: (e) => this.toastr.error(e?.error?.message || 'Erreur')
    });
  }
}
