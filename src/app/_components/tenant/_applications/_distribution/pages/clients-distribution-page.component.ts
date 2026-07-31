import { Component, inject, signal, computed, OnInit, ViewChild } from '@angular/core';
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
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { ToastrService } from 'ngx-toastr';
import { GnfPipe } from '../../../../../_shared/pipes/gnf.pipe';
import { ClientService } from '../../../../../_shared/services/client.service';
import { ClientHydrocarbureService, CreateClientHydrocarburePayload } from '../../../../../_shared/services/client-hydrocarbure.service';
import { HydrocarbureService } from '../../../../../_shared/services/hydrocarbure.service';
import { CreanceService } from '../../../../../_shared/services/creance.service';
import { PaiementCreanceService } from '../../../../../_shared/services/paiement-creance.service';
import { Client, ClientHydrocarbureItem, Hydrocarbure, Creance, PaiementCreance, CreateClientPayload } from '../../../../../_shared/api/models';

const C = '#f57c00';

interface ClientEnriched {
  client: Client;
  hydros: ClientHydrocarbureItem[];
  totalCreances: number;
  totalPaye: number;
  restantDu: number;
  nbCreances: number;
}

// ─── Client Form Dialog ──────────────────────────────────────────────────────
@Component({
  selector: 'app-client-form-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatDialogModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatSlideToggleModule, MatButtonModule, MatIconModule,
  ],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>domain</mat-icon></div>
      <div>
        <h2 mat-dialog-title>{{ data.client ? 'Modifier le client' : 'Nouveau client' }}</h2>
        <p class="dlg-sub">{{ data.client ? 'Modifiez les informations du client' : 'Enregistrez un nouveau client pro' }}</p>
      </div>
    </div>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Nom / Raison sociale *</mat-label>
          <mat-icon matPrefix>business</mat-icon>
          <input matInput formControlName="name" placeholder="Ex: Guinée Alumina Corp" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Téléphone *</mat-label>
          <mat-icon matPrefix>phone</mat-icon>
          <input matInput formControlName="telephone" placeholder="Ex: 620000000" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Email</mat-label>
          <mat-icon matPrefix>email</mat-icon>
          <input matInput formControlName="email" placeholder="contact@entreprise.com" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Adresse</mat-label>
          <mat-icon matPrefix>location_on</mat-icon>
          <input matInput formControlName="adresse" placeholder="Ex: Quartier Madina, Conakry" />
        </mat-form-field>
        <div class="toggle-row span2">
          <mat-slide-toggle formControlName="is_active" color="primary">Client actif</mat-slide-toggle>
        </div>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button mat-raised-button class="btn-submit" (click)="submit()" [disabled]="form.invalid || saving()">
        @if (saving()) { <mat-icon class="spin">sync</mat-icon> } @else { <mat-icon>save</mat-icon> }
        {{ data.client ? 'Enregistrer' : 'Créer le client' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dlg-header { display:flex;align-items:center;gap:12px;padding:20px 24px 0; }
    .dlg-icon { width:44px;height:44px;border-radius:12px;background:#fff3e0;display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .dlg-icon mat-icon { color:${C}; }
    h2[mat-dialog-title] { margin:0;font-size:1.1rem;font-weight:700;color:#0f172a; }
    .dlg-sub { margin:2px 0 0;font-size:0.78rem;color:#64748b; }
    .form-grid { display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;min-width:480px;padding-top:12px; }
    .span2 { grid-column:span 2; }
    mat-form-field { width:100%; }
    .toggle-row { padding:8px 0; }
    .btn-submit { background:${C} !important;color:#fff !important;border-radius:8px !important; }
    .spin { animation:spin 1s linear infinite; }
    @keyframes spin { from{transform:rotate(0deg)}to{transform:rotate(360deg)} }
  `],
})
export class ClientFormDialogComponent {
  private fb        = inject(FormBuilder);
  private clientSvc = inject(ClientService);
  private dialogRef = inject(MatDialogRef<ClientFormDialogComponent>);
  private toast     = inject(ToastrService);
  data              = inject(MAT_DIALOG_DATA) as { client: Client | null };

  saving = signal(false);
  c = this.data.client;

  form = this.fb.group({
    name:      [this.c?.name ?? '',      Validators.required],
    telephone: [this.c?.telephone ?? '', Validators.required],
    email:     [this.c?.email ?? ''],
    adresse:   [this.c?.adresse ?? ''],
    is_active: [this.c?.is_active ?? true],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;
    const payload: CreateClientPayload = {
      name:      v.name!,
      telephone: v.telephone!,
      email:     v.email || undefined,
      adresse:   v.adresse || undefined,
      is_active: v.is_active as boolean,
    };
    const req$ = this.c
      ? this.clientSvc.update(this.c.id, payload)
      : this.clientSvc.create(payload);

    req$.subscribe({
      next: (client) => { this.dialogRef.close(client); },
      error: (err) => { this.toast.error(err.message || 'Erreur'); this.saving.set(false); },
    });
  }
}

// ─── Hydrocarbure Assign Dialog ──────────────────────────────────────────────
@Component({
  selector: 'app-hydro-assign-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, FormsModule,
    MatDialogModule, MatFormFieldModule, MatInputModule,
    MatSlideToggleModule, MatButtonModule, MatIconModule, MatDividerModule,
    GnfPipe,
  ],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>local_gas_station</mat-icon></div>
      <div>
        <h2 mat-dialog-title>Gérer les hydrocarbures</h2>
        <p class="dlg-sub">{{ data.client.name }}</p>
      </div>
    </div>
    <mat-dialog-content class="hydro-content">
      @for (h of data.hydrocarbures; track h.id) {
        @let existing = getExisting(h.id);
        <div class="hydro-row" [class.hydro-assigned]="!!existing">
          <div class="hydro-info">
            <mat-icon class="hydro-ico">local_gas_station</mat-icon>
            <span class="hydro-name">{{ h.libelle }}</span>
            <span class="hydro-prix-ref">{{ h.prix_vente | gnf }}</span>
          </div>

          @if (existing) {
            <div class="hydro-fields">
              <mat-form-field appearance="outline" class="field-sm">
                <mat-label>Prix (GNF/L)</mat-label>
                <input matInput type="number" [ngModel]="existing.prix" (ngModelChange)="setPrix(existing, $event)" />
              </mat-form-field>
              <mat-form-field appearance="outline" class="field-sm">
                <mat-label>Max litres</mat-label>
                <input matInput type="number" [ngModel]="existing.max_litre" (ngModelChange)="setMaxLitre(existing, $event)" />
              </mat-form-field>
              <mat-slide-toggle [checked]="existing.is_active" (change)="toggleExisting(existing)" color="primary" class="hyd-toggle">
                {{ existing.is_active ? 'Actif' : 'Inactif' }}
              </mat-slide-toggle>
              <button mat-icon-button class="btn-del-hydro" (click)="removeHydro(existing)" matTooltip="Supprimer">
                <mat-icon>delete</mat-icon>
              </button>
            </div>
          } @else {
            <div class="hydro-add-zone">
              @if (addingId === h.id) {
                <mat-form-field appearance="outline" class="field-sm">
                  <mat-label>Prix (GNF/L)</mat-label>
                  <input matInput type="number" [(ngModel)]="addPrix" />
                </mat-form-field>
                <mat-form-field appearance="outline" class="field-sm">
                  <mat-label>Max litres</mat-label>
                  <input matInput type="number" [(ngModel)]="addMaxLitre" />
                </mat-form-field>
                <button mat-raised-button class="btn-confirm" (click)="confirmAdd(h.id)" [disabled]="saving()">
                  <mat-icon>check</mat-icon> Confirmer
                </button>
                <button mat-button (click)="cancelAdd()">Annuler</button>
              } @else {
                <button mat-stroked-button class="btn-ajouter" (click)="startAdd(h.id)">
                  <mat-icon>add</mat-icon> Ajouter
                </button>
              }
            </div>
          }
        </div>
        <mat-divider></mat-divider>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-raised-button class="btn-fermer" mat-dialog-close>Fermer</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dlg-header { display:flex;align-items:center;gap:12px;padding:20px 24px 0; }
    .dlg-icon { width:44px;height:44px;border-radius:12px;background:#fff3e0;display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .dlg-icon mat-icon { color:${C}; }
    h2[mat-dialog-title] { margin:0;font-size:1.1rem;font-weight:700;color:#0f172a; }
    .dlg-sub { margin:2px 0 0;font-size:0.78rem;color:#64748b; }
    .hydro-content { min-width:560px;max-height:480px; }
    .hydro-row { display:flex;align-items:center;flex-wrap:wrap;gap:.75rem;padding:.75rem 0;min-height:64px; }
    .hydro-assigned { background:#fff8f0;border-radius:8px;padding:.75rem; }
    .hydro-info { display:flex;align-items:center;gap:6px;min-width:180px; }
    .hydro-ico { font-size:18px;width:18px;height:18px;color:${C}; }
    .hydro-name { font-weight:600;color:#0f172a;font-size:.88rem; }
    .hydro-prix-ref { font-size:.75rem;color:#94a3b8; }
    .hydro-fields { display:flex;align-items:center;gap:.5rem;flex-wrap:wrap; }
    .hydro-add-zone { display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;margin-left:auto; }
    .field-sm { width:130px; }
    .hyd-toggle { font-size:.8rem; }
    .btn-del-hydro mat-icon { color:#dc2626; }
    .btn-ajouter { color:${C} !important;border-color:${C} !important; }
    .btn-confirm { background:${C} !important;color:#fff !important; }
    .btn-fermer { background:${C} !important;color:#fff !important; }
  `],
})
export class HydroAssignDialogComponent {
  private chSvc     = inject(ClientHydrocarbureService);
  private dialogRef = inject(MatDialogRef<HydroAssignDialogComponent>);
  private toast     = inject(ToastrService);
  data              = inject(MAT_DIALOG_DATA) as { client: Client; hydrocarbures: Hydrocarbure[]; existingHydros: ClientHydrocarbureItem[] };

  saving    = signal(false);
  localHydros = signal<ClientHydrocarbureItem[]>([...this.data.existingHydros]);
  addingId: number | null = null;
  addPrix: number | null = null;
  addMaxLitre: number | null = null;

  getExisting(hId: number): ClientHydrocarbureItem | undefined {
    return this.localHydros().find(lh => lh.hydrocarbure_id === hId);
  }

  setPrix(item: ClientHydrocarbureItem, val: number): void {
    this.chSvc.update(item.id, { prix: val }).subscribe({
      next: (updated) => {
        this.localHydros.update(l => l.map(lh => lh.id === updated.id ? updated : lh));
        this.toast.success('Prix mis à jour');
      },
      error: (err) => this.toast.error(err.message || 'Erreur'),
    });
  }

  setMaxLitre(item: ClientHydrocarbureItem, val: number): void {
    this.chSvc.update(item.id, { max_litre: val }).subscribe({
      next: (updated) => {
        this.localHydros.update(l => l.map(lh => lh.id === updated.id ? updated : lh));
        this.toast.success('Max litre mis à jour');
      },
      error: (err) => this.toast.error(err.message || 'Erreur'),
    });
  }

  toggleExisting(item: ClientHydrocarbureItem): void {
    this.chSvc.update(item.id, { is_active: !item.is_active }).subscribe({
      next: (updated) => {
        this.localHydros.update(l => l.map(lh => lh.id === updated.id ? updated : lh));
        this.toast.success(updated.is_active ? 'Activé' : 'Désactivé');
      },
      error: (err) => this.toast.error(err.message || 'Erreur'),
    });
  }

  removeHydro(item: ClientHydrocarbureItem): void {
    if (!confirm('Supprimer cet hydrocarbure du client ?')) return;
    this.chSvc.delete(item.id).subscribe({
      next: () => {
        this.localHydros.update(l => l.filter(lh => lh.id !== item.id));
        this.toast.success('Hydrocarbure retiré');
      },
      error: (err) => this.toast.error(err.message || 'Erreur'),
    });
  }

  startAdd(hId: number): void {
    this.addingId    = hId;
    this.addPrix     = null;
    this.addMaxLitre = null;
  }

  cancelAdd(): void { this.addingId = null; }

  confirmAdd(hId: number): void {
    this.saving.set(true);
    const payload: CreateClientHydrocarburePayload = {
      client_id:       this.data.client.id,
      hydrocarbure_id: hId,
      prix:            this.addPrix ?? undefined,
      max_litre:       this.addMaxLitre ?? undefined,
      is_active:       true,
    };
    this.chSvc.create(payload).subscribe({
      next: (created) => {
        this.localHydros.update(l => [...l, created]);
        this.addingId = null;
        this.saving.set(false);
        this.toast.success('Hydrocarbure assigné');
        this.dialogRef.close(true);
      },
      error: (err) => { this.toast.error(err.message || 'Erreur'); this.saving.set(false); },
    });
  }
}

// ─── Page Clients Distribution ───────────────────────────────────────────────
@Component({
  selector: 'app-clients-distribution-page',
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
          <div class="page-icon"><mat-icon>domain</mat-icon></div>
          <div class="header-text">
            <h1 class="page-title">Clients Pro — Distribution</h1>
            <span class="page-subtitle">
              @if (loading()) { Chargement... }
              @else { {{ enriched().length }} client{{ enriched().length !== 1 ? 's' : '' }} }
            </span>
          </div>
        </div>
        <button mat-raised-button class="btn-create" (click)="openCreate()">
          <mat-icon>domain_add</mat-icon><span class="btn-label">Nouveau client</span>
        </button>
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
        <div class="table-toolbar">
          <mat-form-field class="search-field" appearance="outline" subscriptSizing="dynamic">
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="searchValue" (ngModelChange)="applyFilter()"
              placeholder="Rechercher un client…" />
            @if (searchValue) {
              <button matSuffix mat-icon-button (click)="clearSearch()"><mat-icon>close</mat-icon></button>
            }
          </mat-form-field>
          <div class="filter-pills">
            <button [class.pill-active]="activeFilter === 'all'"    (click)="setActive('all')"    class="pill">Tous</button>
            <button [class.pill-active]="activeFilter === 'active'" (click)="setActive('active')" class="pill pill-green">Actifs seulement</button>
          </div>
          <span class="row-count">{{ dataSource.filteredData.length }} résultat{{ dataSource.filteredData.length !== 1 ? 's' : '' }}</span>
        </div>

        <div class="table-scroll">
          @if (loading()) {
            @for (_ of sk; track $index) {
              <div class="sk-row">
                <div class="sk" style="width:150px;height:14px"></div>
                <div class="sk" style="width:180px;height:22px;border-radius:100px"></div>
                <div class="sk" style="width:50px;height:14px"></div>
                <div class="sk" style="width:110px;height:14px"></div>
                <div class="sk" style="width:80px;height:22px;border-radius:100px"></div>
                <div class="sk" style="width:90px;height:30px;border-radius:4px"></div>
              </div>
            }
          } @else {
            <table mat-table [dataSource]="dataSource" matSort class="hg-table">

              <ng-container matColumnDef="client">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Client</th>
                <td mat-cell *matCellDef="let ec">
                  <div class="cell-main">{{ ec.client.name }}</div>
                  <div class="cell-muted">{{ ec.client.telephone }}</div>
                </td>
              </ng-container>

              <ng-container matColumnDef="hydrocarbures">
                <th mat-header-cell *matHeaderCellDef>Hydrocarbures</th>
                <td mat-cell *matCellDef="let ec">
                  <div class="chips-wrap">
                    @if (ec.hydros.length === 0) {
                      <span class="cell-muted">—</span>
                    }
                    @for (h of ec.hydros; track h.id) {
                      <span class="chip chip-hydro" [class.chip-inactive]="!h.is_active">
                        {{ h.hydrocarbure?.libelle ?? '#' + h.hydrocarbure_id }}
                      </span>
                    }
                  </div>
                </td>
              </ng-container>

              <ng-container matColumnDef="nb_creances">
                <th mat-header-cell *matHeaderCellDef mat-sort-header class="align-right">Créances</th>
                <td mat-cell *matCellDef="let ec" class="align-right cell-muted">{{ ec.nbCreances }}</td>
              </ng-container>

              <ng-container matColumnDef="total_du">
                <th mat-header-cell *matHeaderCellDef mat-sort-header class="align-right">Restant dû</th>
                <td mat-cell *matCellDef="let ec" class="align-right">
                  @if (ec.restantDu > 0) {
                    <span class="amount-red">{{ ec.restantDu | gnf }}</span>
                  } @else {
                    <span class="chip chip-solde">Soldé</span>
                  }
                </td>
              </ng-container>

              <ng-container matColumnDef="is_active">
                <th mat-header-cell *matHeaderCellDef>Statut</th>
                <td mat-cell *matCellDef="let ec">
                  <span [class]="ec.client.is_active ? 'chip chip-actif' : 'chip chip-inactif'">
                    {{ ec.client.is_active ? 'Actif' : 'Inactif' }}
                  </span>
                </td>
              </ng-container>

              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Actions</th>
                <td mat-cell *matCellDef="let ec" class="actions-cell">
                  <button mat-raised-button class="btn-actions" [matMenuTriggerFor]="cMenu">
                    <mat-icon>more_vert</mat-icon><span class="btn-action-label">Actions</span>
                  </button>
                  <mat-menu #cMenu="matMenu" xPosition="before">
                    <button mat-menu-item (click)="openEdit(ec)">
                      <mat-icon class="mi-edit">edit</mat-icon><span>Modifier</span>
                    </button>
                    <button mat-menu-item (click)="openHydroAssign(ec)">
                      <mat-icon class="mi-hydro">local_gas_station</mat-icon><span>Gérer hydrocarbures</span>
                    </button>
                    <mat-divider></mat-divider>
                    <button mat-menu-item class="mi-del-item" (click)="remove(ec)">
                      <mat-icon class="mi-del">delete</mat-icon><span>Supprimer</span>
                    </button>
                  </mat-menu>
                </td>
              </ng-container>

              <tr class="mat-row" *matNoDataRow>
                <td [colSpan]="cols.length" class="empty-state">
                  <mat-icon class="empty-icon">search_off</mat-icon>
                  <p>Aucun client trouvé.</p>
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
    .page-icon { width:52px;height:52px;border-radius:14px;background:${C};display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .page-icon mat-icon { font-size:26px;width:26px;height:26px;color:#fff; }
    .header-text { display:flex;flex-direction:column;gap:2px; }
    .page-title { margin:0;font-size:1.4rem;font-weight:700;color:#0f172a;line-height:1.2; }
    .page-subtitle { font-size:0.82rem;color:#64748b; }
    .btn-create { background:${C} !important;color:#fff !important;border-radius:10px !important; }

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
    .search-field { max-width:280px;width:100%; }
    .row-count { font-size:0.82rem;color:#64748b;white-space:nowrap; }
    .table-scroll { overflow-x:auto; }
    .hg-table { width:100%;min-width:860px; }

    .filter-pills { display:flex;gap:4px;flex-wrap:wrap; }
    .pill { border:1px solid #e2e8f0;background:#fff;color:#64748b;padding:4px 12px;border-radius:100px;font-size:0.75rem;font-weight:600;cursor:pointer;transition:all .15s; }
    .pill:hover { background:#f8fafc; }
    .pill-active { background:${C} !important;color:#fff !important;border-color:${C} !important; }
    .pill-green.pill-active { background:#10b981 !important;border-color:#10b981 !important; }

    ::ng-deep .hg-table .mat-mdc-header-row { background:${C} !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell { color:#fff !important;font-size:0.73rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;border-bottom:none !important;border-right:1px solid rgba(255,255,255,.15) !important;padding:0 12px !important; }
    ::ng-deep .hg-table .mat-mdc-header-cell:last-child { border-right:none !important; }
    ::ng-deep .hg-table .mat-sort-header-arrow { color:rgba(255,255,255,.75) !important; }
    ::ng-deep .hg-table .mat-sort-header-container { color:#fff !important; }

    .data-row { height:60px;transition:background .12s; }
    .data-row:hover { background:#fff3e0 !important; }
    .data-row:nth-child(even) { background:#f9fafb; }
    ::ng-deep .hg-table .mat-mdc-cell { font-size:0.875rem;color:#1e293b;border:1px solid #d1d5db !important;padding:0 12px !important; }

    .align-right { text-align:right !important; }
    .cell-main { font-weight:600;color:#0f172a; }
    .cell-muted { color:#64748b;font-size:0.82rem; }
    .amount-red { color:#dc2626;font-weight:600; }

    .chips-wrap { display:flex;flex-wrap:wrap;gap:4px;align-items:center; }
    .chip { display:inline-flex;padding:3px 10px;border-radius:100px;font-size:0.72rem;font-weight:600; }
    .chip-hydro { background:#fff3e0;color:${C};border:1px solid #fed7aa; }
    .chip-inactive { background:#f1f5f9;color:#94a3b8;border:1px solid #e2e8f0; }
    .chip-actif { background:#dcfce7;color:#15803d; }
    .chip-inactif { background:#f1f5f9;color:#64748b; }
    .chip-solde { background:#dcfce7;color:#15803d; }

    .actions-cell { white-space:nowrap;display:flex;gap:4px;align-items:center;padding:8px 12px !important; }
    .btn-actions { background:${C} !important;color:#fff !important;font-size:0.72rem !important;height:32px !important;line-height:32px !important;min-width:0 !important; }
    .btn-actions mat-icon { font-size:14px;width:14px;height:14px; }
    ::ng-deep .mi-edit  { color:#0f766e !important; }
    ::ng-deep .mi-hydro { color:${C} !important; }
    ::ng-deep .mi-del   { color:#dc3545 !important; }
    ::ng-deep .mi-del-item { color:#dc3545 !important; }
    ::ng-deep .mi-del-item .mdc-list-item__primary-text { color:#dc3545 !important; }

    .empty-state { text-align:center;padding:3rem 1rem; }
    .empty-icon { font-size:3rem;width:3rem;height:3rem;color:#cbd5e1;display:block;margin:0 auto 1rem; }
    .empty-state p { color:#94a3b8;margin:0; }

    .sk { background:linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%);background-size:200% 100%;animation:shimmer 1.4s infinite;border-radius:6px; }
    .sk-val { height:28px;width:60px;border-radius:8px; }
    .sk-row { display:flex;align-items:center;gap:16px;padding:14px 16px;border-bottom:1px solid #f1f5f9;background:#fff; }
    @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
    ::ng-deep .mat-mdc-paginator { border-top:1px solid #f1f5f9;background:#fff; }

    @media(max-width:768px) {
      .page-wrapper { padding:1rem; }
      .page-title { font-size:1.1rem; }
      .btn-label { display:none; }
      .btn-action-label { display:none; }
    }
  `],
})
export class ClientsDistributionPageComponent implements OnInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort)      sort!: MatSort;

  private clientSvc = inject(ClientService);
  private chSvc     = inject(ClientHydrocarbureService);
  private hydroSvc  = inject(HydrocarbureService);
  private crSvc     = inject(CreanceService);
  private paiSvc    = inject(PaiementCreanceService);
  private dialog    = inject(MatDialog);
  private toast     = inject(ToastrService);

  loading      = signal(true);
  clients      = signal<Client[]>([]);
  clientHydros = signal<ClientHydrocarbureItem[]>([]);
  hydrocarbures = signal<Hydrocarbure[]>([]);
  creances     = signal<Creance[]>([]);
  paiements    = signal<PaiementCreance[]>([]);

  sk          = Array(6).fill(0);
  searchValue = '';
  activeFilter: 'all' | 'active' = 'all';
  cols        = ['client', 'hydrocarbures', 'nb_creances', 'total_du', 'is_active', 'actions'];
  dataSource  = new MatTableDataSource<ClientEnriched>([]);

  enriched = computed<ClientEnriched[]>(() => {
    const allHydros  = this.clientHydros();
    const allCr      = this.creances();
    const allPai     = this.paiements();
    return this.clients().map(client => {
      const hydros        = allHydros.filter(h => h.client_id === client.id);
      const clientCr      = allCr.filter(c => c.client_id === client.id);
      const clientPai     = allPai.filter(p => p.client_id === client.id);
      const totalCreances = clientCr.reduce((s, c) => s + c.montant, 0);
      const totalPaye     = clientPai.reduce((s, p) => s + p.montant, 0);
      return {
        client,
        hydros,
        totalCreances,
        totalPaye,
        restantDu: Math.max(0, totalCreances - totalPaye),
        nbCreances: clientCr.length,
      };
    });
  });

  stats = computed(() => {
    const list = this.enriched();
    const actifs       = list.filter(e => e.client.is_active).length;
    const nbHydros     = this.clientHydros().length;
    const totalRestant = list.reduce((s, e) => s + e.restantDu, 0);
    const avecDettes   = list.filter(e => e.restantDu > 0).length;
    return [
      { label: 'Clients actifs',          value: String(actifs),      icon: 'domain',       color: C         },
      { label: 'Hydrocarbures assignés',  value: String(nbHydros),    icon: 'local_gas_station', color: '#f97316' },
      { label: 'Créances en cours (GNF)', value: totalRestant > 0 ? (totalRestant / 1_000_000).toFixed(1) + ' M' : '0', icon: 'payments', color: '#ef4444' },
      { label: 'Clients avec dettes',     value: String(avecDettes),  icon: 'warning',      color: '#dc2626' },
    ];
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    forkJoin({
      clients:      this.clientSvc.list().pipe(catchError(() => of([] as Client[]))),
      clientHydros: this.chSvc.list().pipe(catchError(() => of([] as ClientHydrocarbureItem[]))),
      hydrocarbures: this.hydroSvc.list().pipe(catchError(() => of([] as Hydrocarbure[]))),
      creances:     this.crSvc.list().pipe(catchError(() => of([] as Creance[]))),
      paiements:    this.paiSvc.list().pipe(catchError(() => of([] as PaiementCreance[]))),
    }).subscribe({
      next: ({ clients, clientHydros, hydrocarbures, creances, paiements }) => {
        this.clients.set(clients);
        this.clientHydros.set(clientHydros);
        this.hydrocarbures.set(hydrocarbures);
        this.creances.set(creances);
        this.paiements.set(paiements);
        this.loading.set(false);
        this.syncTable();
      },
      error: (e) => { this.toast.error(e.message || 'Erreur de chargement'); this.loading.set(false); },
    });
  }

  private syncTable(): void {
    this.dataSource.data = this.enriched();
    this.applyFilter();
    setTimeout(() => {
      this.dataSource.paginator = this.paginator;
      this.dataSource.sort      = this.sort;
    });
  }

  applyFilter(): void {
    this.dataSource.filterPredicate = (row: ClientEnriched, _: string) => {
      const search = this.searchValue.trim().toLowerCase();
      const matchText = !search
        || row.client.name.toLowerCase().includes(search)
        || row.client.telephone.toLowerCase().includes(search)
        || (row.client.email ?? '').toLowerCase().includes(search);
      const matchActive = this.activeFilter === 'all' || row.client.is_active;
      return matchText && matchActive;
    };
    this.dataSource.filter = this.searchValue + this.activeFilter;
  }

  setActive(f: 'all' | 'active'): void { this.activeFilter = f; this.applyFilter(); }
  clearSearch(): void { this.searchValue = ''; this.applyFilter(); }

  openCreate(): void {
    this.dialog.open(ClientFormDialogComponent, {
      width: '560px', maxWidth: '97vw',
      data: { client: null },
    }).afterClosed().subscribe((r: Client) => {
      if (!r) return;
      this.clients.update(l => [r, ...l]);
      this.syncTable();
      this.toast.success('Client créé');
    });
  }

  openEdit(ec: ClientEnriched): void {
    this.dialog.open(ClientFormDialogComponent, {
      width: '560px', maxWidth: '97vw',
      data: { client: ec.client },
    }).afterClosed().subscribe((r: Client) => {
      if (!r) return;
      this.clients.update(l => l.map(c => c.id === r.id ? r : c));
      this.syncTable();
      this.toast.success('Client modifié');
    });
  }

  openHydroAssign(ec: ClientEnriched): void {
    this.dialog.open(HydroAssignDialogComponent, {
      width: '680px', maxWidth: '97vw',
      data: {
        client:        ec.client,
        hydrocarbures: this.hydrocarbures(),
        existingHydros: ec.hydros,
      },
    }).afterClosed().subscribe(() => { this.load(); });
  }

  remove(ec: ClientEnriched): void {
    if (!confirm(`Supprimer le client « ${ec.client.name} » ?`)) return;
    this.clientSvc.delete(ec.client.id).subscribe({
      next: () => {
        this.clients.update(l => l.filter(c => c.id !== ec.client.id));
        this.syncTable();
        this.toast.success('Client supprimé');
      },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }
}
