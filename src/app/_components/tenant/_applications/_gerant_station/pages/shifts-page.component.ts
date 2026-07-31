import { Component, signal, computed, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  MatDialogModule,
  MatDialog,
  MatDialogRef,
  MAT_DIALOG_DATA,
} from '@angular/material/dialog';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';
import { AffectationPistoletService } from '../../../../../_shared/services/affectation-pistolet.service';
import { PistoletService } from '../../../../../_shared/services/pistolet.service';
import { EmployeeService } from '../../../../../_shared/services/employee.service';
import {
  AffectationPistolet,
  Pistolet,
  Employee,
} from '../../../../../_shared/api/models';

const C = '#388e3c';

type ApiPerson = { id: number; name: string; telephone?: string };

type Shift = AffectationPistolet & {
  _pistolet?: Pistolet;
  _employee?: Employee;
  _ecart: number | null;
  _dureeMin: number | null;
  // Champs enrichis retournés par l'API
  pistolet?: {
    id: number;
    libelle: string;
    hydrocarbure?: { libelle: string };
  };
  employee?: {
    id: number;
    name: string;
    telephone?: string;
    post?: { libelle: string };
  };
  created_by?: ApiPerson;
  updated_by?: ApiPerson;
  montant_creance_payer?: number | null;
  total_litre_creance?: number | null;
};

interface AffectDialogData {
  pistolet: Pistolet;
  employees: Employee[];
}

interface ShiftDetailData {
  shift: Shift;
}

interface PistoletDetailData {
  pistolet: Pistolet;
  shifts: Shift[];
}

// ─── Dialog résumé pistolet ───────────────────────────────────────────────────
@Component({
  selector: 'app-pistolet-detail-dialog',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatButtonModule, MatDialogModule],
  template: `
<div class="pd">

  <!-- ── Banner ─────────────────────────────────────────────────────── -->
  <div class="pd-banner" [class.has-active]="shiftsActifs > 0">
    <button class="pd-close" (click)="close()"><mat-icon>close</mat-icon></button>

    <div class="pd-banner-top">
      <div class="pd-pist-icon"><mat-icon>speed</mat-icon></div>
      <div class="pd-banner-text">
        <div class="pd-pist-name">{{ data.pistolet.libelle }}</div>
        <div class="pd-banner-sub">
          <span class="pd-prod-badge">{{ data.pistolet.hydrocarbure?.libelle ?? '—' }}</span>
          @if (shiftsActifs > 0) {
            <span class="pd-chip-live"><span class="pd-pulse"></span>En cours</span>
          }
          <span class="pd-shifts-count">{{ data.shifts.length }} shift(s)</span>
        </div>
      </div>
    </div>

    <!-- Résumé KPIs -->
    <div class="pd-kpi-row">
      <div class="pd-kpi">
        <div class="pd-kpi-val">{{ fmt(totalLitres, 1) }} L</div>
        <div class="pd-kpi-lbl">Total litres</div>
      </div>
      <div class="pd-kpi-sep"></div>
      <div class="pd-kpi">
        <div class="pd-kpi-val">{{ fmt(totalMontantRecu) }}</div>
        <div class="pd-kpi-lbl">Montant reçu (GNF)</div>
      </div>
      <div class="pd-kpi-sep"></div>
      <div class="pd-kpi">
        <div class="pd-kpi-val" [class.kpi-pos]="totalEcart > 0" [class.kpi-neg]="totalEcart < 0">
          {{ totalEcart > 0 ? '+' : '' }}{{ fmt(totalEcart) }}
        </div>
        <div class="pd-kpi-lbl">Écart total (GNF)</div>
      </div>
      <div class="pd-kpi-sep"></div>
      <div class="pd-kpi">
        <div class="pd-kpi-val pd-kpi-warn">{{ fmt(totalCreances) }}</div>
        <div class="pd-kpi-lbl">Créances (GNF)</div>
      </div>
      <div class="pd-kpi-sep"></div>
      <div class="pd-kpi">
        <div class="pd-kpi-val pd-kpi-ok">{{ fmt(totalCreancesPaye) }}</div>
        <div class="pd-kpi-lbl">Créances réglées</div>
      </div>
    </div>
  </div>

  <!-- ── Corps – liste des shifts ───────────────────────────────────── -->
  <div class="pd-body">

    @if (!data.shifts.length) {
      <div class="pd-empty">
        <mat-icon>inbox</mat-icon>
        <span>Aucun shift enregistré pour ce pistolet</span>
      </div>
    }

    @for (s of data.shifts; track s.id) {
      <div class="pd-shift" [class.pd-shift-active]="s.is_active">

        <!-- Entête shift -->
        <div class="pd-sh-head">
          <div class="pd-emp-row">
            <div class="pd-emp-av">{{ initials(empName(s)) }}</div>
            <div class="pd-emp-info">
              <div class="pd-emp-name">{{ empName(s) }}</div>
              @if (empTel(s)) {
                <div class="pd-emp-tel"><mat-icon>phone</mat-icon>{{ empTel(s) }}</div>
              }
            </div>
          </div>
          <div class="pd-sh-meta">
            <span class="pd-sh-date">{{ s.created_at }}</span>
            @if (s.is_active) {
              <span class="pd-chip-encours"><mat-icon>circle</mat-icon>En cours</span>
            } @else {
              <span class="pd-chip-cloture"><mat-icon>check_circle</mat-icon>Clôturé</span>
            }
            <span class="pd-sh-id">#{{ s.id }}</span>
          </div>
        </div>

        <!-- Relevé compteur -->
        <div class="pd-idx-row">
          <div class="pd-idx-blk">
            <div class="pd-idx-lbl">Index ouverture</div>
            <div class="pd-idx-val open">{{ fmt(s.index_ouverture, 1) }}</div>
          </div>
          <mat-icon class="pd-arr">east</mat-icon>
          <div class="pd-idx-blk">
            <div class="pd-idx-lbl">Index fermeture</div>
            <div class="pd-idx-val close">{{ s.index_fermeture != null ? fmt(s.index_fermeture, 1) : '—' }}</div>
          </div>
          <div class="pd-idx-sep"></div>
          <div class="pd-idx-blk">
            <div class="pd-idx-lbl">Prix/L</div>
            <div class="pd-idx-val">{{ fmt(s.prix_vente_jour ?? 0) }} GNF</div>
          </div>
        </div>

        <!-- Métriques financières -->
        <div class="pd-metrics">
          <div class="pd-m">
            <div class="pd-m-lbl">Litres vendus</div>
            <div class="pd-m-val">{{ fmt(s.litre_vendu ?? 0, 1) }} L</div>
          </div>
          <div class="pd-m">
            <div class="pd-m-lbl">Litres retournés</div>
            <div class="pd-m-val">{{ fmt(s.litre_retouner ?? 0, 1) }} L</div>
          </div>
          <div class="pd-m">
            <div class="pd-m-lbl">Litres créance</div>
            <div class="pd-m-val warn">{{ fmt(s.total_litre_creance ?? 0, 1) }} L</div>
          </div>
          <div class="pd-m">
            <div class="pd-m-lbl">Montant attendu</div>
            <div class="pd-m-val">{{ fmt(s.montant_attentu ?? 0) }} GNF</div>
          </div>
          <div class="pd-m">
            <div class="pd-m-lbl">Montant reçu</div>
            <div class="pd-m-val success">{{ fmt(s.montant_recu ?? 0) }} GNF</div>
          </div>
          <div class="pd-m" [class.pd-m-danger]="ecart(s) < 0">
            <div class="pd-m-lbl">Écart de caisse</div>
            <div class="pd-m-val" [class.pos]="ecart(s) > 0" [class.danger]="ecart(s) < 0">
              {{ ecart(s) > 0 ? '+' : '' }}{{ fmt(ecart(s)) }} GNF
            </div>
          </div>
          <div class="pd-m">
            <div class="pd-m-lbl">Créances réglées</div>
            <div class="pd-m-val">{{ fmt(s.montant_creance_payer ?? 0) }} GNF</div>
          </div>
        </div>

        <!-- Créances -->
        @if (s.creances?.length) {
          <div class="pd-creances">
            <div class="pd-cr-header">
              <mat-icon>receipt_long</mat-icon>
              Créances ({{ s.creances!.length }})
              <span class="pd-cr-total-chip">
                {{ fmt(totalCreancesShift(s)) }} GNF
              </span>
            </div>
            @for (cr of s.creances!; track cr.id) {
              <div class="pd-creance-card">
                <div class="pd-cr-top">
                  <div class="pd-cr-client">
                    <mat-icon>person_outline</mat-icon>
                    Client #{{ cr.client_id }}
                    <span class="pd-cr-date">{{ cr.date_creance }}</span>
                  </div>
                  <div class="pd-cr-amounts">
                    <span class="pd-cr-chip red">{{ fmt(cr.montant) }} GNF</span>
                    <span class="pd-cr-chip blue">{{ fmt(cr.total_litre, 1) }} L</span>
                  </div>
                </div>
                @if (cr.paiements?.length) {
                  <div class="pd-paiements">
                    @for (p of cr.paiements!; track p.id) {
                      <div class="pd-pay-row">
                        <mat-icon class="pd-pay-ic">payments</mat-icon>
                        <span class="pd-pay-ref">{{ p.reference }}</span>
                        <span class="pd-pay-mode">{{ p.mode_paiement ?? '—' }}</span>
                        <span class="pd-pay-amt">{{ fmt(p.montant) }} GNF</span>
                        @if (p.commentaire) {
                          <span class="pd-pay-cmt">{{ p.commentaire }}</span>
                        }
                      </div>
                    }
                  </div>
                } @else {
                  <div class="pd-no-pay">Aucun paiement enregistré</div>
                }
              </div>
            }
          </div>
        }

        <!-- Commentaire -->
        @if (s.commentaire) {
          <div class="pd-comment">
            <mat-icon>chat_bubble_outline</mat-icon>{{ s.commentaire }}
          </div>
        }

        <!-- Traçabilité shift -->
        <div class="pd-audit-row">
          <div class="pd-audit-item">
            <mat-icon class="pd-aud-ic open">login</mat-icon>
            <div>
              <div class="pd-aud-lbl">Shift ouvert</div>
              <div class="pd-aud-val">{{ s.created_at }}</div>
              @if (s.created_by) {
                <div class="pd-aud-by">par {{ s.created_by.name }}</div>
              }
            </div>
          </div>
          @if (!s.is_active) {
            <div class="pd-audit-item">
              <mat-icon class="pd-aud-ic close">logout</mat-icon>
              <div>
                <div class="pd-aud-lbl">Shift clôturé</div>
                <div class="pd-aud-val">{{ s.updated_at }}</div>
                @if (s.updated_by) {
                  <div class="pd-aud-by">par {{ s.updated_by.name }}</div>
                }
              </div>
            </div>
          }
        </div>

      </div>
    }
  </div>
</div>
  `,
  styles: [`
    .pd { display: flex; flex-direction: column; width: 860px; max-width: 100%; max-height: 90vh; overflow: hidden; }

    /* ── Banner ─────────────────────────────────────────────────────── */
    .pd-banner {
      background: linear-gradient(135deg, #1b5e20 0%, #2e7d32 55%, #388e3c 100%);
      padding: 1.5rem 1.5rem 1.25rem; color: #fff; position: relative; flex-shrink: 0;
    }
    .pd-banner.has-active {
      background: linear-gradient(135deg, #1a237e 0%, #1565c0 55%, #1976d2 100%);
    }
    .pd-close {
      position: absolute; top: 1rem; right: 1rem;
      width: 34px; height: 34px; border-radius: 50%; border: none; cursor: pointer;
      background: rgba(255,255,255,.15); color: #fff;
      display: flex; align-items: center; justify-content: center;
      &:hover { background: rgba(255,255,255,.25); }
      mat-icon { font-size: 18px; width: 18px; height: 18px; }
    }
    .pd-banner-top { display: flex; align-items: center; gap: 1rem; margin-bottom: 1.25rem; }
    .pd-pist-icon {
      width: 52px; height: 52px; border-radius: 16px; background: rgba(255,255,255,.2); flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
      mat-icon { font-size: 28px; width: 28px; height: 28px; color: #fff; }
    }
    .pd-pist-name { font-size: 1.15rem; font-weight: 800; color: #fff; }
    .pd-banner-sub { display: flex; align-items: center; gap: 8px; margin-top: 5px; flex-wrap: wrap; }
    .pd-prod-badge {
      background: rgba(255,255,255,.2); color: #fff; border-radius: 100px;
      font-size: .65rem; font-weight: 700; padding: 2px 10px; text-transform: uppercase; letter-spacing: .5px;
    }
    .pd-chip-live {
      display: inline-flex; align-items: center; gap: 5px;
      background: rgba(255,255,255,.18); color: #fff; border-radius: 100px;
      font-size: .68rem; font-weight: 700; padding: 3px 10px;
    }
    .pd-pulse {
      width: 7px; height: 7px; border-radius: 50%; background: #4ade80;
      animation: pdPulse 1.5s ease-in-out infinite;
    }
    @keyframes pdPulse {
      0%, 100% { box-shadow: 0 0 0 0 rgba(74,222,128,.5); }
      50% { box-shadow: 0 0 0 5px rgba(74,222,128,0); }
    }
    .pd-shifts-count { color: rgba(255,255,255,.6); font-size: .72rem; font-weight: 600; }

    /* KPI bar */
    .pd-kpi-row {
      display: flex; gap: 0; background: rgba(0,0,0,.2); border-radius: 12px; overflow: hidden; flex-wrap: wrap;
    }
    .pd-kpi { flex: 1; min-width: 100px; padding: .75rem .875rem; text-align: center; }
    .pd-kpi-sep { width: 1px; background: rgba(255,255,255,.1); flex-shrink: 0; }
    .pd-kpi-val { font-size: 1rem; font-weight: 800; color: #fff; line-height: 1.2; white-space: nowrap; }
    .pd-kpi-lbl { font-size: .58rem; color: rgba(255,255,255,.6); margin-top: 3px; font-weight: 500; white-space: nowrap; }
    .kpi-pos { color: #86efac !important; }
    .kpi-neg { color: #fca5a5 !important; }
    .pd-kpi-warn { color: #fde68a !important; }
    .pd-kpi-ok   { color: #6ee7b7 !important; }

    /* ── Corps ──────────────────────────────────────────────────────── */
    .pd-body {
      flex: 1; overflow-y: auto; padding: 1rem 1.25rem; display: flex; flex-direction: column; gap: 1rem;
    }
    .pd-empty {
      display: flex; align-items: center; gap: 10px; color: #94a3b8;
      padding: 2rem; justify-content: center;
      mat-icon { font-size: 28px; width: 28px; height: 28px; }
    }

    /* ── Shift card ─────────────────────────────────────────────────── */
    .pd-shift {
      background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px;
      overflow: hidden; display: flex; flex-direction: column; gap: 0;
    }
    .pd-shift-active {
      border-color: #93c5fd; background: #f0f9ff;
    }

    /* Entête shift */
    .pd-sh-head {
      display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px;
      padding: .875rem 1rem; border-bottom: 1px solid #e2e8f0; background: #fff;
    }
    .pd-emp-row { display: flex; align-items: center; gap: .75rem; }
    .pd-emp-av {
      width: 40px; height: 40px; border-radius: 50%;
      background: #dcfce7; color: #15803d; font-size: .82rem; font-weight: 800;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    }
    .pd-shift-active .pd-emp-av { background: #dbeafe; color: #1d4ed8; }
    .pd-emp-name { font-size: .875rem; font-weight: 700; color: #0f172a; }
    .pd-emp-tel {
      display: flex; align-items: center; gap: 3px; color: #64748b; font-size: .72rem;
      mat-icon { font-size: 12px; width: 12px; height: 12px; }
    }
    .pd-sh-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .pd-sh-date { font-size: .72rem; color: #64748b; }
    .pd-sh-id { font-size: .68rem; color: #94a3b8; font-weight: 600; }
    .pd-chip-encours {
      display: inline-flex; align-items: center; gap: 3px;
      background: #dcfce7; color: #15803d; border-radius: 100px;
      font-size: .65rem; font-weight: 700; padding: 2px 8px;
      mat-icon { font-size: 9px; width: 9px; height: 9px; }
    }
    .pd-chip-cloture {
      display: inline-flex; align-items: center; gap: 3px;
      background: #f1f5f9; color: #64748b; border-radius: 100px;
      font-size: .65rem; font-weight: 700; padding: 2px 8px;
      mat-icon { font-size: 9px; width: 9px; height: 9px; }
    }

    /* Index compteur */
    .pd-idx-row {
      display: flex; align-items: center; gap: .875rem; padding: .75rem 1rem;
      border-bottom: 1px solid #f1f5f9; background: #fff; flex-wrap: wrap;
    }
    .pd-idx-blk { text-align: center; min-width: 70px; }
    .pd-idx-lbl { font-size: .65rem; color: #94a3b8; font-weight: 500; margin-bottom: 3px; }
    .pd-idx-val { font-size: 1.25rem; font-weight: 800; color: #1e293b; }
    .pd-idx-val.open  { color: #0284c7; }
    .pd-idx-val.close { color: #dc2626; }
    .pd-arr { color: #cbd5e1; font-size: 18px; width: 18px; height: 18px; }
    .pd-idx-sep { width: 1px; background: #e2e8f0; height: 36px; margin: 0 .25rem; }

    /* Métriques */
    .pd-metrics {
      display: grid; grid-template-columns: repeat(4, 1fr); gap: .5rem; padding: .75rem 1rem;
      border-bottom: 1px solid #f1f5f9;
    }
    .pd-m {
      background: #fff; border: 1px solid #e2e8f0; border-radius: 9px; padding: .625rem .75rem;
    }
    .pd-m-danger { border-color: #fecaca; background: #fff5f5; }
    .pd-m-lbl { font-size: .62rem; color: #94a3b8; font-weight: 500; margin-bottom: 3px; }
    .pd-m-val { font-size: .82rem; font-weight: 700; color: #1e293b; }
    .pd-m-val.success { color: #15803d; }
    .pd-m-val.warn    { color: #d97706; }
    .pd-m-val.danger  { color: #dc2626; }
    .pd-m-val.pos     { color: #16a34a; }

    /* Créances */
    .pd-creances { padding: .75rem 1rem; border-bottom: 1px solid #f1f5f9; }
    .pd-cr-header {
      display: flex; align-items: center; gap: 6px;
      font-size: .75rem; font-weight: 700; color: #64748b;
      text-transform: uppercase; letter-spacing: .04em; margin-bottom: .625rem;
      mat-icon { font-size: 15px; width: 15px; height: 15px; color: #ef4444; }
    }
    .pd-cr-total-chip {
      margin-left: auto; background: #fee2e2; color: #dc2626;
      border-radius: 100px; font-size: .65rem; font-weight: 700; padding: 2px 8px;
    }
    .pd-creance-card {
      background: #fff; border: 1px solid #fecaca; border-left: 3px solid #ef4444;
      border-radius: 8px; padding: .625rem .75rem; margin-bottom: .5rem;
    }
    .pd-creance-card:last-child { margin-bottom: 0; }
    .pd-cr-top { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px; margin-bottom: .375rem; }
    .pd-cr-client {
      display: flex; align-items: center; gap: 5px; font-size: .78rem; font-weight: 700; color: #1e293b;
      mat-icon { font-size: 14px; width: 14px; height: 14px; color: #94a3b8; }
    }
    .pd-cr-date { color: #94a3b8; font-size: .68rem; font-weight: 400; margin-left: 4px; }
    .pd-cr-amounts { display: flex; gap: 5px; }
    .pd-cr-chip {
      border-radius: 100px; font-size: .65rem; font-weight: 700; padding: 2px 8px;
      &.red  { background: #fee2e2; color: #dc2626; }
      &.blue { background: #dbeafe; color: #1d4ed8; }
    }
    .pd-paiements { border-top: 1px solid #fecaca; padding-top: .375rem; display: flex; flex-direction: column; gap: 3px; }
    .pd-pay-row { display: flex; align-items: center; gap: 7px; font-size: .72rem; color: #475569; }
    .pd-pay-ic  { font-size: 13px; width: 13px; height: 13px; color: #22c55e; flex-shrink: 0; }
    .pd-pay-ref { font-weight: 700; color: #0f172a; }
    .pd-pay-mode { color: #64748b; font-size: .68rem; background: #f1f5f9; padding: 1px 6px; border-radius: 4px; }
    .pd-pay-amt { font-weight: 700; color: #15803d; margin-left: auto; }
    .pd-pay-cmt { color: #94a3b8; font-style: italic; font-size: .68rem; }
    .pd-no-pay { font-size: .72rem; color: #94a3b8; font-style: italic; padding-top: .25rem; }

    /* Commentaire */
    .pd-comment {
      display: flex; align-items: flex-start; gap: 6px;
      margin: 0 1rem .625rem; background: #fffbeb; border: 1px solid #fde68a;
      border-radius: 8px; padding: .625rem .75rem;
      font-size: .78rem; color: #78350f; font-style: italic;
      mat-icon { font-size: 15px; width: 15px; height: 15px; color: #d97706; flex-shrink: 0; margin-top: 1px; }
    }

    /* Traçabilité */
    .pd-audit-row {
      display: flex; gap: 1.5rem; flex-wrap: wrap;
      padding: .75rem 1rem; background: #f8fafc; border-top: 1px solid #f1f5f9;
    }
    .pd-audit-item { display: flex; align-items: flex-start; gap: .5rem; }
    .pd-aud-ic {
      font-size: 16px; width: 16px; height: 16px; margin-top: 2px; flex-shrink: 0;
      &.open  { color: #22c55e; }
      &.close { color: #ef4444; }
    }
    .pd-aud-lbl { font-size: .68rem; color: #94a3b8; font-weight: 500; }
    .pd-aud-val { font-size: .75rem; color: #1e293b; font-weight: 600; }
    .pd-aud-by  { font-size: .68rem; color: #64748b; }

    /* Responsive */
    @media (max-width: 640px) {
      .pd { width: 100%; }
      .pd-metrics { grid-template-columns: repeat(2, 1fr); }
      .pd-kpi-row { flex-wrap: wrap; }
      .pd-kpi { min-width: 45%; }
    }
  `],
})
export class PistoletDetailDialogComponent {
  readonly dialogRef = inject(MatDialogRef<PistoletDetailDialogComponent>);
  readonly data: PistoletDetailData = inject(MAT_DIALOG_DATA);

