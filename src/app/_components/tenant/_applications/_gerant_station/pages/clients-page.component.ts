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
import { catchError, switchMap } from 'rxjs/operators';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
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
import { MatChipsModule } from '@angular/material/chips';
import { MatTabsModule } from '@angular/material/tabs';
import { ToastrService } from 'ngx-toastr';
import { ClientService } from '../../../../../_shared/services/client.service';
import { HydrocarbureService } from '../../../../../_shared/services/hydrocarbure.service';
import { CreanceService } from '../../../../../_shared/services/creance.service';
import { PaiementCreanceService } from '../../../../../_shared/services/paiement-creance.service';
import { AuthService } from '../../../../../_shared/services/auth.service';
import {
  Client,
  Hydrocarbure,
  CreateClientPayload,
  Creance,
  PaiementCreance,
} from '../../../../../_shared/api/models';
const C = '#1976d2';

// ─── Dialog compte client ─────────────────────────────────────────────────────
interface AccountDialogData { client: Client; stationName: string; }

type TxLine =
  | { kind: 'creance';  date: string; montant: number; litres: number; commentaire?: string | null; id: number }
  | { kind: 'paiement'; date: string; montant: number; mode?: string | null; ref?: string | null; id: number };

@Component({
  selector: 'app-client-account-dialog',
  standalone: true,
  imports: [
    CommonModule, MatIconModule, MatButtonModule, MatDialogModule,
    MatProgressSpinnerModule, MatTabsModule, MatDividerModule,
  ],
  template: `
<div class="dlg-wrap">

  <!-- ── Banner gradient ──────────────────────────────────────────── -->
  <div class="dlg-banner" [ngClass]="cardTheme()">
    <button class="close-btn" mat-dialog-close><mat-icon>close</mat-icon></button>
    <div class="banner-content">
      <div class="dlg-avatar">
        @if (data.client.avatar_url) {
          <img [src]="data.client.avatar_url" [alt]="data.client.name" />
        } @else {
          <span>{{ initials(data.client.name) }}</span>
        }
      </div>
      <div class="banner-info">
        <div class="banner-name">{{ data.client.name }}</div>
        <div class="banner-meta">
          <span><mat-icon class="bmi">phone</mat-icon>{{ data.client.telephone }}</span>
          @if (data.client.email) {
            <span><mat-icon class="bmi">mail</mat-icon>{{ data.client.email }}</span>
          }
          @if (data.client.adresse) {
            <span><mat-icon class="bmi">place</mat-icon>{{ data.client.adresse }}</span>
          }
        </div>
        <span [class]="data.client.is_active ? 'banner-chip active' : 'banner-chip inactive'">
          {{ data.client.is_active ? 'Actif' : 'Inactif' }}
        </span>
      </div>
    </div>

    <!-- Stats rapides dans le banner -->
    @if (!loading()) {
      <div class="banner-stats">
        <div class="bs-item">
          <div class="bs-val">{{ fmt(totalDu()) }}</div>
          <div class="bs-lbl">Total dû (GNF)</div>
        </div>
        <div class="bs-sep"></div>
        <div class="bs-item">
          <div class="bs-val">{{ fmt(totalPaye()) }}</div>
          <div class="bs-lbl">Total payé (GNF)</div>
        </div>
        <div class="bs-sep"></div>
        <div class="bs-item" [ngClass]="solde() > 0 ? 'bs-debt' : 'bs-ok'">
          <div class="bs-val">{{ fmt(Math.abs(solde())) }}</div>
          <div class="bs-lbl">{{ solde() > 0 ? 'Solde dû (GNF)' : 'Crédit (GNF)' }}</div>
        </div>
        <div class="bs-sep"></div>
        <div class="bs-item">
          <div class="bs-val">{{ creances().length }}</div>
          <div class="bs-lbl">Créances</div>
        </div>
      </div>
    }
  </div>

  <!-- ── Chargement ────────────────────────────────────────────────── -->
  @if (loading()) {
    <div class="dlg-loading">
      <mat-spinner diameter="44"></mat-spinner>
      <span>Chargement du compte…</span>
    </div>
  } @else {
    <div class="dlg-body">

      <!-- ── Colonne gauche ── -->
      <div class="left-col">

        <!-- Carte bancaire -->
        <div class="credit-card" [ngClass]="cardTheme()">
          <div class="cc-top">
            <div class="cc-station">{{ data.stationName }}</div>
            <svg class="cc-wifi" viewBox="0 0 24 24" fill="none">
              <path d="M1 8.5C4.87 4.65 10.15 2.5 12 2.5s7.13 2.15 11 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
              <path d="M5 12.5C7.24 10.26 9.62 9 12 9s4.76 1.26 7 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
              <path d="M8.5 16C9.83 14.67 10.92 14 12 14s2.17.67 3.5 2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
              <circle cx="12" cy="19.5" r="1" fill="currentColor"/>
            </svg>
          </div>
          <div class="cc-chip">
            <div class="chip-inner">
              <div class="chip-line h"></div><div class="chip-line v"></div>
            </div>
          </div>
          <div class="cc-balance-section">
            <div class="cc-balance-label">{{ solde() > 0 ? 'Montant dû' : solde() < 0 ? 'Crédit' : 'Compte soldé' }}</div>
            <div class="cc-balance-amount" [ngClass]="solde() > 0 ? 'debt' : 'clear'">
              {{ fmt(Math.abs(solde())) }}<span class="cc-currency"> GNF</span>
            </div>
          </div>
          <div class="cc-number">•••• •••• •••• {{ cardNum() }}</div>
          <div class="cc-bottom">
            <div class="cc-holder">{{ data.client.name.toUpperCase() }}</div>
            <div class="cc-visa">VISA</div>
          </div>
        </div>

        <!-- Infos profil -->
        <div class="info-block">
          <div class="ib-title"><mat-icon>person_outline</mat-icon>Fiche client</div>
          <div class="ib-row"><mat-icon>badge</mat-icon><span>{{ data.client.name }}</span></div>
          <div class="ib-row"><mat-icon>phone</mat-icon><span>{{ data.client.telephone }}</span></div>
          @if (data.client.email) {
            <div class="ib-row"><mat-icon>email</mat-icon><span>{{ data.client.email }}</span></div>
          }
          @if (data.client.adresse) {
            <div class="ib-row"><mat-icon>place</mat-icon><span>{{ data.client.adresse }}</span></div>
          }
          <div class="ib-row"><mat-icon>calendar_today</mat-icon><span>Client depuis {{ fmtDate(data.client.created_at) }}</span></div>
          @if (data.client.hydrocarbures?.length) {
            <div class="ib-row hydro-list">
              <mat-icon>local_gas_station</mat-icon>
              <div class="hydro-badges">
                @for (h of data.client.hydrocarbures!; track h.id) {
                  <span class="hydro-badge">{{ h.hydrocarbure?.libelle ?? '—' }}</span>
                }
              </div>
            </div>
          }
        </div>

        <!-- Progress remboursement -->
        @if (totalDu() > 0) {
          <div class="progress-block">
            <div class="pb-header">
              <span class="pb-label">Taux de remboursement</span>
              <span class="pb-pct">{{ Math.min(100, Math.round((totalPaye() / totalDu()) * 100)) }}%</span>
            </div>
            <div class="pb-bar">
              <div class="pb-fill" [style.width.%]="Math.min(100, Math.round((totalPaye() / totalDu()) * 100))"></div>
            </div>
            <div class="pb-sub">{{ fmt(totalPaye()) }} GNF payés sur {{ fmt(totalDu()) }} GNF</div>
          </div>
        }

      </div>

      <!-- ── Colonne droite : historique ── -->
      <div class="right-col">
        <div class="hist-header">
          <div class="hist-title"><mat-icon>receipt_long</mat-icon>Historique des transactions</div>
          <span class="hist-count">{{ timeline().length }} opération{{ timeline().length !== 1 ? 's' : '' }}</span>
        </div>

        @if (timeline().length === 0) {
          <div class="hist-empty">
            <mat-icon>inbox</mat-icon>
            <span>Aucune transaction enregistrée</span>
          </div>
        } @else {
          <div class="timeline">
            @for (tx of timeline(); track tx.kind + tx.id; let first = $first) {
              <div class="tx-item" [ngClass]="tx.kind">
                <div class="tx-connector">
                  <div class="tx-dot"></div>
                  @if (!$last) { <div class="tx-line"></div> }
                </div>
                <div class="tx-card">
                  <div class="tx-card-left">
                    <div class="tx-icon-wrap">
                      <mat-icon>{{ tx.kind === 'creance' ? 'local_gas_station' : 'payments' }}</mat-icon>
                    </div>
                    <div class="tx-body">
                      <div class="tx-label">{{ tx.kind === 'creance' ? 'Crédit carburant' : 'Paiement reçu' }}</div>
                      <div class="tx-detail-row">
                        <span class="tx-date">{{ fmtDate(tx.date) }}</span>
                        @if (tx.kind === 'creance') {
                          <span class="tx-tag fuel"><mat-icon>water_drop</mat-icon>{{ tx.litres }} L</span>
                        } @else if (tx.mode) {
                          <span class="tx-tag pay"><mat-icon>credit_card</mat-icon>{{ tx.mode }}</span>
                        }
                        @if (tx.kind === 'creance' && tx.commentaire) {
                          <span class="tx-note">{{ tx.commentaire }}</span>
                        }
                        @if (tx.kind === 'paiement' && tx.ref) {
                          <span class="tx-note">{{ tx.ref }}</span>
                        }
                      </div>
                    </div>
                  </div>
                  <div class="tx-amount" [ngClass]="tx.kind === 'creance' ? 'neg' : 'pos'">
                    {{ tx.kind === 'creance' ? '−' : '+' }}{{ fmt(tx.montant) }}
                    <span class="tx-gnf">GNF</span>
                  </div>
                </div>
              </div>
            }
          </div>
        }
      </div>

    </div>
  }

</div>
  `,
  styles: [`
    .dlg-wrap { display: flex; flex-direction: column; width: 100%; height: 100%; overflow: hidden; }

    /* ── Banner ─────────────────────────────────────────────────────── */
    .dlg-banner {
      flex-shrink: 0; padding: 1.5rem 1.75rem 1.25rem; position: relative;
      &.debt-card  { background: linear-gradient(135deg, #1e3a5f 0%, #1a1a2e 60%, #0f3460 100%); }
      &.clear-card { background: linear-gradient(135deg, #064e3b 0%, #065f46 60%, #134e4a 100%); }
    }
    .close-btn {
      position: absolute; top: .875rem; right: .875rem;
      border: none; background: rgba(255,255,255,.15); cursor: pointer;
      width: 32px; height: 32px; border-radius: 8px;
      display: flex; align-items: center; justify-content: center;
      &:hover { background: rgba(255,255,255,.25); }
      mat-icon { font-size: 18px; width: 18px; height: 18px; color: #fff; }
    }
    .banner-content { display: flex; align-items: center; gap: 1.25rem; margin-bottom: 1.25rem; }
    .dlg-avatar {
      width: 66px; height: 66px; border-radius: 50%; flex-shrink: 0;
      border: 3px solid rgba(255,255,255,.35);
      background: rgba(255,255,255,.2);
      display: flex; align-items: center; justify-content: center; overflow: hidden;
      img { width: 100%; height: 100%; object-fit: cover; }
      span { color: #fff; font-size: 1.4rem; font-weight: 800; }
    }
    .banner-info { flex: 1; min-width: 0; }
    .banner-name { font-size: 1.3rem; font-weight: 800; color: #fff; line-height: 1.2; }
    .banner-meta {
      display: flex; align-items: center; gap: .875rem; flex-wrap: wrap;
      font-size: .75rem; color: rgba(255,255,255,.75); margin-top: .375rem;
      span { display: flex; align-items: center; gap: 3px; }
    }
    .bmi { font-size: 12px; width: 12px; height: 12px; }
    .banner-chip {
      display: inline-block; margin-top: .5rem;
      font-size: .65rem; font-weight: 700; padding: 2px 10px; border-radius: 100px;
      &.active   { background: rgba(134,239,172,.25); color: #86efac; border: 1px solid rgba(134,239,172,.4); }
      &.inactive { background: rgba(252,165,165,.2);  color: #fca5a5; border: 1px solid rgba(252,165,165,.4); }
    }

    /* ── Banner stats ───────────────────────────────────────────────── */
    .banner-stats {
      display: flex; align-items: center; gap: 0;
      background: rgba(255,255,255,.08); border-radius: 14px;
      border: 1px solid rgba(255,255,255,.12); overflow: hidden;
    }
    .bs-item {
      flex: 1; padding: .75rem 1rem; text-align: center;
    }
    .bs-sep { width: 1px; background: rgba(255,255,255,.12); align-self: stretch; }
    .bs-val { font-size: 1rem; font-weight: 800; color: #fff; line-height: 1.1; }
    .bs-lbl { font-size: .62rem; color: rgba(255,255,255,.6); margin-top: 2px; text-transform: uppercase; letter-spacing: .05em; }
    .bs-debt .bs-val { color: #fca5a5; }
    .bs-ok   .bs-val { color: #6ee7b7; }

    /* ── Loading ────────────────────────────────────────────────────── */
    .dlg-loading {
      display: flex; flex-direction: column; align-items: center; gap: 1rem;
      padding: 4rem 2rem; color: #64748b; font-size: .875rem;
    }

    /* ── Body ────────────────────────────────────────────────────────── */
    .dlg-body {
      display: grid; grid-template-columns: 360px 1fr;
      gap: 0; overflow: hidden; flex: 1; min-height: 0;
    }
    .left-col {
      display: flex; flex-direction: column; gap: .875rem;
      padding: 1.25rem; overflow-y: auto;
      border-right: 1px solid #f1f5f9; background: #f8fafc;
    }
    .right-col {
      display: flex; flex-direction: column;
      padding: 1.25rem 1.5rem; overflow-y: auto;
    }

    /* ── Carte bancaire ──────────────────────────────────────────────── */
    .credit-card {
      border-radius: 20px; padding: 1.4rem 1.6rem;
      aspect-ratio: 1.586; display: flex; flex-direction: column;
      justify-content: space-between; position: relative; overflow: hidden;
      box-shadow: 0 12px 40px rgba(0,0,0,.22), 0 4px 12px rgba(0,0,0,.14);
      color: #fff;
      &.debt-card  { background: linear-gradient(135deg, #1e3a5f 0%, #0f3460 50%, #1a1a2e 100%); }
      &.clear-card { background: linear-gradient(135deg, #064e3b 0%, #065f46 50%, #134e4a 100%); }
    }
    .credit-card::before {
      content: ''; position: absolute; width: 260px; height: 260px; border-radius: 50%;
      background: rgba(255,255,255,.07); top: -80px; right: -70px;
    }
    .credit-card::after {
      content: ''; position: absolute; width: 190px; height: 190px; border-radius: 50%;
      background: rgba(255,255,255,.04); bottom: -50px; left: 20px;
    }
    .cc-top { display: flex; align-items: flex-start; justify-content: space-between; z-index: 1; }
    .cc-station { font-size: .78rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; opacity: .9; }
    .cc-wifi { width: 30px; height: 30px; opacity: .85; }
    .cc-chip {
      width: 44px; height: 32px; border-radius: 6px;
      background: linear-gradient(135deg, #f0d060, #c8a020);
      display: flex; align-items: center; justify-content: center;
      z-index: 1; box-shadow: 0 3px 8px rgba(0,0,0,.3);
    }
    .chip-inner {
      width: 30px; height: 23px; border: 1.5px solid rgba(0,0,0,.25); border-radius: 4px; position: relative;
    }
    .chip-line {
      position: absolute; background: rgba(0,0,0,.2);
      &.h { height: 1px; width: 100%; top: 50%; transform: translateY(-50%); }
      &.v { width: 1px; height: 100%; left: 50%; transform: translateX(-50%); }
    }
    .cc-balance-section { z-index: 1; }
    .cc-balance-label { font-size: .68rem; text-transform: uppercase; letter-spacing: .1em; opacity: .7; margin-bottom: 4px; }
    .cc-balance-amount {
      font-size: 2rem; font-weight: 900; letter-spacing: -1px; line-height: 1;
      &.debt  { color: #fca5a5; }
      &.clear { color: #6ee7b7; }
    }
    .cc-currency { font-size: 1rem; font-weight: 500; opacity: .75; }
    .cc-number { font-size: .82rem; letter-spacing: .25em; opacity: .65; z-index: 1; font-family: 'Courier New', monospace; }
    .cc-bottom { display: flex; align-items: flex-end; justify-content: space-between; z-index: 1; }
    .cc-holder { font-size: .72rem; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; opacity: .9; max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .cc-visa {
      font-size: 1.3rem; font-weight: 900; font-style: italic;
      font-family: 'Times New Roman', serif; letter-spacing: -.05em;
      background: linear-gradient(135deg, #fff 30%, #90a8d0);
      -webkit-background-clip: text; -webkit-text-fill-color: transparent;
    }

    /* ── Info block ─────────────────────────────────────────────────── */
    .info-block {
      background: #fff; border-radius: 14px; padding: 1rem;
      border: 1px solid #e2e8f0;
    }
    .ib-title {
      display: flex; align-items: center; gap: 6px;
      font-size: .8rem; font-weight: 700; color: #1976d2; margin-bottom: .75rem;
      mat-icon { font-size: 16px; width: 16px; height: 16px; }
    }
    .ib-row {
      display: flex; align-items: flex-start; gap: 7px;
      font-size: .78rem; color: #1e293b; padding: 3px 0;
      mat-icon { font-size: 14px; width: 14px; height: 14px; color: #94a3b8; flex-shrink: 0; margin-top: 1px; }
      &.hydro-list { align-items: center; }
    }
    .hydro-badges { display: flex; flex-wrap: wrap; gap: 4px; }
    .hydro-badge { background: #dbeafe; color: #1d4ed8; padding: 1px 7px; border-radius: 5px; font-size: .68rem; font-weight: 600; }

    /* ── Progress bar ───────────────────────────────────────────────── */
    .progress-block {
      background: #fff; border-radius: 14px; padding: 1rem;
      border: 1px solid #e2e8f0;
    }
    .pb-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: .5rem; }
    .pb-label { font-size: .78rem; font-weight: 600; color: #475569; }
    .pb-pct { font-size: .82rem; font-weight: 800; color: #1976d2; }
    .pb-bar {
      height: 8px; background: #e2e8f0; border-radius: 100px; overflow: hidden;
    }
    .pb-fill {
      height: 100%; border-radius: 100px;
      background: linear-gradient(90deg, #1976d2, #42a5f5);
      transition: width .6s ease;
    }
    .pb-sub { font-size: .68rem; color: #94a3b8; margin-top: .375rem; }

    /* ── Historique ─────────────────────────────────────────────────── */
    .hist-header {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 1.25rem; flex-shrink: 0;
    }
    .hist-title {
      display: flex; align-items: center; gap: 7px;
      font-size: .95rem; font-weight: 700; color: #0f172a;
      mat-icon { font-size: 20px; width: 20px; height: 20px; color: #1976d2; }
    }
    .hist-count {
      font-size: .72rem; color: #64748b; background: #f1f5f9;
      padding: 3px 10px; border-radius: 100px; font-weight: 600;
    }
    .hist-empty {
      display: flex; flex-direction: column; align-items: center; gap: .75rem;
      padding: 4rem 1rem; color: #94a3b8;
      mat-icon { font-size: 3.5rem; width: 3.5rem; height: 3.5rem; }
      span { font-size: .875rem; }
    }

    /* ── Timeline ───────────────────────────────────────────────────── */
    .timeline { display: flex; flex-direction: column; }
    .tx-item { display: flex; gap: .75rem; align-items: flex-start; }
    .tx-connector {
      display: flex; flex-direction: column; align-items: center;
      flex-shrink: 0; padding-top: .875rem;
    }
    .tx-dot {
      width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0;
    }
    .tx-item.creance  .tx-dot { background: #dc2626; box-shadow: 0 0 0 3px rgba(220,38,38,.15); }
    .tx-item.paiement .tx-dot { background: #16a34a; box-shadow: 0 0 0 3px rgba(22,163,74,.15); }
    .tx-line { width: 2px; flex: 1; min-height: 24px; background: #e2e8f0; margin-top: 4px; }

    .tx-card {
      flex: 1; background: #fff; border-radius: 12px;
      border: 1px solid #f1f5f9; padding: .875rem 1rem;
      margin-bottom: .625rem;
      display: flex; align-items: center; justify-content: space-between;
      gap: .75rem; transition: box-shadow .12s;
      &:hover { box-shadow: 0 2px 8px rgba(0,0,0,.07); }
    }
    .tx-item.creance  .tx-card { border-left: 3px solid #fca5a5; }
    .tx-item.paiement .tx-card { border-left: 3px solid #86efac; }

    .tx-card-left { display: flex; align-items: center; gap: .75rem; flex: 1; min-width: 0; }
    .tx-icon-wrap {
      width: 38px; height: 38px; border-radius: 10px; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
      mat-icon { font-size: 20px; width: 20px; height: 20px; }
    }
    .tx-item.creance  .tx-icon-wrap { background: #fee2e2; mat-icon { color: #dc2626; } }
    .tx-item.paiement .tx-icon-wrap { background: #dcfce7; mat-icon { color: #16a34a; } }

    .tx-body { flex: 1; min-width: 0; }
    .tx-label { font-size: .82rem; font-weight: 600; color: #0f172a; }
    .tx-detail-row { display: flex; align-items: center; gap: .375rem; flex-wrap: wrap; margin-top: 3px; }
    .tx-date { font-size: .7rem; color: #94a3b8; }
    .tx-tag {
      display: inline-flex; align-items: center; gap: 2px;
      font-size: .65rem; font-weight: 600; padding: 1px 6px; border-radius: 5px;
      mat-icon { font-size: 10px; width: 10px; height: 10px; }
      &.fuel { background: #dbeafe; color: #1d4ed8; }
      &.pay  { background: #dcfce7; color: #15803d; }
    }
    .tx-note { font-size: .68rem; color: #94a3b8; font-style: italic; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 160px; }

    .tx-amount {
      font-size: .95rem; font-weight: 800; white-space: nowrap; text-align: right;
      &.neg { color: #dc2626; }
      &.pos { color: #16a34a; }
    }
    .tx-gnf { font-size: .65rem; font-weight: 500; opacity: .7; }

    /* ── Responsive ─────────────────────────────────────────────────── */
    @media (max-width: 860px) {
      .dlg-body { grid-template-columns: 1fr; overflow: auto; }
      .left-col { border-right: none; border-bottom: 1px solid #f1f5f9; }
      .banner-stats { flex-wrap: wrap; }
      .bs-sep { display: none; }
      .bs-item { min-width: 45%; }
    }
    @media (max-width: 540px) {
      .dlg-banner { padding: 1.25rem 1rem 1rem; }
      .banner-content { gap: .875rem; }
      .dlg-avatar { width: 52px; height: 52px; }
      .banner-name { font-size: 1.1rem; }
      .left-col, .right-col { padding: 1rem; }
      .cc-balance-amount { font-size: 1.6rem; }
      .bs-item { min-width: 40%; }
    }
  `],
})
export class ClientAccountDialogComponent implements OnInit {
  readonly data: AccountDialogData = inject(MAT_DIALOG_DATA);
  private readonly creanceSvc  = inject(CreanceService);
  private readonly paiementSvc = inject(PaiementCreanceService);

