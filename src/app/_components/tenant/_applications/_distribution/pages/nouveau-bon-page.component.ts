import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { GnfPipe } from '../../../../../_shared/pipes/gnf.pipe';
import { ClientService } from '../../../../../_shared/services/client.service';
import { HydrocarbureService } from '../../../../../_shared/services/hydrocarbure.service';
import { Client, Hydrocarbure } from '../../../../../_shared/api/models';
import { ToastrService } from 'ngx-toastr';

const C = '#f57c00';

interface LigneCommande {
  id: number;
  hydrocarbure: Hydrocarbure;
  quantite: number;
  prixUnitaire: number;
  total: number;
}

@Component({
  selector: 'app-nouveau-bon-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatIconModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatTooltipModule,
    GnfPipe,
  ],
  template: `
    <div class="workspace">
      <!-- ─── PANNEAU GAUCHE : Bon de commande ─── -->
      <div class="bon-panel" id="bon-print-area">
        <div class="bon-doc">
          <!-- En-tête -->
          <div class="bon-header">
            <div class="bon-company">
              <div class="company-logo">
                <mat-icon>local_gas_station</mat-icon>
              </div>
              <div class="company-info">
                <div class="company-name">
                  <mark class="px-2 rounded-2">MDF</mark> DISTRIBUTION
                </div>
                <div class="company-sub">
                  Marketeur de carburants & revendeur Agr&#233;e...
                </div>
                <div class="company-contact">Conakry — Guinée</div>
              </div>
            </div>
            <div class="bon-title-block">
              <div class="bon-type">BON DE COMMANDE</div>
              <div class="bon-ref">N° {{ reference() }}</div>
              <div class="bon-date">Date : {{ today }}</div>
            </div>
          </div>

          <div class="bon-divider"></div>

          <!-- Infos client -->
          <div class="bon-parties">
            <div class="party-block">
              <div class="party-label">ÉMETTEUR</div>
              <div class="party-name">Hydro Distribution SA</div>
              <div class="party-detail">Conakry, République de Guinée</div>
            </div>
            <div class="party-arrow"><mat-icon>arrow_forward</mat-icon></div>
            <div class="party-block party-client">
              <div class="party-label">CLIENT</div>
              @if (clientSelectionne()) {
                <div class="party-name">{{ clientSelectionne()!.name }}</div>
                <div class="party-detail">
                  {{ clientSelectionne()!.telephone }}
                </div>
                @if (clientSelectionne()!.adresse) {
                  <div class="party-detail">
                    {{ clientSelectionne()!.adresse }}
                  </div>
                }
              } @else {
                <div class="party-name empty-field">
                  — Sélectionner un client —
                </div>
              }
            </div>
          </div>

          <div class="bon-divider"></div>

          <!-- Tableau des articles -->
          <table class="bon-table">
            <thead>
              <tr>
                <th class="col-num">#</th>
                <th>Désignation / Produit</th>
                <th class="col-num">Quantité (L)</th>
                <th class="col-num">Prix unit. (GNF/L)</th>
                <th class="col-num">Montant (GNF)</th>
              </tr>
            </thead>
            <tbody>
              @for (l of lignes(); track l.id; let i = $index) {
                <tr>
                  <td class="cell-center">{{ i + 1 }}</td>
                  <td>
                    <span class="prod-name">{{ l.hydrocarbure.libelle }}</span>
                  </td>
                  <td class="cell-right">{{ l.quantite | gnf: 'L' : 0 }}</td>
                  <td class="cell-right">{{ l.prixUnitaire | gnf }}</td>
                  <td class="cell-right cell-total">{{ l.total | gnf }}</td>
                </tr>
              }
              @if (lignes().length === 0) {
                @for (_ of emptyRows; track $index) {
                  <tr class="empty-row">
                    <td></td>
                    <td></td>
                    <td></td>
                    <td></td>
                    <td></td>
                  </tr>
                }
              }
              @for (_ of padRows(); track $index) {
                <tr class="empty-row">
                  <td></td>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td></td>
                </tr>
              }
            </tbody>
            <tfoot>
              <tr class="total-row">
                <td colspan="4" class="total-label">MONTANT TOTAL</td>
                <td class="total-value">{{ grandTotal() | gnf }} GNF</td>
              </tr>
              <tr class="total-row total-letters">
                <td colspan="5">
                  <span class="letters-label">Arrêté à la somme de :</span>
                  {{ grandTotal() | gnf }} francs guinéens
                </td>
              </tr>
            </tfoot>
          </table>

          <!-- Pied du bon -->
          <div class="bon-footer">
            @if (noteCommande) {
              <div class="bon-note">
                <span class="note-label">Note :</span> {{ noteCommande }}
              </div>
            }
            <div class="signatures">
              <div class="sign-block">
                <div class="sign-line"></div>
                <div class="sign-label">Émetteur / Responsable</div>
                <div class="sign-date">Date : _______________</div>
              </div>
              <div class="sign-block">
                <div class="sign-line"></div>
                <div class="sign-label">Client / Représentant</div>
                <div class="sign-date">Date : _______________</div>
              </div>
            </div>
          </div>

          <div class="bon-stamp">
            <div class="stamp-text">BON POUR ACCORD</div>
          </div>
        </div>
      </div>

      <!-- ─── PANNEAU DROIT : Formulaire ─── -->
      <div class="form-panel">
        <div class="form-header">
          <mat-icon style="color:${C}">edit_document</mat-icon>
          <span>Composer le bon</span>
        </div>

        <!-- Client -->
        <div class="form-section">
          <div class="section-label">Client destinataire</div>
          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Sélectionner le client</mat-label>
            <mat-select
              [(ngModel)]="selectedClientId"
              (ngModelChange)="onClientChange($event)"
            >
              @for (c of clients(); track c.id) {
                <mat-option [value]="c.id"
                  >{{ c.name }} — {{ c.telephone }}</mat-option
                >
              }
            </mat-select>
          </mat-form-field>
        </div>

        <!-- Ajouter un article -->
        <div class="form-section">
          <div class="section-label">Ajouter un article</div>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Produit hydrocarbure</mat-label>
            <mat-select
              [(ngModel)]="articleForm.hydrocarbureId"
              (ngModelChange)="onHydroChange($event)"
            >
              @for (h of hydrocarbures(); track h.id) {
                <mat-option [value]="h.id">{{ h.libelle }}</mat-option>
              }
            </mat-select>
          </mat-form-field>

          <div class="input-row">
            <mat-form-field appearance="outline" class="flex-1">
              <mat-label>Quantité (litres)</mat-label>
              <input
                matInput
                type="number"
                min="1"
                [(ngModel)]="articleForm.quantite"
                (ngModelChange)="recalcArticle()"
                placeholder="0"
              />
            </mat-form-field>
            <mat-form-field appearance="outline" class="flex-1">
              <mat-label>Prix/L (GNF)</mat-label>
              <input
                matInput
                type="number"
                min="0"
                [(ngModel)]="articleForm.prixUnitaire"
                (ngModelChange)="recalcArticle()"
                placeholder="0"
              />
            </mat-form-field>
          </div>

          @if (articleForm.quantite && articleForm.prixUnitaire) {
            <div class="article-preview">
              <mat-icon>receipt</mat-icon>
              <span
                >{{ articleForm.quantite | gnf: 'L' : 0 }} L ×
                {{ articleForm.prixUnitaire | gnf }} =
              </span>
              <strong
                >{{
                  articleForm.quantite * articleForm.prixUnitaire | gnf
                }}
                GNF</strong
              >
            </div>
          }

          <button
            mat-flat-button
            class="btn-add w-full"
            (click)="ajouterArticle()"
            [disabled]="
              !articleForm.hydrocarbureId ||
              !articleForm.quantite ||
              !articleForm.prixUnitaire
            "
          >
            <mat-icon>add</mat-icon> Ajouter au bon
          </button>
        </div>

        <!-- Liste des articles ajoutés -->
        @if (lignes().length > 0) {
          <div class="form-section">
            <div class="section-label">
              Articles du bon ({{ lignes().length }})
            </div>
            <div class="articles-list">
              @for (l of lignes(); track l.id) {
                <div class="article-row">
                  <div class="article-info">
                    <span class="article-name">{{
                      l.hydrocarbure.libelle
                    }}</span>
                    <span class="article-meta"
                      >{{ l.quantite | gnf: 'L' : 0 }} L ×
                      {{ l.prixUnitaire | gnf }}</span
                    >
                  </div>
                  <span class="article-total">{{ l.total | gnf }}</span>
                  <button
                    mat-icon-button
                    class="btn-remove"
                    (click)="retirerLigne(l.id)"
                    matTooltip="Retirer"
                  >
                    <mat-icon>delete</mat-icon>
                  </button>
                </div>
              }
              <div class="total-recap">
                <span>TOTAL</span>
                <strong>{{ grandTotal() | gnf }} GNF</strong>
              </div>
            </div>
          </div>
        }

        <!-- Note -->
        <div class="form-section">
          <div class="section-label">Note / Observations (optionnel)</div>
          <mat-form-field appearance="outline" class="w-full">
            <textarea
              matInput
              rows="2"
              [(ngModel)]="noteCommande"
              placeholder="Conditions de livraison, délai, remarques..."
            ></textarea>
          </mat-form-field>
        </div>

        <!-- Actions -->
        <div class="form-actions">
          <button
            mat-stroked-button
            (click)="reinitialiser()"
            class="btn-reset"
          >
            <mat-icon>restart_alt</mat-icon> Réinitialiser
          </button>
          <button
            mat-flat-button
            class="btn-print"
            (click)="imprimer()"
            [disabled]="!clientSelectionne() || lignes().length === 0"
          >
            <mat-icon>print</mat-icon> Imprimer le bon
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      @media print {
        .form-panel {
          display: none !important;
        }
        .workspace {
          display: block !important;
          padding: 0 !important;
        }
        .bon-panel {
          box-shadow: none !important;
          border-radius: 0 !important;
          border: none !important;
        }
        .bon-doc {
          padding: 1.5cm !important;
        }
      }

      .workspace {
        display: grid;
        grid-template-columns: 1fr 380px;
        gap: 1.5rem;
        padding: 1.5rem;
        max-width: 1400px;
        margin: 0 auto;
        min-height: calc(100vh - 4rem);
        align-items: start;
      }
      @media (max-width: 960px) {
        .workspace {
          grid-template-columns: 1fr;
        }
      }

      /* ── Bon de commande (gauche) ── */
      .bon-panel {
        background: #fff;
        border-radius: 12px;
        box-shadow: 0 4px 24px rgba(0, 0, 0, 0.12);
        overflow: hidden;
        position: sticky;
        top: 1rem;
      }
      .bon-doc {
        padding: 2.5rem;
        min-height: 600px;
        font-family: 'Segoe UI', Arial, sans-serif;
        position: relative;
      }

      .bon-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        margin-bottom: 1.25rem;
      }
      .bon-company {
        display: flex;
        align-items: center;
        gap: 1rem;
      }
      .company-logo {
        width: 56px;
        height: 56px;
        border-radius: 12px;
        background: ${C};
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .company-logo mat-icon {
        font-size: 28px;
        width: 28px;
        height: 28px;
        color: #fff;
      }
      .company-name {
        font-size: 1.1rem;
        font-weight: 800;
        color: #0f172a;
        letter-spacing: 0.04em;
      }
      .company-sub {
        font-size: 0.75rem;
        color: #64748b;
        margin-top: 2px;
      }
      .company-contact {
        font-size: 0.73rem;
        color: #94a3b8;
        margin-top: 2px;
      }

      .bon-title-block {
        text-align: right;
      }
      .bon-type {
        font-size: 1.3rem;
        font-weight: 900;
        color: ${C};
        letter-spacing: 0.12em;
        text-transform: uppercase;
      }
      .bon-ref {
        font-size: 0.85rem;
        color: #475569;
        margin-top: 4px;
        font-weight: 600;
      }
      .bon-date {
        font-size: 0.78rem;
        color: #94a3b8;
        margin-top: 2px;
      }

      .bon-divider {
        border: none;
        border-top: 2px solid #f1f5f9;
        margin: 1.25rem 0;
      }
      .bon-divider:first-of-type {
        border-top-color: ${C};
        border-top-width: 3px;
      }

      .bon-parties {
        display: flex;
        align-items: center;
        gap: 1.5rem;
        margin-bottom: 1.25rem;
      }
      .party-block {
        flex: 1;
      }
      .party-label {
        font-size: 0.65rem;
        font-weight: 800;
        letter-spacing: 0.1em;
        color: #94a3b8;
        text-transform: uppercase;
        margin-bottom: 4px;
      }
      .party-name {
        font-size: 0.95rem;
        font-weight: 700;
        color: #0f172a;
      }
      .party-detail {
        font-size: 0.78rem;
        color: #64748b;
        margin-top: 2px;
      }
      .party-client .party-name {
        color: ${C};
      }
      .party-arrow mat-icon {
        font-size: 2rem;
        width: 2rem;
        height: 2rem;
        color: #e2e8f0;
      }
      .empty-field {
        color: #cbd5e1;
        font-style: italic;
        font-weight: 400;
      }

      .bon-table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 1.5rem;
        font-size: 0.83rem;
      }
      .bon-table thead th {
        background: ${C};
        color: #fff;
        padding: 10px 12px;
        font-size: 0.72rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        text-align: left;
      }
      .bon-table thead .col-num {
        text-align: center;
        width: 80px;
      }
      .bon-table tbody td {
        padding: 9px 12px;
        border-bottom: 1px solid #f1f5f9;
        color: #334155;
        vertical-align: middle;
      }
      .bon-table tbody tr:nth-child(even) td {
        background: #fafafa;
      }
      .bon-table .empty-row td {
        height: 36px;
        border-bottom: 1px dashed #f1f5f9;
      }
      .cell-center {
        text-align: center;
        color: #94a3b8;
        font-size: 0.8rem;
      }
      .cell-right {
        text-align: right;
        font-variant-numeric: tabular-nums;
      }
      .cell-total {
        font-weight: 700;
        color: #0f172a;
      }
      .prod-name {
        font-weight: 600;
        color: #0f172a;
      }

      .bon-table tfoot .total-row td {
        padding: 10px 12px;
        border-top: 2px solid #0f172a;
        font-weight: 700;
      }
      .total-label {
        text-align: right;
        font-size: 0.85rem;
        color: #0f172a;
        text-transform: uppercase;
      }
      .total-value {
        text-align: right;
        font-size: 1rem;
        font-weight: 800;
        color: ${C};
        white-space: nowrap;
      }
      .total-letters td {
        border-top: none !important;
        font-size: 0.78rem;
        color: #64748b;
        font-style: italic;
        padding-top: 4px !important;
      }
      .letters-label {
        font-weight: 600;
        color: #475569;
      }

      .bon-footer {
        margin-top: 1.5rem;
      }
      .bon-note {
        background: #fffbeb;
        border: 1px solid #fde68a;
        border-radius: 8px;
        padding: 0.75rem 1rem;
        font-size: 0.8rem;
        color: #92400e;
        margin-bottom: 1.5rem;
      }
      .note-label {
        font-weight: 700;
      }
      .signatures {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 2rem;
        margin-top: 2rem;
      }
      .sign-block {
        text-align: center;
      }
      .sign-line {
        height: 60px;
        border-bottom: 1px solid #cbd5e1;
        margin-bottom: 0.5rem;
      }
      .sign-label {
        font-size: 0.78rem;
        font-weight: 700;
        color: #475569;
      }
      .sign-date {
        font-size: 0.72rem;
        color: #94a3b8;
        margin-top: 4px;
      }

      .bon-stamp {
        position: absolute;
        right: 2.5rem;
        bottom: 2.5rem;
        width: 100px;
        height: 100px;
        border-radius: 50%;
        border: 3px solid ${C};
        display: flex;
        align-items: center;
        justify-content: center;
        transform: rotate(-15deg);
        opacity: 0.15;
        pointer-events: none;
      }
      .stamp-text {
        font-size: 0.55rem;
        font-weight: 900;
        color: ${C};
        text-align: center;
        letter-spacing: 0.05em;
        text-transform: uppercase;
      }

      /* ── Formulaire (droite) ── */
      .form-panel {
        background: #fff;
        border-radius: 16px;
        box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
        overflow: hidden;
        position: sticky;
        top: 1rem;
      }
      .form-header {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 1.25rem 1.5rem;
        background: linear-gradient(135deg, #fff8f0, #ffecdb);
        border-bottom: 2px solid ${C};
        font-weight: 700;
        font-size: 0.95rem;
        color: #0f172a;
      }
      .form-header mat-icon {
        font-size: 22px;
        width: 22px;
        height: 22px;
      }

      .form-section {
        padding: 1.25rem 1.5rem;
        border-bottom: 1px solid #f1f5f9;
      }
      .section-label {
        font-size: 0.72rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #94a3b8;
        margin-bottom: 0.75rem;
      }

      .w-full {
        width: 100%;
      }
      .input-row {
        display: flex;
        gap: 0.75rem;
      }
      .flex-1 {
        flex: 1;
      }

      .article-preview {
        display: flex;
        align-items: center;
        gap: 8px;
        background: #fff3e0;
        border-radius: 10px;
        padding: 8px 12px;
        margin-bottom: 0.75rem;
        font-size: 0.82rem;
        color: ${C};
      }
      .article-preview mat-icon {
        font-size: 16px;
        width: 16px;
        height: 16px;
      }
      .article-preview strong {
        color: #92400e;
      }

      .btn-add {
        background: ${C};
        color: #fff;
        font-weight: 700;
        border-radius: 10px;
        height: 44px;
      }
      .btn-add:disabled {
        background: #e2e8f0;
        color: #94a3b8;
      }
      .btn-add mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
        margin-right: 4px;
      }

      .articles-list {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .article-row {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 10px;
        background: #f8fafc;
        border-radius: 10px;
        border: 1px solid #e2e8f0;
      }
      .article-info {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .article-name {
        font-size: 0.85rem;
        font-weight: 700;
        color: #0f172a;
      }
      .article-meta {
        font-size: 0.73rem;
        color: #64748b;
      }
      .article-total {
        font-size: 0.85rem;
        font-weight: 800;
        color: ${C};
        white-space: nowrap;
      }
      .btn-remove {
        width: 28px;
        height: 28px;
        line-height: 28px;
        color: #dc2626;
        flex-shrink: 0;
      }
      .btn-remove mat-icon {
        font-size: 16px;
        width: 16px;
        height: 16px;
      }
      .total-recap {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 0.75rem 0.5rem;
        border-top: 2px solid #0f172a;
        font-size: 0.9rem;
        font-weight: 700;
        color: #0f172a;
      }
      .total-recap strong {
        color: ${C};
        font-size: 1rem;
      }

      .form-actions {
        display: flex;
        gap: 0.75rem;
        padding: 1.25rem 1.5rem;
      }
      .btn-reset {
        flex: 1;
        border-radius: 10px;
        height: 44px;
      }
      .btn-print {
        flex: 2;
        background: ${C};
        color: #fff;
        border-radius: 10px;
        height: 44px;
        font-weight: 700;
      }
      .btn-print:disabled {
        background: #e2e8f0;
        color: #94a3b8;
      }
      .btn-print mat-icon,
      .btn-reset mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
        margin-right: 4px;
      }
    `,
  ],
})
export class NouveauBonPageComponent implements OnInit {
  private clientSvc = inject(ClientService);
  private hydroSvc = inject(HydrocarbureService);
  private toastr = inject(ToastrService);