  get totalLitres():       number { return this.data.shifts.reduce((s, a) => s + (a.litre_vendu  ?? 0), 0); }
  get totalMontantRecu():  number { return this.data.shifts.reduce((s, a) => s + (a.montant_recu ?? 0), 0); }
  get totalMontantAttendu(): number { return this.data.shifts.reduce((s, a) => s + (a.montant_attentu ?? 0), 0); }
  get totalEcart():        number { return this.totalMontantRecu - this.totalMontantAttendu; }
  get totalCreances():     number {
    return this.data.shifts.reduce((s, a) =>
      s + (a.creances?.reduce((cs, c) => cs + c.montant, 0) ?? 0), 0);
  }
  get totalCreancesPaye(): number { return this.data.shifts.reduce((s, a) => s + (a.montant_creance_payer ?? 0), 0); }
  get shiftsActifs():      number { return this.data.shifts.filter(s => s.is_active).length; }

  ecart(s: Shift):   number { return (s.montant_recu ?? 0) - (s.montant_attentu ?? 0); }
  empName(s: Shift): string { return s.employee?.name ?? s._employee?.name ?? '#' + s.employee_id; }
  empTel(s: Shift):  string { return s.employee?.telephone ?? s._employee?.telephone ?? ''; }
  totalCreancesShift(s: Shift): number {
    if (!s.creances?.length) return 0;
    let t = 0;
    for (const c of s.creances) t += c.montant;
    return t;
  }

  fmt(n: number, dec = 0): string {
    return n.toLocaleString('fr-FR', { maximumFractionDigits: dec });
  }

  initials(name: string): string {
    return name.split(' ').slice(0, 2).map(w => w[0] ?? '').join('').toUpperCase();
  }

  close(): void { this.dialogRef.close(); }
}

