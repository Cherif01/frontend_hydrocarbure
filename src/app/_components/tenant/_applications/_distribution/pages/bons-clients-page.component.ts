import { Component, inject, signal, computed, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ToastrService } from 'ngx-toastr';
import { GnfPipe } from '../../../../../_shared/pipes/gnf.pipe';
import { CreanceService } from '../../../../../_shared/services/creance.service';
import { PaiementCreanceService } from '../../../../../_shared/services/paiement-creance.service';
import { ClientService } from '../../../../../_shared/services/client.service';
import { Creance, PaiementCreance, Client } from '../../../../../_shared/api/models';

const C = '#f57c00';

@Component({
  selector: 'app-bons-clients-page',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatTableModule, MatPaginatorModule, MatSortModule,
    MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatMenuModule, MatTooltipModule, GnfPipe
  ],
  template: `
    <div class="page-wrapper">

      <div class="page-header">
        <div class="header-left">
          <div class="page-icon"><mat-icon>receipt_long</mat-icon></div>
          <div>
            <h1 class="page-title">Bons & Créances Clients</h1>
            <span class="page-subtitle">
              @if (loading()) { Chargement... }
              @else { {{ ds.filteredData.length }} créance(s) }
            </span>
          </div>
        </div>
        <button mat-stroked-button (click)="load()" [disabled]="loading()" class="btn-refresh">
          <mat-icon [class.spin]="loading()">refresh</mat-icon> Actualiser
        </button>
      </div>

      <div class="kpi-row">
        <div class="kpi-pill kpi-blue">
          <mat-icon>receipt_long</mat-icon>
          <span class="v">{{ nbCreances() }}</span>
          <span class="l">Créances totales</span>
        </div>
        <div class="kpi-pill kpi-orange">
          <mat-icon>account_balance_wallet</mat-icon>
          <span class="v">{{ totalMontant() | gnf }}</span>
          <span class="l">Montant total créances</span>
        </div>
        <div class="kpi-pill kpi-green">
          <mat-icon>payments</mat-icon>
          <span class="v">{{ totalPaye() | gnf }}</span>
          <span class="l">Total encaissé</span>
        </div>
        <div class="kpi-pill" [class]="soldeRestant() > 0 ? 'kpi-red' : 'kpi-teal'">
          <mat-icon>{{ soldeRestant() > 0 ? 'pending' : 'check_circle' }}</mat-icon>
          <span class="v">{{ soldeRestant() | gnf }}</span>
          <span class="l">Solde restant</span>
        </div>
      </div>

      <div class="filter-bar">
        <input class="filter-input" placeholder="Rechercher client, commentaire..." (keyup)="applyFilter($event)">
        <select class="filter-select" [(ngModel)]="filterClient" (ngModelChange)="applyClientFilter()">
          <option value="">Tous les clients</option>
          @for (c of clients(); track c.id) {
            <option [value]="c.id">{{ c.name }}</option>
          }
        </select>
      </div>

      <div class="table-card">
        <table mat-table [dataSource]="ds" matSort class="data-table">

          <ng-container matColumnDef="date_creance">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Date</th>
            <td mat-cell *matCellDef="let r">{{ r.date_creance }}</td>
          </ng-container>

          <ng-container matColumnDef="client">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Client</th>
            <td mat-cell *matCellDef="let r">
              <span class="cell-main">{{ clientMap().get(r.client_id) ?? '#' + r.client_id }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="total_litre">
            <th mat-header-cell *matHeaderCellDef mat-sort-header class="text-right">Litres</th>
            <td mat-cell *matCellDef="let r" class="text-right">{{ r.total_litre | gnf:'L':0 }}</td>
          </ng-container>

          <ng-container matColumnDef="montant">
            <th mat-header-cell *matHeaderCellDef mat-sort-header class="text-right">Montant GNF</th>
            <td mat-cell *matCellDef="let r" class="text-right cell-main">{{ r.montant | gnf }}</td>
          </ng-container>

          <ng-container matColumnDef="paye">
            <th mat-header-cell *matHeaderCellDef class="text-right">Encaissé</th>
            <td mat-cell *matCellDef="let r" class="text-right">
              {{ payeFor(r) | gnf }}
            </td>
          </ng-container>

          <ng-container matColumnDef="reste">
            <th mat-header-cell *matHeaderCellDef class="text-right">Reste</th>
            <td mat-cell *matCellDef="let r" class="text-right">
              @if (resteFor(r) > 0) {
                <span class="chip chip-red">{{ resteFor(r) | gnf }}</span>
              } @else {
                <span class="chip chip-green">Soldé ✓</span>
              }
            </td>
          </ng-container>

          <ng-container matColumnDef="commentaire">
            <th mat-header-cell *matHeaderCellDef>Commentaire</th>
            <td mat-cell *matCellDef="let r" class="cell-muted">{{ r.commentaire ?? '—' }}</td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let r">
              <button mat-icon-button [matMenuTriggerFor]="menu" class="action-btn">
                <mat-icon>more_vert</mat-icon>
              </button>
              <mat-menu #menu="matMenu">
                <button mat-menu-item (click)="openPaiements(r)">
                  <mat-icon>payments</mat-icon> Paiements
                </button>
                <button mat-menu-item (click)="printBon(r)">
                  <mat-icon>print</mat-icon> Imprimer bon
                </button>
              </mat-menu>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="cols"></tr>
          <tr mat-row *matRowDef="let r; columns: cols;" class="data-row"></tr>

          <tr class="no-data-row" *matNoDataRow>
            <td [attr.colspan]="cols.length">
              <div class="empty-state">
                <mat-icon>receipt_long</mat-icon>
                <p>Aucune créance trouvée</p>
              </div>
            </td>
          </tr>
        </table>
        <mat-paginator [pageSizeOptions]="[10, 25, 50]" pageSize="25" showFirstLastButtons></mat-paginator>
      </div>

    </div>

    @if (showPaiementsDialog()) {
      <div class="dialog-overlay" (click)="closePaiements()">
        <div class="dialog-panel" (click)="$event.stopPropagation()">
          <div class="dialog-header">
            <h2>Paiements — {{ clientMap().get(selectedCreance()?.client_id ?? 0) ?? '' }}</h2>
            <button mat-icon-button (click)="closePaiements()"><mat-icon>close</mat-icon></button>
          </div>
          <div class="dialog-body">

            <div class="creance-recap">
              <div class="recap-row">
                <span>Montant créance</span>
                <strong>{{ selectedCreance()?.montant | gnf }}</strong>
              </div>
              <div class="recap-row">
                <span>Total encaissé</span>
                <strong class="color-green">{{ payeFor(selectedCreance()!) | gnf }}</strong>
              </div>
              <div class="recap-row">
                <span>Reste à payer</span>
                <strong [class]="resteFor(selectedCreance()!) > 0 ? 'color-red' : 'color-green'">
                  {{ resteFor(selectedCreance()!) | gnf }}
                </strong>
              </div>
            </div>

            <h4 class="sub-title">Historique des paiements</h4>
            @if (creancePaiements().length === 0) {
              <p class="dep-empty">Aucun paiement enregistré</p>
            } @else {
              @for (p of creancePaiements(); track p.id) {
                <div class="dep-row">
                  <div class="dep-info">
                    <span class="dep-label">{{ p.mode_paiement ?? 'Espèces' }}</span>
                    <span class="dep-date">{{ p.date_paiement ?? p.created_at }}</span>
                    @if (p.commentaire) { <span class="dep-desc">{{ p.commentaire }}</span> }
                  </div>
                  <span class="dep-amount">{{ p.montant | gnf }}</span>
                  <button mat-icon-button class="btn-danger-sm" (click)="deletePaiement(p)"
                          matTooltip="Supprimer">
                    <mat-icon>delete</mat-icon>
                  </button>
                </div>
              }
            }

            @if (resteFor(selectedCreance()!) > 0) {
              <h4 class="sub-title">Nouveau paiement</h4>
              <div class="form-grid">
                <mat-form-field appearance="outline">
                  <mat-label>Montant (GNF)</mat-label>
                  <input matInput type="number" [(ngModel)]="pForm.montant" [max]="resteFor(selectedCreance()!)">
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Mode de paiement</mat-label>
                  <mat-select [(ngModel)]="pForm.mode_paiement">
                    <mat-option value="especes">Espèces</mat-option>
                    <mat-option value="virement">Virement</mat-option>
                    <mat-option value="mobile">Mobile Money</mat-option>
                    <mat-option value="cheque">Chèque</mat-option>
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Date</mat-label>
                  <input matInput type="date" [(ngModel)]="pForm.date_paiement">
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Commentaire</mat-label>
                  <input matInput [(ngModel)]="pForm.commentaire">
                </mat-form-field>
              </div>
              <div style="display:flex;justify-content:flex-end;margin-top:.75rem;">
                <button mat-flat-button style="background:${C};color:#fff;" (click)="addPaiement()" [disabled]="savingPay()">
                  @if (savingPay()) { <mat-icon class="spin">refresh</mat-icon> }
                  @else { <mat-icon>add</mat-icon> }
                  Enregistrer paiement
                </button>
              </div>
            }

          </div>
          <div class="dialog-footer">
            <button mat-stroked-button (click)="printBon(selectedCreance()!)">
              <mat-icon>print</mat-icon> Imprimer bon
            </button>
            <button mat-stroked-button (click)="closePaiements()">Fermer</button>
          </div>
        </div>
      </div>
    }

    @if (showPrintDialog()) {
      <div class="dialog-overlay" (click)="showPrintDialog.set(false)">
        <div class="dialog-panel print-dialog" (click)="$event.stopPropagation()">
          <div class="dialog-header no-print">
            <h2>Aperçu du bon client</h2>
            <div style="display:flex;gap:.5rem;">
              <button mat-flat-button style="background:${C};color:#fff;" (click)="doPrint()">
                <mat-icon>print</mat-icon> Imprimer
              </button>
              <button mat-icon-button (click)="showPrintDialog.set(false)"><mat-icon>close</mat-icon></button>
            </div>
          </div>
          <div class="print-content" id="bon-print-area">
            <div class="bon-header">
              <h2>BON CLIENT</h2>
              <div class="bon-meta">
                <span>N° {{ printCreance()?.id }}</span>
                <span>Date : {{ printCreance()?.date_creance }}</span>
              </div>
            </div>
            <table class="bon-table">
              <tr><td>Client</td><td><strong>{{ clientMap().get(printCreance()?.client_id ?? 0) }}</strong></td></tr>
              <tr><td>Litres</td><td>{{ printCreance()?.total_litre | gnf:'L':0 }}</td></tr>
              <tr><td>Montant</td><td><strong>{{ printCreance()?.montant | gnf }} GNF</strong></td></tr>
              <tr><td>Encaissé</td><td>{{ payeFor(printCreance()!) | gnf }} GNF</td></tr>
              <tr><td>Reste</td><td [style.color]="resteFor(printCreance()!) > 0 ? '#dc2626' : '#15803d'">
                <strong>{{ resteFor(printCreance()!) | gnf }} GNF</strong>
              </td></tr>
              @if (printCreance()?.commentaire) {
                <tr><td>Note</td><td>{{ printCreance()!.commentaire }}</td></tr>
              }
            </table>
            <div class="bon-paiements">
              <h4>Paiements</h4>
              @if (creancePaiements().length === 0) {
                <p>Aucun paiement</p>
              } @else {
                @for (p of creancePaiements(); track p.id) {
                  <div class="bon-pay-row">
                    <span>{{ p.date_paiement ?? p.created_at }}</span>
                    <span>{{ p.mode_paiement ?? 'Espèces' }}</span>
                    <strong>{{ p.montant | gnf }} GNF</strong>
                  </div>
                }
              }
            </div>
            <div class="bon-footer">
              <div class="sign-box"><span>Signature client</span></div>
              <div class="sign-box"><span>Signature responsable</span></div>
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    @keyframes spin { to { transform:rotate(360deg); } }
    @media print {
      .no-print { display:none !important; }
      .dialog-overlay { position:static !important; background:none !important; }
      .dialog-panel { box-shadow:none !important; max-width:100% !important; }
      body > * { display:none !important; }
      .print-content { display:block !important; }
    }

    .page-wrapper { padding:1.5rem; max-width:1400px; margin:0 auto; }
    .page-header { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:1rem; margin-bottom:1.5rem; }
    .header-left { display:flex; align-items:center; gap:1rem; }
    .page-icon { width:52px; height:52px; border-radius:14px; background:${C}; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .page-icon mat-icon { font-size:26px; width:26px; height:26px; color:#fff; }
    .page-title { margin:0; font-size:1.4rem; font-weight:700; color:#0f172a; }
    .page-subtitle { font-size:0.82rem; color:#64748b; }
    .btn-refresh mat-icon { font-size:18px; width:18px; height:18px; }

    .kpi-row { display:flex; gap:1rem; margin-bottom:1.25rem; flex-wrap:wrap; }
    .kpi-pill { display:flex; align-items:center; gap:8px; padding:10px 18px; border-radius:100px; font-size:0.85rem; }
    .kpi-blue  { background:#dbeafe; color:#1d4ed8; border:1px solid #bfdbfe; }
    .kpi-orange { background:#fff3e0; color:${C}; border:1px solid #ffd3a8; }
    .kpi-green { background:#dcfce7; color:#15803d; border:1px solid #bbf7d0; }
    .kpi-teal  { background:#ccfbf1; color:#0f766e; border:1px solid #99f6e4; }
    .kpi-red   { background:#fee2e2; color:#dc2626; border:1px solid #fecaca; }
    .kpi-pill mat-icon { font-size:18px; width:18px; height:18px; }
    .kpi-pill .v { font-weight:800; font-size:1rem; }
    .kpi-pill .l { font-size:0.78rem; font-weight:600; }

    .filter-bar { display:flex; gap:1rem; margin-bottom:1rem; flex-wrap:wrap; }
    .filter-input { flex:1; min-width:200px; padding:8px 14px; border:1px solid #e2e8f0; border-radius:10px; font-size:0.87rem; outline:none; }
    .filter-input:focus { border-color:${C}; box-shadow:0 0 0 3px rgba(245,124,0,.12); }
    .filter-select { padding:8px 14px; border:1px solid #e2e8f0; border-radius:10px; font-size:0.87rem; background:#fff; outline:none; cursor:pointer; }

    .table-card { background:#fff; border-radius:16px; box-shadow:0 1px 4px rgba(0,0,0,.07); overflow:hidden; }
    .data-table { width:100%; }
    ::ng-deep .data-table .mat-mdc-header-cell { background:${C} !important; color:#fff !important; font-size:0.75rem; font-weight:700; text-transform:uppercase; letter-spacing:.04em; }
    ::ng-deep .data-table .mat-mdc-sort-header-arrow { color:#fff !important; }
    ::ng-deep .data-row:hover td { background:#fff3e0 !important; }

    .cell-main { font-weight:700; color:#0f172a; }
    .cell-muted { color:#94a3b8; font-size:0.8rem; }
    .text-right { text-align:right !important; }
    .chip { display:inline-block; padding:3px 10px; border-radius:100px; font-size:0.72rem; font-weight:700; }
    .chip-red   { background:#fee2e2; color:#dc2626; }
    .chip-green { background:#dcfce7; color:#15803d; }
    .action-btn { width:32px; height:32px; }

    .empty-state { display:flex; flex-direction:column; align-items:center; gap:1rem; padding:3rem 0; color:#94a3b8; }
    .empty-state mat-icon { font-size:3rem; width:3rem; height:3rem; }
    .empty-state p { margin:0; font-size:0.9rem; }

    .spin { animation:spin .8s linear infinite; }

    .dialog-overlay { position:fixed; inset:0; background:rgba(0,0,0,.45); z-index:1000; display:flex; align-items:center; justify-content:center; padding:1rem; }
    .dialog-panel { background:#fff; border-radius:20px; width:100%; max-width:640px; max-height:90vh; overflow:auto; box-shadow:0 20px 60px rgba(0,0,0,.25); }
    .print-dialog { max-width:700px; }
    .dialog-header { display:flex; align-items:center; justify-content:space-between; padding:1.25rem 1.5rem; border-bottom:1px solid #f1f5f9; }
    .dialog-header h2 { margin:0; font-size:1.1rem; font-weight:700; color:#0f172a; }
    .dialog-body { padding:1.5rem; }
    .dialog-footer { display:flex; justify-content:flex-end; gap:.75rem; padding:1rem 1.5rem; border-top:1px solid #f1f5f9; }

    .creance-recap { background:#f8fafc; border-radius:12px; padding:1rem; margin-bottom:1.25rem; }
    .recap-row { display:flex; justify-content:space-between; align-items:center; padding:.5rem 0; border-bottom:1px solid #e2e8f0; font-size:0.88rem; color:#475569; }
    .recap-row:last-child { border-bottom:none; }
    .color-green { color:#15803d; }
    .color-red   { color:#dc2626; }

    .sub-title { margin:1.25rem 0 .75rem; font-size:0.9rem; font-weight:700; color:#0f172a; }

    .dep-row { display:flex; align-items:center; gap:1rem; padding:.75rem 0; border-bottom:1px solid #f1f5f9; }
    .dep-empty { color:#94a3b8; font-size:0.85rem; text-align:center; padding:1rem 0; }
    .dep-info { flex:1; display:flex; flex-direction:column; gap:2px; }
    .dep-label { font-weight:700; font-size:0.88rem; color:#0f172a; }
    .dep-date { font-size:0.75rem; color:#94a3b8; }
    .dep-desc { font-size:0.78rem; color:#64748b; }
    .dep-amount { font-weight:800; color:${C}; white-space:nowrap; font-size:0.88rem; }
    .btn-danger-sm { color:#dc2626; width:32px; height:32px; }

    .form-grid { display:grid; grid-template-columns:1fr 1fr; gap:1rem; }

    .print-content { padding:2rem; }
    .bon-header { text-align:center; border-bottom:2px solid #0f172a; padding-bottom:1rem; margin-bottom:1.5rem; }
    .bon-header h2 { margin:0; font-size:1.5rem; letter-spacing:.1em; }
    .bon-meta { display:flex; justify-content:space-between; font-size:0.85rem; color:#64748b; margin-top:.5rem; }
    .bon-table { width:100%; border-collapse:collapse; margin-bottom:1.5rem; }
    .bon-table td { padding:.5rem .75rem; border:1px solid #e2e8f0; font-size:0.9rem; }
    .bon-table td:first-child { background:#f8fafc; font-weight:600; width:140px; color:#475569; }
    .bon-paiements { margin-bottom:1.5rem; }
    .bon-paiements h4 { margin:0 0 .5rem; font-size:0.9rem; }
    .bon-pay-row { display:flex; justify-content:space-between; padding:.4rem 0; border-bottom:1px solid #f1f5f9; font-size:0.85rem; }
    .bon-footer { display:flex; gap:2rem; margin-top:2rem; }
    .sign-box { flex:1; border-top:1px solid #94a3b8; padding-top:.5rem; text-align:center; font-size:0.78rem; color:#64748b; height:60px; }
  `]
})
export class BonsClientsPageComponent implements OnInit, AfterViewInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  private creanceSvc = inject(CreanceService);
  private paiementSvc = inject(PaiementCreanceService);
  private clientSvc = inject(ClientService);
  private toastr = inject(ToastrService);

  loading = signal(true);
  savingPay = signal(false);
  creances = signal<Creance[]>([]);
  paiements = signal<PaiementCreance[]>([]);
  clients = signal<Client[]>([]);

  filterClient: number | '' = '';

  ds = new MatTableDataSource<Creance>([]);
  cols = ['date_creance', 'client', 'total_litre', 'montant', 'paye', 'reste', 'commentaire', 'actions'];

  showPaiementsDialog = signal(false);
  showPrintDialog = signal(false);
  selectedCreance = signal<Creance | null>(null);
  printCreance = signal<Creance | null>(null);

  pForm: { montant: number; mode_paiement: string; date_paiement: string; commentaire: string } = {
    montant: 0, mode_paiement: 'especes', date_paiement: new Date().toISOString().slice(0, 10), commentaire: ''
  };

  clientMap = computed(() => {
    const m = new Map<number, string>();
    this.clients().forEach(c => m.set(c.id, c.name));
    return m;
  });

  nbCreances = computed(() => this.creances().length);
  totalMontant = computed(() => this.creances().reduce((s, c) => s + c.montant, 0));
  totalPaye = computed(() => this.paiements().reduce((s, p) => s + p.montant, 0));
  soldeRestant = computed(() => this.totalMontant() - this.totalPaye());

  creancePaiements = computed(() =>
    this.paiements().filter(p => p.creance_id === this.selectedCreance()?.id)
  );

  payeFor(c: Creance): number {
    if (!c) return 0;
    return this.paiements().filter(p => p.creance_id === c.id).reduce((s, p) => s + p.montant, 0);
  }

  resteFor(c: Creance): number {
    if (!c) return 0;
    return c.montant - this.payeFor(c);
  }

  ngOnInit(): void { this.load(); }

  ngAfterViewInit(): void {
    this.ds.paginator = this.paginator;
    this.ds.sort = this.sort;
    this.ds.filterPredicate = (row, filter) => {
      const clientName = (this.clientMap().get(row.client_id) ?? '').toLowerCase();
      const comment = (row.commentaire ?? '').toLowerCase();
      return clientName.includes(filter) || comment.includes(filter);
    };
  }

  load(): void {
    this.loading.set(true);
    forkJoin({
      creances: this.creanceSvc.list().pipe(catchError(() => of([] as Creance[]))),
      paiements: this.paiementSvc.list().pipe(catchError(() => of([] as PaiementCreance[]))),
      clients: this.clientSvc.list().pipe(catchError(() => of([] as Client[])))
    }).subscribe({
      next: ({ creances, paiements, clients }) => {
        this.creances.set(creances);
        this.paiements.set(paiements);
        this.clients.set(clients);
        this.ds.data = creances;
        this.loading.set(false);
      },
      error: () => { this.toastr.error('Erreur lors du chargement'); this.loading.set(false); }
    });
  }

  applyFilter(e: Event): void {
    this.ds.filter = (e.target as HTMLInputElement).value.trim().toLowerCase();
    this.ds.paginator?.firstPage();
  }

  applyClientFilter(): void {
    if (!this.filterClient) {
      this.ds.data = this.creances();
    } else {
      const cid = Number(this.filterClient);
      this.ds.data = this.creances().filter(c => c.client_id === cid);
    }
    this.ds.paginator?.firstPage();
  }

  openPaiements(c: Creance): void {
    this.selectedCreance.set(c);
    this.pForm = { montant: 0, mode_paiement: 'especes', date_paiement: new Date().toISOString().slice(0, 10), commentaire: '' };
    this.showPaiementsDialog.set(true);
  }

  closePaiements(): void { this.showPaiementsDialog.set(false); }

  addPaiement(): void {
    const c = this.selectedCreance();
    if (!c || !this.pForm.montant) { this.toastr.warning('Montant requis'); return; }
    if (this.pForm.montant > this.resteFor(c)) {
      this.toastr.warning('Montant supérieur au reste dû'); return;
    }
    this.savingPay.set(true);
    this.paiementSvc.create({
      client_id: c.client_id,
      creance_id: c.id,
      montant: this.pForm.montant,
      mode_paiement: this.pForm.mode_paiement,
      date_paiement: this.pForm.date_paiement,
      commentaire: this.pForm.commentaire || undefined
    }).subscribe({
      next: (p) => {
        this.paiements.update(list => [...list, p]);
        this.savingPay.set(false);
        this.toastr.success('Paiement enregistré');
        this.pForm = { montant: 0, mode_paiement: 'especes', date_paiement: new Date().toISOString().slice(0, 10), commentaire: '' };
      },
      error: () => { this.toastr.error('Erreur lors du paiement'); this.savingPay.set(false); }
    });
  }

  deletePaiement(p: PaiementCreance): void {
    if (!confirm('Supprimer ce paiement ?')) return;
    this.paiementSvc.delete(p.id).subscribe({
      next: () => { this.paiements.update(list => list.filter(x => x.id !== p.id)); this.toastr.success('Supprimé'); },
      error: () => this.toastr.error('Erreur')
    });
  }

  printBon(c: Creance): void {
    this.printCreance.set(c);
    if (!this.selectedCreance() || this.selectedCreance()?.id !== c.id) {
      this.selectedCreance.set(c);
    }
    this.showPaiementsDialog.set(false);
    this.showPrintDialog.set(true);
  }

  doPrint(): void { window.print(); }
}
