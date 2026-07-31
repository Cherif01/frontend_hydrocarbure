import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogModule, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { forkJoin, switchMap } from 'rxjs';
import { ToastrService } from 'ngx-toastr';

import { GnfPipe } from '../../../../../_shared/pipes/gnf.pipe';
import { AffectationStationService } from '../../../../../_shared/services/affectation-station.service';
import { PompeService }              from '../../../../../_shared/services/pompe.service';
import { PistoletService }           from '../../../../../_shared/services/pistolet.service';
import { CuveService }               from '../../../../../_shared/services/cuve.service';
import { HydrocarbureService }       from '../../../../../_shared/services/hydrocarbure.service';
import { UserService }               from '../../../../../_shared/services/user.service';
import {
  Station, AffectationStation, Pompe, Pistolet, Cuve, Hydrocarbure, User,
} from '../../../../../_shared/api/models';

@Component({
  selector: 'app-station-config-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, GnfPipe,
    MatTabsModule, MatTableModule,
    MatButtonModule, MatIconModule, MatDialogModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatTooltipModule, MatDividerModule, MatProgressBarModule,
  ],
  template: `
<!-- ── En-tête ──────────────────────────────────────────────────── -->
<div class="cfg-header">
  <div class="cfg-icon"><mat-icon>settings</mat-icon></div>
  <div class="cfg-title-block">
    <h2 mat-dialog-title>Configuration — {{ station.libelle }}</h2>
    <span class="cfg-sub">{{ station.reference }} · {{ station.ville || 'Guinée' }}</span>
  </div>
  <button mat-icon-button mat-dialog-close class="close-btn"><mat-icon>close</mat-icon></button>
</div>

@if (loading()) { <mat-progress-bar mode="indeterminate" color="primary"></mat-progress-bar> }

<!-- ── Onglets ───────────────────────────────────────────────────── -->
<mat-dialog-content class="cfg-content">
  <mat-tab-group animationDuration="200ms" class="cfg-tabs">

    <!-- ══ Gérants ══════════════════════════════════════════════ -->
    <mat-tab>
      <ng-template mat-tab-label>
        <mat-icon class="tab-icon">manage_accounts</mat-icon>
        Gérants <span class="tab-badge">{{ gerants().length }}</span>
      </ng-template>

      <div class="tab-body">
        <div class="tab-toolbar">
          <span class="tab-desc">Utilisateurs affectés à cette station</span>
          <button mat-raised-button color="primary" (click)="toggleForm('gerant')">
            <mat-icon>{{ showGerantForm() ? 'close' : 'person_add' }}</mat-icon>
            {{ showGerantForm() ? 'Annuler' : 'Ajouter un gérant' }}
          </button>
        </div>

        @if (showGerantForm()) {
          <form [formGroup]="gerantForm" class="inline-form" (ngSubmit)="saveGerant()">
            <mat-form-field appearance="outline" class="ff-grow">
              <mat-label>Utilisateur</mat-label>
              <mat-icon matPrefix>person</mat-icon>
              <mat-select formControlName="user_id">
                @for (u of availableUsers(); track u.id) {
                  <mat-option [value]="u.id">{{ u.name }} — {{ u.telephone }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
            <button mat-raised-button color="accent" type="submit" [disabled]="gerantForm.invalid || savingG()">
              @if (savingG()) { <mat-icon class="spin">sync</mat-icon> } @else { <mat-icon>save</mat-icon> }
              Affecter
            </button>
          </form>
        }

        <table mat-table [dataSource]="gerants()" class="cfg-table">
          <ng-container matColumnDef="user">
            <th mat-header-cell *matHeaderCellDef>Gérant</th>
            <td mat-cell *matCellDef="let a">
              <div class="cell-main">{{ a.user?.name ?? '—' }}</div>
              <div class="cell-sub">{{ a.user?.telephone }}</div>
            </td>
          </ng-container>
          <ng-container matColumnDef="statut">
            <th mat-header-cell *matHeaderCellDef>Statut</th>
            <td mat-cell *matCellDef="let a">
              <span [class]="a.is_active ? 'chip chip-ok' : 'chip chip-off'">
                {{ a.is_active ? 'Actif' : 'Inactif' }}
              </span>
            </td>
          </ng-container>
          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let a" class="act-cell">
              <button mat-icon-button [matTooltip]="a.is_active ? 'Désactiver' : 'Activer'"
                      (click)="toggleGerant(a)">
                <mat-icon [style.color]="a.is_active ? '#ef4444' : '#10b981'">
                  {{ a.is_active ? 'person_off' : 'how_to_reg' }}
                </mat-icon>
              </button>
              <button mat-icon-button matTooltip="Supprimer" (click)="removeGerant(a)">
                <mat-icon style="color:#ef4444">delete</mat-icon>
              </button>
            </td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="gerantCols"></tr>
          <tr mat-row *matRowDef="let r; columns: gerantCols;"></tr>
          <tr *matNoDataRow class="no-data-row">
            <td [colSpan]="gerantCols.length"><mat-icon>manage_accounts</mat-icon><p>Aucun gérant affecté</p></td>
          </tr>
        </table>
      </div>
    </mat-tab>

    <!-- ══ Pompes ════════════════════════════════════════════════ -->
    <mat-tab>
      <ng-template mat-tab-label>
        <mat-icon class="tab-icon">local_gas_station</mat-icon>
        Pompes <span class="tab-badge">{{ pompes().length }}</span>
      </ng-template>

      <div class="tab-body">
        <div class="tab-toolbar">
          <span class="tab-desc">Pompes installées sur la station</span>
          <button mat-raised-button color="primary" (click)="startAddPompe()">
            <mat-icon>{{ showPompeForm() && !editingPompe() ? 'close' : 'add' }}</mat-icon>
            {{ showPompeForm() && !editingPompe() ? 'Annuler' : 'Nouvelle pompe' }}
          </button>
        </div>

        @if (showPompeForm()) {
          <form [formGroup]="pompeForm" class="inline-form" (ngSubmit)="savePompe()">
            <mat-form-field appearance="outline">
              <mat-label>Libellé *</mat-label>
              <input matInput formControlName="libelle" placeholder="Ex: Pompe 1" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Référence</mat-label>
              <input matInput formControlName="reference" placeholder="Auto si vide" />
            </mat-form-field>
            <mat-form-field appearance="outline" class="ff-grow">
              <mat-label>Description</mat-label>
              <input matInput formControlName="description" />
            </mat-form-field>
            <button mat-raised-button color="accent" type="submit" [disabled]="pompeForm.invalid || savingP()">
              @if (savingP()) { <mat-icon class="spin">sync</mat-icon> } @else { <mat-icon>save</mat-icon> }
              {{ editingPompe() ? 'Modifier' : 'Créer' }}
            </button>
            @if (editingPompe()) {
              <button mat-button type="button" (click)="cancelPompe()">Annuler</button>
            }
          </form>
        }

        <table mat-table [dataSource]="pompes()" class="cfg-table">
          <ng-container matColumnDef="reference">
            <th mat-header-cell *matHeaderCellDef>Réf.</th>
            <td mat-cell *matCellDef="let p"><code class="ref">{{ p.reference }}</code></td>
          </ng-container>
          <ng-container matColumnDef="libelle">
            <th mat-header-cell *matHeaderCellDef>Libellé</th>
            <td mat-cell *matCellDef="let p">
              <div class="cell-main">{{ p.libelle }}</div>
              @if (p.description) { <div class="cell-sub">{{ p.description }}</div> }
            </td>
          </ng-container>
          <ng-container matColumnDef="pistolets">
            <th mat-header-cell *matHeaderCellDef>Pistolets</th>
            <td mat-cell *matCellDef="let p">
              <span class="count-badge">{{ pistoletsByPompe(p.id).length }}</span>
            </td>
          </ng-container>
          <ng-container matColumnDef="statut">
            <th mat-header-cell *matHeaderCellDef>Statut</th>
            <td mat-cell *matCellDef="let p">
              <span [class]="p.is_active ? 'chip chip-ok' : 'chip chip-off'">
                {{ p.is_active ? 'Active' : 'Inactive' }}
              </span>
            </td>
          </ng-container>
          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let p" class="act-cell">
              <button mat-icon-button matTooltip="Modifier" (click)="startEditPompe(p)">
                <mat-icon style="color:#1976d2">edit</mat-icon>
              </button>
            </td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="pompeCols"></tr>
          <tr mat-row *matRowDef="let r; columns: pompeCols;"></tr>
          <tr *matNoDataRow class="no-data-row">
            <td [colSpan]="pompeCols.length"><mat-icon>local_gas_station</mat-icon><p>Aucune pompe configurée</p></td>
          </tr>
        </table>
      </div>
    </mat-tab>

    <!-- ══ Pistolets ════════════════════════════════════════════ -->
    <mat-tab>
      <ng-template mat-tab-label>
        <mat-icon class="tab-icon">speed</mat-icon>
        Pistolets <span class="tab-badge">{{ pistolets().length }}</span>
      </ng-template>

      <div class="tab-body">
        <div class="tab-toolbar">
          <span class="tab-desc">Pistolets rattachés aux pompes</span>
          <button mat-raised-button color="primary" (click)="startAddPistolet()"
                  [disabled]="pompes().length === 0">
            <mat-icon>{{ showPistoletForm() && !editingPistolet() ? 'close' : 'add' }}</mat-icon>
            {{ showPistoletForm() && !editingPistolet() ? 'Annuler' : 'Nouveau pistolet' }}
          </button>
        </div>

        @if (pompes().length === 0) {
          <div class="warn-banner">
            <mat-icon>warning</mat-icon> Ajoutez d'abord une pompe avant de créer des pistolets.
          </div>
        }

        @if (showPistoletForm()) {
          <form [formGroup]="pistoletForm" class="inline-form" (ngSubmit)="savePistolet()">
            <mat-form-field appearance="outline">
              <mat-label>Pompe *</mat-label>
              <mat-select formControlName="pompe_id">
                @for (p of pompes(); track p.id) {
                  <mat-option [value]="p.id">{{ p.libelle }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Hydrocarbure *</mat-label>
              <mat-select formControlName="hydrocarbure_id">
                @for (h of hydros(); track h.id) {
                  <mat-option [value]="h.id">{{ h.libelle }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline" class="ff-grow">
              <mat-label>Libellé *</mat-label>
              <input matInput formControlName="libelle" placeholder="Ex: Pistolet GO 1" />
            </mat-form-field>
            <button mat-raised-button color="accent" type="submit" [disabled]="pistoletForm.invalid || savingPi()">
              @if (savingPi()) { <mat-icon class="spin">sync</mat-icon> } @else { <mat-icon>save</mat-icon> }
              {{ editingPistolet() ? 'Modifier' : 'Créer' }}
            </button>
            @if (editingPistolet()) {
              <button mat-button type="button" (click)="cancelPistolet()">Annuler</button>
            }
          </form>
        }

        <table mat-table [dataSource]="pistolets()" class="cfg-table">
          <ng-container matColumnDef="libelle">
            <th mat-header-cell *matHeaderCellDef>Libellé</th>
            <td mat-cell *matCellDef="let p"><div class="cell-main">{{ p.libelle }}</div></td>
          </ng-container>
          <ng-container matColumnDef="pompe">
            <th mat-header-cell *matHeaderCellDef>Pompe</th>
            <td mat-cell *matCellDef="let p" class="cell-sub">{{ pompeLabel(p.pompe_id) }}</td>
          </ng-container>
          <ng-container matColumnDef="hydro">
            <th mat-header-cell *matHeaderCellDef>Hydrocarbure</th>
            <td mat-cell *matCellDef="let p">
              <span class="hydro-chip">{{ p.hydrocarbure?.libelle ?? '—' }}</span>
            </td>
          </ng-container>
          <ng-container matColumnDef="statut">
            <th mat-header-cell *matHeaderCellDef>Statut</th>
            <td mat-cell *matCellDef="let p">
              <span [class]="p.is_active ? 'chip chip-ok' : 'chip chip-off'">
                {{ p.is_active ? 'Actif' : 'Inactif' }}
              </span>
            </td>
          </ng-container>
          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let p" class="act-cell">
              <button mat-icon-button matTooltip="Modifier" (click)="startEditPistolet(p)">
                <mat-icon style="color:#1976d2">edit</mat-icon>
              </button>
            </td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="pistoletCols"></tr>
          <tr mat-row *matRowDef="let r; columns: pistoletCols;"></tr>
          <tr *matNoDataRow class="no-data-row">
            <td [colSpan]="pistoletCols.length"><mat-icon>speed</mat-icon><p>Aucun pistolet configuré</p></td>
          </tr>
        </table>
      </div>
    </mat-tab>

    <!-- ══ Cuves ═════════════════════════════════════════════════ -->
    <mat-tab>
      <ng-template mat-tab-label>
        <mat-icon class="tab-icon">propane_tank</mat-icon>
        Cuves <span class="tab-badge">{{ cuves().length }}</span>
      </ng-template>

      <div class="tab-body">
        <div class="tab-toolbar">
          <span class="tab-desc">Cuves de stockage de la station</span>
          <button mat-raised-button color="primary" (click)="startAddCuve()">
            <mat-icon>{{ showCuveForm() && !editingCuve() ? 'close' : 'add' }}</mat-icon>
            {{ showCuveForm() && !editingCuve() ? 'Annuler' : 'Nouvelle cuve' }}
          </button>
        </div>

        @if (showCuveForm()) {
          <form [formGroup]="cuveForm" class="inline-form" (ngSubmit)="saveCuve()">
            <mat-form-field appearance="outline">
              <mat-label>Référence *</mat-label>
              <input matInput formControlName="reference" placeholder="Ex: C-001" />
            </mat-form-field>
            <mat-form-field appearance="outline" class="ff-grow">
              <mat-label>Libellé *</mat-label>
              <input matInput formControlName="libelle" placeholder="Ex: Cuve GO 1" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Hydrocarbure *</mat-label>
              <mat-select formControlName="hydrocarbure_id">
                @for (h of hydros(); track h.id) {
                  <mat-option [value]="h.id">{{ h.libelle }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline" style="width:140px">
              <mat-label>Capacité (L) *</mat-label>
              <input matInput formControlName="capacite" type="number" min="1" />
            </mat-form-field>
            <button mat-raised-button color="accent" type="submit" [disabled]="cuveForm.invalid || savingC()">
              @if (savingC()) { <mat-icon class="spin">sync</mat-icon> } @else { <mat-icon>save</mat-icon> }
              {{ editingCuve() ? 'Modifier' : 'Créer' }}
            </button>
            @if (editingCuve()) {
              <button mat-button type="button" (click)="cancelCuve()">Annuler</button>
            }
          </form>
        }

        <table mat-table [dataSource]="cuves()" class="cfg-table">
          <ng-container matColumnDef="reference">
            <th mat-header-cell *matHeaderCellDef>Réf.</th>
            <td mat-cell *matCellDef="let c"><code class="ref">{{ c.reference }}</code></td>
          </ng-container>
          <ng-container matColumnDef="libelle">
            <th mat-header-cell *matHeaderCellDef>Libellé</th>
            <td mat-cell *matCellDef="let c"><div class="cell-main">{{ c.libelle }}</div></td>
          </ng-container>
          <ng-container matColumnDef="hydro">
            <th mat-header-cell *matHeaderCellDef>Produit</th>
            <td mat-cell *matCellDef="let c">
              <span class="hydro-chip">{{ c.hydrocarbure?.libelle ?? '—' }}</span>
            </td>
          </ng-container>
          <ng-container matColumnDef="capacite">
            <th mat-header-cell *matHeaderCellDef>Capacité</th>
            <td mat-cell *matCellDef="let c" class="cell-num">{{ c.capacite | gnf:'L' }}</td>
          </ng-container>
          <ng-container matColumnDef="statut">
            <th mat-header-cell *matHeaderCellDef>Statut</th>
            <td mat-cell *matCellDef="let c">
              <span [class]="c.is_active ? 'chip chip-ok' : 'chip chip-off'">
                {{ c.is_active ? 'Active' : 'Inactive' }}
              </span>
            </td>
          </ng-container>
          <ng-container matColumnDef="created_by">
            <th mat-header-cell *matHeaderCellDef>Créé par</th>
            <td mat-cell *matCellDef="let c" class="cell-sub">{{ c.created_by?.name ?? '—' }}</td>
          </ng-container>
          <ng-container matColumnDef="created_at">
            <th mat-header-cell *matHeaderCellDef>Date création</th>
            <td mat-cell *matCellDef="let c" class="cell-sub">{{ c.created_at }}</td>
          </ng-container>
          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let c" class="act-cell">
              <button mat-icon-button matTooltip="Modifier" (click)="startEditCuve(c)">
                <mat-icon style="color:#1976d2">edit</mat-icon>
              </button>
              <button mat-icon-button matTooltip="Supprimer" (click)="removeCuve(c)">
                <mat-icon style="color:#ef4444">delete</mat-icon>
              </button>
            </td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="cuveCols"></tr>
          <tr mat-row *matRowDef="let r; columns: cuveCols;"></tr>
          <tr *matNoDataRow class="no-data-row">
            <td [colSpan]="cuveCols.length"><mat-icon>propane_tank</mat-icon><p>Aucune cuve configurée</p></td>
          </tr>
        </table>
      </div>
    </mat-tab>

  </mat-tab-group>
</mat-dialog-content>
  `,
  styles: [`
    /* Header */
    .cfg-header {
      display:flex; align-items:center; gap:12px;
      padding:16px 20px; border-bottom:1px solid #e2e8f0;
      background:linear-gradient(135deg,#1565c0,#1976d2);
    }
    .cfg-icon {
      width:42px;height:42px;border-radius:12px;
      background:rgba(255,255,255,.18);
      display:flex;align-items:center;justify-content:center;flex-shrink:0;
    }
    .cfg-icon mat-icon { color:#fff;font-size:22px;width:22px;height:22px; }
    .cfg-title-block { flex:1; }
    h2[mat-dialog-title] { margin:0;color:#fff;font-size:1.1rem;font-weight:700; }
    .cfg-sub { font-size:0.75rem;color:rgba(255,255,255,.75); }
    .close-btn { color:#fff !important; }

    /* Content */
    .cfg-content { padding:0 !important; max-height:75vh; overflow:hidden; }
    ::ng-deep .cfg-tabs .mat-mdc-tab-header { background:#f8fafc;border-bottom:1px solid #e2e8f0; }
    ::ng-deep .cfg-tabs .mat-mdc-tab-body-wrapper { overflow-y:auto;max-height:calc(75vh - 56px); }

    /* Tab label */
    .tab-icon { font-size:18px;width:18px;height:18px;margin-right:6px;vertical-align:middle; }
    .tab-badge {
      display:inline-flex;align-items:center;justify-content:center;
      min-width:18px;height:18px;padding:0 5px;border-radius:9px;
      background:#1976d2;color:#fff;font-size:0.65rem;font-weight:700;margin-left:6px;
    }

    /* Tab body */
    .tab-body { padding:16px; }
    .tab-toolbar {
      display:flex;align-items:center;justify-content:space-between;
      flex-wrap:wrap;gap:8px;margin-bottom:12px;
    }
    .tab-desc { font-size:0.82rem;color:#64748b; }

    /* Inline form */
    .inline-form {
      display:flex;align-items:flex-start;flex-wrap:wrap;gap:8px;
      background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px;
      padding:12px;margin-bottom:12px;
    }
    .inline-form mat-form-field { min-width:150px; }
    .ff-grow { flex:1;min-width:160px; }

    /* Table */
    .cfg-table { width:100%;border-collapse:collapse; }
    ::ng-deep .cfg-table .mat-mdc-header-row { background:#1565c0; }
    ::ng-deep .cfg-table .mat-mdc-header-cell {
      color:#fff !important;font-size:0.7rem;font-weight:700;
      text-transform:uppercase;letter-spacing:.04em;
      padding:0 10px !important;border-right:1px solid rgba(255,255,255,.15) !important;
    }
    ::ng-deep .cfg-table .mat-mdc-header-cell:last-child { border-right:none !important; }
    ::ng-deep .cfg-table .mat-mdc-row { height:50px;transition:background .1s; }
    ::ng-deep .cfg-table .mat-mdc-row:hover { background:#e0f2fe !important; }
    ::ng-deep .cfg-table .mat-mdc-row:nth-child(even) { background:#f0f9ff; }
    ::ng-deep .cfg-table .mat-mdc-cell {
      font-size:0.83rem;color:#1e293b;
      border:1px solid #e2e8f0 !important;padding:0 10px !important;
    }

    .no-data-row td {
      text-align:center;padding:2.5rem;color:#94a3b8;
    }
    .no-data-row mat-icon {
      font-size:2.5rem;width:2.5rem;height:2.5rem;
      display:block;margin:0 auto .5rem;color:#cbd5e1;
    }
    .no-data-row p { margin:0;font-size:0.85rem; }

    .cell-main { font-weight:600;font-size:0.84rem;color:#0f172a; }
    .cell-sub  { font-size:0.75rem;color:#94a3b8; }
    .cell-num  { font-variant-numeric:tabular-nums;text-align:right;font-size:0.84rem; }
    .ref { background:#e0f2fe;color:#0369a1;padding:2px 7px;border-radius:5px;font-size:0.75rem; }

    .chip { display:inline-flex;padding:2px 10px;border-radius:100px;font-size:0.7rem;font-weight:600; }
    .chip-ok  { background:#dcfce7;color:#15803d; }
    .chip-off { background:#fee2e2;color:#dc2626; }

    .hydro-chip {
      display:inline-flex;padding:2px 8px;border-radius:6px;
      background:#fef3c7;color:#92400e;font-size:0.72rem;font-weight:600;
    }
    .count-badge {
      display:inline-flex;align-items:center;justify-content:center;
      min-width:22px;height:22px;border-radius:11px;
      background:#e0f2fe;color:#0369a1;font-size:0.72rem;font-weight:700;
    }

    .act-cell { display:flex;align-items:center;gap:2px;padding:4px 8px !important; }

    .warn-banner {
      display:flex;align-items:center;gap:8px;
      background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;
      padding:10px 14px;font-size:0.82rem;color:#9a3412;margin-bottom:12px;
    }
    .warn-banner mat-icon { font-size:18px;width:18px;height:18px;color:#f97316; }

    .gnf { font-size:0.68rem;color:#94a3b8;font-weight:400; }

    .spin { animation:spin 1s linear infinite; }
    @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
  `],
})
export class StationConfigDialogComponent implements OnInit {