// ─── Dialog détail shift ──────────────────────────────────────────────────────
@Component({
  selector: 'app-shift-detail-dialog',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatButtonModule, MatDialogModule],
  template: `
    <div class="sd" [class.sd-closed]="!s.is_active">

      <!-- ── Title bar (Win11 style) ───────────────────────────────────── -->
      <div class="sd-titlebar">
        <div class="sd-titlebar-accent" [class.accent-closed]="!s.is_active"></div>
        <div class="sd-titlebar-inner">
          <div class="sd-tb-icon" [class.icon-closed]="!s.is_active">
            <mat-icon>speed</mat-icon>
          </div>
          <div class="sd-tb-info">
            <div class="sd-tb-title">{{ pistoletName }}</div>
            <div class="sd-tb-meta">
              <span class="sd-pill prod">{{ produitName }}</span>
              <span class="sd-pill" [class.pill-live]="s.is_active" [class.pill-done]="!s.is_active">
                <mat-icon>{{ s.is_active ? 'radio_button_checked' : 'check_circle' }}</mat-icon>
                {{ s.is_active ? 'En cours' : 'Clôturé' }}
              </span>
              <span class="sd-id">Shift #{{ s.id }}</span>
            </div>
          </div>
          <button class="sd-close-btn" (click)="close()">
            <mat-icon>close</mat-icon>
          </button>
        </div>

        <!-- KPI strip -->
        <div class="sd-kpi-strip">
          <div class="sd-kpi-cell">
            <div class="sd-kpi-num">{{ fmt(s.litre_vendu ?? 0, 1) }} <span class="sd-kpi-unit">L</span></div>
            <div class="sd-kpi-lbl">Litres vendus</div>
          </div>
          <div class="sd-kpi-div"></div>
          <div class="sd-kpi-cell">
            <div class="sd-kpi-num">{{ fmt(s.montant_attentu ?? 0) }} <span class="sd-kpi-unit">GNF</span></div>
            <div class="sd-kpi-lbl">Attendu</div>
          </div>
          <div class="sd-kpi-div"></div>
          <div class="sd-kpi-cell">
            <div class="sd-kpi-num success">{{ fmt(s.montant_recu ?? 0) }} <span class="sd-kpi-unit">GNF</span></div>
            <div class="sd-kpi-lbl">Reçu</div>
          </div>
          <div class="sd-kpi-div"></div>
          <div class="sd-kpi-cell">
            <div class="sd-kpi-num" [class.ecart-pos]="ecart > 0" [class.ecart-neg]="ecart < 0" [class.ecart-zero]="ecart === 0">
              {{ ecart > 0 ? '+' : '' }}{{ fmt(ecart) }} <span class="sd-kpi-unit">GNF</span>
            </div>
            <div class="sd-kpi-lbl">Écart caisse</div>
          </div>
          <div class="sd-kpi-div"></div>
          <div class="sd-kpi-cell">
            <div class="sd-kpi-num" [class.solde-ok]="soldeCreances === 0" [class.solde-warn]="soldeCreances > 0">
              {{ fmt(soldeCreances) }} <span class="sd-kpi-unit">GNF</span>
            </div>
            <div class="sd-kpi-lbl">Solde créances</div>
          </div>
        </div>
      </div>

      <!-- ── Body ──────────────────────────────────────────────────────── -->
      <div class="sd-body">

        <!-- Row 1 : Pompiste + Compteur -->
        <div class="sd-row2">

          <!-- Pompiste -->
          <div class="sd-layer">
            <div class="sd-layer-hd">
              <mat-icon class="hd-ic">person</mat-icon>
              <span>Pompiste</span>
            </div>
            <div class="sd-emp">
              <div class="sd-emp-av">{{ initials(employeeName) }}</div>
              <div class="sd-emp-info">
                <div class="sd-emp-name">{{ employeeName }}</div>
                @if (employeeTel) {
                  <div class="sd-emp-tel"><mat-icon>phone</mat-icon>{{ employeeTel }}</div>
                }
                @if (s.employee?.post?.libelle) {
                  <span class="sd-emp-post">{{ s.employee!.post!.libelle }}</span>
                }
              </div>
            </div>
          </div>

          <!-- Compteur -->
          <div class="sd-layer">
            <div class="sd-layer-hd">
              <mat-icon class="hd-ic">speed</mat-icon>
              <span>Relevé compteur</span>
            </div>
            <div class="sd-counter">
              <div class="sd-ctr-blk open">
                <div class="sd-ctr-lbl">Ouverture</div>
                <div class="sd-ctr-val">{{ fmt(s.index_ouverture, 1) }}</div>
              </div>
              <div class="sd-ctr-arr">
                <mat-icon>arrow_forward</mat-icon>
                @if (s.index_fermeture != null) {
                  <div class="sd-ctr-diff">+{{ fmt(s.index_fermeture - s.index_ouverture, 1) }}</div>
                }
              </div>
              <div class="sd-ctr-blk close">
                <div class="sd-ctr-lbl">Fermeture</div>
                <div class="sd-ctr-val">{{ s.index_fermeture != null ? fmt(s.index_fermeture, 1) : '—' }}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Row 2 : Finances -->
        <div class="sd-layer">
          <div class="sd-layer-hd">
            <mat-icon class="hd-ic">bar_chart</mat-icon>
            <span>Détail financier</span>
          </div>
          <div class="sd-fin-grid">
            <div class="sd-fin-tile">
              <div class="sd-fin-lbl">Litres vendus</div>
              <div class="sd-fin-val">{{ fmt(s.litre_vendu ?? 0, 1) }} L</div>
            </div>
            <div class="sd-fin-tile">
              <div class="sd-fin-lbl">Litres retournés</div>
              <div class="sd-fin-val">{{ fmt(s.litre_retouner ?? 0, 1) }} L</div>
            </div>
            <div class="sd-fin-tile warn">
              <div class="sd-fin-lbl">Litres créance</div>
              <div class="sd-fin-val">{{ fmt(s.total_litre_creance ?? 0, 1) }} L</div>
            </div>
            <div class="sd-fin-tile">
              <div class="sd-fin-lbl">Prix / litre</div>
              <div class="sd-fin-val">{{ fmt(s.prix_vente_jour ?? 0) }} GNF</div>
            </div>
            <div class="sd-fin-tile">
              <div class="sd-fin-lbl">Montant attendu</div>
              <div class="sd-fin-val">{{ fmt(s.montant_attentu ?? 0) }} GNF</div>
            </div>
            <div class="sd-fin-tile success">
              <div class="sd-fin-lbl">Montant reçu</div>
              <div class="sd-fin-val">{{ fmt(s.montant_recu ?? 0) }} GNF</div>
            </div>
            @if (montantRetour > 0) {
              <div class="sd-fin-tile">
                <div class="sd-fin-lbl">Valeur retours</div>
                <div class="sd-fin-val" style="color:#1976d2">+{{ fmt(montantRetour) }} GNF</div>
              </div>
            }
            <div class="sd-fin-tile wide" [class.tile-pos]="ecart > 0" [class.tile-neg]="ecart < 0" [class.tile-zero]="ecart === 0">
              <div>
                <div class="sd-fin-lbl">Écart de caisse</div>
                <div class="sd-fin-lbl" style="font-size:.62rem;margin-top:1px">
                  ({{ fmt(s.montant_recu ?? 0) }}{{ montantRetour > 0 ? ' + ' + fmt(montantRetour) + ' retours' : '' }} − {{ fmt(s.montant_attentu ?? 0) }})
                </div>
              </div>
              <div class="sd-fin-val lg">{{ ecart > 0 ? '+' : '' }}{{ fmt(ecart) }} GNF</div>
            </div>
          </div>
        </div>

        <!-- Row 3 : Créances avec solde -->
        @if (s.creances?.length) {
          <div class="sd-layer cr-layer">
            <div class="sd-layer-hd">
              <mat-icon class="hd-ic cr-ic">receipt_long</mat-icon>
              <span>Créances</span>
              <span class="sd-cnt-badge">{{ s.creances!.length }}</span>
              <div class="cr-summary-inline">
                <span class="cr-sum-item">Total&nbsp;<strong>{{ fmt(totalCreances) }}&nbsp;GNF</strong></span>
                <span class="cr-sum-div">·</span>
                <span class="cr-sum-item paid">Réglé&nbsp;<strong>{{ fmt(totalPaieCreances) }}&nbsp;GNF</strong></span>
                <span class="cr-sum-div">·</span>
                <span class="cr-sum-item" [class.solde-due]="soldeCreances > 0" [class.solde-clear]="soldeCreances === 0">
                  Solde&nbsp;<strong>{{ fmt(soldeCreances) }}&nbsp;GNF</strong>
                </span>
              </div>
            </div>

            <!-- Barre de progression globale -->
            @if (totalCreances > 0) {
              <div class="cr-global-prog">
                <div class="cr-prog-track">
                  <div class="cr-prog-fill" [style.width.%]="crProgPct"></div>
                </div>
                <span class="cr-prog-pct">{{ crProgPct }}% réglé</span>
              </div>
            }

            <!-- Cartes créances -->
            @for (cr of s.creances!; track cr.id) {
              <div class="cr-card" [class.cr-solde]="crSolde(cr) === 0" [class.cr-partial]="crSolde(cr) > 0 && crSolde(cr) < cr.montant" [class.cr-unpaid]="crSolde(cr) === cr.montant">
                <!-- En-tête créance -->
                <div class="cr-card-hd">
                  <div class="cr-client">
                    <div class="cr-client-av">
                      <mat-icon>person</mat-icon>
                    </div>
                    <div>
                      <div class="cr-client-name">Client #{{ cr.client_id }}</div>
                      <div class="cr-client-sub">{{ fmt(cr.total_litre, 1) }} L</div>
                    </div>
                  </div>
                  <div class="cr-amounts">
                    <div class="cr-amt-col">
                      <div class="cr-amt-lbl">Initial</div>
                      <div class="cr-amt-val red">{{ fmt(cr.montant) }}</div>
                    </div>
                    <mat-icon class="cr-amt-arr">remove</mat-icon>
                    <div class="cr-amt-col">
                      <div class="cr-amt-lbl">Réglé</div>
                      <div class="cr-amt-val green">{{ fmt(crPaie(cr)) }}</div>
                    </div>
                    <mat-icon class="cr-amt-arr">=</mat-icon>
                    <div class="cr-amt-col">
                      <div class="cr-amt-lbl">Solde</div>
                      <div class="cr-amt-val" [class.val-zero]="crSolde(cr) === 0" [class.val-due]="crSolde(cr) > 0">
                        {{ fmt(crSolde(cr)) }}
                      </div>
                    </div>
                    <span class="cr-status-badge" [class.badge-ok]="crSolde(cr) === 0" [class.badge-part]="crSolde(cr) > 0 && crSolde(cr) < cr.montant" [class.badge-due]="crSolde(cr) === cr.montant">
                      {{ crSolde(cr) === 0 ? 'Soldé' : (crSolde(cr) < cr.montant ? 'Partiel' : 'Impayé') }}
                    </span>
                  </div>
                </div>

                <!-- Mini progress bar par créance -->
                @if (cr.montant > 0) {
                  <div class="cr-mini-prog">
                    <div class="cr-mini-track">
                      <div class="cr-mini-fill" [style.width.%]="crPaiePct(cr)"></div>
                    </div>
                  </div>
                }

                <!-- Paiements -->
                @if (cr.paiements?.length) {
                  <div class="cr-pays">
                    <div class="cr-pays-hd">
                      <mat-icon>payments</mat-icon>Paiements ({{ cr.paiements!.length }})
                    </div>
                    @for (p of cr.paiements!; track p.id) {
                      <div class="cr-pay-row">
                        <div class="cr-pay-dot"></div>
                        <span class="cr-pay-ref">{{ p.reference }}</span>
                        <span class="cr-pay-mode">{{ p.mode_paiement ?? '—' }}</span>
                        @if (p.commentaire) {
                          <span class="cr-pay-cmt">{{ p.commentaire }}</span>
                        }
                        <span class="cr-pay-amt">{{ fmt(p.montant) }} GNF</span>
                      </div>
                    }
                  </div>
                } @else {
                  <div class="cr-no-pay">
                    <mat-icon>info_outline</mat-icon>Aucun paiement enregistré
                  </div>
                }
              </div>
            }
          </div>
        }

        <!-- Commentaire -->
        @if (s.commentaire) {
          <div class="sd-layer">
            <div class="sd-layer-hd">
              <mat-icon class="hd-ic">chat_bubble_outline</mat-icon>
              <span>Commentaire</span>
            </div>
            <div class="sd-comment">{{ s.commentaire }}</div>
          </div>
        }

        <!-- Traçabilité -->
        <div class="sd-layer">
          <div class="sd-layer-hd">
            <mat-icon class="hd-ic">manage_history</mat-icon>
            <span>Traçabilité</span>
          </div>
          <div class="sd-timeline">
            <div class="sd-tl-item">
              <div class="sd-tl-node open">
                <mat-icon>play_circle</mat-icon>
              </div>
              <div class="sd-tl-line"></div>
              <div class="sd-tl-content">
                <div class="sd-tl-title">Shift ouvert</div>
                <div class="sd-tl-dt">{{ s.created_at }}</div>
                @if (s.created_by) {
                  <div class="sd-tl-by">par <strong>{{ s.created_by.name }}</strong></div>
                }
              </div>
            </div>
            @if (!s.is_active) {
              <div class="sd-tl-item">
                <div class="sd-tl-node close">
                  <mat-icon>check_circle</mat-icon>
                </div>
                <div class="sd-tl-content">
                  <div class="sd-tl-title">Shift clôturé</div>
                  <div class="sd-tl-dt">{{ s.updated_at }}</div>
                  @if (s.updated_by) {
                    <div class="sd-tl-by">par <strong>{{ s.updated_by.name }}</strong></div>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      /* ── Root ── */
      .sd {
        display: flex;
        flex-direction: column;
        width: 860px;
        max-width: 100%;
        max-height: 90vh;
        overflow: hidden;
        background: #f3f3f3;
        border-radius: 12px;
        font-family: 'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif;
      }

      /* ── Title bar ── */
      .sd-titlebar {
        background: #ffffff;
        border-bottom: 1px solid #e0e0e0;
        flex-shrink: 0;
        box-shadow: 0 1px 3px rgba(0,0,0,.06);
      }
      .sd-titlebar-accent {
        height: 3px;
        background: linear-gradient(90deg, #107c10 0%, #0e7a0e 60%, #6ccb5f 100%);
        border-radius: 12px 12px 0 0;
      }
      .sd-titlebar-accent.accent-closed {
        background: linear-gradient(90deg, #1a1a2e 0%, #2d2d44 100%);
      }
      .sd-titlebar-inner {
        display: flex;
        align-items: center;
        gap: .875rem;
        padding: .875rem 1rem .75rem;
      }
      .sd-tb-icon {
        width: 44px;
        height: 44px;
        border-radius: 11px;
        background: #e6f4ea;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        mat-icon {
          font-size: 24px; width: 24px; height: 24px;
          color: #107c10;
        }
      }
      .sd-tb-icon.icon-closed {
        background: #f1f3f5;
        mat-icon { color: #5a5a6e; }
      }
      .sd-tb-info { flex: 1; min-width: 0; }
      .sd-tb-title {
        font-size: 1.05rem;
        font-weight: 700;
        color: #1a1a1a;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .sd-tb-meta {
        display: flex; align-items: center; gap: 6px; margin-top: 4px; flex-wrap: wrap;
      }
      .sd-pill {
        display: inline-flex; align-items: center; gap: 3px;
        border-radius: 100px; font-size: .65rem; font-weight: 600;
        padding: 2px 9px; border: 1px solid transparent;
        &.prod { background: #f0f0f0; color: #444; border-color: #d8d8d8; }
        &.pill-live { background: #e6f4ea; color: #107c10; border-color: #b7dfb8; }
        &.pill-done { background: #f5f5f5; color: #666; border-color: #d0d0d0; }
        mat-icon { font-size: 10px; width: 10px; height: 10px; }
      }
      .sd-id { font-size: .7rem; color: #9e9e9e; font-weight: 500; }
      .sd-close-btn {
        width: 32px; height: 32px; border-radius: 8px;
        border: none; cursor: pointer;
        background: transparent; color: #616161;
        display: flex; align-items: center; justify-content: center;
        flex-shrink: 0; transition: background .12s;
        &:hover { background: #f0f0f0; }
        mat-icon { font-size: 18px; width: 18px; height: 18px; }
      }

      /* KPI strip */
      .sd-kpi-strip {
        display: flex; align-items: stretch;
        border-top: 1px solid #ececec;
        background: #fafafa;
      }
      .sd-kpi-cell {
        flex: 1; padding: .625rem .75rem; text-align: center; min-width: 100px;
      }
      .sd-kpi-div {
        width: 1px; background: #ececec; flex-shrink: 0;
      }
      .sd-kpi-num {
        font-size: .95rem; font-weight: 700; color: #1a1a1a; line-height: 1.2;
        &.success { color: #107c10; }
        &.ecart-pos { color: #107c10; }
        &.ecart-neg { color: #d32f2f; }
        &.ecart-zero { color: #757575; }
        &.solde-ok { color: #107c10; }
        &.solde-warn { color: #e65100; }
      }
      .sd-kpi-unit {
        font-size: .62rem; font-weight: 500; color: #9e9e9e;
      }
      .sd-kpi-lbl {
        font-size: .6rem; color: #9e9e9e; font-weight: 500; margin-top: 2px;
        white-space: nowrap;
      }

      /* ── Body ── */
      .sd-body {
        flex: 1; overflow-y: auto;
        padding: .875rem 1rem;
        display: flex; flex-direction: column; gap: .75rem;
        background: #f3f3f3;
      }
      .sd-body::-webkit-scrollbar { width: 6px; }
      .sd-body::-webkit-scrollbar-track { background: transparent; }
      .sd-body::-webkit-scrollbar-thumb { background: #d0d0d0; border-radius: 3px; }

      /* ── Layers (Win11 card style) ── */
      .sd-layer {
        background: #ffffff;
        border: 1px solid #e8e8e8;
        border-radius: 10px;
        overflow: hidden;
        box-shadow: 0 1px 2px rgba(0,0,0,.04);
      }
      .sd-layer-hd {
        display: flex; align-items: center; gap: 7px;
        padding: .625rem 1rem;
        border-bottom: 1px solid #f0f0f0;
        background: #fafafa;
        font-size: .72rem; font-weight: 700; color: #424242;
        text-transform: uppercase; letter-spacing: .04em;
      }
      .hd-ic {
        font-size: 15px; width: 15px; height: 15px; color: #107c10;
      }

      /* Row 2 col */
      .sd-row2 { display: grid; grid-template-columns: 1fr 1fr; gap: .75rem; }

      /* Pompiste */
      .sd-emp {
        display: flex; align-items: center; gap: .875rem;
        padding: .875rem 1rem;
      }
      .sd-emp-av {
        width: 46px; height: 46px; border-radius: 23px;
        background: linear-gradient(135deg, #107c10, #2e7d32);
        color: #fff; font-size: .9rem; font-weight: 700;
        display: flex; align-items: center; justify-content: center;
        flex-shrink: 0;
      }
      .sd-emp-name { font-size: .88rem; font-weight: 700; color: #1a1a1a; }
      .sd-emp-tel {
        display: flex; align-items: center; gap: 3px;
        font-size: .72rem; color: #616161; margin-top: 2px;
        mat-icon { font-size: 12px; width: 12px; height: 12px; }
      }
      .sd-emp-post {
        display: inline-block; margin-top: 4px;
        background: #e8f5e9; color: #2e7d32;
        border-radius: 100px; font-size: .6rem; font-weight: 700;
        padding: 1px 8px; text-transform: uppercase; letter-spacing: .3px;
      }

      /* Compteur */
      .sd-counter {
        display: flex; align-items: center; gap: .625rem;
        padding: .875rem 1rem; justify-content: center;
      }
      .sd-ctr-blk {
        text-align: center; flex: 1;
        background: #f5f5f5; border-radius: 8px; padding: .625rem;
        border: 1px solid #ebebeb;
        &.open  { border-top: 2px solid #1976d2; }
        &.close { border-top: 2px solid #d32f2f; }
      }
      .sd-ctr-lbl { font-size: .62rem; color: #9e9e9e; font-weight: 500; margin-bottom: 3px; }
      .sd-ctr-val { font-size: 1.15rem; font-weight: 800; color: #1a1a1a; }
      .sd-ctr-arr {
        display: flex; flex-direction: column; align-items: center; gap: 2px;
        color: #bdbdbd;
        mat-icon { font-size: 18px; width: 18px; height: 18px; }
      }
      .sd-ctr-diff {
        font-size: .62rem; font-weight: 700; color: #2e7d32;
        background: #e8f5e9; border-radius: 100px; padding: 1px 6px;
      }

      /* Finance grid */
      .sd-fin-grid {
        display: grid; grid-template-columns: repeat(3, 1fr); gap: 1px;
        background: #f0f0f0; /* gap color via background on parent */
      }
      .sd-fin-tile {
        background: #fff; padding: .75rem 1rem;
        &.warn .sd-fin-val { color: #e65100; }
        &.success .sd-fin-val { color: #2e7d32; }
        &.wide { grid-column: span 3; display: flex; align-items: center; justify-content: space-between; }
        &.tile-pos { background: #f0faf0; }
        &.tile-pos .sd-fin-val { color: #2e7d32; }
        &.tile-neg { background: #fff5f5; }
        &.tile-neg .sd-fin-val { color: #d32f2f; }
        &.tile-zero { background: #fafafa; }
        &.tile-zero .sd-fin-val { color: #757575; }
      }
      .sd-fin-lbl { font-size: .68rem; color: #9e9e9e; font-weight: 500; margin-bottom: 3px; }
      .sd-fin-val { font-size: .88rem; font-weight: 700; color: #1a1a1a; }
      .sd-fin-val.lg { font-size: 1rem; }

      /* ── Créances section ── */
      .cr-layer { border-color: #ffd7cc; }
      .cr-ic { color: #d32f2f !important; }
      .sd-cnt-badge {
        background: #fde9e4; color: #d32f2f;
        border-radius: 100px; font-size: .6rem; font-weight: 700;
        padding: 1px 7px;
      }
      .cr-summary-inline {
        margin-left: auto; display: flex; align-items: center; gap: 6px;
        font-size: .7rem; color: #757575;
      }
      .cr-sum-div { color: #bdbdbd; }
      .cr-sum-item {
        strong { font-weight: 700; color: #1a1a1a; }
        &.paid strong { color: #2e7d32; }
        &.solde-due strong { color: #e65100; }
        &.solde-clear strong { color: #2e7d32; }
      }

      /* Créances global progress */
      .cr-global-prog {
        display: flex; align-items: center; gap: .625rem;
        padding: .5rem 1rem;
        border-bottom: 1px solid #fef0ed;
        background: #fffbfa;
      }
      .cr-prog-track {
        flex: 1; height: 6px; border-radius: 3px; background: #fde9e4; overflow: hidden;
      }
      .cr-prog-fill {
        height: 100%; border-radius: 3px;
        background: linear-gradient(90deg, #2e7d32, #66bb6a);
        transition: width .4s ease;
      }
      .cr-prog-pct { font-size: .68rem; font-weight: 700; color: #2e7d32; white-space: nowrap; }

      /* Créance cards */
      .cr-card {
        margin: .5rem .75rem .25rem;
        border: 1px solid #f5c6b9;
        border-radius: 8px;
        overflow: hidden;
        background: #fff;
        &:last-of-type { margin-bottom: .75rem; }
        &.cr-solde   { border-color: #b7dfb8; }
        &.cr-partial { border-color: #ffe082; }
        &.cr-unpaid  { border-color: #f5c6b9; }
      }
      .cr-card-hd {
        display: flex; align-items: center; gap: .75rem;
        padding: .625rem .875rem; background: #fafafa;
        border-bottom: 1px solid #f5f5f5; flex-wrap: wrap;
      }
      .cr-client {
        display: flex; align-items: center; gap: .5rem; flex-shrink: 0;
      }
      .cr-client-av {
        width: 30px; height: 30px; border-radius: 50%;
        background: #fde9e4; display: flex; align-items: center; justify-content: center;
        mat-icon { font-size: 16px; width: 16px; height: 16px; color: #d32f2f; }
      }
      .cr-client-name { font-size: .8rem; font-weight: 700; color: #1a1a1a; }
      .cr-client-sub  { font-size: .68rem; color: #9e9e9e; }
      .cr-amounts {
        display: flex; align-items: center; gap: 6px; margin-left: auto; flex-wrap: wrap;
      }
      .cr-amt-col { text-align: center; min-width: 72px; }
      .cr-amt-lbl { font-size: .6rem; color: #9e9e9e; font-weight: 500; }
      .cr-amt-val {
        font-size: .88rem; font-weight: 800; color: #1a1a1a;
        &.red   { color: #d32f2f; }
        &.green { color: #2e7d32; }
        &.val-zero { color: #2e7d32; }
        &.val-due  { color: #e65100; }
      }
      .cr-amt-arr {
        font-size: 14px; width: 14px; height: 14px; color: #bdbdbd;
      }
      .cr-status-badge {
        border-radius: 100px; font-size: .62rem; font-weight: 700;
        padding: 2px 9px; white-space: nowrap;
        &.badge-ok   { background: #e8f5e9; color: #2e7d32; }
        &.badge-part { background: #fff8e1; color: #f57f17; }
        &.badge-due  { background: #fde9e4; color: #d32f2f; }
      }

      /* Mini progress bar */
      .cr-mini-prog { padding: 0 .875rem; background: #fff; }
      .cr-mini-track {
        height: 3px; border-radius: 2px; background: #f5e7e4; overflow: hidden; margin: 3px 0;
      }
      .cr-mini-fill {
        height: 100%; border-radius: 2px;
        background: linear-gradient(90deg, #2e7d32, #66bb6a);
      }

      /* Paiements dans créance */
      .cr-pays { padding: .5rem .875rem .625rem; }
      .cr-pays-hd {
        display: flex; align-items: center; gap: 4px;
        font-size: .68rem; font-weight: 700; color: #616161;
        text-transform: uppercase; letter-spacing: .04em; margin-bottom: .375rem;
        mat-icon { font-size: 13px; width: 13px; height: 13px; color: #2e7d32; }
      }
      .cr-pay-row {
        display: flex; align-items: center; gap: 6px;
        padding: .25rem 0; border-bottom: 1px dashed #f5f5f5; font-size: .75rem;
        &:last-child { border-bottom: none; }
      }
      .cr-pay-dot {
        width: 6px; height: 6px; border-radius: 50%;
        background: #2e7d32; flex-shrink: 0;
      }
      .cr-pay-ref  { font-weight: 700; color: #1a1a1a; }
      .cr-pay-mode {
        background: #f5f5f5; color: #616161; border-radius: 4px;
        font-size: .65rem; padding: 1px 6px;
      }
      .cr-pay-cmt  { color: #9e9e9e; font-style: italic; font-size: .68rem; flex: 1; }
      .cr-pay-amt  { margin-left: auto; font-weight: 700; color: #2e7d32; }
      .cr-no-pay {
        display: flex; align-items: center; gap: 5px;
        padding: .5rem .875rem; font-size: .75rem; color: #9e9e9e;
        mat-icon { font-size: 14px; width: 14px; height: 14px; }
      }

      /* Commentaire */
      .sd-comment {
        padding: .75rem 1rem; font-size: .82rem; color: #424242;
        font-style: italic; line-height: 1.5;
        background: #fffde7; border-left: 3px solid #fdd835;
      }

      /* Timeline */
      .sd-timeline { padding: .625rem 1rem .75rem; display: flex; flex-direction: column; gap: 0; }
      .sd-tl-item { display: flex; align-items: flex-start; gap: .75rem; position: relative; }
      .sd-tl-node {
        width: 28px; height: 28px; border-radius: 50%;
        display: flex; align-items: center; justify-content: center;
        flex-shrink: 0; margin-top: 2px;
        &.open  { background: #e8f5e9; mat-icon { color: #2e7d32; font-size: 15px; width: 15px; height: 15px; } }
        &.close { background: #fde9e4; mat-icon { color: #d32f2f; font-size: 15px; width: 15px; height: 15px; } }
      }
      .sd-tl-line {
        position: absolute; left: 13px; top: 30px;
        width: 2px; height: calc(100% + 8px);
        background: #ebebeb;
      }
      .sd-tl-content { padding: .125rem 0 1rem; }
      .sd-tl-title { font-size: .82rem; font-weight: 700; color: #1a1a1a; }
      .sd-tl-dt    { font-size: .72rem; color: #9e9e9e; margin-top: 1px; }
      .sd-tl-by    { font-size: .72rem; color: #616161; margin-top: 2px; strong { color: #1a1a1a; } }

      /* Responsive */
      @media (max-width: 640px) {
        .sd { width: 100%; }
        .sd-row2 { grid-template-columns: 1fr; }
        .sd-fin-grid { grid-template-columns: repeat(2, 1fr); }
        .sd-fin-tile.wide { grid-column: span 2; }
        .sd-kpi-strip { flex-wrap: wrap; }
        .sd-kpi-cell { min-width: 80px; }
        .cr-amounts { justify-content: flex-start; }
        .cr-summary-inline { display: none; }
      }
    `
  ],
})
export class ShiftDetailDialogComponent {
  readonly dialogRef = inject(MatDialogRef<ShiftDetailDialogComponent>);
  readonly data: ShiftDetailData = inject(MAT_DIALOG_DATA);