  readonly Math = Math;

  loading  = signal(true);
  creances = signal<Creance[]>([]);
  paiements = signal<PaiementCreance[]>([]);

  readonly totalDu    = computed(() => this.creances().reduce((s, c) => s + c.montant, 0));
  readonly totalPaye  = computed(() => this.paiements().reduce((s, p) => s + p.montant, 0));
  readonly solde      = computed(() => this.totalDu() - this.totalPaye());
  readonly cardTheme  = computed(() => this.solde() > 0 ? 'debt-card' : 'clear-card');
  readonly cardNum    = computed(() => String(this.data.client.id).padStart(4, '0'));

  readonly timeline = computed((): TxLine[] => {
    const lines: TxLine[] = [
      ...this.creances().map(c => ({
        kind: 'creance' as const,
        date: c.date_creance,
        montant: c.montant,
        litres: c.total_litre,
        commentaire: c.commentaire,
        id: c.id,
      })),
      ...this.paiements().map(p => ({
        kind: 'paiement' as const,
        date: p.date_paiement ?? p.created_at,
        montant: p.montant,
        mode: p.mode_paiement,
        ref: p.reference,
        id: p.id,
      })),
    ];
    return lines.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  });

  ngOnInit(): void {
    const cid = this.data.client.id;
    forkJoin({
      creances:  this.creanceSvc.list().pipe(catchError(() => of([] as Creance[]))),
      paiements: this.paiementSvc.list().pipe(catchError(() => of([] as PaiementCreance[]))),
    }).subscribe({
      next: ({ creances, paiements }) => {
        this.creances.set(creances.filter(c => c.client_id === cid));
        this.paiements.set(paiements.filter(p => p.client_id === cid));
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  fmt(n: number): string {
    return n.toLocaleString('fr-FR', { maximumFractionDigits: 0 });
  }

  fmtDate(iso: string): string {
    if (!iso) return '—';
    const d = new Date(iso);
    return isNaN(d.getTime()) ? iso : d.toLocaleDateString('fr', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  initials(name: string): string {
    return name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
  }
}

// ─────────────────────────────────────────────────────────────────────────────

interface HydroRow {
  hydrocarbure_id: number | null;
  max_litre: number | null;
  prix: number | null;
}

interface ClientDialogData {
  client: Client | null;
  hydros: Hydrocarbure[];
}

// ─── Dialog client ─────────────────────────────────────────────────
@Component({
  selector: 'app-client-form-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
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
      <div class="dlg-icon"><mat-icon>people</mat-icon></div>
      <div>
        <h2 mat-dialog-title>
          {{ data.client ? 'Modifier le client' : 'Nouveau client' }}
        </h2>
        <p class="dlg-sub">
          {{
            data.client
              ? 'Modifiez les informations'
              : 'Créez un nouveau client crédit'
          }}
        </p>
      </div>
    </div>

    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Nom / Raison sociale *</mat-label>
          <mat-icon matPrefix>person</mat-icon>
          <input
            matInput
            formControlName="name"
            placeholder="Ex: Alpha Diallo ou Société XYZ"
          />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Téléphone *</mat-label>
          <mat-icon matPrefix>phone</mat-icon>
          <input
            matInput
            formControlName="telephone"
            placeholder="Ex: 620 000 000"
          />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Email</mat-label>
          <mat-icon matPrefix>email</mat-icon>
          <input
            matInput
            formControlName="email"
            type="email"
            placeholder="Ex: client@example.com"
          />
        </mat-form-field>

        <mat-form-field appearance="outline" class="span2">
          <mat-label>Adresse</mat-label>
          <mat-icon matPrefix>place</mat-icon>
          <input
            matInput
            formControlName="adresse"
            placeholder="Ex: Quartier Madina, Conakry"
          />
        </mat-form-field>
      </form>

      <div class="hydro-section">
        <div class="hydro-section-header">
          <div class="hydro-section-title">
            <mat-icon style="color:{{ C }}">local_gas_station</mat-icon>
            <span>Produits autorisés</span>
          </div>
          <button
            mat-stroked-button
            color="primary"
            type="button"
            (click)="addRow()"
          >
            <mat-icon>add</mat-icon> Ajouter
          </button>
        </div>

        @if (hydroRows().length === 0) {
          <p class="hydro-empty">
            Aucun produit — le client ne bénéficiera pas de crédit carburant.
          </p>
        }

        @for (row of hydroRows(); track $index; let i = $index) {
          <div class="hydro-row">
            <mat-form-field appearance="outline" class="hydro-select">
              <mat-label>Hydrocarbure</mat-label>
              <mat-select
                [value]="row.hydrocarbure_id"
                (selectionChange)="
                  updateRow(i, 'hydrocarbure_id', $event.value)
                "
              >
                @for (h of availableHydros(i); track h.id) {
                  <mat-option [value]="h.id">{{ h.libelle }}</mat-option>
                }
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline" class="hydro-num">
              <mat-label>Max litres</mat-label>
              <input
                matInput
                type="number"
                min="0"
                [value]="row.max_litre ?? ''"
                (input)="
                  updateRow(i, 'max_litre', +$any($event.target).value || null)
                "
                placeholder="—"
              />
              <span matSuffix>L</span>
            </mat-form-field>

            <mat-form-field appearance="outline" class="hydro-num">
              <mat-label>Prix négocié</mat-label>
              <input
                matInput
                type="number"
                min="0"
                [value]="row.prix ?? ''"
                (input)="
                  updateRow(i, 'prix', +$any($event.target).value || null)
                "
                placeholder="—"
              />
              <span matSuffix>GNF/L</span>
            </mat-form-field>

            <button
              mat-icon-button
              color="warn"
              type="button"
              (click)="removeRow(i)"
              class="hydro-remove"
            >
              <mat-icon>delete</mat-icon>
            </button>
          </div>
        }

        @if (dupError()) {
          <p class="hydro-error">
            <mat-icon>warning</mat-icon> Deux lignes ont le même hydrocarbure —
            chaque produit ne doit apparaître qu'une fois.
          </p>
        }
      </div>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button
        mat-raised-button
        color="primary"
        (click)="submit()"
        [disabled]="form.invalid || dupError() || saving()"
      >
        @if (saving()) {
          <mat-icon class="spin">sync</mat-icon>
        } @else {
          <mat-icon>save</mat-icon>
        }
        {{ data.client ? 'Enregistrer' : 'Créer le client' }}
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
        background: #e3f2fd;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .dlg-icon mat-icon {
        color: #1976d2;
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
        min-width: 580px;
        padding-top: 12px;
      }
      .span2 {
        grid-column: span 2;
      }
      mat-form-field {
        width: 100%;
      }

      .hydro-section {
        margin-top: 4px;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 16px;
      }
      .hydro-section-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 12px;
      }
      .hydro-section-title {
        display: flex;
        align-items: center;
        gap: 8px;
        font-weight: 700;
        font-size: 0.92rem;
        color: #0f172a;
      }
      .hydro-section-title mat-icon {
        font-size: 20px;
        width: 20px;
        height: 20px;
      }
      .hydro-empty {
        color: #94a3b8;
        font-size: 0.82rem;
        text-align: center;
        padding: 12px 0 0;
        margin: 0;
      }

      .hydro-row {
        display: grid;
        grid-template-columns: 1fr 130px 140px 40px;
        gap: 8px;
        align-items: flex-start;
        margin-bottom: 4px;
      }
      .hydro-select {
        width: 100%;
      }
      .hydro-num {
        width: 100%;
      }
      .hydro-remove {
        margin-top: 4px;
        flex-shrink: 0;
      }

      .hydro-error {
        display: flex;
        align-items: center;
        gap: 6px;
        color: #dc2626;
        font-size: 0.8rem;
        margin: 4px 0 0;
      }
      .hydro-error mat-icon {
        font-size: 16px;
        width: 16px;
        height: 16px;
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
export class ClientFormDialogComponent {
  private fb = inject(FormBuilder);
  private clientSvc = inject(ClientService);
  private dialogRef = inject(MatDialogRef<ClientFormDialogComponent>);
  private toast = inject(ToastrService);
  data = inject(MAT_DIALOG_DATA) as ClientDialogData;

  readonly C = C;

  saving = signal(false);
  hydroRows = signal<HydroRow[]>(
    (this.data.client?.hydrocarbures ?? []).map((h) => ({
      hydrocarbure_id: h.hydrocarbure_id,
      max_litre: h.max_litre ?? null,
      prix: h.prix ?? null,
    })),
  );

  form = this.fb.group({
    name: [this.data.client?.name ?? '', Validators.required],
    telephone: [this.data.client?.telephone ?? '', Validators.required],
    email: [this.data.client?.email ?? ''],
    adresse: [this.data.client?.adresse ?? ''],
  });

  availableHydros = (rowIndex: number) => {
    const usedIds = new Set(
      this.hydroRows()
        .filter((_, i) => i !== rowIndex)
        .map((r) => r.hydrocarbure_id)
        .filter((id) => id != null),
    );
    return this.data.hydros.filter((h) => !usedIds.has(h.id));
  };

  dupError = computed(() => {
    const ids = this.hydroRows()
      .map((r) => r.hydrocarbure_id)
      .filter((id) => id != null);
    return new Set(ids).size !== ids.length;
  });

  addRow(): void {
    this.hydroRows.update((r) => [
      ...r,
      { hydrocarbure_id: null, max_litre: null, prix: null },
    ]);
  }

  removeRow(i: number): void {
    this.hydroRows.update((r) => r.filter((_, idx) => idx !== i));
  }

  updateRow(i: number, field: keyof HydroRow, val: number | null): void {
    this.hydroRows.update((r) =>
      r.map((row, idx) => (idx === i ? { ...row, [field]: val } : row)),
    );
  }

  submit(): void {
    if (this.form.invalid || this.dupError()) return;
    this.saving.set(true);
    const v = this.form.value;
    const validHydros = this.hydroRows().filter(
      (r) => r.hydrocarbure_id != null,
    );

    const payload: CreateClientPayload = {
      name: v.name!,
      telephone: v.telephone!,
      email: v.email || undefined,
      adresse: v.adresse || undefined,
      hydrocarbure: validHydros.length
        ? validHydros.map((r) => ({
            hydrocarbure_id: r.hydrocarbure_id!,
            max_litre: r.max_litre ?? undefined,
            prix: r.prix ?? undefined,
          }))
        : undefined,
    };

    const req = this.data.client
      ? this.clientSvc
          .update(this.data.client.id, payload)
          .pipe(switchMap(() => this.clientSvc.getOne(this.data.client!.id)))
      : this.clientSvc
          .create(payload)
          .pipe(switchMap((c) => this.clientSvc.getOne(c.id)));

    req.subscribe({
      next: (c) => {
        this.toast.success(this.data.client ? 'Client modifié' : 'Client créé');
        this.dialogRef.close(c);
      },
      error: (e) => {
        this.toast.error(e.message || 'Erreur');
        this.saving.set(false);
      },
    });
  }
}

// ─── Page Clients ──────────────────────────────────────────────────
@Component({
  selector: 'app-clients-page',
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
    MatChipsModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <div class="page-wrapper">
      <div class="page-header">
        <div class="header-left">
          <div class="page-icon" style="background:${C}">
            <mat-icon>people</mat-icon>
          </div>
          <div class="header-text">
            <h1 class="page-title">Clients crédit</h1>
            <span class="page-subtitle">
              @if (loading()) {
                Chargement...
              } @else {
                {{ clients().length }} client{{
                  clients().length !== 1 ? 's' : ''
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
          <mat-icon>person_add</mat-icon
          ><span class="btn-label">Nouveau client</span>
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
              placeholder="Rechercher un client…"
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
                <div
                  class="sk"
                  style="width:40px;height:40px;border-radius:50%"
                ></div>
                <div class="sk-info">
                  <div class="sk" style="width:160px;height:14px"></div>
                  <div class="sk" style="width:100px;height:11px"></div>
                </div>
                <div class="sk" style="width:100px;height:14px"></div>
                <div class="sk" style="width:90px;height:14px"></div>
                <div
                  class="sk"
                  style="width:80px;height:22px;border-radius:999px"
                ></div>
                <div
                  class="sk"
                  style="width:120px;height:30px;border-radius:4px"
                ></div>
              </div>
            }
          } @else {
            <table mat-table [dataSource]="dataSource" matSort class="hg-table">
              <ng-container matColumnDef="nom">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>
                  Client
                </th>
                <td mat-cell *matCellDef="let c">
                  <div class="avatar-cell">
                    @if (c.avatar_url) {
                      <img
                        class="avatar-img"
                        [src]="c.avatar_url"
                        [alt]="c.name"
                      />
                    } @else {
                      <div class="avatar-placeholder">
                        <mat-icon>person</mat-icon>
                      </div>
                    }
                    <div>
                      <div class="cell-main">{{ c.name }}</div>
                      @if (c.email) {
                        <div class="cell-sub">{{ c.email }}</div>
                      }
                    </div>
                  </div>
                </td>
              </ng-container>

              <ng-container matColumnDef="telephone">
                <th mat-header-cell *matHeaderCellDef>Téléphone</th>
                <td mat-cell *matCellDef="let c" class="cell-main">
                  {{ c.telephone }}
                </td>
              </ng-container>

              <ng-container matColumnDef="adresse">
                <th mat-header-cell *matHeaderCellDef>Adresse</th>
                <td mat-cell *matCellDef="let c" class="cell-muted">
                  {{ c.adresse || '—' }}
                </td>
              </ng-container>

              <ng-container matColumnDef="hydros">
                <th mat-header-cell *matHeaderCellDef>Produits</th>
                <td mat-cell *matCellDef="let c">
                  @if (c.hydrocarbures?.length) {
                    <div class="hydro-chips">
                      @for (h of c.hydrocarbures; track h.id) {
                        <span class="hydro-chip" [matTooltip]="hydroTooltip(h)">
                          {{ h.hydrocarbure?.libelle || '—' }}
                        </span>
                      }
                    </div>
                  } @else {
                    <span class="cell-muted">—</span>
                  }
                </td>
              </ng-container>

              <ng-container matColumnDef="statut">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>
                  Statut
                </th>
                <td mat-cell *matCellDef="let c">
                  <span
                    [class]="
                      c.is_active ? 'chip chip-actif' : 'chip chip-inactif'
                    "
                  >
                    {{ c.is_active ? 'Actif' : 'Inactif' }}
                  </span>
                </td>
              </ng-container>

              <ng-container matColumnDef="created_at">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>
                  Créé le
                </th>
                <td mat-cell *matCellDef="let c" class="cell-muted">
                  {{ c.created_at }}
                </td>
              </ng-container>

              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Actions</th>
                <td mat-cell *matCellDef="let c" class="actions-cell">
                  <button mat-raised-button class="btn-compte" (click)="openAccount(c)"
                    matTooltip="Voir le compte">
                    <mat-icon>account_balance_wallet</mat-icon>
                    <span class="btn-action-label">Compte</span>
                  </button>
                  <button
                    mat-raised-button
                    class="btn-actions"
                    [matMenuTriggerFor]="clientMenu"
                  >
                    <mat-icon>more_vert</mat-icon
                    ><span class="btn-action-label">Actions</span>
                  </button>
                  <mat-menu #clientMenu="matMenu" xPosition="before">
                    <button mat-menu-item (click)="openEdit(c)">
                      <mat-icon class="mi-edit">edit</mat-icon
                      ><span>Modifier</span>
                    </button>
                    <button mat-menu-item (click)="toggleStatus(c)">
                      <mat-icon class="mi-toggle">swap_horiz</mat-icon
                      ><span>Changer statut</span>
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
                  <p>Aucun client trouvé.</p>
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
        background: ${C} !important;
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
        background: #e3f2fd !important;
      }
      .data-row:nth-child(even) {
        background: #f0f7ff;
      }
      ::ng-deep .hg-table .mat-mdc-cell {
        font-size: 0.875rem;
        color: #1e293b;
        border: 1px solid #d1d5db !important;
        padding: 0 12px !important;
      }

      .avatar-cell {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .avatar-img {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        object-fit: cover;
        border: 2px solid #e3f2fd;
      }
      .avatar-placeholder {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        background: #e3f2fd;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .avatar-placeholder mat-icon {
        font-size: 20px;
        width: 20px;
        height: 20px;
        color: ${C};
      }

      .hydro-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .hydro-chip {
        background: #dbeafe;
        color: #1d4ed8;
        padding: 2px 8px;
        border-radius: 6px;
        font-size: 0.72rem;
        font-weight: 600;
        cursor: default;
        white-space: nowrap;
      }

      .cell-main {
        font-weight: 600;
        font-size: 0.85rem;
        color: #0f172a;
      }
      .cell-sub {
        font-size: 0.75rem;
        color: #94a3b8;
      }
      .cell-muted {
        color: #64748b;
        font-size: 0.82rem;
      }

      .chip {
        display: inline-flex;
        padding: 3px 10px;
        border-radius: 100px;
        font-size: 0.72rem;
        font-weight: 600;
        white-space: nowrap;
      }
      .chip-actif {
        background: #dcfce7;
        color: #15803d;
      }
      .chip-inactif {
        background: #fee2e2;
        color: #dc2626;
      }

      .actions-cell {
        white-space: nowrap;
        display: flex;
        gap: 4px;
        align-items: center;
        padding: 8px 12px !important;
      }
      .btn-compte {
        background: #0f172a !important;
        color: #fff !important;
        font-size: 0.72rem !important;
        height: 32px !important;
        line-height: 32px !important;
        min-width: 0 !important;
        border-radius: 8px !important;
      }
      .btn-compte mat-icon {
        font-size: 14px;
        width: 14px;
        height: 14px;
      }
      .btn-actions {
        background: ${C} !important;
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
      .sk-info {
        display: flex;
        flex-direction: column;
        gap: 4px;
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
export class ClientsPageComponent implements OnInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  private clientSvc = inject(ClientService);
  private hydroSvc  = inject(HydrocarbureService);
  private dialog    = inject(MatDialog);
  private toast     = inject(ToastrService);
  private auth      = inject(AuthService);

  loading = signal(true);
  clients = signal<Client[]>([]);
  hydros = signal<Hydrocarbure[]>([]);
  sk = Array(6).fill(0);

  dataSource = new MatTableDataSource<Client>([]);
  searchValue = '';
  cols = [
    'nom',
    'telephone',
    'adresse',
    'hydros',
    'statut',
    'created_at',
    'actions',
  ];

  stats = computed(() => {
    const list = this.clients();
    const withHydros = list.filter((c) => c.hydrocarbures?.length);
    return [
      {
        label: 'Total clients',
        value: list.length.toString(),
        icon: 'people',
        color: C,
      },
      {
        label: 'Actifs',
        value: list.filter((c) => c.is_active).length.toString(),
        icon: 'check_circle',
        color: '#10b981',
      },
      {
        label: 'Inactifs',
        value: list.filter((c) => !c.is_active).length.toString(),
        icon: 'cancel',
        color: '#ef4444',
      },
      {
        label: 'Avec produits',
        value: withHydros.length.toString(),
        icon: 'local_gas_station',
        color: '#f97316',
      },
    ];
  });

  hydroTooltip(h: { max_litre?: number | null; prix?: number | null }): string {
    const parts: string[] = [];
    if (h.max_litre) parts.push(`Max: ${h.max_litre} L`);
    if (h.prix) parts.push(`Prix: ${h.prix} GNF/L`);
    return parts.join(' | ') || 'Prix standard';
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    forkJoin({
      clients: this.clientSvc.list(),
      hydros: this.hydroSvc.list(),
    }).subscribe({
      next: ({ clients, hydros }) => {
        this.clients.set(clients);
        this.hydros.set(hydros);
        this.dataSource.data = clients;
        this.loading.set(false);
        setTimeout(() => {
          this.dataSource.paginator = this.paginator;
          this.dataSource.sort = this.sort;
        });
      },
      error: (e) => {
        this.toast.error(e.message || 'Erreur chargement');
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

  private openDialog(client: Client | null): void {
    this.dialog
      .open(ClientFormDialogComponent, {
        width: '700px',
        maxWidth: '97vw',
        maxHeight: '92vh',
        data: { client, hydros: this.hydros() } as ClientDialogData,
      })
      .afterClosed()
      .subscribe((c: Client | undefined) => {
        if (!c) return;
        if (client) {
          this.clients.update((l) => l.map((x) => (x.id === c.id ? c : x)));
        } else {
          this.clients.update((l) => [c, ...l]);
        }
        this.dataSource.data = this.clients();
      });
  }

  openCreate(): void { this.openDialog(null); }
  openEdit(c: Client): void { this.openDialog(c); }

  openAccount(c: Client): void {
    const stationName = this.auth.activeStation()?.libelle ?? 'Station';
    this.dialog.open(ClientAccountDialogComponent, {
      width: '1200px',
      maxWidth: '98vw',
      maxHeight: '94vh',
      height: '88vh',
      panelClass: 'client-account-panel',
      data: { client: c, stationName } satisfies AccountDialogData,
    });
  }

  toggleStatus(c: Client): void {
    this.clientSvc
      .update(c.id, { is_active: !c.is_active } as Partial<CreateClientPayload>)
      .subscribe({
        next: () => {
          this.clients.update((l) =>
            l.map((x) =>
              x.id === c.id ? { ...x, is_active: !c.is_active } : x,
            ),
          );
          this.dataSource.data = this.clients();
          this.toast.success('Statut mis à jour');
        },
        error: (e) => this.toast.error(e.message || 'Erreur'),
      });
  }

  remove(c: Client): void {
    if (!confirm(`Supprimer le client « ${c.name} » ?`)) return;
    this.clientSvc.delete(c.id).subscribe({
      next: () => {
        this.clients.update((l) => l.filter((x) => x.id !== c.id));
        this.dataSource.data = this.clients();
        this.toast.success('Client supprimé');
      },
      error: (e) => this.toast.error(e.message || 'Erreur'),
    });
  }
}
