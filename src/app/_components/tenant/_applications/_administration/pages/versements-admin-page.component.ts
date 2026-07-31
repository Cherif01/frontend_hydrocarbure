import { Component, inject, signal, computed, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatTabsModule } from '@angular/material/tabs';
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
import { VersementService, CreateVersementPayload } from '../../../../../_shared/services/versement.service';
import { OperationService } from '../../../../../_shared/services/operation.service';
import { CaisseService } from '../../../../../_shared/services/caisse.service';
import { CompteService } from '../../../../../_shared/services/compte.service';
import { TypeOperationService } from '../../../../../_shared/services/type-operation.service';
import { NumberSpacingDirective } from '../../../../../_shared/directives/number-spacing.directive';
import { Versement, Caisse, Compte, TypeOperation } from '../../../../../_shared/api/models';

// ─── Dialog Versement (caisse → compte entreprise) ─────────────────
interface VersementDialogData {
  caisses: Caisse[];
  comptes: Compte[];
}

@Component({
  selector: 'app-versement-form-dialog',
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
        <p class="dlg-sub">Versement d'une caisse station vers un compte entreprise</p>
      </div>
    </div>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Caisse source (station) *</mat-label>
          <mat-icon matPrefix>point_of_sale</mat-icon>
          <mat-select formControlName="caisse_id">
            @for (c of data.caisses; track c.id) {
              <mat-option [value]="c.id">
                {{ c.station?.libelle ?? 'Station #' + c.station_id }} — {{ c.libelle }}
              </mat-option>
            }
            @if (!data.caisses.length) {
              <mat-option [value]="null" disabled>Aucune caisse disponible</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="span2">
          <mat-label>Compte destination (entreprise) *</mat-label>
          <mat-icon matPrefix>account_balance</mat-icon>
          <mat-select formControlName="compte_id">
            @for (c of data.comptes; track c.id) {
              <mat-option [value]="c.id">
                {{ c.numero_compte }} — {{ c.libelle }}
              </mat-option>
            }
            @if (!data.comptes.length) {
              <mat-option [value]="null" disabled>Aucun compte disponible</mat-option>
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
        @if (saving()) { <mat-icon class="spin">sync</mat-icon> } @else { <mat-icon>arrow_upward</mat-icon> }
        Enregistrer le versement
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dlg-header{display:flex;align-items:center;gap:12px;padding:20px 24px 0}
    .dlg-icon{width:44px;height:44px;border-radius:12px;background:#e0f2fe;display:flex;align-items:center;justify-content:center;flex-shrink:0}
    .dlg-icon mat-icon{color:#0284c7}
    h2[mat-dialog-title]{margin:0;font-size:1.1rem;font-weight:700;color:#0f172a}
    .dlg-sub{margin:2px 0 0;font-size:0.78rem;color:#64748b}
    .form-grid{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;min-width:540px;padding-top:12px}
    .span2{grid-column:span 2}
    mat-form-field{width:100%}
    .spin{animation:spin 1s linear infinite}
    @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
  `],
})
export class VersementFormDialogComponent {
  private fb        = inject(FormBuilder);
  private svc       = inject(VersementService);
  private dialogRef = inject(MatDialogRef<VersementFormDialogComponent>);
  private toast     = inject(ToastrService);
  data              = inject(MAT_DIALOG_DATA) as VersementDialogData;

  saving = signal(false);

  form = this.fb.group({
    caisse_id:      [null as number | null, Validators.required],
    compte_id:      [null as number | null, Validators.required],
    type:           ['direct',              Validators.required],
    date_versement: [new Date().toISOString().slice(0, 10), Validators.required],
    montant:        [null as number | null, Validators.required],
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
    this.svc.create(payload).subscribe({
      next: (r) => { this.toast.success('Versement enregistré'); this.dialogRef.close(r); },
      error: (e) => { this.toast.error(e.message || 'Erreur'); this.saving.set(false); },
    });
  }
}

// ─── Dialog Transfert inter-station (caisse A → caisse B) ──────────
interface TransfertDialogData {
  caisses:        Caisse[];
  typesSortie:    TypeOperation[];
  typesEntree:    TypeOperation[];
}

@Component({
  selector: 'app-transfert-interstation-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, MatDialogModule, MatFormFieldModule,
    MatInputModule, MatSelectModule, MatButtonModule, MatIconModule,
    NumberSpacingDirective,
  ],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>swap_horiz</mat-icon></div>
      <div>
        <h2 mat-dialog-title>Transfert inter-station</h2>
        <p class="dlg-sub">Mouvement de fonds entre deux caisses de stations différentes</p>
      </div>
    </div>
    <mat-dialog-content>
      <div class="flow-banner">
        <div class="flow-item source">
          <mat-icon>point_of_sale</mat-icon>
          <span>Caisse source<br><small>Débit (sortie)</small></span>
        </div>
        <mat-icon class="arrow">arrow_forward</mat-icon>
        <div class="flow-item dest">
          <mat-icon>point_of_sale</mat-icon>
          <span>Caisse destination<br><small>Crédit (entrée)</small></span>
        </div>
      </div>

      <form [formGroup]="form" class="form-grid">
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Caisse source (débit) *</mat-label>
          <mat-icon matPrefix style="color:#dc2626">remove_circle</mat-icon>
          <mat-select formControlName="caisse_source_id">
            @for (c of data.caisses; track c.id) {
              <mat-option [value]="c.id">
                {{ c.station?.libelle ?? 'Station #' + c.station_id }} — {{ c.libelle }}
              </mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="span2">
          <mat-label>Caisse destination (crédit) *</mat-label>
          <mat-icon matPrefix style="color:#15803d">add_circle</mat-icon>
          <mat-select formControlName="caisse_dest_id">
            @for (c of filteredDest(); track c.id) {
              <mat-option [value]="c.id">
                {{ c.station?.libelle ?? 'Station #' + c.station_id }} — {{ c.libelle }}
              </mat-option>
            }
            @if (!filteredDest().length) {
              <mat-option [value]="null" disabled>Sélectionnez d'abord la caisse source</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Type opération sortie *</mat-label>
          <mat-icon matPrefix>remove_circle_outline</mat-icon>
          <mat-select formControlName="type_sortie_id">
            @for (t of data.typesSortie; track t.id) {
              <mat-option [value]="t.id">{{ t.libelle }}</mat-option>
            }
            @if (!data.typesSortie.length) {
              <mat-option [value]="null" disabled>Aucun type "sortie" configuré</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Type opération entrée *</mat-label>
          <mat-icon matPrefix>add_circle_outline</mat-icon>
          <mat-select formControlName="type_entree_id">
            @for (t of data.typesEntree; track t.id) {
              <mat-option [value]="t.id">{{ t.libelle }}</mat-option>
            }
            @if (!data.typesEntree.length) {
              <mat-option [value]="null" disabled>Aucun type "entrée" configuré</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Date *</mat-label>
          <mat-icon matPrefix>calendar_today</mat-icon>
          <input matInput formControlName="date_operation" type="date" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Montant (GNF) *</mat-label>
          <mat-icon matPrefix>payments</mat-icon>
          <input matInput formControlName="montant" appNumberSpacing placeholder="Ex: 500 000" />
          <span matSuffix>GNF</span>
        </mat-form-field>

        <mat-form-field appearance="outline" class="span2">
          <mat-label>Commentaire / Référence</mat-label>
          <mat-icon matPrefix>comment</mat-icon>
          <textarea matInput formControlName="commentaire" rows="2" placeholder="Référence du transfert…"></textarea>
        </mat-form-field>
      </form>

      @if (!data.typesSortie.length || !data.typesEntree.length) {
        <div class="info-banner">
          <mat-icon>info</mat-icon>
          <span>Configurez des types d'opération avec la nature "entrée" et "sortie" dans <strong>Paramètres</strong> pour activer les transferts.</span>
        </div>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button mat-raised-button color="primary" (click)="submit()"
              [disabled]="form.invalid || saving() || !data.typesSortie.length || !data.typesEntree.length">
        @if (saving()) { <mat-icon class="spin">sync</mat-icon> } @else { <mat-icon>swap_horiz</mat-icon> }
        Effectuer le transfert
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dlg-header{display:flex;align-items:center;gap:12px;padding:20px 24px 0}
    .dlg-icon{width:44px;height:44px;border-radius:12px;background:#e0f2fe;display:flex;align-items:center;justify-content:center;flex-shrink:0}
    .dlg-icon mat-icon{color:#0284c7}
    h2[mat-dialog-title]{margin:0;font-size:1.1rem;font-weight:700;color:#0f172a}
    .dlg-sub{margin:2px 0 0;font-size:0.78rem;color:#64748b}
    .flow-banner{display:flex;align-items:center;gap:12px;padding:16px 24px 8px;justify-content:center}
    .flow-item{display:flex;align-items:center;gap:8px;padding:10px 20px;border-radius:10px;font-size:0.82rem;font-weight:600;text-align:left;line-height:1.3}
    .flow-item small{font-weight:400;color:#64748b}
    .flow-item.source{background:#fee2e2;color:#991b1b}
    .flow-item.source mat-icon{color:#dc2626}
    .flow-item.dest{background:#dcfce7;color:#14532d}
    .flow-item.dest mat-icon{color:#16a34a}
    .arrow{color:#94a3b8;font-size:2rem;width:2rem;height:2rem}
    .form-grid{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;min-width:560px;padding-top:8px}
    .span2{grid-column:span 2}
    mat-form-field{width:100%}
    .info-banner{display:flex;align-items:flex-start;gap:8px;background:#fef3c7;border:1px solid #fcd34d;border-radius:8px;padding:12px 16px;margin:12px 0 0;font-size:0.82rem;color:#92400e}
    .info-banner mat-icon{font-size:18px;width:18px;height:18px;margin-top:1px;flex-shrink:0}
    .spin{animation:spin 1s linear infinite}
    @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
  `],
})
export class TransfertInterStationDialogComponent {
  private fb         = inject(FormBuilder);
  private opSvc      = inject(OperationService);
  private dialogRef  = inject(MatDialogRef<TransfertInterStationDialogComponent>);
  private toast      = inject(ToastrService);
  data               = inject(MAT_DIALOG_DATA) as TransfertDialogData;

  saving = signal(false);

  form = this.fb.group({
    caisse_source_id: [null as number | null, Validators.required],
    caisse_dest_id:   [null as number | null, Validators.required],
    type_sortie_id:   [this.data.typesSortie[0]?.id ?? null, Validators.required],
    type_entree_id:   [this.data.typesEntree[0]?.id ?? null, Validators.required],
    date_operation:   [new Date().toISOString().slice(0, 10), Validators.required],
    montant:          [null as number | null, Validators.required],
    commentaire:      [''],
  });

  filteredDest = computed(() => {
    const srcId = this.form.value.caisse_source_id;
    return this.data.caisses.filter(c => c.id !== srcId);
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v        = this.form.value;
    const montant  = Number(v.montant);
    const date     = v.date_operation!;
    const comment  = v.commentaire || undefined;

    const caisseSource = this.data.caisses.find(c => c.id === Number(v.caisse_source_id));
    const caisseDest   = this.data.caisses.find(c => c.id === Number(v.caisse_dest_id));

    const opSortie = this.opSvc.create({
      type_operation_id: Number(v.type_sortie_id),
      station_id:        caisseSource?.station_id,
      caisse_id:         Number(v.caisse_source_id),
      montant,
      date_operation:    date,
      commentaire:       comment,
    });

    const opEntree = this.opSvc.create({
      type_operation_id: Number(v.type_entree_id),
      station_id:        caisseDest?.station_id,
      caisse_id:         Number(v.caisse_dest_id),
      montant,
      date_operation:    date,
      commentaire:       comment,
    });

    forkJoin([opSortie, opEntree]).subscribe({
      next: () => {
        this.toast.success('Transfert inter-station effectué');
        this.dialogRef.close(true);
      },
      error: (e) => {
        this.toast.error(e.message || 'Erreur lors du transfert');
        this.saving.set(false);
      },
    });
  }
}

// ─── Page Versements & Transferts ─────────────────────────────────
@Component({
  selector: 'app-versements-admin-page',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatTabsModule,
    MatTableModule, MatPaginatorModule, MatSortModule,
    MatButtonModule, MatIconModule, MatDialogModule,
    MatFormFieldModule, MatInputModule, MatTooltipModule,
    MatMenuModule, MatDividerModule,
  ],
  template: `
    <div class="page-wrapper">

      <div class="page-header">
        <div class="header-left">
          <div class="page-icon"><mat-icon>account_balance_wallet</mat-icon></div>
          <div class="header-text">
            <h1 class="page-title">Versements & Transferts</h1>
            <span class="page-subtitle">Flux financiers inter-stations et vers les comptes entreprise</span>
          </div>
        </div>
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
        <mat-tab-group animationDuration="200ms" (selectedIndexChange)="onTabChange($event)">

          <!-- ── Tab 1 : Versements ── -->
          <mat-tab>
            <ng-template mat-tab-label>
              <mat-icon class="tab-icon">arrow_upward</mat-icon>
              Versements comptes
            </ng-template>

            <div class="tab-toolbar">
              <div class="tab-toolbar-left">
                <mat-form-field class="search-field" appearance="outline" subscriptSizing="dynamic">
                  <mat-icon matPrefix>search</mat-icon>
                  <input matInput [(ngModel)]="searchV" (ngModelChange)="dsVersements.filter = $event.trim().toLowerCase()" placeholder="Rechercher…" />
                </mat-form-field>
                <span class="row-count">{{ dsVersements.filteredData.length }} versement{{ dsVersements.filteredData.length !== 1 ? 's' : '' }}</span>
              </div>
              <button mat-raised-button color="primary" (click)="openVersement()">
                <mat-icon>add</mat-icon><span class="btn-label">Nouveau versement</span>
              </button>
            </div>

            <div class="table-scroll">
              @if (loading()) {
                @for (_ of sk; track $index) {
                  <div class="sk-row">
                    <div class="sk-info"><div class="sk" style="width:140px;height:14px"></div><div class="sk" style="width:100px;height:11px;margin-top:4px"></div></div>
                    <div class="sk" style="width:130px;height:14px"></div>
                    <div class="sk" style="width:70px;height:22px;border-radius:6px"></div>
                    <div class="sk" style="width:110px;height:14px"></div>
                    <div class="sk" style="width:80px;height:22px;border-radius:12px"></div>
                    <div class="sk" style="width:90px;height:30px;border-radius:4px"></div>
                  </div>
                }
              } @else {
                <table mat-table [dataSource]="dsVersements" matSort class="hg-table">

                  <ng-container matColumnDef="caisse">
                    <th mat-header-cell *matHeaderCellDef>Caisse (station)</th>
                    <td mat-cell *matCellDef="let v">
                      <div class="cell-main">{{ v.caisse?.libelle ?? 'Caisse #' + v.caisse_id }}</div>
                      <div class="cell-sub">{{ v.caisse?.station?.libelle }}</div>
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="compte">
                    <th mat-header-cell *matHeaderCellDef>Compte entreprise</th>
                    <td mat-cell *matCellDef="let v">
                      <div class="cell-main">{{ v.compte?.libelle ?? 'Compte #' + v.compte_id }}</div>
                      <div class="cell-sub">{{ v.compte?.numero_compte }}</div>
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="type">
                    <th mat-header-cell *matHeaderCellDef>Type</th>
                    <td mat-cell *matCellDef="let v">
                      <span class="type-badge" [class]="'type-' + v.type">{{ typeLbl(v.type) }}</span>
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="montant">
                    <th mat-header-cell *matHeaderCellDef>Montant</th>
                    <td mat-cell *matCellDef="let v">
                      <span class="amount">{{ fmt(v.montant) }} GNF</span>
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="date_versement">
                    <th mat-header-cell *matHeaderCellDef>Date</th>
                    <td mat-cell *matCellDef="let v" class="cell-muted">{{ v.date_versement }}</td>
                  </ng-container>

                  <ng-container matColumnDef="status">
                    <th mat-header-cell *matHeaderCellDef>Statut</th>
                    <td mat-cell *matCellDef="let v">
                      <span class="status-badge" [class]="'st-' + v.status">{{ statusLbl(v.status) }}</span>
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="actions">
                    <th mat-header-cell *matHeaderCellDef>Actions</th>
                    <td mat-cell *matCellDef="let v" class="actions-cell">
                      <button mat-raised-button class="btn-actions" [matMenuTriggerFor]="vMenu">
                        <mat-icon>more_vert</mat-icon><span class="btn-action-label">Actions</span>
                      </button>
                      <mat-menu #vMenu="matMenu" xPosition="before">
                        @if (v.status !== 'confirmer') {
                          <button mat-menu-item (click)="switchStatus(v, 'confirmer')">
                            <mat-icon style="color:#15803d">check_circle</mat-icon><span>Confirmer</span>
                          </button>
                        }
                        @if (v.status === 'confirmer') {
                          <button mat-menu-item (click)="switchStatus(v, 'en_cours')">
                            <mat-icon style="color:#f59e0b">undo</mat-icon><span>Remettre en cours</span>
                          </button>
                        }
                        <mat-divider></mat-divider>
                        <button mat-menu-item (click)="deleteVersement(v)">
                          <mat-icon color="warn">delete</mat-icon><span>Supprimer</span>
                        </button>
                      </mat-menu>
                    </td>
                  </ng-container>

                  <tr class="mat-row" *matNoDataRow>
                    <td [colSpan]="colsV.length" class="empty-state">
                      <mat-icon class="empty-icon">arrow_upward</mat-icon>
                      <p>Aucun versement. Créez-en un via le bouton ci-dessus.</p>
                    </td>
                  </tr>
                  <tr mat-header-row *matHeaderRowDef="colsV; sticky: true"></tr>
                  <tr mat-row *matRowDef="let row; columns: colsV;" class="data-row"></tr>
                </table>
              }
            </div>
            @if (!loading()) {
              <mat-paginator #paginatorV [pageSize]="10" [pageSizeOptions]="[10,25,50]" showFirstLastButtons></mat-paginator>
            }
          </mat-tab>

          <!-- ── Tab 2 : Transferts inter-station ── -->
          <mat-tab>
            <ng-template mat-tab-label>
              <mat-icon class="tab-icon">swap_horiz</mat-icon>
              Transferts inter-station
            </ng-template>

            <div class="tab-toolbar">
              <div class="tab-toolbar-left">
                <span class="row-count">{{ dsOps.filteredData.length }} opération{{ dsOps.filteredData.length !== 1 ? 's' : '' }}</span>
              </div>
              <button mat-raised-button color="primary" (click)="openTransfert()">
                <mat-icon>swap_horiz</mat-icon><span class="btn-label">Nouveau transfert</span>
              </button>
            </div>

            <div class="inter-info">
              <mat-icon>info_outline</mat-icon>
              <span>Chaque transfert génère deux opérations : un <strong>débit</strong> sur la caisse source et un <strong>crédit</strong> sur la caisse destination.</span>
            </div>

            <div class="table-scroll">
              @if (loading()) {
                @for (_ of sk; track $index) {
                  <div class="sk-row">
                    <div class="sk-info"><div class="sk" style="width:140px;height:14px"></div><div class="sk" style="width:100px;height:11px;margin-top:4px"></div></div>
                    <div class="sk" style="width:120px;height:14px"></div>
                    <div class="sk" style="width:110px;height:14px"></div>
                    <div class="sk" style="width:70px;height:22px;border-radius:6px"></div>
                    <div class="sk" style="width:90px;height:30px;border-radius:4px"></div>
                  </div>
                }
              } @else {
                <table mat-table [dataSource]="dsOps" class="hg-table">

                  <ng-container matColumnDef="caisse">
                    <th mat-header-cell *matHeaderCellDef>Caisse</th>
                    <td mat-cell *matCellDef="let o">
                      <div class="cell-main">{{ o.caisse?.libelle ?? 'Caisse #' + o.caisse_id }}</div>
                      <div class="cell-sub">{{ o.caisse?.station?.libelle }}</div>
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="type_op">
                    <th mat-header-cell *matHeaderCellDef>Type opération</th>
                    <td mat-cell *matCellDef="let o">
                      <span class="type-op-badge" [class.entree]="o.type_operation?.nature" [class.sortie]="!o.type_operation?.nature">
                        <mat-icon>{{ o.type_operation?.nature ? 'add_circle' : 'remove_circle' }}</mat-icon>
                        {{ o.type_operation?.libelle ?? '#' + o.type_operation_id }}
                      </span>
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="montant">
                    <th mat-header-cell *matHeaderCellDef>Montant</th>
                    <td mat-cell *matCellDef="let o">
                      <span class="amount" [class.entree]="o.type_operation?.nature" [class.sortie]="!o.type_operation?.nature">
                        {{ o.type_operation?.nature ? '+' : '−' }}{{ fmt(o.montant) }} GNF
                      </span>
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="date_operation">
                    <th mat-header-cell *matHeaderCellDef>Date</th>
                    <td mat-cell *matCellDef="let o" class="cell-muted">{{ o.date_operation }}</td>
                  </ng-container>

                  <ng-container matColumnDef="commentaire">
                    <th mat-header-cell *matHeaderCellDef>Référence</th>
                    <td mat-cell *matCellDef="let o" class="cell-muted">{{ o.commentaire ?? '—' }}</td>
                  </ng-container>

                  <ng-container matColumnDef="actions_op">
                    <th mat-header-cell *matHeaderCellDef>Actions</th>
                    <td mat-cell *matCellDef="let o" class="actions-cell">
                      <button mat-icon-button color="warn" matTooltip="Supprimer l'opération" (click)="deleteOp(o)">
                        <mat-icon>delete</mat-icon>
                      </button>
                    </td>
                  </ng-container>

                  <tr class="mat-row" *matNoDataRow>
                    <td [colSpan]="colsOps.length" class="empty-state">
                      <mat-icon class="empty-icon">swap_horiz</mat-icon>
                      <p>Aucun transfert inter-station enregistré.</p>
                    </td>
                  </tr>
                  <tr mat-header-row *matHeaderRowDef="colsOps; sticky: true"></tr>
                  <tr mat-row *matRowDef="let row; columns: colsOps;" class="data-row"></tr>
                </table>
              }
            </div>
            @if (!loading()) {
              <mat-paginator #paginatorOps [pageSize]="10" [pageSizeOptions]="[10,25,50]" showFirstLastButtons></mat-paginator>
            }
          </mat-tab>

        </mat-tab-group>
      </div>
    </div>
  `,
  styles: [`
    .page-wrapper{padding:1.5rem;max-width:1400px;margin:0 auto}
    .page-header{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;margin-bottom:1.5rem}
    .header-left{display:flex;align-items:center;gap:1rem}
    .page-icon{width:52px;height:52px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:#0284c7}
    .page-icon mat-icon{font-size:26px;width:26px;height:26px;color:#fff}
    .header-text{display:flex;flex-direction:column;gap:2px}
    .page-title{margin:0;font-size:1.4rem;font-weight:700;color:#0f172a;line-height:1.2}
    .page-subtitle{font-size:0.82rem;color:#64748b}
    .stats-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:1rem;margin-bottom:1.5rem}
    @media(max-width:1024px){.stats-grid{grid-template-columns:repeat(2,1fr)}}
    .stat-card{background:#fff;border-radius:16px;box-shadow:0 1px 3px rgba(0,0,0,.08);padding:1.25rem;display:flex;align-items:flex-start;gap:1rem;transition:box-shadow .15s}
    .stat-card:hover{box-shadow:0 4px 12px rgba(0,0,0,.1)}
    .stat-icon-wrap{width:46px;height:46px;border-radius:12px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
    .stat-icon-wrap mat-icon{font-size:22px;width:22px;height:22px}
    .stat-body{display:flex;flex-direction:column;gap:2px}
    .stat-value{font-size:1.6rem;font-weight:700;color:#0f172a;line-height:1.1}
    .stat-label{font-size:0.78rem;color:#64748b;font-weight:500}
    .table-card{background:#fff;border-radius:16px;box-shadow:0 1px 3px rgba(0,0,0,.08);overflow:hidden}
    .tab-toolbar{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.75rem;padding:1rem 1.5rem;border-bottom:1px solid #f1f5f9}
    .tab-toolbar-left{display:flex;align-items:center;gap:.75rem;flex-wrap:wrap}
    .search-field{max-width:300px;width:100%}
    .row-count{font-size:0.82rem;color:#64748b;white-space:nowrap}
    .inter-info{display:flex;align-items:flex-start;gap:8px;background:#f0f9ff;border-left:3px solid #0284c7;padding:10px 16px;font-size:0.82rem;color:#0c4a6e}
    .inter-info mat-icon{font-size:16px;width:16px;height:16px;margin-top:1px;flex-shrink:0;color:#0284c7}
    .table-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch}
    .hg-table{width:100%;min-width:760px}
    ::ng-deep .hg-table .mat-mdc-header-row{background:#0284c7 !important}
    ::ng-deep .hg-table .mat-mdc-header-cell{color:#fff !important;font-size:0.73rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;border-bottom:none !important;border-right:1px solid rgba(255,255,255,.15) !important;padding:0 12px !important}
    ::ng-deep .hg-table .mat-mdc-header-cell:last-child{border-right:none !important}
    ::ng-deep .hg-table .mat-sort-header-arrow{color:rgba(255,255,255,.75) !important}
    ::ng-deep .hg-table .mat-sort-header-container{color:#fff !important}
    .data-row{height:60px;transition:background .12s}
    .data-row:hover{background:#f0f9ff !important}
    ::ng-deep .hg-table .mat-mdc-cell{font-size:0.875rem;color:#1e293b;border:1px solid #d1d5db !important;padding:0 12px !important}
    .cell-main{font-weight:600;font-size:0.85rem;color:#0f172a}
    .cell-sub{font-size:0.75rem;color:#94a3b8;margin-top:2px}
    .cell-muted{color:#64748b;font-size:0.82rem}
    .tab-icon{font-size:16px;width:16px;height:16px;margin-right:6px;vertical-align:middle}
    .amount{font-size:0.85rem;font-weight:700;font-family:monospace}
    .amount.entree{color:#15803d}
    .amount.sortie{color:#dc2626}
    .type-badge{display:inline-flex;padding:3px 10px;border-radius:6px;font-size:0.75rem;font-weight:600}
    .type-direct{background:#dbeafe;color:#1d4ed8}
    .type-indirect{background:#f3e8ff;color:#7c3aed}
    .type-op-badge{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:6px;font-size:0.75rem;font-weight:600}
    .type-op-badge mat-icon{font-size:14px;width:14px;height:14px}
    .type-op-badge.entree{background:#dcfce7;color:#15803d}
    .type-op-badge.sortie{background:#fee2e2;color:#dc2626}
    .status-badge{display:inline-flex;padding:3px 10px;border-radius:12px;font-size:0.75rem;font-weight:600}
    .st-en_cours{background:#fef3c7;color:#92400e}
    .st-confirmer{background:#dcfce7;color:#15803d}
    .st-rejeter{background:#fee2e2;color:#dc2626}
    .st-annuler{background:#f1f5f9;color:#64748b}
    .st-recu{background:#dbeafe;color:#1d4ed8}
    .actions-cell{white-space:nowrap;display:flex;gap:4px;align-items:center;padding:8px 12px !important}
    .btn-actions{background:#0284c7 !important;color:#fff !important;font-size:0.72rem !important;height:32px !important;line-height:32px !important;min-width:0 !important}
    .btn-actions mat-icon{font-size:14px;width:14px;height:14px}
    .btn-action-label{font-size:0.72rem}
    .btn-label{font-size:0.82rem}
    .empty-state{text-align:center;padding:3rem 1rem}
    .empty-icon{font-size:3rem;width:3rem;height:3rem;color:#cbd5e1;display:block;margin:0 auto 1rem}
    .empty-state p{color:#94a3b8;margin:0}
    .sk{background:linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%);background-size:200% 100%;animation:shimmer 1.4s infinite;border-radius:6px}
    .sk-val{height:28px;width:60px;border-radius:8px}
    .sk-row{display:flex;align-items:center;gap:16px;padding:14px 16px;border-bottom:1px solid #f1f5f9;background:#fff}
    .sk-info{display:flex;flex-direction:column;gap:4px}
    @keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
    ::ng-deep .mat-mdc-paginator{border-top:1px solid #f1f5f9;background:#fff}
    @media(max-width:768px){
      .page-wrapper{padding:1rem}
      .btn-label{display:none}
      .tab-toolbar{padding:.75rem 1rem}
      .search-field{max-width:100%}
    }
  `],
})
export class VersementsAdminPageComponent implements OnInit {
  @ViewChild('paginatorV')   paginatorV!:   MatPaginator;
  @ViewChild('paginatorOps') paginatorOps!: MatPaginator;

  private versementSvc  = inject(VersementService);
  private opSvc         = inject(OperationService);
  private caisseSvc     = inject(CaisseService);
  private compteSvc     = inject(CompteService);
  private typeOpSvc     = inject(TypeOperationService);
  private dialog        = inject(MatDialog);
  private toast         = inject(ToastrService);

  loading    = signal(true);
  versements = signal<Versement[]>([]);
  caisses    = signal<Caisse[]>([]);
  comptes    = signal<Compte[]>([]);
  typeOps    = signal<TypeOperation[]>([]);
  sk         = Array(5).fill(0);

  dsVersements = new MatTableDataSource<Versement>([]);
  dsOps        = new MatTableDataSource<any>([]);
  searchV      = '';

  colsV   = ['caisse', 'compte', 'type', 'montant', 'date_versement', 'status', 'actions'];
  colsOps = ['caisse', 'type_op', 'montant', 'date_operation', 'commentaire', 'actions_op'];

  stats = computed(() => {
    const list      = this.versements();
    const enCours   = list.filter(v => v.status === 'en_cours').length;
    const confirmes = list.filter(v => v.status === 'confirmer').length;
    const total     = list.reduce((s, v) => s + v.montant, 0);
    return [
      { label: 'Total versements', value: list.length.toString(),    icon: 'arrow_upward',         color: '#0284c7' },
      { label: 'En cours',         value: enCours.toString(),        icon: 'hourglass_empty',       color: '#f59e0b' },
      { label: 'Confirmés',        value: confirmes.toString(),      icon: 'check_circle',          color: '#10b981' },
      { label: 'Montant total',    value: this.fmt(total) + ' GNF',  icon: 'payments',             color: '#7c3aed' },
    ];
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    forkJoin({
      versements: this.versementSvc.list().pipe(catchError(() => of<Versement[]>([]))),
      ops:        this.opSvc.list().pipe(catchError(() => of<any[]>([]))),
      caisses:    this.caisseSvc.list().pipe(catchError(() => of<Caisse[]>([]))),
      comptes:    this.compteSvc.list().pipe(catchError(() => of<Compte[]>([]))),
      typeOps:    this.typeOpSvc.list().pipe(catchError(() => of<TypeOperation[]>([]))),
    }).subscribe({
      next: ({ versements, ops, caisses, comptes, typeOps }) => {
        this.versements.set(versements);
        this.caisses.set(caisses);
        this.comptes.set(comptes);
        this.typeOps.set(typeOps);
        this.dsVersements.data = versements;
        this.dsOps.data        = ops;
        this.loading.set(false);
        setTimeout(() => {
          this.dsVersements.paginator = this.paginatorV;
          this.dsOps.paginator        = this.paginatorOps;
          if (this.activeTab === 0) {
            this.dsVersements.paginator = this.paginatorV;
          } else {
            this.dsOps.paginator = this.paginatorOps;
          }
        });
      },
      error: () => this.loading.set(false),
    });
  }

  activeTab = 0;

  onTabChange(index: number): void {
    this.activeTab = index;
    this.load();
  }

  fmt(n: number): string { return Math.round(n).toLocaleString('fr-GN'); }

  typeLbl(t: string): string {
    return { direct: 'Direct', indirect: 'Indirect' }[t] ?? t;
  }

  statusLbl(s: string): string {
    const m: Record<string, string> = {
      en_cours:  'En cours',
      confirmer: 'Confirmé',
      rejeter:   'Rejeté',
      annuler:   'Annulé',
      recu:      'Reçu',
    };
    return m[s] ?? s;
  }

  openVersement(): void {
    this.dialog.open(VersementFormDialogComponent, {
      width: '580px', maxWidth: '95vw',
      data: { caisses: this.caisses(), comptes: this.comptes() } as VersementDialogData,
    }).afterClosed().subscribe(r => { if (r) this.load(); });
  }

  openTransfert(): void {
    const types    = this.typeOps();
    const sortie   = types.filter(t => !t.nature);
    const entree   = types.filter(t => t.nature);
    this.dialog.open(TransfertInterStationDialogComponent, {
      width: '620px', maxWidth: '95vw',
      data: { caisses: this.caisses(), typesSortie: sortie, typesEntree: entree } as TransfertDialogData,
    }).afterClosed().subscribe(r => { if (r) this.load(); });
  }

  switchStatus(v: Versement, status: string): void {
    this.versementSvc.switchStatus(v.id, status).subscribe({
      next: () => { this.toast.success(status === 'confirmer' ? 'Versement confirmé' : 'Remis en attente'); this.load(); },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }

  deleteVersement(v: Versement): void {
    if (!confirm(`Supprimer ce versement de ${this.fmt(v.montant)} GNF ?`)) return;
    this.versementSvc.delete(v.id).subscribe({
      next: () => { this.toast.success('Versement supprimé'); this.load(); },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }

  deleteOp(o: any): void {
    if (!confirm('Supprimer cette opération ?')) return;
    this.opSvc.delete(o.id).subscribe({
      next: () => { this.toast.success('Opération supprimée'); this.load(); },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }
}
