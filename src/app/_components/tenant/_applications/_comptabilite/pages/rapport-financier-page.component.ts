import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatTabsModule } from '@angular/material/tabs';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { ToastrService } from 'ngx-toastr';
import { GnfPipe } from '../../../../../_shared/pipes/gnf.pipe';
import { OperationService } from '../../../../../_shared/services/operation.service';
import { VersementService } from '../../../../../_shared/services/versement.service';
import { PaiementCreanceService } from '../../../../../_shared/services/paiement-creance.service';
import { CreanceService } from '../../../../../_shared/services/creance.service';
import { EmployeeService } from '../../../../../_shared/services/employee.service';
import { ApprovisionService } from '../../../../../_shared/services/approvision.service';
import { AffectationCiterneDepenseService } from '../../../../../_shared/services/affectation-citerne-depense.service';
import { StationService } from '../../../../../_shared/services/station.service';
import {
  Operation, Versement, PaiementCreance, Creance, Employee, Approvision,
  AffectationCiterneDepense, Station
} from '../../../../../_shared/api/models';

@Component({
  selector: 'app-rapport-financier-page',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatButtonModule, MatIconModule, MatFormFieldModule,
    MatInputModule, MatSelectModule, MatTooltipModule, MatTabsModule,
    MatMenuModule, MatDividerModule, GnfPipe
  ],
  template: `
    <div class="page-wrapper">
      <div class="page-header no-print">
        <div style="display:flex;align-items:center;gap:1rem;">
          <div class="page-icon"><mat-icon>description</mat-icon></div>
          <div>
            <div class="page-title">Rapport Financier</div>
            <div style="color:#64748b;font-size:.875rem;">{{ periodLabel() }}</div>
          </div>
        </div>
        <div style="display:flex;gap:.5rem;align-items:center;">
          @if (loading()) {
            <mat-icon style="animation:spin 1s linear infinite;color:#1976d2;">refresh</mat-icon>
          }
          <button mat-raised-button color="primary" (click)="print()">
            <mat-icon>print</mat-icon> Imprimer
          </button>
        </div>
      </div>

      <div class="filter-bar no-print">
        <mat-form-field appearance="outline" style="min-width:180px;">
          <mat-label>Du</mat-label>
          <input matInput type="date" [ngModel]="dateFrom()" (ngModelChange)="dateFrom.set($event)">
        </mat-form-field>
        <mat-form-field appearance="outline" style="min-width:180px;">
          <mat-label>Au</mat-label>
          <input matInput type="date" [ngModel]="dateTo()" (ngModelChange)="dateTo.set($event)">
        </mat-form-field>
        <mat-form-field appearance="outline" style="min-width:220px;">
          <mat-label>Station</mat-label>
          <mat-select [ngModel]="stationFilter()" (ngModelChange)="stationFilter.set($event)">
            <mat-option [value]="0">Toutes les stations</mat-option>
            @for (s of stations(); track s.id) {
              <mat-option [value]="s.id">{{ s.libelle }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </div>

      <div class="period-subtitle">
        <mat-icon style="font-size:16px;height:16px;width:16px;color:#1976d2;">date_range</mat-icon>
        {{ periodLabel() }}
      </div>

      <div class="sections-grid">
        <div class="section-card">
          <div class="section-header">
            <div class="section-icon" style="background:#e3f2fd;"><mat-icon style="color:#1976d2;">account_balance_wallet</mat-icon></div>
            <div class="section-title">A — Opérations de caisse</div>
          </div>
          @if (sectionA(); as a) {
            <div class="data-rows">
              <div class="data-row">
                <span class="data-label"><mat-icon class="row-icon green">arrow_upward</mat-icon> Entrées</span>
                <span class="data-val">{{ a.nbEntrees }} opérations</span>
                <span class="data-amount green">{{ a.totalEntrees | gnf }}</span>
              </div>
              <div class="data-row">
                <span class="data-label"><mat-icon class="row-icon red">arrow_downward</mat-icon> Sorties</span>
                <span class="data-val">{{ a.nbSorties }} opérations</span>
                <span class="data-amount red">{{ a.totalSorties | gnf }}</span>
              </div>
              <div class="subtotal-row" [class.negative]="a.solde < 0">
                <span>Solde opérations</span>
                <span>{{ a.solde | gnf }}</span>
              </div>
            </div>
          }
        </div>

        <div class="section-card">
          <div class="section-header">
            <div class="section-icon" style="background:#e8f5e9;"><mat-icon style="color:#2e7d32;">savings</mat-icon></div>
            <div class="section-title">B — Versements</div>
          </div>
          @if (sectionB(); as b) {
            <div class="data-rows">
              <div class="data-row">
                <span class="data-label"><mat-icon class="row-icon orange">pending</mat-icon> En cours</span>
                <span class="data-val">{{ b.nbEnCours }}</span>
                <span class="data-amount orange">{{ b.totalEnCours | gnf }}</span>
              </div>
              <div class="data-row">
                <span class="data-label"><mat-icon class="row-icon blue">done</mat-icon> Reçus</span>
                <span class="data-val">{{ b.nbRecus }}</span>
                <span class="data-amount blue">{{ b.totalRecus | gnf }}</span>
              </div>
              <div class="data-row">
                <span class="data-label"><mat-icon class="row-icon green">verified</mat-icon> Confirmés</span>
                <span class="data-val">{{ b.nbConfirmes }}</span>
                <span class="data-amount green">{{ b.totalConfirmes | gnf }}</span>
              </div>
              <div class="subtotal-row">
                <span>Total versements</span>
                <span>{{ (b.totalEnCours + b.totalRecus + b.totalConfirmes) | gnf }}</span>
              </div>
            </div>
          }
        </div>

        <div class="section-card">
          <div class="section-header">
            <div class="section-icon" style="background:#fce4ec;"><mat-icon style="color:#c62828;">request_quote</mat-icon></div>
            <div class="section-title">C — Créances & Recouvrements</div>
          </div>
          @if (sectionC(); as c) {
            <div class="data-rows">
              <div class="data-row">
                <span class="data-label"><mat-icon class="row-icon red">receipt_long</mat-icon> Créances créées</span>
                <span class="data-val">{{ c.nbCreances }}</span>
                <span class="data-amount red">{{ c.totalCreances | gnf }}</span>
              </div>
              <div class="data-row">
                <span class="data-label"><mat-icon class="row-icon green">payments</mat-icon> Total recouvré</span>
                <span class="data-val">{{ c.nbPaiements }}</span>
                <span class="data-amount green">{{ c.totalRecouvre | gnf }}</span>
              </div>
              <div class="subtotal-row">
                <span>Taux de recouvrement</span>
                <span [style.color]="c.ratioRecouvrement >= 80 ? '#2e7d32' : '#c62828'">
                  {{ c.ratioRecouvrement | number:'1.1-1' }} %
                </span>
              </div>
            </div>
          }
        </div>

        <div class="section-card">
          <div class="section-header">
            <div class="section-icon" style="background:#ede9fe;"><mat-icon style="color:#6d28d9;">people</mat-icon></div>
            <div class="section-title">D — RH (global)</div>
          </div>
          @if (sectionD(); as d) {
            <div class="data-rows">
              <div class="data-row">
                <span class="data-label"><mat-icon class="row-icon purple">badge</mat-icon> Employés actifs</span>
                <span class="data-val">{{ d.nbActifs }}</span>
                <span class="data-amount purple">—</span>
              </div>
              <div class="subtotal-row">
                <span>Masse salariale mensuelle</span>
                <span>{{ d.masseSalariale | gnf }}</span>
              </div>
            </div>
          }
        </div>

        <div class="section-card">
          <div class="section-header">
            <div class="section-icon" style="background:#fff3e0;"><mat-icon style="color:#e65100;">local_shipping</mat-icon></div>
            <div class="section-title">E — Transport</div>
          </div>
          @if (sectionE(); as e) {
            <div class="data-rows">
              <div class="data-row">
                <span class="data-label"><mat-icon class="row-icon blue">local_shipping</mat-icon> Approvisionnements</span>
                <span class="data-val">{{ e.nbAppros }}</span>
                <span class="data-amount">—</span>
              </div>
              <div class="data-row">
                <span class="data-label"><mat-icon class="row-icon green">opacity</mat-icon> Litres livrés (réels)</span>
                <span class="data-val">—</span>
                <span class="data-amount green">{{ e.totalLitres | gnf:'L':0 }}</span>
              </div>
              <div class="data-row">
                <span class="data-label"><mat-icon class="row-icon orange">swap_vert</mat-icon> Écart total</span>
                <span class="data-val">—</span>
                <span class="data-amount orange">{{ e.ecartTotal | gnf:'L':0 }}</span>
              </div>
              <div class="subtotal-row">
                <span>Dépenses transport</span>
                <span>{{ e.totalDepenses | gnf }}</span>
              </div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    @keyframes spin { to { transform: rotate(360deg); } }
    @media print { .no-print { display: none !important; } }
    .page-wrapper { padding:1.5rem; max-width:1400px; margin:0 auto; }
    .page-header { display:flex; justify-content:space-between; align-items:center; gap:1rem; margin-bottom:1.5rem; }
    .page-icon { width:52px; height:52px; border-radius:14px; background:#1976d2; display:flex; align-items:center; justify-content:center; }
    .page-icon mat-icon { color:#fff; }
    .page-title { font-size:1.4rem; font-weight:700; color:#0f172a; }
    .filter-bar { display:flex; flex-wrap:wrap; gap:1rem; align-items:center; margin-bottom:1rem; }
    .period-subtitle { display:flex; align-items:center; gap:.4rem; font-size:.875rem; color:#374151; font-weight:500; margin-bottom:1.5rem; }
    .sections-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(380px,1fr)); gap:1.5rem; }
    @media(max-width:500px) { .sections-grid { grid-template-columns:1fr; } }
    .section-card { background:#fff; border-radius:18px; box-shadow:0 1px 4px rgba(0,0,0,.07); padding:1.25rem; }
    .section-header { display:flex; align-items:center; gap:.75rem; margin-bottom:1rem; padding-bottom:.75rem; border-bottom:1px solid #f1f5f9; }
    .section-icon { width:40px; height:40px; border-radius:10px; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .section-title { font-size:1rem; font-weight:700; color:#0f172a; }
    .data-rows { display:flex; flex-direction:column; gap:.5rem; }
    .data-row { display:flex; align-items:center; gap:.5rem; padding:.4rem .5rem; border-radius:8px; }
    .data-row:hover { background:#f8fafc; }
    .data-label { flex:1; display:flex; align-items:center; gap:.3rem; font-size:.875rem; color:#374151; }
    .data-val { font-size:.8rem; color:#64748b; min-width:80px; text-align:right; }
    .data-amount { font-weight:700; font-size:.875rem; min-width:140px; text-align:right; }
    .data-amount.green { color:#2e7d32; }
    .data-amount.red { color:#c62828; }
    .data-amount.orange { color:#e65100; }
    .data-amount.blue { color:#1976d2; }
    .data-amount.purple { color:#6d28d9; }
    .subtotal-row { display:flex; justify-content:space-between; align-items:center; padding:.5rem .75rem; border-radius:10px; background:#f1f5f9; font-weight:700; font-size:.9rem; color:#0f172a; margin-top:.25rem; }
    .subtotal-row.negative { background:#fee2e2; color:#dc2626; }
    .row-icon { font-size:16px; height:16px; width:16px; }
    .row-icon.green { color:#2e7d32; }
    .row-icon.red { color:#c62828; }
    .row-icon.orange { color:#e65100; }
    .row-icon.blue { color:#1976d2; }
    .row-icon.purple { color:#6d28d9; }
  `]
})
export class RapportFinancierPageComponent implements OnInit {
  private operationSvc = inject(OperationService);
  private versementSvc = inject(VersementService);
  private paiementSvc = inject(PaiementCreanceService);
  private creanceSvc = inject(CreanceService);
  private employeeSvc = inject(EmployeeService);
  private approvisionSvc = inject(ApprovisionService);
  private depenseSvc = inject(AffectationCiterneDepenseService);
  private stationSvc = inject(StationService);
  private toastr = inject(ToastrService);