  get s(): Shift { return this.data.shift; }

  /** Retours de carburant récupérés en valeur (réduit l'écart négatif) */
  get montantRetour(): number {
    return (this.s.litre_retouner ?? 0) * (this.s.prix_vente_jour ?? 0);
  }

  /** Écart = reçu + valeur_retours - attendu */
  get ecart(): number {
    return (this.s.montant_recu ?? 0) + this.montantRetour - (this.s.montant_attentu ?? 0);
  }

  get totalCreances(): number {
    if (!this.s.creances?.length) return 0;
    let t = 0;
    for (const c of this.s.creances) t += c.montant;
    return t;
  }

  get totalPaieCreances(): number {
    if (!this.s.creances?.length) return 0;
    let t = 0;
    for (const c of this.s.creances) t += this.crPaie(c);
    return t;
  }

  get soldeCreances(): number {
    return this.totalCreances - this.totalPaieCreances;
  }

  get crProgPct(): number {
    if (this.totalCreances === 0) return 100;
    return Math.round((this.totalPaieCreances / this.totalCreances) * 100);
  }

  crPaie(cr: any): number {
    if (!cr.paiements?.length) return 0;
    let t = 0;
    for (const p of cr.paiements) t += p.montant;
    return t;
  }

  crSolde(cr: any): number {
    return cr.montant - this.crPaie(cr);
  }

