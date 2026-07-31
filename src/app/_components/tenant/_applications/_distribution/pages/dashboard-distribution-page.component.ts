import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { GnfPipe } from '../../../../../_shared/pipes/gnf.pipe';
import { AffectationCiterneService } from '../../../../../_shared/services/affectation-citerne.service';
import { ApprovisionService } from '../../../../../_shared/services/approvision.service';
import { ClientService } from '../../../../../_shared/services/client.service';
import { CreanceService } from '../../../../../_shared/services/creance.service';
import { PaiementCreanceService } from '../../../../../_shared/services/paiement-creance.service';
import { AffectationCiterne, Approvision, Client, Creance, PaiementCreance } from '../../../../../_shared/api/models';
import { ToastrService } from 'ngx-toastr';

const C = '#f57c00';

interface StationGroup {
  stationId: number;
  stationLibelle: string;
  nbAppros: number;
  totalLitresReel: number;
  totalLitresTheorique: number;
  totalEcart: number;
}

@Component({
  selector: 'app-dashboard-distribution-page',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatButtonModule, GnfPipe],
  template: `
    <div class="page-wrapper">

      <div class="page-header">
        <div class="header-left">
          <div class="page-icon"><mat-icon>local_shipping</mat-icon></div>
          <div>
            <h1 class="page-title">Tableau de bord Distribution</h1>
            <span class="page-subtitle">
              @if (loading()) { Chargement des données... }
              @else { Vue consolidée — {{ today }} }
            </span>
          </div>
        </div>
        <button mat-stroked-button (click)="load()" [disabled]="loading()" class="btn-refresh">
          <mat-icon [class.spin]="loading()">refresh</mat-icon>
          Actualiser
        </button>
      </div>

      <div class="kpi-grid">

        <div class="kpi-card kpi-orange">
          <div class="kpi-left"><div class="kpi-icon"><mat-icon>route</mat-icon></div></div>
          <div class="kpi-right">
            @if (loading()) { <div class="sk sk-kpi"></div> }
            @else { <div class="kpi-value">{{ missionsEnCours() }}</div> }
            <div class="kpi-label">Missions en cours</div>
          </div>
        </div>

        <div class="kpi-card kpi-blue">
          <div class="kpi-left"><div class="kpi-icon"><mat-icon>water_drop</mat-icon></div></div>
          <div class="kpi-right">
            @if (loading()) { <div class="sk sk-kpi"></div> }
            @else { <div class="kpi-value">{{ litresLivresMois() | gnf:'L' }}</div> }
            <div class="kpi-label">Litres livrés (mois en cours)</div>
          </div>
        </div>

        <div class="kpi-card kpi-teal">
          <div class="kpi-left"><div class="kpi-icon"><mat-icon>inventory</mat-icon></div></div>
          <div class="kpi-right">
            @if (loading()) { <div class="sk sk-kpi"></div> }
            @else { <div class="kpi-value">{{ nbApprovisions() }}</div> }
            <div class="kpi-label">Nb approvisions totales</div>
          </div>
        </div>

        <div class="kpi-card kpi-purple">
          <div class="kpi-left"><div class="kpi-icon"><mat-icon>people</mat-icon></div></div>
          <div class="kpi-right">
            @if (loading()) { <div class="sk sk-kpi"></div> }
            @else { <div class="kpi-value">{{ clientsActifs() }}</div> }
            <div class="kpi-label">Clients actifs</div>
          </div>
        </div>

        <div class="kpi-card kpi-amber" style="grid-column:span 2;">
          <div class="kpi-left"><div class="kpi-icon"><mat-icon>receipt_long</mat-icon></div></div>
          <div class="kpi-right">
            @if (loading()) { <div class="sk sk-kpi"></div> }
            @else { <div class="kpi-value">{{ creancesEnCours() | gnf }}</div> }
            <div class="kpi-label">Créances en cours (solde restant)</div>
          </div>
        </div>

      </div>

      @if (!loading() && stationGroups().length > 0) {
        <div class="section-card">
          <div class="section-title">
            <mat-icon style="color:${C}">store</mat-icon>
            <span>Approvisions par station</span>
            <span class="section-badge">{{ stationGroups().length }}</span>
          </div>
          <div class="station-grid">
            @for (sg of stationGroups(); track sg.stationId) {
              <div class="station-card">
                <div class="station-header">
                  <div class="station-name">{{ sg.stationLibelle }}</div>
                  <span class="badge-appros">{{ sg.nbAppros }} appros</span>
                </div>
                <div class="station-litres">{{ sg.totalLitresReel | gnf:'L':0 }}</div>
                <div class="station-meta">
                  <span>Théorique : {{ sg.totalLitresTheorique | gnf:'L':0 }}</span>
                  @if (sg.totalEcart > 0) {
                    <span class="ecart-red">Écart : {{ sg.totalEcart | gnf:'L':0 }}</span>
                  } @else {
                    <span class="ecart-ok">Pas d'écart</span>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      }

      <div class="two-col">

        <div class="section-card">
          <div class="section-title">
            <mat-icon style="color:${C}">route</mat-icon>
            <span>Missions récentes</span>
          </div>
          @if (loading()) {
            @for (_ of sk; track $index) {
              <div class="sk-row">
                <div class="sk" style="width:80px;height:13px"></div>
                <div class="sk" style="width:120px;height:13px"></div>
                <div class="sk" style="width:90px;height:13px"></div>
                <div class="sk" style="width:60px;height:22px;border-radius:100px"></div>
              </div>
            }
          } @else if (recentMissions().length === 0) {
            <div class="empty-mini">
              <mat-icon>route</mat-icon>
              <p>Aucune mission</p>
            </div>
          } @else {
            <div class="mini-table-wrap">
              <table class="mini-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Citerne</th>
                    <th>Chauffeur</th>
                    <th>Trajet</th>
                    <th>Statut</th>
                  </tr>
                </thead>
                <tbody>
                  @for (m of recentMissions(); track m.id) {
                    <tr>
                      <td class="cell-muted">{{ m.date_affectation }}</td>
                      <td class="cell-main">{{ m.citerne?.immatriculation ?? '—' }}</td>
                      <td>{{ m.employee?.name ?? '—' }}</td>
                      <td class="cell-muted">
                        {{ m.ville_depart ?? '—' }}
                        @if (m.ville_destination) { <span>→ {{ m.ville_destination }}</span> }
                      </td>
                      <td>
                        <span [class]="'chip chip-' + m.status">{{ m.status }}</span>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>

        <div class="section-card">
          <div class="section-title">
            <mat-icon style="color:${C}">inventory</mat-icon>
            <span>Approvisions récentes</span>
          </div>
          @if (loading()) {
            @for (_ of sk; track $index) {
              <div class="sk-row">
                <div class="sk" style="width:80px;height:13px"></div>
                <div class="sk" style="width:100px;height:13px"></div>
                <div class="sk" style="width:90px;height:13px"></div>
                <div class="sk" style="width:70px;height:13px"></div>
              </div>
            }
          } @else if (recentApprovisions().length === 0) {
            <div class="empty-mini">
              <mat-icon>inventory</mat-icon>
              <p>Aucun approvisionnement</p>
            </div>
          } @else {
            <div class="mini-table-wrap">
              <table class="mini-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Référence</th>
                    <th>Station</th>
                    <th>Litres réels</th>
                    <th>Écart</th>
                  </tr>
                </thead>
                <tbody>
                  @for (a of recentApprovisions(); track a.id) {
                    <tr>
                      <td class="cell-muted">{{ a.date_approvision }}</td>
                      <td class="cell-main">{{ a.reference }}</td>
                      <td>{{ a.station?.libelle ?? '—' }}</td>
                      <td>{{ a.total_litre_reel | gnf:'L':0 }}</td>
                      <td>
                        @if (a.ecart > 0) {
                          <span class="ecart-red">{{ a.ecart | gnf:'L':0 }}</span>
                        } @else {
                          <span class="ecart-ok">✓</span>
                        }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>

      </div>

    </div>
  `,
  styles: [`
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }

    .page-wrapper { padding:1.5rem; max-width:1400px; margin:0 auto; }

    .page-header { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:1rem; margin-bottom:1.5rem; }
    .header-left { display:flex; align-items:center; gap:1rem; }
    .page-icon { width:52px; height:52px; border-radius:14px; background:${C}; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .page-icon mat-icon { font-size:26px; width:26px; height:26px; color:#fff; }
    .page-title { margin:0; font-size:1.4rem; font-weight:700; color:#0f172a; line-height:1.2; }
    .page-subtitle { font-size:0.82rem; color:#64748b; }
    .btn-refresh mat-icon { font-size:18px; width:18px; height:18px; }

    .kpi-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:1rem; margin-bottom:1.5rem; }
    @media(max-width:1100px){ .kpi-grid { grid-template-columns:repeat(2,1fr); } }
    @media(max-width:600px){ .kpi-grid { grid-template-columns:1fr; } }

    .kpi-card { border-radius:18px; padding:1.4rem; display:flex; gap:1rem; align-items:flex-start; box-shadow:0 2px 8px rgba(0,0,0,.07); position:relative; overflow:hidden; transition:box-shadow .15s; }
    .kpi-card:hover { box-shadow:0 6px 20px rgba(0,0,0,.12); }

    .kpi-orange { background:linear-gradient(135deg,#fff8f0,#ffecdb); border:1px solid #ffd3a8; }
    .kpi-orange .kpi-icon { background:${C}; }
    .kpi-orange .kpi-value { color:${C}; }

    .kpi-blue { background:linear-gradient(135deg,#eff6ff,#dbeafe); border:1px solid #bfdbfe; }
    .kpi-blue .kpi-icon { background:#1976d2; }
    .kpi-blue .kpi-value { color:#1976d2; }

    .kpi-teal { background:linear-gradient(135deg,#f0fdfa,#ccfbf1); border:1px solid #99f6e4; }
    .kpi-teal .kpi-icon { background:#0d9488; }
    .kpi-teal .kpi-value { color:#0f766e; }

    .kpi-purple { background:linear-gradient(135deg,#faf5ff,#ede9fe); border:1px solid #ddd6fe; }
    .kpi-purple .kpi-icon { background:#7c3aed; }
    .kpi-purple .kpi-value { color:#6d28d9; }

    .kpi-amber { background:linear-gradient(135deg,#fffbeb,#fef3c7); border:1px solid #fde68a; }
    .kpi-amber .kpi-icon { background:#d97706; }
    .kpi-amber .kpi-value { color:#b45309; }

    .kpi-left { flex-shrink:0; }
    .kpi-icon { width:48px; height:48px; border-radius:14px; display:flex; align-items:center; justify-content:center; }
    .kpi-icon mat-icon { font-size:24px; width:24px; height:24px; color:#fff; }
    .kpi-right { display:flex; flex-direction:column; gap:2px; flex:1; min-width:0; }
    .kpi-value { font-size:1.45rem; font-weight:800; line-height:1.1; word-break:break-all; }
    .kpi-label { font-size:0.78rem; color:#64748b; font-weight:600; text-transform:uppercase; letter-spacing:.04em; }

    .section-card { background:#fff; border-radius:18px; box-shadow:0 1px 4px rgba(0,0,0,.07); padding:1.25rem; margin-bottom:1.5rem; }
    .section-title { display:flex; align-items:center; gap:8px; font-weight:700; font-size:0.95rem; color:#0f172a; margin-bottom:1rem; }
    .section-title mat-icon { font-size:20px; width:20px; height:20px; }
    .section-badge { background:#e2e8f0; color:#475569; font-size:0.72rem; padding:2px 8px; border-radius:100px; font-weight:700; }

    .station-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(240px,1fr)); gap:1rem; }
    .station-card { border:1px solid #e2e8f0; border-radius:14px; padding:1rem; background:#f8fafc; transition:box-shadow .12s; }
    .station-card:hover { box-shadow:0 2px 8px rgba(0,0,0,.08); background:#fff; }
    .station-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:.5rem; }
    .station-name { font-weight:700; font-size:0.88rem; color:#0f172a; }
    .badge-appros { background:#fff3e0; color:${C}; font-size:0.72rem; padding:2px 8px; border-radius:100px; font-weight:700; }
    .station-litres { font-size:1.5rem; font-weight:800; color:#0f172a; margin:.5rem 0; }
    .station-meta { display:flex; flex-direction:column; gap:3px; font-size:0.78rem; color:#64748b; }
    .ecart-red { color:#dc2626; font-weight:600; }
    .ecart-ok { color:#15803d; font-weight:600; }

    .two-col { display:grid; grid-template-columns:1fr 1fr; gap:1.5rem; }
    @media(max-width:900px){ .two-col { grid-template-columns:1fr; } }

    .mini-table-wrap { overflow-x:auto; }
    .mini-table { width:100%; border-collapse:collapse; font-size:0.82rem; }
    .mini-table th { background:${C}; color:#fff; text-align:left; padding:8px 12px; font-weight:600; font-size:0.75rem; text-transform:uppercase; letter-spacing:.04em; }
    .mini-table td { padding:8px 12px; border-bottom:1px solid #f1f5f9; vertical-align:middle; }
    .mini-table tr:hover td { background:#fff3e0; }
    .cell-main { font-weight:600; font-size:0.83rem; color:#0f172a; }
    .cell-muted { color:#64748b; font-size:0.8rem; }

    .chip { display:inline-block; padding:3px 10px; border-radius:100px; font-size:0.72rem; font-weight:600; }
    .chip-en_cours { background:#fff3e0; color:${C}; }
    .chip-terminer { background:#dcfce7; color:#15803d; }

    .empty-mini { display:flex; flex-direction:column; align-items:center; gap:8px; padding:2rem 0; color:#cbd5e1; }
    .empty-mini mat-icon { font-size:2.5rem; width:2.5rem; height:2.5rem; }
    .empty-mini p { margin:0; font-size:0.82rem; color:#94a3b8; }

    .sk { background:linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%); background-size:200% 100%; animation:shimmer 1.4s infinite; border-radius:6px; }
    .sk-kpi { height:32px; width:150px; border-radius:8px; }
    .sk-row { display:flex; align-items:center; gap:16px; padding:14px 16px; border-bottom:1px solid #f1f5f9; }
    .spin { animation:spin 1s linear infinite; }
  `]
})
export class DashboardDistributionPageComponent implements OnInit {
  private affectationSvc = inject(AffectationCiterneService);
  private approvisionSvc = inject(ApprovisionService);
  private clientSvc = inject(ClientService);
  private creanceSvc = inject(CreanceService);
  private paiementSvc = inject(PaiementCreanceService);
  private toastr = inject(ToastrService);

