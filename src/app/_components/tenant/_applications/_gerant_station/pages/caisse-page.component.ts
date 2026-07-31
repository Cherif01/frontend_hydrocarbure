import { Component, inject, signal, computed, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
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
import { MatTabsModule } from '@angular/material/tabs';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ToastrService } from 'ngx-toastr';
import { CaisseService } from '../../../../../_shared/services/caisse.service';
import { OperationService } from '../../../../../_shared/services/operation.service';
import { VersementService, CreateVersementPayload } from '../../../../../_shared/services/versement.service';
import { TypeOperationService } from '../../../../../_shared/services/type-operation.service';
import { CompteService } from '../../../../../_shared/services/compte.service';
import { AuthService } from '../../../../../_shared/services/auth.service';
import { NumberSpacingDirective } from '../../../../../_shared/directives/number-spacing.directive';
import { Caisse, Operation, Versement, TypeOperation, Compte } from '../../../../../_shared/api/models';
import { GnfPipe } from '../../../../../_shared/pipes/gnf.pipe';

const C = '#0f766e';

// ─── Dialog — Nouvelle opération ──────────────────────────────────
@Component({
  selector: 'app-operation-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatDialogModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatButtonModule, MatIconModule,
  ],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>receipt_long</mat-icon></div>
      <div>
        <h2 mat-dialog-title>{{ data.op ? 'Modifier l\'opération' : 'Nouvelle opération' }}</h2>
        <p class="dlg-sub">Enregistrez un mouvement de caisse</p>
      </div>
    </div>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Type d'opération *</mat-label>
          <mat-icon matPrefix>category</mat-icon>
          <mat-select formControlName="type_operation_id">
            @for (t of data.types; track t.id) {
              <mat-option [value]="t.id">
                <span [class]="t.nature ? 'badge-entree' : 'badge-sortie'">
                  {{ t.nature ? '↑' : '↓' }}
                </span>
                {{ t.libelle }}
              </mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Caisse *</mat-label>
          <mat-icon matPrefix>point_of_sale</mat-icon>
          <mat-select formControlName="caisse_id">
            @for (c of data.caisses; track c.id) {
              <mat-option [value]="c.id">{{ c.libelle }} ({{ c.reference }})</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Montant (GNF) *</mat-label>
          <mat-icon matPrefix>payments</mat-icon>
          <input matInput formControlName="montant" type="number" step="1" placeholder="Ex: 50000" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Date *</mat-label>
          <mat-icon matPrefix>calendar_today</mat-icon>
          <input matInput formControlName="date_operation" type="date" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Commentaire</mat-label>
          <mat-icon matPrefix>notes</mat-icon>
          <textarea matInput formControlName="commentaire" rows="2"></textarea>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button mat-raised-button color="primary" (click)="submit()" [disabled]="form.invalid || saving()">
        @if (saving()) { <mat-icon class="spin">sync</mat-icon> } @else { <mat-icon>save</mat-icon> }
        {{ data.op ? 'Enregistrer' : 'Créer' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dlg-header { display:flex;align-items:center;gap:12px;padding:20px 24px 0; }
    .dlg-icon { width:44px;height:44px;border-radius:12px;background:#ccfbf1;display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .dlg-icon mat-icon { color:#0f766e; }
    h2[mat-dialog-title] { margin:0;font-size:1.1rem;font-weight:700;color:#0f172a; }
    .dlg-sub { margin:2px 0 0;font-size:0.78rem;color:#64748b; }
    .form-grid { display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;min-width:500px;padding-top:12px; }
    .span2 { grid-column:span 2; }
    mat-form-field { width:100%; }
    .badge-entree { color:#15803d;font-weight:700;margin-right:4px; }
    .badge-sortie { color:#dc2626;font-weight:700;margin-right:4px; }
    .spin { animation:spin 1s linear infinite; }
    @keyframes spin { from{transform:rotate(0deg)}to{transform:rotate(360deg)} }
  `],
})
export class OperationDialogComponent {
  private fb        = inject(FormBuilder);
  private opSvc     = inject(OperationService);
  private dialogRef = inject(MatDialogRef<OperationDialogComponent>);
  private toast     = inject(ToastrService);
  data = inject(MAT_DIALOG_DATA) as { op: Operation | null; caisses: Caisse[]; types: TypeOperation[] };

  saving = signal(false);
  private today = new Date().toISOString().slice(0, 10);

  form = this.fb.group({
    type_operation_id: [this.data.op?.type_operation_id ?? null, Validators.required],
    caisse_id:         [this.data.op?.caisse_id ?? (this.data.caisses[0]?.id ?? null), Validators.required],
    montant:           [this.data.op?.montant ?? null, Validators.required],
    date_operation:    [this.today, Validators.required],
    commentaire:       [this.data.op?.commentaire ?? ''],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;
    const payload = {
      type_operation_id: Number(v.type_operation_id),
      caisse_id:         Number(v.caisse_id),
      montant:           Number(v.montant),
      date_operation:    v.date_operation!,
      commentaire:       v.commentaire || undefined,
    };
    const req = this.data.op
      ? this.opSvc.update(this.data.op.id, { montant: payload.montant, commentaire: payload.commentaire }).pipe(
          switchMap(() => this.opSvc.getOne(this.data.op!.id))
        )
      : this.opSvc.create(payload).pipe(switchMap(o => this.opSvc.getOne(o.id)));

    req.subscribe({
      next: (o) => {
        this.toast.success(this.data.op ? 'Opération modifiée' : 'Opération enregistrée');
        this.dialogRef.close(o);
      },
      error: (e) => { this.toast.error(e.message || 'Erreur'); this.saving.set(false); },
    });
  }
}

// ─── Dialog — Nouvelle caisse (station) ───────────────────────────
interface CaisseStationData { stationId: number; caisse: Caisse | null; }

@Component({
  selector: 'app-create-caisse-station-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, MatDialogModule, MatFormFieldModule,
    MatInputModule, MatButtonModule, MatIconModule, MatSlideToggleModule,
    NumberSpacingDirective,
  ],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>point_of_sale</mat-icon></div>
      <div>
        <h2 mat-dialog-title>{{ data.caisse ? 'Modifier la caisse' : 'Nouvelle caisse' }}</h2>
        <p class="dlg-sub">{{ data.caisse ? 'Modifiez les informations de la caisse' : 'Créez une caisse pour votre station' }}</p>
      </div>
    </div>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">
        <mat-form-field appearance="outline">
          <mat-label>Référence *</mat-label>
          <mat-icon matPrefix>tag</mat-icon>
          <input matInput formControlName="reference" placeholder="Ex: CAISSE-01" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Libellé *</mat-label>
          <mat-icon matPrefix>label</mat-icon>
          <input matInput formControlName="libelle" placeholder="Ex: Caisse principale" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Solde initial (GNF)</mat-label>
          <mat-icon matPrefix>account_balance_wallet</mat-icon>
          <input matInput formControlName="solde_initial" appNumberSpacing placeholder="0" />
          <span matSuffix>GNF</span>
        </mat-form-field>
        <div class="toggle-row">
          <mat-slide-toggle formControlName="is_active" color="primary">Caisse active</mat-slide-toggle>
        </div>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button mat-raised-button color="primary" (click)="submit()" [disabled]="form.invalid || saving()">
        @if (saving()) { <mat-icon class="spin">sync</mat-icon> } @else { <mat-icon>save</mat-icon> }
        {{ data.caisse ? 'Enregistrer' : 'Créer la caisse' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dlg-header{display:flex;align-items:center;gap:12px;padding:20px 24px 0}
    .dlg-icon{width:44px;height:44px;border-radius:12px;background:#ccfbf1;display:flex;align-items:center;justify-content:center;flex-shrink:0}
    .dlg-icon mat-icon{color:#0f766e}
    h2[mat-dialog-title]{margin:0;font-size:1.1rem;font-weight:700;color:#0f172a}
    .dlg-sub{margin:2px 0 0;font-size:0.78rem;color:#64748b}
    .form-grid{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;min-width:480px;padding-top:12px}
    mat-form-field{width:100%}
    .toggle-row{display:flex;align-items:center;padding:12px 0}
    .spin{animation:spin 1s linear infinite}
    @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
  `],
})
export class CreateCaisseStationDialogComponent {
  private fb        = inject(FormBuilder);
  private svc       = inject(CaisseService);
  private dialogRef = inject(MatDialogRef<CreateCaisseStationDialogComponent>);
  private toast     = inject(ToastrService);
  data              = inject(MAT_DIALOG_DATA) as CaisseStationData;

  saving = signal(false);

  form = this.fb.group({
    reference:     [this.data.caisse?.reference     ?? '', Validators.required],
    libelle:       [this.data.caisse?.libelle       ?? '', Validators.required],
    solde_initial: [this.data.caisse?.solde_initial ?? 0],
    is_active:     [this.data.caisse?.is_active     ?? true],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;
    const payload = {
      station_id:    this.data.stationId,
      reference:     v.reference!,
      libelle:       v.libelle!,
      solde_initial: Number(v.solde_initial) || 0,
      is_active:     v.is_active ?? true,
    };
    const req = this.data.caisse
      ? this.svc.update(this.data.caisse.id, payload)
      : this.svc.create(payload);
    req.subscribe({
      next: (c) => {
        this.toast.success(this.data.caisse ? 'Caisse modifiée' : 'Caisse créée');
        this.dialogRef.close(c);
      },
      error: (e) => { this.toast.error(e.message || 'Erreur'); this.saving.set(false); },
    });
  }
}

// ─── Dialog — Nouveau versement (station) ──────────────────────────
interface VersementStationData { caisses: Caisse[]; comptes: Compte[]; }

@Component({
  selector: 'app-create-versement-station-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, MatDialogModule, MatFormFieldModule,
    MatInputModule, MatSelectModule, MatButtonModule, MatIconModule,
    NumberSpacingDirective,
  ],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>arrow_upward</mat-icon></div>
      <div>
        <h2 mat-dialog-title>Nouveau versement</h2>
        <p class="dlg-sub">Envoyez des fonds vers un compte entreprise</p>
      </div>
    </div>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Caisse source *</mat-label>
          <mat-icon matPrefix>point_of_sale</mat-icon>
          <mat-select formControlName="caisse_id">
            @for (c of data.caisses; track c.id) {
              <mat-option [value]="c.id">{{ c.libelle }} ({{ c.reference }})</mat-option>
            }
            @if (!data.caisses.length) {
              <mat-option [value]="null" disabled>Aucune caisse disponible</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Compte entreprise *</mat-label>
          <mat-icon matPrefix>account_balance</mat-icon>
          <mat-select formControlName="compte_id">
            @for (c of data.comptes; track c.id) {
              <mat-option [value]="c.id">{{ c.numero_compte }} — {{ c.libelle }}</mat-option>
            }
            @if (!data.comptes.length) {
              <mat-option [value]="null" disabled>Aucun compte configuré</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Type *</mat-label>
          <mat-icon matPrefix>category</mat-icon>
          <mat-select formControlName="type">
            <mat-option value="direct">Direct (espèces)</mat-option>
            <mat-option value="indirect">Indirect (intermédiaire)</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Date *</mat-label>
          <mat-icon matPrefix>calendar_today</mat-icon>
          <input matInput formControlName="date_versement" type="date" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Montant (GNF) *</mat-label>
          <mat-icon matPrefix>payments</mat-icon>
          <input matInput formControlName="montant" appNumberSpacing placeholder="Ex: 500 000" />
          <span matSuffix>GNF</span>
        </mat-form-field>
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Commentaire</mat-label>
          <mat-icon matPrefix>comment</mat-icon>
          <textarea matInput formControlName="commentaire" rows="2" placeholder="Remarques…"></textarea>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button mat-raised-button color="primary" (click)="submit()" [disabled]="form.invalid || saving()">
        @if (saving()) { <mat-icon class="spin">sync</mat-icon> } @else { <mat-icon>send</mat-icon> }
        Envoyer le versement
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dlg-header{display:flex;align-items:center;gap:12px;padding:20px 24px 0}
    .dlg-icon{width:44px;height:44px;border-radius:12px;background:#ccfbf1;display:flex;align-items:center;justify-content:center;flex-shrink:0}
    .dlg-icon mat-icon{color:#0f766e}
    h2[mat-dialog-title]{margin:0;font-size:1.1rem;font-weight:700;color:#0f172a}
    .dlg-sub{margin:2px 0 0;font-size:0.78rem;color:#64748b}
    .form-grid{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;min-width:520px;padding-top:12px}
    .span2{grid-column:span 2}
    mat-form-field{width:100%}
    .spin{animation:spin 1s linear infinite}
    @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
  `],
})
export class CreateVersementStationDialogComponent {
  private fb        = inject(FormBuilder);
  private verSvc    = inject(VersementService);
  private dialogRef = inject(MatDialogRef<CreateVersementStationDialogComponent>);
  private toast     = inject(ToastrService);
  data              = inject(MAT_DIALOG_DATA) as VersementStationData;

  saving = signal(false);

  form = this.fb.group({
    caisse_id:      [this.data.caisses[0]?.id ?? null, Validators.required],
    compte_id:      [null as number | null,             Validators.required],
    type:           ['direct',                          Validators.required],
    date_versement: [new Date().toISOString().slice(0, 10), Validators.required],
    montant:        [null as number | null,             Validators.required],
    commentaire:    [''],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;
    const payload: CreateVersementPayload = {
      caisse_id:      Number(v.caisse_id),
      compte_id:      Number(v.compte_id),
      type:           v.type!,
      montant:        Number(v.montant),
      date_versement: v.date_versement!,
      commentaire:    v.commentaire || undefined,
    };
    this.verSvc.create(payload).subscribe({
      next: (r) => { this.toast.success('Versement enregistré'); this.dialogRef.close(r); },
      error: (e) => { this.toast.error(e.message || 'Erreur'); this.saving.set(false); },
    });
  }
}

// ─── Page Caisse Analytics ─────────────────────────────────────────
@Component({
  selector: 'app-caisse-page',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatTableModule, MatPaginatorModule, MatSortModule,
    MatButtonModule, MatIconModule, MatDialogModule,
    MatFormFieldModule, MatInputModule, MatTooltipModule,
    MatMenuModule, MatDividerModule, MatTabsModule,
    GnfPipe,
    CreateCaisseStationDialogComponent,
    CreateVersementStationDialogComponent,
  ],
  template: `
    <div class="page-wrapper">

      <!-- ── En-tête ───────────────────────────────────────────────── -->
      <div class="page-header">
        <div class="header-left">
          <div class="page-icon"><mat-icon>point_of_sale</mat-icon></div>
          <div>
            <h1 class="page-title">Caisse</h1>
            <span class="page-subtitle">
              @if (loading()) { Chargement... }
              @else { Tableau de bord financier — {{ today }} }
            </span>
          </div>
        </div>
        <div class="header-actions">
          <button mat-stroked-button (click)="load()" [disabled]="loading()" class="btn-refresh">
            <mat-icon [class.spin]="loading()">refresh</mat-icon>
            <span class="btn-label-tab">Actualiser</span>
          </button>
          <button mat-raised-button class="btn-caisse-create" (click)="openCreateCaisse()">
            <mat-icon>add_card</mat-icon>
            <span class="btn-label-tab">Nouvelle caisse</span>
          </button>
          <button mat-raised-button class="btn-versement-create" (click)="openNewVersement()">
            <mat-icon>send</mat-icon>
            <span class="btn-label-tab">Versement</span>
          </button>
          <button mat-raised-button color="primary" (click)="openNewOperation()">
            <mat-icon>add</mat-icon>
            <span class="btn-label-tab">Nouvelle opération</span>
          </button>
        </div>
      </div>

      <!-- ── KPI cards ──────────────────────────────────────────────── -->
      <div class="kpi-grid">

        <div class="kpi-card kpi-entrees">
          <div class="kpi-left">
            <div class="kpi-icon"><mat-icon>trending_up</mat-icon></div>
          </div>
          <div class="kpi-right">
            @if (loading()) { <div class="sk sk-kpi"></div> }
            @else { <div class="kpi-value">{{ summary().totalEntrees | gnf }}</div> }
            <div class="kpi-label">Total Entrées</div>
            @if (!loading()) {
              <div class="kpi-sub">{{ summary().nbEntrees }} opération{{ summary().nbEntrees !== 1 ? 's' : '' }}</div>
            }
          </div>
        </div>

        <div class="kpi-card kpi-sorties">
          <div class="kpi-left">
            <div class="kpi-icon"><mat-icon>trending_down</mat-icon></div>
          </div>
          <div class="kpi-right">
            @if (loading()) { <div class="sk sk-kpi"></div> }
            @else { <div class="kpi-value">{{ summary().totalSorties | gnf }}</div> }
            <div class="kpi-label">Total Sorties</div>
            @if (!loading()) {
              <div class="kpi-sub">{{ summary().nbSorties }} opération{{ summary().nbSorties !== 1 ? 's' : '' }}</div>
            }
          </div>
        </div>

        <div class="kpi-card kpi-solde" [class.kpi-solde-neg]="summary().soldeNet < 0">
          <div class="kpi-left">
            <div class="kpi-icon"><mat-icon>account_balance</mat-icon></div>
          </div>
          <div class="kpi-right">
            @if (loading()) { <div class="sk sk-kpi"></div> }
            @else { <div class="kpi-value">{{ summary().soldeNet | gnf }}</div> }
            <div class="kpi-label">Solde Net</div>
            @if (!loading()) {
              <div class="kpi-sub">Entrées − Sorties − Versements confirmés</div>
            }
          </div>
        </div>

        <div class="kpi-card kpi-versements">
          <div class="kpi-left">
            <div class="kpi-icon"><mat-icon>send_to_mobile</mat-icon></div>
          </div>
          <div class="kpi-right">
            @if (loading()) { <div class="sk sk-kpi"></div> }
            @else { <div class="kpi-value">{{ summary().versementsEnAttente | gnf }}</div> }
            <div class="kpi-label">Versements en cours</div>
            @if (!loading()) {
              <div class="kpi-sub">{{ summary().nbVersementsAtt }} versement{{ summary().nbVersementsAtt !== 1 ? 's' : '' }}</div>
            }
          </div>
        </div>

      </div>

      <!-- ── Caisses + graphe répartition ──────────────────────────── -->
      <div class="mid-grid">

        <!-- Cartes caisses -->
        <div class="section-card caisses-section">
          <div class="section-title">
            <mat-icon style="color:${C}">account_balance_wallet</mat-icon>
            <span>Caisses</span>
            @if (!loading()) {
              <span class="section-badge">{{ caisses().length }}</span>
            }
          </div>
          @if (loading()) {
            <div class="caisse-skeleton">
              @for (_ of [1,2]; track $index) {
                <div class="sk-caisse">
                  <div class="sk" style="width:40px;height:40px;border-radius:12px"></div>
                  <div style="flex:1">
                    <div class="sk" style="width:60%;height:14px;margin-bottom:6px"></div>
                    <div class="sk" style="width:40%;height:11px"></div>
                  </div>
                </div>
              }
            </div>
          } @else if (caisses().length === 0) {
            <div class="caisse-empty-cta">
              <div class="cta-icon-wrap"><mat-icon>point_of_sale</mat-icon></div>
              <p class="cta-title">Aucune caisse configurée</p>
              <p class="cta-sub">Créez votre première caisse pour gérer les flux financiers de la station.</p>
              <button mat-raised-button class="btn-caisse-create cta-btn" (click)="openCreateCaisse()">
                <mat-icon>add_card</mat-icon>
                Créer une caisse
              </button>
            </div>
          } @else {
            <div class="caisse-list">
              @for (c of caisses(); track c.id) {
                <div class="caisse-card" [class.caisse-inactive]="!c.is_active">
                  <div class="caisse-icon-wrap">
                    <mat-icon>point_of_sale</mat-icon>
                  </div>
                  <div class="caisse-body">
                    <div class="caisse-name">{{ c.libelle }}</div>
                    <div class="caisse-ref">{{ c.reference }}</div>
                    <div class="caisse-solde">Solde initial : {{ c.solde_initial | gnf }}</div>
                  </div>
                  <div class="caisse-status">
                    <span [class]="c.is_active ? 'chip chip-actif' : 'chip chip-inactif'">
                      {{ c.is_active ? 'Active' : 'Inactive' }}
                    </span>
                    <div class="caisse-ops-count">{{ opsByCaisse(c.id) }} op.</div>
                  </div>
                  <div class="caisse-actions">
                    <button mat-icon-button [matMenuTriggerFor]="cMenu" matTooltip="Actions">
                      <mat-icon>more_vert</mat-icon>
                    </button>
                    <mat-menu #cMenu="matMenu" xPosition="before">
                      <button mat-menu-item (click)="openEditCaisse(c)">
                        <mat-icon style="color:#0f766e">edit</mat-icon><span>Modifier</span>
                      </button>
                      <mat-divider></mat-divider>
                      <button mat-menu-item (click)="deleteCaisse(c)">
                        <mat-icon color="warn">delete</mat-icon><span>Supprimer</span>
                      </button>
                    </mat-menu>
                  </div>
                </div>
              }
            </div>
          }
        </div>

        <!-- Répartition par type -->
        <div class="section-card chart-section">
          <div class="section-title">
            <mat-icon style="color:${C}">bar_chart</mat-icon>
            <span>Répartition par type d'opération</span>
          </div>
          @if (loading()) {
            @for (_ of [1,2,3,4]; track $index) {
              <div class="chart-row-sk">
                <div class="sk" style="width:110px;height:12px"></div>
                <div class="sk" style="flex:1;height:20px;border-radius:6px"></div>
                <div class="sk" style="width:80px;height:12px"></div>
              </div>
            }
          } @else if (typeStats().length === 0) {
            <div class="empty-mini"><mat-icon>bar_chart</mat-icon><p>Aucune donnée</p></div>
          } @else {
            <div class="chart-list">
              @for (t of typeStats(); track t.id) {
                <div class="chart-row">
                  <div class="chart-label" [matTooltip]="t.libelle">{{ t.libelle }}</div>
                  <div class="chart-bar-wrap">
                    <div class="chart-bar"
                      [class.bar-entree]="t.nature"
                      [class.bar-sortie]="!t.nature"
                      [style.width.%]="t.pct"></div>
                  </div>
                  <div class="chart-amount" [class.amount-entree]="t.nature" [class.amount-sortie]="!t.nature">
                    {{ t.total | gnf }}
                  </div>
                </div>
              }
            </div>
            <div class="chart-legend">
              <span class="legend-item"><span class="legend-dot dot-entree"></span>Entrée</span>
              <span class="legend-item"><span class="legend-dot dot-sortie"></span>Sortie</span>
            </div>
          }
        </div>

      </div>

      <!-- ── Tabs opérations / versements ───────────────────────────── -->
      <div class="table-card">
        <mat-tab-group animationDuration="200ms" class="caisse-tabs" (selectedIndexChange)="onTabChange($event)">

          <!-- Tab opérations -->
          <mat-tab>
            <ng-template mat-tab-label>
              <mat-icon class="tab-icon">receipt_long</mat-icon>
              Opérations
              @if (!loading()) {
                <span class="tab-badge">{{ operations().length }}</span>
              }
            </ng-template>

            <div class="tab-toolbar">
              <mat-form-field class="search-field" appearance="outline" subscriptSizing="dynamic">
                <mat-icon matPrefix>search</mat-icon>
                <input matInput [(ngModel)]="opSearch" (ngModelChange)="applyOpFilter($event)"
                  placeholder="Rechercher une opération…" />
                @if (opSearch) {
                  <button matSuffix mat-icon-button (click)="clearOpSearch()"><mat-icon>close</mat-icon></button>
                }
              </mat-form-field>
              <div class="filter-pills">
                <button [class.pill-active]="opFilter === ''"       (click)="setOpFilter('')"      class="pill">Toutes</button>
                <button [class.pill-active]="opFilter === 'entree'" (click)="setOpFilter('entree')" class="pill pill-e">Entrées</button>
                <button [class.pill-active]="opFilter === 'sortie'" (click)="setOpFilter('sortie')" class="pill pill-s">Sorties</button>
              </div>
              <span class="row-count">{{ opDs.filteredData.length }} résultat{{ opDs.filteredData.length !== 1 ? 's' : '' }}</span>
              <button mat-raised-button color="primary" (click)="openNewOperation()" style="margin-left:auto;flex-shrink:0">
                <mat-icon>add</mat-icon><span class="btn-label-tab">Nouvelle opération</span>
              </button>
            </div>

            <div class="table-scroll">
              @if (loading()) {
                @for (_ of sk; track $index) {
                  <div class="sk-row">
                    <div class="sk" style="width:140px;height:13px"></div>
                    <div class="sk" style="width:120px;height:13px"></div>
                    <div class="sk" style="width:90px;height:13px"></div>
                    <div class="sk" style="width:100px;height:21px;border-radius:999px"></div>
                    <div class="sk" style="width:110px;height:30px;border-radius:4px"></div>
                  </div>
                }
              } @else {
                <table mat-table [dataSource]="opDs" matSort class="hg-table">

                  <ng-container matColumnDef="date_operation">
                    <th mat-header-cell *matHeaderCellDef mat-sort-header>Date</th>
                    <td mat-cell *matCellDef="let o" class="cell-muted">{{ o.date_operation }}</td>
                  </ng-container>

                  <ng-container matColumnDef="type">
                    <th mat-header-cell *matHeaderCellDef>Type</th>
                    <td mat-cell *matCellDef="let o" class="cell-main">{{ o.type_operation?.libelle ?? '—' }}</td>
                  </ng-container>

                  <ng-container matColumnDef="caisse">
                    <th mat-header-cell *matHeaderCellDef>Caisse</th>
                    <td mat-cell *matCellDef="let o" class="cell-muted">{{ o.caisse?.libelle ?? '—' }}</td>
                  </ng-container>

                  <ng-container matColumnDef="nature">
                    <th mat-header-cell *matHeaderCellDef>Nature</th>
                    <td mat-cell *matCellDef="let o">
                      @if (o.type_operation?.nature) {
                        <span class="chip chip-entree"><mat-icon class="chip-icon">arrow_upward</mat-icon>Entrée</span>
                      } @else {
                        <span class="chip chip-sortie"><mat-icon class="chip-icon">arrow_downward</mat-icon>Sortie</span>
                      }
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="montant">
                    <th mat-header-cell *matHeaderCellDef class="align-right">Montant</th>
                    <td mat-cell *matCellDef="let o" class="align-right">
                      <span [class]="o.type_operation?.nature ? 'amount-entree' : 'amount-sortie'">
                        {{ o.type_operation?.nature ? '+' : '−' }}{{ o.montant | gnf }}
                      </span>
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="commentaire">
                    <th mat-header-cell *matHeaderCellDef>Commentaire</th>
                    <td mat-cell *matCellDef="let o" class="cell-muted">{{ o.commentaire || '—' }}</td>
                  </ng-container>

                  <ng-container matColumnDef="actions">
                    <th mat-header-cell *matHeaderCellDef>Actions</th>
                    <td mat-cell *matCellDef="let o" class="actions-cell">
                      <button mat-raised-button class="btn-actions" [matMenuTriggerFor]="opMenu">
                        <mat-icon>more_vert</mat-icon>
                      </button>
                      <mat-menu #opMenu="matMenu" xPosition="before">
                        <button mat-menu-item (click)="openEditOperation(o)">
                          <mat-icon class="mi-edit">edit</mat-icon><span>Modifier</span>
                        </button>
                        <mat-divider></mat-divider>
                        <button mat-menu-item class="mi-del-item" (click)="removeOperation(o)">
                          <mat-icon class="mi-del">delete</mat-icon><span>Supprimer</span>
                        </button>
                      </mat-menu>
                    </td>
                  </ng-container>

                  <tr class="mat-row" *matNoDataRow>
                    <td [colSpan]="opCols.length" class="empty-state">
                      <mat-icon class="empty-icon">search_off</mat-icon>
                      <p>Aucune opération.</p>
                    </td>
                  </tr>
                  <tr mat-header-row *matHeaderRowDef="opCols; sticky: true"></tr>
                  <tr mat-row *matRowDef="let row; columns: opCols;" class="data-row"></tr>
                </table>
              }
            </div>
            @if (!loading()) {
              <mat-paginator #opPaginator [pageSize]="15" [pageSizeOptions]="[15,30,50]" showFirstLastButtons></mat-paginator>
            }
          </mat-tab>

          <!-- Tab versements -->
          <mat-tab>
            <ng-template mat-tab-label>
              <mat-icon class="tab-icon">send_to_mobile</mat-icon>
              Versements
              @if (!loading()) {
                <span class="tab-badge">{{ versements().length }}</span>
              }
            </ng-template>

            <div class="tab-toolbar">
              <mat-form-field class="search-field" appearance="outline" subscriptSizing="dynamic">
                <mat-icon matPrefix>search</mat-icon>
                <input matInput [(ngModel)]="verSearch" (ngModelChange)="verDs.filter = $event.toLowerCase()"
                  placeholder="Rechercher un versement…" />
              </mat-form-field>
              <span class="row-count">{{ verDs.filteredData.length }} résultat{{ verDs.filteredData.length !== 1 ? 's' : '' }}</span>
              <button mat-raised-button color="primary" (click)="openNewVersement()" style="margin-left:auto;flex-shrink:0">
                <mat-icon>send</mat-icon><span class="btn-label-tab">Nouveau versement</span>
              </button>
            </div>

            <div class="table-scroll">
              @if (loading()) {
                @for (_ of sk; track $index) {
                  <div class="sk-row">
                    <div class="sk" style="width:140px;height:13px"></div>
                    <div class="sk" style="width:80px;height:13px"></div>
                    <div class="sk" style="width:110px;height:13px"></div>
                    <div class="sk" style="width:90px;height:21px;border-radius:999px"></div>
                    <div class="sk" style="width:110px;height:30px;border-radius:4px"></div>
                  </div>
                }
              } @else {
                <table mat-table [dataSource]="verDs" class="hg-table">

                  <ng-container matColumnDef="date_versement">
                    <th mat-header-cell *matHeaderCellDef>Date</th>
                    <td mat-cell *matCellDef="let v" class="cell-muted">{{ v.date_versement }}</td>
                  </ng-container>

                  <ng-container matColumnDef="type">
                    <th mat-header-cell *matHeaderCellDef>Type</th>
                    <td mat-cell *matCellDef="let v">
                      <span class="type-badge">{{ v.type }}</span>
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="caisse">
                    <th mat-header-cell *matHeaderCellDef>Caisse</th>
                    <td mat-cell *matCellDef="let v" class="cell-muted">{{ v.caisse?.libelle ?? '—' }}</td>
                  </ng-container>

                  <ng-container matColumnDef="compte">
                    <th mat-header-cell *matHeaderCellDef>Compte</th>
                    <td mat-cell *matCellDef="let v" class="cell-muted">{{ v.compte?.libelle ?? '—' }}</td>
                  </ng-container>

                  <ng-container matColumnDef="montant">
                    <th mat-header-cell *matHeaderCellDef class="align-right">Montant</th>
                    <td mat-cell *matCellDef="let v" class="align-right cell-main">{{ v.montant | gnf }}</td>
                  </ng-container>

                  <ng-container matColumnDef="status">
                    <th mat-header-cell *matHeaderCellDef>Statut</th>
                    <td mat-cell *matCellDef="let v">
                      <span [class]="versementStatusClass(v.status)">{{ versementStatusLabel(v.status) }}</span>
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="commentaire">
                    <th mat-header-cell *matHeaderCellDef>Commentaire</th>
                    <td mat-cell *matCellDef="let v" class="cell-muted">{{ v.commentaire || '—' }}</td>
                  </ng-container>

                  <tr class="mat-row" *matNoDataRow>
                    <td [colSpan]="verCols.length" class="empty-state">
                      <mat-icon class="empty-icon">search_off</mat-icon>
                      <p>Aucun versement.</p>
                    </td>
                  </tr>
                  <tr mat-header-row *matHeaderRowDef="verCols; sticky: true"></tr>
                  <tr mat-row *matRowDef="let row; columns: verCols;" class="data-row"></tr>
                </table>
              }
            </div>
            @if (!loading()) {
              <mat-paginator #verPaginator [pageSize]="15" [pageSizeOptions]="[15,30,50]" showFirstLastButtons></mat-paginator>
            }
          </mat-tab>

        </mat-tab-group>
      </div>

    </div>
  `,
  styles: [`
    .page-wrapper { padding:1.5rem;max-width:1500px;margin:0 auto; }

    /* ── Header ── */
    .page-header { display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;margin-bottom:1.5rem; }
    .header-left { display:flex;align-items:center;gap:1rem; }
    .page-icon { width:52px;height:52px;border-radius:14px;background:${C};display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .page-icon mat-icon { font-size:26px;width:26px;height:26px;color:#fff; }
    .page-title { margin:0;font-size:1.4rem;font-weight:700;color:#0f172a;line-height:1.2; }
    .page-subtitle { font-size:0.82rem;color:#64748b; }
    .header-actions { display:flex;gap:8px;align-items:center;flex-wrap:wrap; }
    .btn-refresh mat-icon { font-size:18px;width:18px;height:18px; }
    .btn-caisse-create { background:#0f766e !important;color:#fff !important;display:flex;align-items:center;gap:4px; }
    .btn-caisse-create mat-icon { font-size:18px;width:18px;height:18px; }
    .btn-versement-create { background:#7c3aed !important;color:#fff !important;display:flex;align-items:center;gap:4px; }
    .btn-versement-create mat-icon { font-size:18px;width:18px;height:18px; }

    /* ── KPI Grid ── */
    .kpi-grid { display:grid;grid-template-columns:repeat(4,1fr);gap:1rem;margin-bottom:1.5rem; }
    @media(max-width:1100px) { .kpi-grid { grid-template-columns:repeat(2,1fr); } }
    @media(max-width:560px)  { .kpi-grid { grid-template-columns:1fr; } }

    .kpi-card { border-radius:18px;padding:1.4rem;display:flex;gap:1rem;align-items:flex-start;box-shadow:0 2px 8px rgba(0,0,0,.07);position:relative;overflow:hidden;transition:box-shadow .15s; }
    .kpi-card:hover { box-shadow:0 6px 20px rgba(0,0,0,.12); }
    .kpi-card::after { content:'';position:absolute;top:0;right:0;width:80px;height:80px;border-radius:50%;opacity:.08; }

    .kpi-entrees { background:linear-gradient(135deg,#f0fdf4,#dcfce7);border:1px solid #bbf7d0; }
    .kpi-entrees .kpi-icon { background:#16a34a; }
    .kpi-entrees .kpi-value { color:#15803d; }
    .kpi-entrees::after { background:#16a34a; }

    .kpi-sorties { background:linear-gradient(135deg,#fff5f5,#fee2e2);border:1px solid #fecaca; }
    .kpi-sorties .kpi-icon { background:#dc2626; }
    .kpi-sorties .kpi-value { color:#dc2626; }
    .kpi-sorties::after { background:#dc2626; }

    .kpi-solde { background:linear-gradient(135deg,#eff6ff,#dbeafe);border:1px solid #bfdbfe; }
    .kpi-solde .kpi-icon { background:#1d4ed8; }
    .kpi-solde .kpi-value { color:#1d4ed8; }
    .kpi-solde::after { background:#1d4ed8; }
    .kpi-solde-neg { background:linear-gradient(135deg,#fff7ed,#ffedd5) !important;border-color:#fed7aa !important; }
    .kpi-solde-neg .kpi-icon { background:#ea580c !important; }
    .kpi-solde-neg .kpi-value { color:#ea580c !important; }

    .kpi-versements { background:linear-gradient(135deg,#fffbeb,#fef3c7);border:1px solid #fde68a; }
    .kpi-versements .kpi-icon { background:#d97706; }
    .kpi-versements .kpi-value { color:#b45309; }
    .kpi-versements::after { background:#d97706; }

    .kpi-left { flex-shrink:0; }
    .kpi-icon { width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center; }
    .kpi-icon mat-icon { font-size:24px;width:24px;height:24px;color:#fff; }
    .kpi-right { display:flex;flex-direction:column;gap:2px;flex:1;min-width:0; }
    .kpi-value { font-size:1.55rem;font-weight:800;line-height:1.1;word-break:break-all; }
    .kpi-label { font-size:0.78rem;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:.04em; }
    .kpi-sub { font-size:0.73rem;color:#94a3b8;margin-top:2px; }

    /* ── Mid grid ── */
    .mid-grid { display:grid;grid-template-columns:1fr 1.6fr;gap:1rem;margin-bottom:1.5rem; }
    @media(max-width:900px) { .mid-grid { grid-template-columns:1fr; } }

    .section-card { background:#fff;border-radius:18px;box-shadow:0 1px 4px rgba(0,0,0,.07);padding:1.25rem; }
    .section-title { display:flex;align-items:center;gap:8px;font-weight:700;font-size:0.95rem;color:#0f172a;margin-bottom:1rem; }
    .section-title mat-icon { font-size:20px;width:20px;height:20px; }
    .section-badge { background:#e2e8f0;color:#475569;font-size:0.72rem;padding:2px 8px;border-radius:100px;font-weight:700; }

    /* Caisses */
    .caisse-list { display:flex;flex-direction:column;gap:8px; }
    .caisse-card { display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:12px;border:1px solid #e2e8f0;background:#f8fafc;transition:box-shadow .12s; }
    .caisse-card:hover { box-shadow:0 2px 8px rgba(0,0,0,.08);background:#fff; }
    .caisse-inactive { opacity:.55; }
    .caisse-icon-wrap { width:40px;height:40px;border-radius:12px;background:#ccfbf1;display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .caisse-icon-wrap mat-icon { font-size:20px;width:20px;height:20px;color:${C}; }
    .caisse-body { flex:1;min-width:0; }
    .caisse-name { font-weight:700;font-size:0.9rem;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }
    .caisse-ref { font-size:0.75rem;color:#64748b; }
    .caisse-solde { font-size:0.75rem;color:#94a3b8;margin-top:2px; }
    .caisse-status { display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex-shrink:0; }
    .caisse-ops-count { font-size:0.72rem;color:#94a3b8; }

    .sk-caisse { display:flex;align-items:center;gap:12px;padding:10px 0; }
    .caisse-skeleton { display:flex;flex-direction:column;gap:4px; }
    .empty-mini { display:flex;flex-direction:column;align-items:center;gap:8px;padding:2rem 0;color:#cbd5e1; }
    .empty-mini mat-icon { font-size:2.5rem;width:2.5rem;height:2.5rem; }
    .empty-mini p { margin:0;font-size:0.82rem;color:#94a3b8; }

    .caisse-empty-cta { display:flex;flex-direction:column;align-items:center;gap:12px;padding:2rem 1rem;text-align:center; }
    .cta-icon-wrap { width:64px;height:64px;border-radius:20px;background:#ccfbf1;display:flex;align-items:center;justify-content:center; }
    .cta-icon-wrap mat-icon { font-size:32px;width:32px;height:32px;color:${C}; }
    .cta-title { margin:0;font-size:1rem;font-weight:700;color:#0f172a; }
    .cta-sub { margin:0;font-size:0.82rem;color:#64748b;max-width:240px; }
    .cta-btn { margin-top:4px; }

    .caisse-actions { display:flex;align-items:center;flex-shrink:0; }
    .caisse-actions mat-icon { font-size:18px;width:18px;height:18px; }

    /* Chart */
    .chart-list { display:flex;flex-direction:column;gap:10px; }
    .chart-row { display:grid;grid-template-columns:130px 1fr 120px;gap:8px;align-items:center; }
    .chart-label { font-size:0.8rem;color:#475569;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap; }
    .chart-bar-wrap { background:#f1f5f9;border-radius:6px;height:18px;overflow:hidden; }
    .chart-bar { height:100%;border-radius:6px;transition:width .4s ease;min-width:4px; }
    .bar-entree { background:linear-gradient(90deg,#16a34a,#4ade80); }
    .bar-sortie { background:linear-gradient(90deg,#dc2626,#f87171); }
    .chart-amount { font-size:0.78rem;font-weight:700;text-align:right;white-space:nowrap; }
    .amount-entree { color:#15803d; }
    .amount-sortie { color:#dc2626; }
    .chart-legend { display:flex;gap:16px;margin-top:12px;padding-top:10px;border-top:1px solid #f1f5f9; }
    .legend-item { display:flex;align-items:center;gap:6px;font-size:0.78rem;color:#64748b; }
    .legend-dot { width:10px;height:10px;border-radius:50%;display:inline-block; }
    .dot-entree { background:#16a34a; }
    .dot-sortie { background:#dc2626; }
    .chart-row-sk { display:grid;grid-template-columns:110px 1fr 80px;gap:8px;align-items:center;margin-bottom:10px; }

    /* ── Table card ── */
    .table-card { background:#fff;border-radius:18px;box-shadow:0 1px 4px rgba(0,0,0,.07);overflow:hidden; }
    .tab-toolbar { display:flex;align-items:center;flex-wrap:wrap;gap:.75rem;padding:1rem 1.5rem;border-bottom:1px solid #f1f5f9; }
    .search-field { max-width:320px;width:100%; }
    .row-count { font-size:0.82rem;color:#64748b;white-space:nowrap; }
    .table-scroll { overflow-x:auto; }
    .hg-table { width:100%;min-width:700px; }

    .filter-pills { display:flex;gap:4px;flex-wrap:wrap; }
    .pill { border:1px solid #e2e8f0;background:#fff;color:#64748b;padding:4px 12px;border-radius:100px;font-size:0.75rem;font-weight:600;cursor:pointer;transition:all .15s; }
    .pill:hover { background:#f8fafc; }
    .pill-active { background:${C} !important;color:#fff !important;border-color:${C} !important; }
    .pill-e { border-color:#bbf7d0;color:#15803d; }
    .pill-e.pill-active { background:#16a34a !important;border-color:#16a34a !important; }
    .pill-s { border-color:#fecaca;color:#dc2626; }
    .pill-s.pill-active { background:#dc2626 !important;border-color:#dc2626 !important; }

    ::ng-deep .hg-table .mat-mdc-header-row { background:${C} !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell { color:#fff !important;font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;border-bottom:none !important;border-right:1px solid rgba(255,255,255,.15) !important;padding:0 12px !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell:last-child { border-right:none !important; }
    ::ng-deep .hg-table .mat-sort-header-arrow { color:rgba(255,255,255,.75) !important; }
    ::ng-deep .hg-table .mat-sort-header-container { color:#fff !important; }

    .data-row { height:56px;transition:background .12s; }
    .data-row:hover { background:#f0fdfa !important; }
    .data-row:nth-child(even) { background:#f8fdfc; }
    ::ng-deep .hg-table .mat-mdc-cell { font-size:0.875rem;color:#1e293b;border:1px solid #d1d5db !important;padding:0 12px !important; }

    .align-right { text-align:right !important; }
    .cell-main { font-weight:600;font-size:0.85rem;color:#0f172a; }
    .cell-muted { color:#64748b;font-size:0.82rem; }

    .chip { display:inline-flex;align-items:center;gap:3px;padding:3px 10px;border-radius:100px;font-size:0.72rem;font-weight:600;white-space:nowrap; }
    .chip-icon { font-size:12px;width:12px;height:12px; }
    .chip-entree { background:#dcfce7;color:#15803d; }
    .chip-sortie { background:#fee2e2;color:#dc2626; }
    .chip-actif   { background:#dcfce7;color:#15803d;padding:3px 10px;border-radius:100px;font-size:0.72rem;font-weight:600; }
    .chip-inactif { background:#fee2e2;color:#dc2626;padding:3px 10px;border-radius:100px;font-size:0.72rem;font-weight:600; }

    .type-badge { background:#f1f5f9;color:#475569;padding:2px 8px;border-radius:6px;font-size:0.75rem;font-weight:600; }

    .v-pending  { background:#fef3c7;color:#92400e;padding:3px 10px;border-radius:100px;font-size:0.72rem;font-weight:600; }
    .v-confirm  { background:#dcfce7;color:#15803d;padding:3px 10px;border-radius:100px;font-size:0.72rem;font-weight:600; }
    .v-reject   { background:#fee2e2;color:#dc2626;padding:3px 10px;border-radius:100px;font-size:0.72rem;font-weight:600; }
    .v-cancel   { background:#f1f5f9;color:#64748b;padding:3px 10px;border-radius:100px;font-size:0.72rem;font-weight:600; }
    .v-recu     { background:#dbeafe;color:#1d4ed8;padding:3px 10px;border-radius:100px;font-size:0.72rem;font-weight:600; }
    .v-other    { background:#f1f5f9;color:#64748b;padding:3px 10px;border-radius:100px;font-size:0.72rem;font-weight:600; }

    .actions-cell { white-space:nowrap;display:flex;gap:4px;align-items:center;padding:8px 12px !important; }
    .btn-actions { background:${C} !important;color:#fff !important;font-size:0.72rem !important;height:30px !important;line-height:30px !important;min-width:0 !important;padding:0 8px !important; }
    .btn-actions mat-icon { font-size:14px;width:14px;height:14px; }
    ::ng-deep .mi-edit { color:#198754 !important; }
    ::ng-deep .mi-del  { color:#dc3545 !important; }
    ::ng-deep .mi-del-item { color:#dc3545 !important; }
    ::ng-deep .mi-del-item .mdc-list-item__primary-text { color:#dc3545 !important; }

    .empty-state { text-align:center;padding:3rem 1rem; }
    .empty-icon { font-size:3rem;width:3rem;height:3rem;color:#cbd5e1;display:block;margin:0 auto 1rem; }
    .empty-state p { color:#94a3b8;margin:0; }

    .sk { background:linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%);background-size:200% 100%;animation:shimmer 1.4s infinite;border-radius:6px; }
    .sk-kpi { height:32px;width:150px;border-radius:8px; }
    .sk-row { display:flex;align-items:center;gap:16px;padding:14px 16px;border-bottom:1px solid #f1f5f9;background:#fff; }
    @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }

    ::ng-deep .mat-mdc-paginator { border-top:1px solid #f1f5f9;background:#fff; }
    ::ng-deep .caisse-tabs .mat-mdc-tab-labels { padding:0 1rem;border-bottom:1px solid #f1f5f9; }
    .tab-icon { font-size:18px;width:18px;height:18px;margin-right:6px;vertical-align:middle; }
    .tab-badge { background:#e2e8f0;color:#475569;font-size:0.68rem;padding:2px 6px;border-radius:100px;font-weight:700;margin-left:6px; }

    .spin { animation:spin 1s linear infinite; }
    @keyframes spin { from{transform:rotate(0deg)}to{transform:rotate(360deg)} }
    .btn-label-tab { font-size:0.82rem; }

    @media(max-width:768px){
      .page-wrapper { padding:1rem; }
      .page-title { font-size:1.1rem; }
      .kpi-value { font-size:1.2rem; }
      .btn-label-tab { display:none; }
    }
  `],
})
export class CaissePageComponent implements OnInit {
  @ViewChild('opPaginator')  opPaginator!: MatPaginator;
  @ViewChild('verPaginator') verPaginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  private caisseSvc  = inject(CaisseService);
  private opSvc      = inject(OperationService);
  private verSvc     = inject(VersementService);
  private typeOpSvc  = inject(TypeOperationService);
  private compteSvc  = inject(CompteService);
  private auth       = inject(AuthService);
  private dialog     = inject(MatDialog);
  private toast      = inject(ToastrService);

  loading     = signal(true);
  caisses     = signal<Caisse[]>([]);
  comptes     = signal<Compte[]>([]);
  operations  = signal<Operation[]>([]);
  versements  = signal<Versement[]>([]);
  typeOps     = signal<TypeOperation[]>([]);
  sk          = Array(5).fill(0);
  activeTab   = 0;

  today = new Date().toLocaleDateString('fr-GN', { day: '2-digit', month: 'long', year: 'numeric' });

  opDs  = new MatTableDataSource<Operation>([]);
  verDs = new MatTableDataSource<Versement>([]);

  opSearch = '';
  verSearch = '';
  opFilter  = '';

  opCols  = ['date_operation', 'type', 'caisse', 'nature', 'montant', 'commentaire', 'actions'];
  verCols = ['date_versement', 'type', 'caisse', 'compte', 'montant', 'status', 'commentaire'];

  summary = computed(() => {
    const ops  = this.operations();
    const vers = this.versements();
    const entrees = ops.filter(o => o.type_operation?.nature === true);
    const sorties = ops.filter(o => o.type_operation?.nature === false);
    const totalEntrees = entrees.reduce((s, o) => s + o.montant, 0);
    const totalSorties = sorties.reduce((s, o) => s + o.montant, 0);
    const enCours      = vers.filter(v => v.status === 'en_cours');
    const confirmes    = vers.filter(v => v.status === 'confirmer');
    const totalVersesConfirmes = confirmes.reduce((s, v) => s + v.montant, 0);
    return {
      totalEntrees,
      totalSorties,
      soldeNet:            totalEntrees - totalSorties - totalVersesConfirmes,
      nbEntrees:           entrees.length,
      nbSorties:           sorties.length,
      versementsEnAttente: enCours.reduce((s, v) => s + v.montant, 0),
      nbVersementsAtt:     enCours.length,
    };
  });

  typeStats = computed(() => {
    const ops = this.operations();
    if (!ops.length) return [];

    const byType: Record<number, { id: number; libelle: string; nature: boolean; total: number }> = {};
    for (const o of ops) {
      if (!o.type_operation_id) continue;
      if (!byType[o.type_operation_id]) {
        byType[o.type_operation_id] = {
          id: o.type_operation_id,
          libelle: o.type_operation?.libelle ?? `Type #${o.type_operation_id}`,
          nature: o.type_operation?.nature ?? true,
          total: 0,
        };
      }
      byType[o.type_operation_id].total += o.montant;
    }
    const arr = Object.values(byType).sort((a, b) => b.total - a.total);
    const max = arr[0]?.total || 1;
    return arr.map(t => ({ ...t, pct: Math.round((t.total / max) * 100) }));
  });

  opsByCaisse = (caisseId: number) =>
    this.operations().filter(o => o.caisse_id === caisseId).length;

  versementStatusClass(s: string): string {
    if (s === 'en_cours')  return 'v-pending';
    if (s === 'confirmer') return 'v-confirm';
    if (s === 'rejeter')   return 'v-reject';
    if (s === 'annuler')   return 'v-cancel';
    if (s === 'recu')      return 'v-recu';
    return 'v-other';
  }

  versementStatusLabel(s: string): string {
    const labels: Record<string, string> = {
      en_cours:  'En cours',
      confirmer: 'Confirmé',
      rejeter:   'Rejeté',
      annuler:   'Annulé',
      recu:      'Reçu',
    };
    return labels[s] ?? s;
  }

  ngOnInit(): void { this.load(); }

  onTabChange(index: number): void {
    this.activeTab = index;
    this.load();
  }

  load(): void {
    this.loading.set(true);
    forkJoin({
      caisses:    this.caisseSvc.list().pipe(catchError(() => of([] as Caisse[]))),
      comptes:    this.compteSvc.list().pipe(catchError(() => of([] as Compte[]))),
      operations: this.opSvc.list().pipe(catchError(() => of([] as Operation[]))),
      versements: this.verSvc.list().pipe(catchError(() => of([] as Versement[]))),
      typeOps:    this.typeOpSvc.list().pipe(catchError(() => of([] as TypeOperation[]))),
    }).subscribe({
      next: ({ caisses, comptes, operations, versements, typeOps }) => {
        const sortedOps = [...operations].sort((a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        this.caisses.set(caisses);
        this.comptes.set(comptes);
        this.operations.set(sortedOps);
        this.versements.set(versements);
        this.typeOps.set(typeOps);
        this.opDs.data  = sortedOps;
        this.verDs.data = versements;
        this.loading.set(false);
        this.applyOpFilter(this.opSearch);
        setTimeout(() => {
          this.opDs.paginator  = this.opPaginator;
          this.verDs.paginator = this.verPaginator;
        });
      },
      error: (e) => { this.toast.error(e.message || 'Erreur chargement'); this.loading.set(false); },
    });
  }

  applyOpFilter(v: string): void {
    this.opDs.filterPredicate = (row: Operation, filter: string) => {
      const text = [
        row.type_operation?.libelle,
        row.caisse?.libelle,
        row.commentaire,
        row.date_operation,
      ].join(' ').toLowerCase();
      const matchText = !v || text.includes(v.trim().toLowerCase());
      const matchNature =
        this.opFilter === ''       ? true :
        this.opFilter === 'entree' ? row.type_operation?.nature === true :
                                     row.type_operation?.nature === false;
      return matchText && matchNature;
    };
    this.opDs.filter = v + this.opFilter;
  }

  setOpFilter(f: string): void {
    this.opFilter = f;
    this.applyOpFilter(this.opSearch);
  }

  clearOpSearch(): void { this.opSearch = ''; this.applyOpFilter(''); }

  openNewOperation(): void {
    this.dialog.open(OperationDialogComponent, {
      width: '580px', maxWidth: '97vw', maxHeight: '92vh',
      data: { op: null, caisses: this.caisses(), types: this.typeOps() },
    }).afterClosed().subscribe((o: Operation | undefined) => {
      if (!o) return;
      this.operations.update(l => [o, ...l]);
      this.opDs.data = this.operations();
      this.applyOpFilter(this.opSearch);
    });
  }

  openEditOperation(op: Operation): void {
    this.dialog.open(OperationDialogComponent, {
      width: '580px', maxWidth: '97vw', maxHeight: '92vh',
      data: { op, caisses: this.caisses(), types: this.typeOps() },
    }).afterClosed().subscribe((o: Operation | undefined) => {
      if (!o) return;
      this.operations.update(l => l.map(x => x.id === o.id ? o : x));
      this.opDs.data = this.operations();
      this.applyOpFilter(this.opSearch);
    });
  }

  removeOperation(op: Operation): void {
    if (!confirm('Supprimer cette opération ?')) return;
    this.opSvc.delete(op.id).subscribe({
      next: () => {
        this.operations.update(l => l.filter(x => x.id !== op.id));
        this.opDs.data = this.operations();
        this.toast.success('Opération supprimée');
      },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }

  openCreateCaisse(): void {
    const stationId = this.auth.activeStationId();
    if (!stationId) { this.toast.warning('Aucune station active'); return; }
    this.dialog.open(CreateCaisseStationDialogComponent, {
      width: '520px', maxWidth: '95vw',
      data: { stationId, caisse: null } as CaisseStationData,
    }).afterClosed().subscribe(c => { if (c) this.load(); });
  }

  openEditCaisse(caisse: Caisse): void {
    const stationId = this.auth.activeStationId() ?? caisse.station_id;
    this.dialog.open(CreateCaisseStationDialogComponent, {
      width: '520px', maxWidth: '95vw',
      data: { stationId, caisse } as CaisseStationData,
    }).afterClosed().subscribe(c => { if (c) this.load(); });
  }

  deleteCaisse(caisse: Caisse): void {
    if (!confirm(`Supprimer la caisse "${caisse.libelle}" ?`)) return;
    this.caisseSvc.delete(caisse.id).subscribe({
      next: () => { this.toast.success('Caisse supprimée'); this.load(); },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }

  openNewVersement(): void {
    this.dialog.open(CreateVersementStationDialogComponent, {
      width: '560px', maxWidth: '95vw',
      data: { caisses: this.caisses(), comptes: this.comptes() } as VersementStationData,
    }).afterClosed().subscribe(r => {
      if (r) {
        this.versements.update(l => [r, ...l]);
        this.verDs.data = this.versements();
      }
    });
  }
}