  station = inject(MAT_DIALOG_DATA) as Station;

  private affSvc   = inject(AffectationStationService);
  private pompeSvc = inject(PompeService);
  private pistSvc  = inject(PistoletService);
  private cuveSvc  = inject(CuveService);
  private hydroSvc = inject(HydrocarbureService);
  private userSvc  = inject(UserService);
  private toast    = inject(ToastrService);
  private fb       = inject(FormBuilder);

  // ── State ──────────────────────────────────────────────────────────
  loading = signal(true);

  gerants   = signal<AffectationStation[]>([]);
  pompes    = signal<Pompe[]>([]);
  pistolets = signal<Pistolet[]>([]);
  cuves     = signal<Cuve[]>([]);
  hydros    = signal<Hydrocarbure[]>([]);
  users     = signal<User[]>([]);

  showGerantForm   = signal(false);
  showPompeForm    = signal(false);
  showPistoletForm = signal(false);
  showCuveForm     = signal(false);

  editingPompe    = signal<Pompe | null>(null);
  editingPistolet = signal<Pistolet | null>(null);
  editingCuve     = signal<Cuve | null>(null);

  savingG  = signal(false);
  savingP  = signal(false);
  savingPi = signal(false);
  savingC  = signal(false);

  // ── Colonnes ───────────────────────────────────────────────────────
  gerantCols   = ['user', 'statut', 'actions'];
  pompeCols    = ['reference', 'libelle', 'pistolets', 'statut', 'actions'];
  pistoletCols = ['libelle', 'pompe', 'hydro', 'statut', 'actions'];
  // Note: pas de DELETE sur pompes/pistolets (non documenté dans l'API)
  cuveCols     = ['reference', 'libelle', 'hydro', 'capacite', 'statut', 'created_by', 'created_at', 'actions'];