  crPaiePct(cr: any): number {
    if (cr.montant === 0) return 100;
    return Math.min(100, Math.round((this.crPaie(cr) / cr.montant) * 100));
  }

  get pistoletName(): string {
    return this.s.pistolet?.libelle ?? this.s._pistolet?.libelle ?? '#' + this.s.pistolet_id;
  }

  get produitName(): string {
    return this.s.pistolet?.hydrocarbure?.libelle ?? this.s._pistolet?.hydrocarbure?.libelle ?? '—';
  }

  get employeeName(): string {
    return this.s.employee?.name ?? this.s._employee?.name ?? '#' + this.s.employee_id;
  }

  get employeeTel(): string {
    return this.s.employee?.telephone ?? this.s._employee?.telephone ?? '';
  }

  close(): void { this.dialogRef.close(); }

  fmt(n: number, dec = 0): string {
    return n.toLocaleString('fr-FR', { maximumFractionDigits: dec });
  }

  initials(name: string): string {
    return name.split(' ').slice(0, 2).map((w) => w[0] ?? '').join('').toUpperCase();
  }
}
// ─── Dialog d'affectation individuelle ───────────────────────────────────────
@Component({
  selector: 'app-affect-pistolet-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatIconModule,
    MatButtonModule,
    MatDialogModule,
    MatSelectModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  template: `
    <div class="dlg">
      <div class="dlg-header">
        <div class="dlg-icon"><mat-icon>speed</mat-icon></div>
        <div class="dlg-titles">
          <div class="dlg-title">{{ data.pistolet.libelle }}</div>
          <div class="dlg-sub">
            {{ data.pistolet.hydrocarbure?.libelle ?? '—' }}
          </div>
        </div>
        <button class="dlg-close" (click)="cancel()">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <div class="dlg-body">
        <mat-form-field appearance="outline" class="full">
          <mat-label>Pompiste affecté</mat-label>
          <mat-select
            [(ngModel)]="employeeId"
            placeholder="Sélectionner un pompiste…"
          >
            @for (emp of pompistes; track emp.id) {
              <mat-option [value]="emp.id">
                <span class="emp-badge">{{ emp.post?.libelle ?? '—' }}</span>
                {{ emp.name }}
              </mat-option>
            }
          </mat-select>
        </mat-form-field>

        <!-- Index d'ouverture (pré-rempli depuis latest_index) -->
        @if (latestIndex != null) {
          <div class="dlg-idx-info">
            <mat-icon>speed</mat-icon>
            <div class="dlg-idx-info-text">
              <div class="dlg-idx-info-label">Dernier index relevé</div>
              <div class="dlg-idx-info-val">{{ indexDisplay }}</div>
            </div>
            <span class="dlg-idx-info-badge">Auto</span>
          </div>
        }

        <mat-form-field appearance="outline" class="full">
          <mat-label>Index d'ouverture</mat-label>
          <input
            matInput
            type="text"
            inputmode="decimal"
            [value]="indexDisplay"
            placeholder="0.0"
            [disabled]="latestIndex != null"
            (input)="onIndexInput($event)"
            (blur)="onIndexBlur()"
          />
          @if (latestIndex != null) {
            <mat-hint>Pré-rempli depuis le dernier relevé du pistolet</mat-hint>
          }
        </mat-form-field>

        @if (err) {
          <div class="dlg-err"><mat-icon>error_outline</mat-icon>{{ err }}</div>
        }
      </div>

      <div class="dlg-footer">
        <button mat-stroked-button (click)="cancel()" [disabled]="saving">
          Annuler
        </button>
        <button
          mat-raised-button
          class="btn-confirm"
          (click)="confirm()"
          [disabled]="saving"
        >
          @if (saving) {
            <ng-container><mat-icon class="spin">sync</mat-icon> En cours…</ng-container>
          } @else {
            <ng-container><mat-icon>check_circle</mat-icon> Affecter</ng-container>
          }
        </button>
      </div>
    </div>
  `,
  styles: [
    `
      .dlg {
        width: 380px;
        max-width: 100%;
        display: flex;
        flex-direction: column;
      }

      .dlg-header {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        padding: 1.25rem 1.5rem 1rem;
        border-bottom: 1px solid #f1f5f9;
      }
      .dlg-icon {
        width: 42px;
        height: 42px;
        border-radius: 12px;
        background: #e8f5e9;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        mat-icon {
          color: #388e3c;
          font-size: 22px;
          width: 22px;
          height: 22px;
        }
      }
      .dlg-titles {
        flex: 1;
      }
      .dlg-title {
        font-size: 0.95rem;
        font-weight: 700;
        color: #0f172a;
      }
      .dlg-sub {
        font-size: 0.75rem;
        color: #64748b;
        margin-top: 2px;
      }
      .dlg-close {
        border: none;
        background: transparent;
        cursor: pointer;
        width: 32px;
        height: 32px;
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        &:hover {
          background: #f1f5f9;
        }
        mat-icon {
          font-size: 18px;
          width: 18px;
          height: 18px;
          color: #64748b;
        }
      }

      .dlg-body {
        padding: 1.25rem 1.5rem;
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }
      .full {
        width: 100%;
      }
      .emp-badge {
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
      .dlg-err {
        display: flex;
        align-items: center;
        gap: 6px;
        background: #fee2e2;
        color: #dc2626;
        border-radius: 8px;
        padding: 0.625rem 0.875rem;
        font-size: 0.8rem;
        font-weight: 500;
        mat-icon {
          font-size: 16px;
          width: 16px;
          height: 16px;
          flex-shrink: 0;
        }
      }

      .dlg-footer {
        display: flex;
        justify-content: flex-end;
        gap: 0.5rem;
        padding: 0.875rem 1.5rem 1.25rem;
        border-top: 1px solid #f1f5f9;
      }
      .btn-confirm {
        background: #388e3c !important;
        color: #fff !important;
        border-radius: 8px !important;
        display: flex;
        align-items: center;
        gap: 5px;
        mat-icon {
          font-size: 16px;
          width: 16px;
          height: 16px;
        }
      }
      /* Index info banner */
      .dlg-idx-info {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        background: linear-gradient(135deg, #e8f5e9, #f1f8e9);
        border: 1px solid #c8e6c9;
        border-radius: 10px;
        padding: 0.75rem 1rem;
        mat-icon {
          color: #388e3c;
          font-size: 22px;
          width: 22px;
          height: 22px;
          flex-shrink: 0;
        }
      }
      .dlg-idx-info-text {
        flex: 1;
      }
      .dlg-idx-info-label {
        font-size: 0.68rem;
        color: #4caf50;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.4px;
      }
      .dlg-idx-info-val {
        font-size: 1.15rem;
        font-weight: 800;
        color: #1b5e20;
        letter-spacing: 0.5px;
      }
      .dlg-idx-info-badge {
        background: #388e3c;
        color: #fff;
        border-radius: 100px;
        font-size: 0.6rem;
        font-weight: 700;
        padding: 2px 9px;
        letter-spacing: 0.4px;
        text-transform: uppercase;
        flex-shrink: 0;
      }

      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }
      .spin {
        animation: spin 1s linear infinite;
      }
    `,
  ],
})
export class AffectPistoletDialogComponent {
  private readonly affSvc = inject(AffectationPistoletService);
  readonly dialogRef = inject(MatDialogRef<AffectPistoletDialogComponent>);
  readonly data: AffectDialogData = inject(MAT_DIALOG_DATA);