  loading = signal(true);
  affectations = signal<AffectationCiterne[]>([]);
  approvisions = signal<Approvision[]>([]);
  clients = signal<Client[]>([]);
  creances = signal<Creance[]>([]);
  paiements = signal<PaiementCreance[]>([]);

  sk = Array(5).fill(0);
  today = new Date().toLocaleDateString('fr-GN', { day: '2-digit', month: 'long', year: 'numeric' });

  missionsEnCours = computed(() => this.affectations().filter(a => a.status === 'en_cours').length);

  litresLivresMois = computed(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    return this.approvisions()
      .filter(a => {
        const d = new Date(a.date_approvision);
        return d.getFullYear() === y && d.getMonth() === m;
      })
      .reduce((s, a) => s + a.total_litre_reel, 0);
  });

  nbApprovisions = computed(() => this.approvisions().length);

  clientsActifs = computed(() => this.clients().filter(c => c.is_active).length);

  creancesEnCours = computed(() => {
    const totalCreances = this.creances().reduce((s, c) => s + c.montant, 0);
    const totalPaie = this.paiements().reduce((s, p) => s + p.montant, 0);
    return totalCreances - totalPaie;
  });

  stationGroups = computed<StationGroup[]>(() => {
    const map = new Map<number, StationGroup>();
    for (const a of this.approvisions()) {
      const sid = a.station_id;
      if (!map.has(sid)) {
        map.set(sid, {
          stationId: sid,
          stationLibelle: a.station?.libelle ?? `Station #${sid}`,
          nbAppros: 0,
          totalLitresReel: 0,
          totalLitresTheorique: 0,
          totalEcart: 0
        });
      }
      const sg = map.get(sid)!;
      sg.nbAppros++;
      sg.totalLitresReel += a.total_litre_reel;
      sg.totalLitresTheorique += a.total_litre_theorique;
      sg.totalEcart += a.ecart;
    }
    return Array.from(map.values()).sort((a, b) => b.totalLitresReel - a.totalLitresReel);
  });

  recentMissions = computed(() =>
    [...this.affectations()]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 5)
  );

  recentApprovisions = computed(() =>
    [...this.approvisions()]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 5)
  );

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    forkJoin({
      affectations: this.affectationSvc.list().pipe(catchError(() => of([] as AffectationCiterne[]))),
      approvisions: this.approvisionSvc.list().pipe(catchError(() => of([] as Approvision[]))),
      clients: this.clientSvc.list().pipe(catchError(() => of([] as Client[]))),
      creances: this.creanceSvc.list().pipe(catchError(() => of([] as Creance[]))),
      paiements: this.paiementSvc.list().pipe(catchError(() => of([] as PaiementCreance[])))
    }).subscribe({
      next: ({ affectations, approvisions, clients, creances, paiements }) => {
        this.affectations.set(affectations);
        this.approvisions.set(approvisions);
        this.clients.set(clients);
        this.creances.set(creances);
        this.paiements.set(paiements);
        this.loading.set(false);
      },
      error: () => {
        this.toastr.error('Erreur lors du chargement des données');
        this.loading.set(false);
      }
    });
  }
}