  loading = signal(true);
  operations = signal<Operation[]>([]);
  versements = signal<Versement[]>([]);
  paiements = signal<PaiementCreance[]>([]);
  creances = signal<Creance[]>([]);
  employees = signal<Employee[]>([]);
  approvisions = signal<Approvision[]>([]);
  depenses = signal<AffectationCiterneDepense[]>([]);
  stations = signal<Station[]>([]);

  dateFrom = signal(this.firstDayOfMonth());
  dateTo = signal(this.today());
  stationFilter = signal(0);

  private firstDayOfMonth(): string {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
  }

  private today(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private inDateRange(dateStr: string | null | undefined): boolean {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    const from = this.dateFrom() ? new Date(this.dateFrom()) : null;
    const to = this.dateTo() ? new Date(this.dateTo()) : null;
    if (from && d < from) return false;
    if (to && d > to) return false;
    return true;
  }

  private stationMatchesOp(op: Operation): boolean {
    const sf = this.stationFilter();
    if (sf === 0) return true;
    return op.station_id === sf || op.caisse?.station_id === sf;
  }

  private stationMatchesVers(v: Versement): boolean {
    const sf = this.stationFilter();
    if (sf === 0) return true;
    return v.caisse?.station_id === sf;
  }

  private stationMatchesAppro(a: Approvision): boolean {
    const sf = this.stationFilter();
    if (sf === 0) return true;
    return a.station_id === sf;
  }

  periodLabel = computed(() => {
    const sf = this.stationFilter();
    const stationName = sf > 0 ? (this.stations().find(s => s.id === sf)?.libelle ?? 'Station inconnue') : 'Toutes les stations';
    const from = this.dateFrom() ? new Date(this.dateFrom()).toLocaleDateString('fr-GN') : '—';
    const to = this.dateTo() ? new Date(this.dateTo()).toLocaleDateString('fr-GN') : '—';
    return `Période : ${from} au ${to} — ${stationName}`;
  });

  sectionA = computed(() => {
    const ops = this.operations().filter(op =>
      this.inDateRange(op.date_operation) && this.stationMatchesOp(op)
    );
    const entrees = ops.filter(op => op.type_operation?.nature === true);
    const sorties = ops.filter(op => op.type_operation?.nature === false);
    const totalEntrees = entrees.reduce((s, op) => s + op.montant, 0);
    const totalSorties = sorties.reduce((s, op) => s + op.montant, 0);
    return {
      nbEntrees: entrees.length,
      nbSorties: sorties.length,
      totalEntrees,
      totalSorties,
      solde: totalEntrees - totalSorties
    };
  });

  sectionB = computed(() => {
    const vers = this.versements().filter(v =>
      this.inDateRange(v.date_versement) && this.stationMatchesVers(v)
    );
    const enCours = vers.filter(v => v.status === 'en_cours' || v.status === 'pending');
    const recus = vers.filter(v => v.status === 'recu' || v.status === 'received');
    const confirmes = vers.filter(v => v.status === 'confirmer');
    return {
      nbEnCours: enCours.length,
      totalEnCours: enCours.reduce((s, v) => s + v.montant, 0),
      nbRecus: recus.length,
      totalRecus: recus.reduce((s, v) => s + v.montant, 0),
      nbConfirmes: confirmes.length,
      totalConfirmes: confirmes.reduce((s, v) => s + v.montant, 0)
    };
  });

  sectionC = computed(() => {
    const filteredCreances = this.creances().filter(c => this.inDateRange(c.date_creance));
    const filteredPaiements = this.paiements().filter(p => this.inDateRange(p.date_paiement));
    const totalCreances = filteredCreances.reduce((s, c) => s + c.montant, 0);
    const totalRecouvre = filteredPaiements.reduce((s, p) => s + p.montant, 0);
    return {
      nbCreances: filteredCreances.length,
      totalCreances,
      nbPaiements: filteredPaiements.length,
      totalRecouvre,
      ratioRecouvrement: totalCreances > 0 ? (totalRecouvre / totalCreances) * 100 : 0
    };
  });

  sectionD = computed(() => {
    const actifs = this.employees().filter(e => e.is_active);
    return {
      nbActifs: actifs.length,
      masseSalariale: actifs.reduce((s, e) => s + (e.salaire_base ?? 0), 0)
    };
  });

  sectionE = computed(() => {
    const appros = this.approvisions().filter(a =>
      this.inDateRange(a.date_approvision) && this.stationMatchesAppro(a)
    );
    const deps = this.depenses().filter(d => this.inDateRange(d.date_depense));
    return {
      nbAppros: appros.length,
      totalLitres: appros.reduce((s, a) => s + a.total_litre_reel, 0),
      ecartTotal: appros.reduce((s, a) => s + a.ecart, 0),
      totalDepenses: deps.reduce((s, d) => s + d.montant, 0)
    };
  });

  ngOnInit(): void {
    forkJoin({
      operations: this.operationSvc.list().pipe(catchError(() => of<Operation[]>([]))),
      versements: this.versementSvc.list().pipe(catchError(() => of<Versement[]>([]))),
      paiements: this.paiementSvc.list().pipe(catchError(() => of<PaiementCreance[]>([]))),
      creances: this.creanceSvc.list().pipe(catchError(() => of<Creance[]>([]))),
      employees: this.employeeSvc.list().pipe(catchError(() => of<Employee[]>([]))),
      approvisions: this.approvisionSvc.list().pipe(catchError(() => of<Approvision[]>([]))),
      depenses: this.depenseSvc.list().pipe(catchError(() => of<AffectationCiterneDepense[]>([]))),
      stations: this.stationSvc.list().pipe(catchError(() => of<Station[]>([])))
    }).subscribe({
      next: ({ operations, versements, paiements, creances, employees, approvisions, depenses, stations }) => {
        this.operations.set(operations);
        this.versements.set(versements);
        this.paiements.set(paiements);
        this.creances.set(creances);
        this.employees.set(employees);
        this.approvisions.set(approvisions);
        this.depenses.set(depenses);
        this.stations.set(stations);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toastr.error('Erreur lors du chargement des données');
      }
    });
  }

  print(): void {
    window.print();
  }
}