  employeeId: number | null = null;
  index: number | null = null;
  indexDisplay = '';
  err = '';
  saving = false;

  readonly latestIndex: number | null =
    this.data.pistolet.latest_index ?? null;

  constructor() {
    if (this.latestIndex != null) {
      this.index = this.latestIndex;
      this.indexDisplay = this.latestIndex.toLocaleString('fr-FR', {
        maximumFractionDigits: 1,
      });
    }
  }

  onIndexInput(e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    this.indexDisplay = v;
    const clean = v.replace(/\s/g, '').replace(',', '.');
    const n = parseFloat(clean);
    this.index = isNaN(n) ? null : n;
  }

  onIndexBlur(): void {
    if (this.index != null) {
      this.indexDisplay = this.index.toLocaleString('fr-FR', {
        maximumFractionDigits: 1,
      });
    }
  }

  readonly pompistes: Employee[] = (() => {
    const all = this.data.employees;
    const filtered = all.filter((e) =>
      e.post?.libelle?.toLowerCase().includes('pompiste'),
    );
    return filtered.length ? filtered : all;
  })();

  cancel(): void {
    this.dialogRef.close(false);
  }

  confirm(): void {
    if (!this.employeeId) {
      this.err = 'Veuillez sélectionner un pompiste.';
      return;
    }
    if (
      this.index === null ||
      this.index === undefined ||
      String(this.index).trim() === ''
    ) {
      this.err = "Index d'ouverture requis.";
      return;
    }
    this.saving = true;
    this.err = '';
    this.affSvc
      .create({
        employee_id: this.employeeId,
        pistolet_id: this.data.pistolet.id,
        index_ouverture: +this.index,
      })
      .subscribe({
        next: () => this.dialogRef.close(true),
        error: (e: any) => {
          this.err = e?.error?.message || "Erreur lors de l'affectation.";
          this.saving = false;
        },
      });
  }
}