  clients = signal<Client[]>([]);
  hydrocarbures = signal<Hydrocarbure[]>([]);

  selectedClientId: number | null = null;
  clientSelectionne = signal<Client | null>(null);

  lignes = signal<LigneCommande[]>([]);
  nextId = 1;
  noteCommande = '';
  emptyRows = Array(6).fill(0);

  articleForm: {
    hydrocarbureId: number | null;
    quantite: number;
    prixUnitaire: number;
  } = { hydrocarbureId: null, quantite: 0, prixUnitaire: 0 };

  grandTotal = computed(() => this.lignes().reduce((s, l) => s + l.total, 0));

  today = new Date().toLocaleDateString('fr-GN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  reference = computed(() => {
    const y = new Date().getFullYear();
    const n = String(this.nextId).padStart(3, '0');
    return `BC-${y}-${n}`;
  });

  padRows = computed(() => {
    const min = 6;
    const diff = min - this.lignes().length;
    return diff > 0 ? Array(diff).fill(0) : [];
  });

  ngOnInit(): void {
    forkJoin({
      clients: this.clientSvc.list().pipe(catchError(() => of([] as Client[]))),
      hydros: this.hydroSvc
        .list()
        .pipe(catchError(() => of([] as Hydrocarbure[]))),
    }).subscribe({
      next: ({ clients, hydros }) => {
        this.clients.set(clients);
        this.hydrocarbures.set(hydros);
      },
      error: () => this.toastr.error('Erreur lors du chargement'),
    });
  }

  onClientChange(id: number): void {
    this.clientSelectionne.set(this.clients().find((c) => c.id === id) ?? null);
  }

  onHydroChange(id: number): void {
    const h = this.hydrocarbures().find((h) => h.id === id);
    if (h) {
      this.articleForm.prixUnitaire = parseFloat(h.prix_vente) || 0;
    }
  }

  recalcArticle(): void {}

  ajouterArticle(): void {
    const hydro = this.hydrocarbures().find(
      (h) => h.id === this.articleForm.hydrocarbureId,
    );
    if (!hydro || !this.articleForm.quantite || !this.articleForm.prixUnitaire)
      return;
    const ligne: LigneCommande = {
      id: this.nextId++,
      hydrocarbure: hydro,
      quantite: this.articleForm.quantite,
      prixUnitaire: this.articleForm.prixUnitaire,
      total: this.articleForm.quantite * this.articleForm.prixUnitaire,
    };
    this.lignes.update((l) => [...l, ligne]);
    this.articleForm = { hydrocarbureId: null, quantite: 0, prixUnitaire: 0 };
  }

  retirerLigne(id: number): void {
    this.lignes.update((l) => l.filter((x) => x.id !== id));
  }

  reinitialiser(): void {
    this.lignes.set([]);
    this.selectedClientId = null;
    this.clientSelectionne.set(null);
    this.noteCommande = '';
    this.articleForm = { hydrocarbureId: null, quantite: 0, prixUnitaire: 0 };
  }

  imprimer(): void {
    if (!this.clientSelectionne() || this.lignes().length === 0) {
      this.toastr.warning(
        'Sélectionnez un client et ajoutez au moins un article',
      );
      return;
    }
    window.print();
  }
}