  // ── Computed ───────────────────────────────────────────────────────
  availableUsers = computed(() => {
    const affIds = new Set(this.gerants().map(a => a.user_id));
    return this.users().filter(u => !affIds.has(u.id));
  });

  // ── Forms ──────────────────────────────────────────────────────────
  gerantForm = this.fb.group({ user_id: [null as number | null, Validators.required] });

  pompeForm = this.fb.group({
    libelle:     ['', Validators.required],
    reference:   [''],
    description: [''],
  });

  pistoletForm = this.fb.group({
    pompe_id:        [null as number | null, Validators.required],
    hydrocarbure_id: [null as number | null, Validators.required],
    libelle:         ['', Validators.required],
  });

  cuveForm = this.fb.group({
    reference:       ['', Validators.required],
    libelle:         ['', Validators.required],
    hydrocarbure_id: [null as number | null, Validators.required],
    capacite:        [null as number | null, [Validators.required, Validators.min(1)]],
  });

  // ── Init ───────────────────────────────────────────────────────────
  ngOnInit(): void { this.loadAll(); }

  private loadAll(): void {
    this.loading.set(true);
    forkJoin({
      affectations: this.affSvc.list(),
      pompes:       this.pompeSvc.list(),
      pistolets:    this.pistSvc.list(),
      cuves:        this.cuveSvc.list(),
      hydros:       this.hydroSvc.list(),
      users:        this.userSvc.list(),
    }).subscribe({
      next: ({ affectations, pompes, pistolets, cuves, hydros, users }) => {
        const sid = this.station.id;
        const stationPompeIds = pompes.filter(p => p.station_id === sid).map(p => p.id);

        this.gerants.set(affectations.filter(a => a.station_id === sid));
        this.pompes.set(pompes.filter(p => p.station_id === sid));
        this.pistolets.set(pistolets.filter(p => stationPompeIds.includes(p.pompe_id)));
        this.cuves.set(cuves.filter(c => c.station_id === sid));
        this.hydros.set(hydros);
        this.users.set(users);
        this.loading.set(false);
      },
      error: (e) => { this.toast.error(e.message || 'Erreur de chargement'); this.loading.set(false); },
    });
  }