// ─── Page principale ──────────────────────────────────────────────────────────
@Component({
  selector: 'app-shifts-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    MatIconModule,
    MatButtonModule,
    MatProgressBarModule,
    MatTooltipModule,
    MatDialogModule,
  ],
  template: `
    <div class="page">
      <!-- En-tête -->
      <div class="page-header">
        <div class="header-left">
          <div class="header-icon"><mat-icon>schedule</mat-icon></div>
          <div>
            <h1 class="page-title">Gestion des shifts</h1>
            <span class="page-sub">{{ todayLabel }}</span>
          </div>
        </div>
        <div class="header-actions">
          @if (actifs().length) {
            <a
              mat-raised-button
              class="btn-cloturer"
              [routerLink]="['../cloture-shift']"
            >
              <mat-icon>task_alt</mat-icon>
              <span class="btn-txt">Clôturer le shift</span>
            </a>
          }
        </div>
      </div>

      <!-- Chargement -->
      @if (loading()) {
        <mat-progress-bar
          mode="indeterminate"
          color="primary"
        ></mat-progress-bar>
      }

      @if (!loading()) {
        <!-- Stats -->
        <div class="stats-row">
          @for (s of stats(); track s.label) {
            <div class="stat-card">
              <div class="stat-icon" [style.background]="s.color + '1a'">
                <mat-icon [style.color]="s.color">{{ s.icon }}</mat-icon>
              </div>
              <div class="stat-body">
                <div class="stat-value" [style.color]="s.color">
                  {{ s.value }}
                </div>
                <div class="stat-label">{{ s.label }}</div>
              </div>
            </div>
          }
        </div>

        <!-- ── Pistolets ───────────────────────────────────────────────── -->
        <div class="section-block">
          <div class="section-header">
            <div class="section-title-row">
              <mat-icon class="sec-icon">speed</mat-icon>
              <span class="section-title">Pistolets</span>
              @if (actifs().length) {
                <span class="badge-count green"
                  >{{ actifs().length }} actif{{
                    actifs().length > 1 ? 's' : ''
                  }}</span
                >
              }
              @if (libres().length) {
                <span class="badge-count grey"
                  >{{ libres().length }} libre{{
                    libres().length > 1 ? 's' : ''
                  }}</span
                >
              }
            </div>
          </div>

          @if (activePistolets().length === 0) {
            <div class="empty-pist">
              <mat-icon>info_outline</mat-icon>
              <span>Aucun pistolet actif pour cette station.</span>
            </div>
          } @else {
            <div class="pist-grid">
              @for (p of activePistolets(); track p.id) {
                @let shift = activeAffMap().get(p.id);
                @if (shift) {
                  <!-- Pistolet affecté (bloqué) -->
                  <div class="pist-card assigned">
                    <div class="pist-card-top">
                      <div class="pist-name">
                        <mat-icon>speed</mat-icon>{{ p.libelle }}
                      </div>
                      <span class="badge-produit" [ngClass]="prodClass(p)">
                        {{ p.hydrocarbure?.libelle ?? '—' }}
                      </span>
                    </div>
                    <div class="assigned-badge">
                      <span class="pulse-dot"></span>En cours
                    </div>
                    <div class="pist-info">
                      <div class="info-row">
                        <mat-icon class="ic-xs">person</mat-icon>
                        <span>{{
                          shift._employee?.name ?? '#' + shift.employee_id
                        }}</span>
                      </div>
                      <div class="info-row">
                        <mat-icon class="ic-xs">login</mat-icon>
                        <span
                          >Ouvert à {{ shift.created_at.slice(11, 16) }}</span
                        >
                      </div>
                      <div class="info-row">
                        <mat-icon class="ic-xs">trending_up</mat-icon>
                        <span>Index {{ fmt(shift.index_ouverture, 1) }}</span>
                      </div>
                      @if (shift._dureeMin != null) {
                        <div class="info-row">
                          <mat-icon class="ic-xs">timer</mat-icon>
                          <span>{{ dureeLabel(shift._dureeMin) }}</span>
                        </div>
                      }
                    </div>
                    <div class="pist-card-footer">
                      <span class="lock-chip"
                        ><mat-icon>lock</mat-icon>Affecté</span
                      >
                      <div class="pist-card-actions">
                        <button class="btn-voir-sm" (click)="voirDetail(shift)"
                          matTooltip="Détail shift en cours">
                          <mat-icon>open_in_new</mat-icon>
                        </button>
                        <button class="btn-voir-sm btn-hist" (click)="voirPistolet(p)"
                          matTooltip="Historique pistolet">
                          <mat-icon>history</mat-icon>
                        </button>
                      </div>
                    </div>
                  </div>
                } @else {
                  <!-- Pistolet libre -->
                  <div class="pist-card free">
                    <div class="pist-card-top">
                      <div class="pist-name free-name">
                        <mat-icon>speed</mat-icon>{{ p.libelle }}
                      </div>
                      <span class="badge-produit" [ngClass]="prodClass(p)">
                        {{ p.hydrocarbure?.libelle ?? '—' }}
                      </span>
                    </div>
                    <div class="free-state">
                      <mat-icon class="free-icon"
                        >radio_button_unchecked</mat-icon
                      >
                      <span class="free-label">Non affecté</span>
                      @if (pistoletShifts(p.id).length > 0) {
                        <button class="btn-hist-free" (click)="voirPistolet(p)"
                          matTooltip="Voir l'historique">
                          <mat-icon>history</mat-icon>
                          {{ pistoletShifts(p.id).length }}
                        </button>
                      }
                    </div>
                    <button
                      class="btn-affecter"
                      (click)="affecter(p)"
                      [disabled]="loadingAff().has(p.id)"
                    >
                      @if (loadingAff().has(p.id)) {
                        <mat-icon class="spin">sync</mat-icon>
                      } @else {
                        <mat-icon>person_add</mat-icon>
                      }
                      Affecter
                    </button>
                  </div>
                }
              }
            </div>
          }
        </div>

        <!-- ── Filtre + historique ─────────────────────────────────────── -->
        <div class="section-block">
          <div class="toolbar">
            <div class="toolbar-left">
              <mat-icon class="sec-icon">history</mat-icon>
              <span class="section-title">Historique des shifts</span>
            </div>
            <div class="toolbar-right">
              <!-- Plage de dates -->
              <div class="date-range">
                <mat-icon class="ic-cal">calendar_today</mat-icon>
                <input
                  type="date"
                  class="date-input"
                  [value]="dateFrom()"
                  (change)="dateFrom.set(getInputVal($event))"
                />
                <span class="date-sep">→</span>
                <input
                  type="date"
                  class="date-input"
                  [value]="dateTo()"
                  (change)="dateTo.set(getInputVal($event))"
                />
                @if (dateFrom() !== todayYMD() || dateTo() !== todayYMD()) {
                  <button
                    class="btn-reset-date"
                    (click)="resetDates()"
                    matTooltip="Revenir à aujourd'hui"
                  >
                    <mat-icon>today</mat-icon>
                  </button>
                }
              </div>
              <div class="search-box">
                <mat-icon class="ic-search">search</mat-icon>
                <input
                  class="search-input"
                  [(ngModel)]="search"
                  placeholder="Pompiste, pistolet…"
                />
                @if (search) {
                  <button class="search-clear" (click)="search = ''">
                    <mat-icon>close</mat-icon>
                  </button>
                }
              </div>
              <div class="filters">
                @for (f of filterOpts; track f.value) {
                  <button
                    class="filter-btn"
                    [class.active]="filterStatus() === f.value"
                    (click)="filterStatus.set(f.value)"
                  >
                    {{ f.label }}
                  </button>
                }
              </div>
            </div>
            <span class="result-count"
              >{{ filtres().length }} résultat{{
                filtres().length !== 1 ? 's' : ''
              }}</span
            >
          </div>

          <div class="table-wrap">
            <table class="shift-table">
              <thead>
                <tr>
                  <th>Pistolet</th>
                  <th>Produit</th>
                  <th>Pompiste</th>
                  <th>Ouverture</th>
                  <th>Fermeture</th>
                  <th class="num">Index ouv.</th>
                  <th class="num">Index fer.</th>
                  <th class="num">Litres vendus</th>
                  <th class="num">Montant reçu</th>
                  <th class="num">Écart</th>
                  <th class="ctr">Statut</th>
                  <th class="ctr"></th>
                </tr>
              </thead>
              <tbody>
                @if (!filtres().length) {
                  <tr>
                    <td colspan="12" class="empty-row">
                      <mat-icon>inbox</mat-icon>
                      <span>Aucun shift trouvé</span>
                    </td>
                  </tr>
                }
                @for (s of filtres(); track s.id) {
                  <tr
                    [class.row-active]="s.is_active"
                    [class.row-closed]="!s.is_active"
                  >
                    <td>
                      <div class="pist-cell">
                        <mat-icon class="pist-ic">speed</mat-icon>
                        {{ s._pistolet?.libelle ?? '#' + s.pistolet_id }}
                      </div>
                    </td>
                    <td>
                      <span
                        class="badge-produit sm"
                        [ngClass]="prodClass(s._pistolet)"
                      >
                        {{ s._pistolet?.hydrocarbure?.libelle ?? '—' }}
                      </span>
                    </td>
                    <td>
                      <div class="emp-cell">
                        <div class="emp-avatar">
                          {{ initials(s._employee?.name) }}
                        </div>
                        {{ s._employee?.name ?? '#' + s.employee_id }}
                      </div>
                    </td>
                    <td class="dt-cell">{{ s.created_at }}</td>
                    <td class="dt-cell">
                      @if (!s.is_active) {
                        {{ s.updated_at }}
                      } @else {
                        <span class="dash">—</span>
                      }
                    </td>
                    <td class="num">{{ fmt(s.index_ouverture, 1) }}</td>
                    <td class="num">
                      @if (s.index_fermeture != null) {
                        {{ fmt(s.index_fermeture, 1) }}
                      } @else {
                        <span class="dash">—</span>
                      }
                    </td>
                    <td class="num fw">
                      @if (s.litre_vendu != null) {
                        {{ fmt(s.litre_vendu, 1) }} L
                      } @else {
                        <span class="dash">—</span>
                      }
                    </td>
                    <td class="num fw">
                      @if (s.montant_recu != null) {
                        {{ fmt(s.montant_recu) }} GNF
                      } @else {
                        <span class="dash">—</span>
                      }
                    </td>
                    <td class="num">
                      @if (s._ecart != null) {
                        <span [class]="ecartClass(s._ecart)">
                          {{ s._ecart > 0 ? '+' : '' }}{{ fmt(s._ecart) }}
                        </span>
                      } @else {
                        <span class="dash">—</span>
                      }
                    </td>
                    <td class="ctr">
                      @if (s.is_active) {
                        <span class="chip-encours sm"
                          ><mat-icon>circle</mat-icon>En cours</span
                        >
                      } @else {
                        <span class="chip-cloture sm"
                          ><mat-icon>check_circle</mat-icon>Clôturé</span
                        >
                      }
                    </td>
                    <td class="ctr">
                      <button
                        class="btn-voir-row"
                        (click)="voirDetail(s)"
                        matTooltip="Voir détails"
                      >
                        <mat-icon>open_in_new</mat-icon>
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .page {
        padding: 1.25rem;
        max-width: 1300px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: 1.25rem;
      }

      /* ── En-tête ──────────────────────────────────────────────────── */
      .page-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 1rem;
        background: #fff;
        border-radius: 18px;
        padding: 1.25rem 1.5rem;
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.07);
      }
      .header-left {
        display: flex;
        align-items: center;
        gap: 1rem;
      }
      .header-icon {
        width: 52px;
        height: 52px;
        border-radius: 14px;
        background: #e8f5e9;
        display: flex;
        align-items: center;
        justify-content: center;
        mat-icon {
          color: ${C};
          font-size: 26px;
          width: 26px;
          height: 26px;
        }
      }
      .page-title {
        margin: 0;
        font-size: 1.25rem;
        font-weight: 700;
        color: #0f172a;
      }
      .page-sub {
        font-size: 0.8rem;
        color: #64748b;
      }
      .header-actions {
        display: flex;
        gap: 0.5rem;
      }
      .btn-cloturer {
        background: #1565c0 !important;
        color: #fff !important;
        border-radius: 10px !important;
        display: flex;
        align-items: center;
        gap: 6px;
        mat-icon {
          font-size: 18px;
          width: 18px;
          height: 18px;
        }
      }

      /* ── Stats ─────────────────────────────────────────────────────── */
      .stats-row {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 0.875rem;
      }
      .stat-card {
        background: #fff;
        border-radius: 16px;
        padding: 1rem 1.25rem;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.07);
        display: flex;
        align-items: center;
        gap: 0.875rem;
      }
      .stat-icon {
        width: 44px;
        height: 44px;
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        mat-icon {
          font-size: 22px;
          width: 22px;
          height: 22px;
        }
      }
      .stat-value {
        font-size: 1.5rem;
        font-weight: 700;
        line-height: 1;
      }
      .stat-label {
        font-size: 0.72rem;
        color: #64748b;
        margin-top: 3px;
        font-weight: 500;
      }

      /* ── Blocs section ────────────────────────────────────────────── */
      .section-block {
        background: #fff;
        border-radius: 18px;
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.07);
        overflow: hidden;
      }
      .section-header {
        padding: 1rem 1.5rem 0.75rem;
        border-bottom: 1px solid #f1f5f9;
      }
      .section-title-row {
        display: flex;
        align-items: center;
        gap: 0.5rem;
      }
      .sec-icon {
        font-size: 20px;
        width: 20px;
        height: 20px;
        color: ${C};
      }
      .section-title {
        font-size: 0.95rem;
        font-weight: 700;
        color: #0f172a;
      }
      .badge-count {
        font-size: 0.65rem;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 100px;
        &.green {
          background: #dcfce7;
          color: #15803d;
        }
        &.grey {
          background: #f1f5f9;
          color: #64748b;
        }
      }

      /* ── Grille pistolets ─────────────────────────────────────────── */
      .pist-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
        gap: 0.875rem;
        padding: 1rem 1.5rem;
      }

      .pist-card {
        border-radius: 14px;
        padding: 1rem;
        display: flex;
        flex-direction: column;
        gap: 0.625rem;
        border: 2px solid transparent;
        transition: box-shadow 0.15s;
      }

      /* Affecté */
      .pist-card.assigned {
        background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%);
        border-color: #86efac;
      }
      /* Libre */
      .pist-card.free {
        background: #f8fafc;
        border-color: #e2e8f0;
        &:hover {
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
        }
      }

      .pist-card-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }
      .pist-name {
        display: flex;
        align-items: center;
        gap: 5px;
        font-weight: 700;
        font-size: 0.85rem;
        color: #14532d;
        mat-icon {
          font-size: 16px;
          width: 16px;
          height: 16px;
          color: ${C};
        }
      }
      .free-name {
        color: #1e293b;
      }

      .assigned-badge {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 0.72rem;
        font-weight: 700;
        color: #15803d;
      }
      .pulse-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #22c55e;
        flex-shrink: 0;
        animation: pulse 1.6s ease-in-out infinite;
      }
      @keyframes pulse {
        0%,
        100% {
          box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.4);
        }
        50% {
          box-shadow: 0 0 0 5px rgba(34, 197, 94, 0);
        }
      }

      .pist-info {
        display: flex;
        flex-direction: column;
        gap: 3px;
      }
      .info-row {
        display: flex;
        align-items: center;
        gap: 5px;
        font-size: 0.77rem;
        color: #166534;
      }
      .ic-xs {
        font-size: 13px;
        width: 13px;
        height: 13px;
        color: #4ade80;
        flex-shrink: 0;
      }

      .pist-card-footer {
        margin-top: auto;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .pist-card-actions { display: flex; gap: 4px; }
      .btn-voir-sm {
        width: 28px;
        height: 28px;
        border-radius: 8px;
        border: none;
        background: rgba(56, 142, 60, 0.12);
        color: ${C};
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        mat-icon {
          font-size: 15px;
          width: 15px;
          height: 15px;
        }
        &:hover {
          background: rgba(56, 142, 60, 0.22);
        }
        &.btn-hist {
          background: rgba(25, 118, 210, 0.12); color: #1976d2;
          &:hover { background: rgba(25, 118, 210, 0.22); }
        }
      }
      .btn-hist-free {
        display: inline-flex; align-items: center; gap: 3px;
        background: rgba(25,118,210,.08); color: #1976d2; border: none; cursor: pointer;
        border-radius: 8px; padding: 2px 7px; font-size: .7rem; font-weight: 700; margin-left: auto;
        mat-icon { font-size: 13px; width: 13px; height: 13px; }
        &:hover { background: rgba(25,118,210,.16); }
      }
      .lock-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        background: #fef3c7;
        color: #92400e;
        border-radius: 100px;
        font-size: 0.65rem;
        font-weight: 700;
        padding: 2px 9px;
        mat-icon {
          font-size: 11px;
          width: 11px;
          height: 11px;
        }
      }

      .free-state {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 0.5rem 0;
      }
      .free-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
        color: #cbd5e1;
      }
      .free-label {
        font-size: 0.78rem;
        color: #94a3b8;
        font-weight: 500;
      }

      .btn-affecter {
        width: 100%;
        height: 38px;
        border-radius: 10px;
        background: ${C};
        color: #fff;
        border: none;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        font-size: 0.82rem;
        font-weight: 600;
        transition: opacity 0.15s;
        mat-icon {
          font-size: 16px;
          width: 16px;
          height: 16px;
        }
        &:hover:not(:disabled) {
          opacity: 0.88;
        }
        &:disabled {
          opacity: 0.5;
          cursor: default;
        }
      }
      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }
      .spin {
        animation: spin 1s linear infinite;
      }

      .empty-pist {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 1.5rem;
        color: #94a3b8;
        font-size: 0.875rem;
        mat-icon {
          font-size: 20px;
          width: 20px;
          height: 20px;
        }
      }

      /* ── Badges produit ───────────────────────────────────────────── */
      .badge-produit {
        font-size: 0.65rem;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 100px;
        background: #e2e8f0;
        color: #475569;
        white-space: nowrap;
        &.gasoil {
          background: #dbeafe;
          color: #1d4ed8;
        }
        &.petrole {
          background: #fef9c3;
          color: #a16207;
        }
        &.essence {
          background: #ffe4e6;
          color: #be123c;
        }
        &.sm {
          font-size: 0.6rem;
          padding: 1px 6px;
        }
      }

      /* ── Toolbar ──────────────────────────────────────────────────── */
      .toolbar {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        flex-wrap: wrap;
        padding: 0.875rem 1.5rem;
        border-bottom: 1px solid #f1f5f9;
      }
      .toolbar-left {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        flex: 1;
        min-width: 140px;
      }
      .toolbar-right {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        flex-wrap: wrap;
      }

      .date-range {
        display: flex;
        align-items: center;
        gap: 6px;
        background: #f8fafc;
        border: 1.5px solid #e2e8f0;
        border-radius: 10px;
        padding: 0 10px;
        height: 36px;
      }
      .ic-cal {
        font-size: 15px;
        width: 15px;
        height: 15px;
        color: #94a3b8;
        flex-shrink: 0;
      }
      .date-input {
        border: none;
        background: transparent;
        outline: none;
        font-size: 0.8rem;
        color: #0f172a;
        cursor: pointer;
        &::-webkit-calendar-picker-indicator {
          cursor: pointer;
          opacity: 0.5;
        }
      }
      .date-sep {
        font-size: 0.75rem;
        color: #cbd5e1;
      }
      .btn-reset-date {
        border: none;
        background: transparent;
        cursor: pointer;
        padding: 0;
        display: flex;
        align-items: center;
        color: #f97316;
        mat-icon {
          font-size: 16px;
          width: 16px;
          height: 16px;
        }
        &:hover {
          color: #ea580c;
        }
      }
      .search-box {
        display: flex;
        align-items: center;
        gap: 6px;
        background: #f8fafc;
        border: 1.5px solid #e2e8f0;
        border-radius: 10px;
        padding: 0 10px;
        height: 36px;
        min-width: 180px;
        max-width: 280px;
      }
      .ic-search {
        font-size: 17px;
        width: 17px;
        height: 17px;
        color: #94a3b8;
        flex-shrink: 0;
      }
      .search-input {
        border: none;
        background: transparent;
        outline: none;
        flex: 1;
        font-size: 0.82rem;
        color: #0f172a;
        &::placeholder {
          color: #94a3b8;
        }
      }
      .search-clear {
        border: none;
        background: transparent;
        cursor: pointer;
        padding: 0;
        display: flex;
        align-items: center;
        mat-icon {
          font-size: 15px;
          width: 15px;
          height: 15px;
          color: #94a3b8;
        }
      }
      .filters {
        display: flex;
        gap: 4px;
      }
      .filter-btn {
        padding: 0 11px;
        height: 32px;
        border-radius: 8px;
        border: 1.5px solid #e2e8f0;
        background: #f8fafc;
        font-size: 0.75rem;
        font-weight: 500;
        color: #64748b;
        cursor: pointer;
        transition: all 0.15s;
        &.active {
          background: ${C};
          border-color: ${C};
          color: #fff;
        }
        &:hover:not(.active) {
          background: #e8f5e9;
          border-color: #86efac;
          color: #166534;
        }
      }
      .result-count {
        font-size: 0.75rem;
        color: #94a3b8;
        margin-left: auto;
      }

      /* ── Tableau ──────────────────────────────────────────────────── */
      .table-wrap {
        overflow-x: auto;
      }
      .shift-table {
        width: 100%;
        border-collapse: collapse;
        min-width: 900px;
        font-size: 0.82rem;
      }
      .shift-table thead tr {
        background: ${C};
      }
      .shift-table th {
        padding: 10px 12px;
        text-align: left;
        color: rgba(255, 255, 255, 0.9);
        font-size: 0.7rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        white-space: nowrap;
        &.num {
          text-align: right;
        }
        &.ctr {
          text-align: center;
        }
      }
      .shift-table tbody tr {
        border-bottom: 1px solid #f1f5f9;
        transition: background 0.1s;
        &:hover {
          background: #f0fdf4;
        }
        &.row-active {
          background: #f0fdf4;
        }
        &.row-closed:nth-child(even) {
          background: #f8fafc;
        }
      }
      .shift-table td {
        padding: 10px 12px;
        color: #1e293b;
        vertical-align: middle;
        &.num {
          text-align: right;
          font-variant-numeric: tabular-nums;
        }
        &.ctr {
          text-align: center;
        }
      }
      .fw {
        font-weight: 600;
      }
      .dt-cell {
        color: #64748b;
        white-space: nowrap;
        font-size: 0.78rem;
      }
      .dash {
        color: #cbd5e1;
      }

      .pist-cell {
        display: flex;
        align-items: center;
        gap: 5px;
        font-weight: 600;
        mat-icon {
          font-size: 15px;
          width: 15px;
          height: 15px;
          color: ${C};
        }
      }
      .emp-cell {
        display: flex;
        align-items: center;
        gap: 7px;
      }
      .emp-avatar {
        width: 26px;
        height: 26px;
        border-radius: 50%;
        background: #e8f5e9;
        color: ${C};
        font-size: 0.65rem;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .ecart-pos {
        color: #16a34a;
        font-weight: 600;
      }
      .ecart-neg {
        color: #dc2626;
        font-weight: 600;
      }
      .ecart-zero {
        color: #64748b;
      }

      .chip-encours {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        background: #dcfce7;
        color: #15803d;
        border-radius: 100px;
        font-size: 0.72rem;
        font-weight: 700;
        padding: 3px 10px;
        mat-icon {
          font-size: 10px;
          width: 10px;
          height: 10px;
        }
        &.sm {
          font-size: 0.65rem;
          padding: 2px 8px;
        }
      }
      .chip-cloture {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        background: #e2e8f0;
        color: #475569;
        border-radius: 100px;
        font-size: 0.72rem;
        font-weight: 700;
        padding: 3px 10px;
        mat-icon {
          font-size: 10px;
          width: 10px;
          height: 10px;
        }
        &.sm {
          font-size: 0.65rem;
          padding: 2px 8px;
        }
      }

      .btn-voir-row {
        width: 30px;
        height: 30px;
        border-radius: 8px;
        border: 1.5px solid #e2e8f0;
        background: #f8fafc;
        color: #64748b;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        mat-icon {
          font-size: 15px;
          width: 15px;
          height: 15px;
        }
        &:hover {
          background: #e8f5e9;
          border-color: #86efac;
          color: ${C};
        }
      }

      .empty-row {
        text-align: center;
        padding: 3rem 1rem !important;
        color: #94a3b8;
        mat-icon {
          font-size: 2.5rem;
          width: 2.5rem;
          height: 2.5rem;
          display: block;
          margin: 0 auto 0.5rem;
        }
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.5rem;
      }

      /* ── Responsive ───────────────────────────────────────────────── */
      @media (max-width: 1024px) {
        .stats-row {
          grid-template-columns: repeat(2, 1fr);
        }
      }
      @media (max-width: 768px) {
        .page {
          padding: 0.75rem;
        }
        .stats-row {
          grid-template-columns: 1fr 1fr;
        }
        .btn-txt {
          display: none;
        }
        .btn-cloturer {
          min-width: 0;
          padding: 0 10px !important;
        }
        .toolbar {
          gap: 0.5rem;
        }
      }
      @media (max-width: 480px) {
        .stats-row {
          grid-template-columns: 1fr;
        }
        .pist-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class ShiftsPageComponent implements OnInit {
  private readonly affSvc = inject(AffectationPistoletService);
  private readonly pistSvc = inject(PistoletService);
  private readonly empSvc = inject(EmployeeService);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);

  readonly todayLabel = new Date().toLocaleDateString('fr', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  loading = signal(true);
  loadingAff = signal(new Set<number>());
  shifts = signal<Shift[]>([]);
  pistolets = signal<Pistolet[]>([]);
  employees = signal<Employee[]>([]);
  search = '';
  filterStatus = signal<'tous' | 'actifs' | 'clotures'>('tous');
  dateFrom = signal(this.todayYMD());
  dateTo = signal(this.todayYMD());

  readonly filterOpts = [
    { value: 'tous' as const, label: 'Tous' },
    { value: 'actifs' as const, label: 'En cours' },
    { value: 'clotures' as const, label: 'Clôturés' },
  ];

  readonly actifs = computed(() => this.shifts().filter((s) => s.is_active));
  readonly libres = computed(() => {
    const affectedIds = new Set(this.actifs().map((s) => s.pistolet_id));
    return this.activePistolets().filter((p) => !affectedIds.has(p.id));
  });
  readonly activePistolets = computed(() =>
    this.pistolets().filter((p) => p.is_active),
  );

  readonly activeAffMap = computed(() => {
    const map = new Map<number, Shift>();
    for (const s of this.actifs()) map.set(s.pistolet_id, s);
    return map;
  });

  readonly stats = computed(() => {
    const list = this.shifts();
    const today = list.filter(
      (s) =>
        new Date(s.created_at).toDateString() === new Date().toDateString(),
    );
    const volJ = today.reduce((n, s) => n + (s.litre_vendu ?? 0), 0);
    const caJ = today.reduce((n, s) => n + (s.montant_recu ?? 0), 0);
    return [
      {
        label: "Shifts aujourd'hui",
        value: String(today.length),
        icon: 'schedule',
        color: C,
      },
      {
        label: 'En cours',
        value: String(this.actifs().length),
        icon: 'play_circle',
        color: '#10b981',
      },
      {
        label: 'Volume du jour',
        value: this.fmt(volJ, 1) + ' L',
        icon: 'water_drop',
        color: '#1976d2',
      },
      {
        label: 'CA du jour',
        value: this.fmt(caJ) + ' GNF',
        icon: 'payments',
        color: '#f97316',
      },
    ];
  });

  readonly filtres = computed(() => {
    let list = this.shifts();
    const f = this.filterStatus();
    if (f === 'actifs') list = list.filter((s) => s.is_active);
    if (f === 'clotures') list = list.filter((s) => !s.is_active);
    const from = this.dateFrom();
    const to = this.dateTo();
    if (from)
      list = list.filter((s) => this.apiDateToYMD(s.created_at) >= from);
    if (to) list = list.filter((s) => this.apiDateToYMD(s.created_at) <= to);
    const q = this.search.toLowerCase().trim();
    if (q)
      list = list.filter(
        (s) =>
          (s._pistolet?.libelle ?? '').toLowerCase().includes(q) ||
          (s._employee?.name ?? '').toLowerCase().includes(q),
      );
    return list;
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    forkJoin({
      affs: this.affSvc.list().pipe(
        catchError((e) => {
          this.toastr.error(
            e?.error?.message || 'Impossible de charger les shifts',
          );
          return of([] as AffectationPistolet[]);
        }),
      ),
      pistolets: this.pistSvc
        .list()
        .pipe(catchError(() => of([] as Pistolet[]))),
      employees: this.empSvc
        .list()
        .pipe(catchError(() => of([] as Employee[]))),
    }).subscribe({
      next: ({ affs, pistolets, employees }) => {
        const pMap = new Map(pistolets.map((p) => [p.id, p]));
        const eMap = new Map(employees.map((e) => [e.id, e]));
        const list: Shift[] = affs
          .sort(
            (a, b) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime(),
          )
          .map((a) => {
            const pist = pMap.get(a.pistolet_id);
            const emp = eMap.get(a.employee_id);
            const ecart =
              a.montant_recu != null && a.montant_attentu != null
                ? a.montant_recu - a.montant_attentu
                : null;
            const duree = a.is_active
              ? Math.round(
                  (Date.now() - new Date(a.created_at).getTime()) / 60000,
                )
              : null;
            return {
              ...a,
              _pistolet: pist,
              _employee: emp,
              _ecart: ecart,
              _dureeMin: duree,
            };
          });
        this.pistolets.set(pistolets);
        this.employees.set(employees.filter((e) => e.is_active));
        this.shifts.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  pistoletShifts(pistoletId: number): Shift[] {
    return this.shifts().filter(s => s.pistolet_id === pistoletId);
  }

  voirPistolet(p: Pistolet): void {
    this.dialog.open(PistoletDetailDialogComponent, {
      data: { pistolet: p, shifts: this.pistoletShifts(p.id) } satisfies PistoletDetailData,
      autoFocus: false,
      maxWidth: '95vw',
      maxHeight: '95vh',
    });
  }

  voirDetail(s: Shift): void {
    this.dialog.open(ShiftDetailDialogComponent, {
      data: { shift: s } satisfies ShiftDetailData,
      autoFocus: false,
      maxWidth: '95vw',
      maxHeight: '95vh',
    });
  }

  affecter(pistolet: Pistolet): void {
    const ref = this.dialog.open(AffectPistoletDialogComponent, {
      data: {
        pistolet,
        employees: this.employees(),
      } satisfies AffectDialogData,
      autoFocus: false,
      panelClass: 'affect-pistolet-panel',
    });
    ref.afterClosed().subscribe((ok: boolean) => {
      if (ok) {
        this.toastr.success(`${pistolet.libelle} affecté avec succès`);
        this.load();
      }
    });
  }

  fmt(n: number, dec = 0): string {
    return n.toLocaleString('fr-FR', { maximumFractionDigits: dec });
  }

  dureeLabel(min: number): string {
    if (min < 60) return `${min} min`;
    const h = Math.floor(min / 60),
      m = min % 60;
    return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`;
  }

  initials(name?: string): string {
    if (!name) return '?';
    return name
      .split(' ')
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
  }

  prodClass(p?: Pistolet): string {
    const lib = (p?.hydrocarbure?.libelle ?? '').toLowerCase();
    if (lib.includes('gasoil')) return 'gasoil';
    if (lib.includes('essence')) return 'essence';
    if (lib.includes('pétrole') || lib.includes('petrole')) return 'petrole';
    return '';
  }

  ecartClass(ecart: number): string {
    if (ecart > 0) return 'ecart-pos';
    if (ecart < 0) return 'ecart-neg';
    return 'ecart-zero';
  }

  todayYMD(): string {
    return new Date().toISOString().slice(0, 10);
  }

  apiDateToYMD(s: string): string {
    const m = s.match(/^(\d{2})-(\d{2})-(\d{4})/);
    if (m) return `${m[3]}-${m[2]}-${m[1]}`;
    try {
      return new Date(s).toISOString().slice(0, 10);
    } catch {
      return '';
    }
  }

  getInputVal(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }

  resetDates(): void {
    const t = this.todayYMD();
    this.dateFrom.set(t);
    this.dateTo.set(t);
  }
}