  // ── Helpers ────────────────────────────────────────────────────────
  pistoletsByPompe(pompeId: number): Pistolet[] {
    return this.pistolets().filter(p => p.pompe_id === pompeId);
  }

  pompeLabel(pompeId: number): string {
    return this.pompes().find(p => p.id === pompeId)?.libelle ?? `Pompe #${pompeId}`;
  }

  toggleForm(tab: 'gerant'): void {
    this.showGerantForm.update(v => !v);
    this.gerantForm.reset();
  }

  // ── Gérants ────────────────────────────────────────────────────────
  saveGerant(): void {
    if (this.gerantForm.invalid) return;
    this.savingG.set(true);
    this.affSvc.create({ station_id: this.station.id, user_id: this.gerantForm.value.user_id! }).subscribe({
      next: (a) => {
        this.gerants.update(l => [...l, a]);
        this.gerantForm.reset();
        this.showGerantForm.set(false);
        this.savingG.set(false);
        this.toast.success('Gérant affecté');
      },
      error: (e) => { this.toast.error(e.message || 'Erreur'); this.savingG.set(false); },
    });
  }

  toggleGerant(a: AffectationStation): void {
    this.affSvc.switchStatus(a.id).subscribe({
      next: (u) => {
        this.gerants.update(l => l.map(g => g.id === u.id ? u : g));
        this.toast.success('Statut mis à jour');
      },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }

  removeGerant(a: AffectationStation): void {
    if (!confirm(`Retirer ${a.user?.name} de cette station ?`)) return;
    this.affSvc.delete(a.id).subscribe({
      next: () => {
        this.gerants.update(l => l.filter(g => g.id !== a.id));
        this.toast.success('Affectation supprimée');
      },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }

  // ── Pompes ─────────────────────────────────────────────────────────
  startAddPompe(): void {
    if (this.showPompeForm() && !this.editingPompe()) {
      this.showPompeForm.set(false); return;
    }
    this.editingPompe.set(null);
    this.pompeForm.reset();
    this.showPompeForm.set(true);
  }

  startEditPompe(p: Pompe): void {
    this.editingPompe.set(p);
    this.pompeForm.patchValue({ libelle: p.libelle, reference: p.reference, description: p.description ?? '' });
    this.showPompeForm.set(true);
  }

  cancelPompe(): void { this.editingPompe.set(null); this.showPompeForm.set(false); this.pompeForm.reset(); }

  savePompe(): void {
    if (this.pompeForm.invalid) return;
    this.savingP.set(true);
    const v = this.pompeForm.value;
    const payload = {
      station_id:  this.station.id,
      libelle:     v.libelle!,
      reference:   v.reference  || undefined,
      description: v.description || undefined,
    };
    const editing = this.editingPompe();
    const req = editing ? this.pompeSvc.update(editing.id, payload) : this.pompeSvc.create(payload);
    req.subscribe({
      next: (p) => {
        if (editing) {
          this.pompes.update(l => l.map(x => x.id === p.id ? p : x));
          this.toast.success('Pompe modifiée');
        } else {
          this.pompes.update(l => [...l, p]);
          this.toast.success('Pompe créée');
        }
        this.cancelPompe();
        this.savingP.set(false);
      },
      error: (e) => { this.toast.error(e.message || 'Erreur'); this.savingP.set(false); },
    });
  }


  // ── Pistolets ──────────────────────────────────────────────────────
  startAddPistolet(): void {
    if (this.showPistoletForm() && !this.editingPistolet()) {
      this.showPistoletForm.set(false); return;
    }
    this.editingPistolet.set(null);
    this.pistoletForm.reset();
    this.showPistoletForm.set(true);
  }

  startEditPistolet(p: Pistolet): void {
    this.editingPistolet.set(p);
    this.pistoletForm.patchValue({ pompe_id: p.pompe_id, hydrocarbure_id: p.hydrocarbure_id, libelle: p.libelle });
    this.showPistoletForm.set(true);
  }

  cancelPistolet(): void { this.editingPistolet.set(null); this.showPistoletForm.set(false); this.pistoletForm.reset(); }

  savePistolet(): void {
    if (this.pistoletForm.invalid) return;
    this.savingPi.set(true);
    const v = this.pistoletForm.value;
    const payload = {
      pompe_id:        v.pompe_id!,
      hydrocarbure_id: v.hydrocarbure_id!,
      libelle:         v.libelle!,
    };
    const editing = this.editingPistolet();
    const req = editing ? this.pistSvc.update(editing.id, payload) : this.pistSvc.create(payload);
    req.subscribe({
      next: (p) => {
        if (editing) {
          this.pistolets.update(l => l.map(x => x.id === p.id ? p : x));
          this.toast.success('Pistolet modifié');
        } else {
          this.pistolets.update(l => [...l, p]);
          this.toast.success('Pistolet créé');
        }
        this.cancelPistolet();
        this.savingPi.set(false);
      },
      error: (e) => { this.toast.error(e.message || 'Erreur'); this.savingPi.set(false); },
    });
  }


  // ── Cuves ──────────────────────────────────────────────────────────
  startAddCuve(): void {
    if (this.showCuveForm() && !this.editingCuve()) {
      this.showCuveForm.set(false); return;
    }
    this.editingCuve.set(null);
    this.cuveForm.reset();
    this.showCuveForm.set(true);
  }

  startEditCuve(c: Cuve): void {
    this.editingCuve.set(c);
    this.cuveForm.patchValue({ reference: c.reference, libelle: c.libelle, hydrocarbure_id: c.hydrocarbure_id, capacite: c.capacite });
    this.showCuveForm.set(true);
  }

  cancelCuve(): void { this.editingCuve.set(null); this.showCuveForm.set(false); this.cuveForm.reset(); }

  saveCuve(): void {
    if (this.cuveForm.invalid) return;
    this.savingC.set(true);
    const v = this.cuveForm.value;
    const editing = this.editingCuve();

    if (editing) {
      // PATCH ne renvoie qu'un objet partiel → on re-fetch le complet après
      const updatePayload = {
        reference:       v.reference!,
        libelle:         v.libelle!,
        hydrocarbure_id: v.hydrocarbure_id!,
        capacite:        Number(v.capacite!),
      };
      this.cuveSvc.update(editing.id, updatePayload).pipe(
        switchMap(() => this.cuveSvc.getOne(editing.id))
      ).subscribe({
        next: (c) => {
          this.cuves.update(l => l.map(x => x.id === c.id ? c : x));
          this.toast.success('Cuve modifiée');
          this.cancelCuve();
          this.savingC.set(false);
        },
        error: (e) => { this.toast.error(e.message || 'Erreur lors de la modification'); this.savingC.set(false); },
      });
    } else {
      const createPayload = {
        station_id:      this.station.id,
        reference:       v.reference!,
        libelle:         v.libelle!,
        hydrocarbure_id: v.hydrocarbure_id!,
        capacite:        Number(v.capacite!),
      };
      this.cuveSvc.create(createPayload).subscribe({
        next: (c) => {
          this.cuves.update(l => [...l, c]);
          this.toast.success('Cuve créée');
          this.cancelCuve();
          this.savingC.set(false);
        },
        error: (e) => { this.toast.error(e.message || 'Erreur lors de la création'); this.savingC.set(false); },
      });
    }
  }

  removeCuve(c: Cuve): void {
    if (!confirm(`Supprimer la cuve « ${c.libelle} » ?`)) return;
    this.cuveSvc.delete(c.id).subscribe({
      next: () => {
        this.cuves.update(l => l.filter(x => x.id !== c.id));
        this.toast.success('Cuve supprimée');
      },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }
}
