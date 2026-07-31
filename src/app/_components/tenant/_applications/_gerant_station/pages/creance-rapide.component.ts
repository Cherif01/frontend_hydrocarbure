import { Component, signal, computed, OnInit, inject } from '@angular/core';
import { CommonModule }         from '@angular/common';
import { FormsModule }          from '@angular/forms';
import { MatIconModule }        from '@angular/material/icon';
import { MatButtonModule }      from '@angular/material/button';
import { MatFormFieldModule }   from '@angular/material/form-field';
import { MatInputModule }       from '@angular/material/input';
import { MatTooltipModule }     from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ToastrService }        from 'ngx-toastr';
import { forkJoin, of }         from 'rxjs';
import { catchError }           from 'rxjs/operators';
import { ClientService }             from '../../../../../_shared/services/client.service';
import { AffectationPistoletService } from '../../../../../_shared/services/affectation-pistolet.service';
import { PistoletService }           from '../../../../../_shared/services/pistolet.service';
import { EmployeeService }           from '../../../../../_shared/services/employee.service';
import { CreanceService }            from '../../../../../_shared/services/creance.service';
import { Client, AffectationPistolet, Pistolet, Employee } from '../../../../../_shared/api/models';

interface DisplayAffectation extends AffectationPistolet {
  pistoletLabel: string;
  hydrocarbureLabel: string;
  employeeLabel: string;
  prix: number;
}

@Component({
  selector: 'app-creance-rapide',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatIconModule, MatButtonModule,
    MatFormFieldModule, MatInputModule, MatTooltipModule,
    MatProgressBarModule,
  ],
  template: `
<div class="page">

  <!-- ── En-tête ───────────────────────────────────────── -->
  <div class="page-header">
    <div class="header-icon"><mat-icon>receipt_long</mat-icon></div>
    <div>
      <h1 class="page-title">Saisie créance rapide</h1>
      <span class="page-sub">Saisissez en quelques secondes · Le montant est calculé automatiquement</span>
    </div>
  </div>

  <!-- ── Chargement ───────────────────────────────────── -->
  @if (loadingData()) {
    <div class="loading-card">
      <mat-progress-bar mode="indeterminate"></mat-progress-bar>
      <p>Chargement des clients et affectations…</p>
    </div>
  } @else if (errorData()) {
    <div class="error-card">
      <mat-icon>error_outline</mat-icon>
      <p>{{ errorData() }}</p>
      <button mat-raised-button (click)="reload()">Réessayer</button>
    </div>
  } @else {

    <!-- ─────────────────────────────────────────────── -->
    <!-- ÉTAPE 1 : Client                                -->
    <!-- ─────────────────────────────────────────────── -->
    <div class="step-card" [class.done]="clientSelectionne() !== null">
      <div class="step-num">
        @if (clientSelectionne()) { <mat-icon class="done-icon">check_circle</mat-icon> }
        @else { <span>1</span> }
      </div>
      <div class="step-body">
        <div class="step-title">Client</div>

        @if (!clientSelectionne()) {
          <mat-form-field appearance="outline" class="w-full search-field">
            <mat-icon matPrefix>search</mat-icon>
            <input matInput type="search"
                   [(ngModel)]="searchQuery"
                   (ngModelChange)="onSearch($event)"
                   placeholder="Téléphone ou nom du client…" />
            @if (searchQuery) {
              <button matSuffix mat-icon-button (click)="searchQuery=''; suggestions.set([])">
                <mat-icon>close</mat-icon>
              </button>
            }
          </mat-form-field>

          @if (suggestions().length > 0) {
            <div class="suggestions-list">
              @for (c of suggestions(); track c.id) {
                <button class="suggestion-item" (click)="selectionnerClient(c)">
                  <div class="sugg-avatar">{{ initiales(c.name) }}</div>
                  <div class="sugg-info">
                    <span class="sugg-nom">{{ c.name }}</span>
                    <span class="sugg-tel">+224 {{ c.telephone }}</span>
                  </div>
                  <span class="sugg-status" [class.inactive]="!c.is_active">
                    {{ c.is_active ? 'Actif' : 'Inactif' }}
                  </span>
                </button>
              }
            </div>
          }
          @if (searchQuery.length > 1 && suggestions().length === 0) {
            <p class="no-result">Aucun client trouvé pour "{{ searchQuery }}".</p>
          }

        } @else {
          <div class="client-card">
            <div class="client-avatar">{{ initiales(clientSelectionne()!.name) }}</div>
            <div class="client-info">
              <span class="client-nom">{{ clientSelectionne()!.name }}</span>
              <span class="client-tel">+224 {{ clientSelectionne()!.telephone }}</span>
            </div>
            <button mat-icon-button class="change-btn" (click)="changerClient()" matTooltip="Changer de client">
              <mat-icon>edit</mat-icon>
            </button>
          </div>
        }
      </div>
    </div>

    <!-- ─────────────────────────────────────────────── -->
    <!-- ÉTAPE 2 : Affectation pistolet                  -->
    <!-- ─────────────────────────────────────────────── -->
    <div class="step-card" [class.done]="affectationSelectionnee() !== null" [class.locked]="!clientSelectionne()">
      <div class="step-num">
        @if (affectationSelectionnee()) { <mat-icon class="done-icon">check_circle</mat-icon> }
        @else { <span>2</span> }
      </div>
      <div class="step-body">
        <div class="step-title">Pistolet (affectation en cours)</div>

        @if (displayAffectations().length === 0) {
          <p class="no-result">Aucune affectation active en ce moment.</p>
        } @else {
          <div class="aff-btns">
            @for (a of displayAffectations(); track a.id) {
              <button class="aff-btn"
                      [class.selected]="affectationSelectionnee()?.id === a.id"
                      [disabled]="!clientSelectionne()"
                      (click)="affectationSelectionnee.set(a)">
                <mat-icon>local_gas_station</mat-icon>
                <span class="aff-label">{{ a.pistoletLabel }}</span>
                <span class="aff-produit">{{ a.hydrocarbureLabel }}</span>
                <span class="aff-pompiste">{{ a.employeeLabel }}</span>
                @if (a.prix > 0) {
                  <span class="prix-hint">{{ a.prix | number:'1.0-0' }} GNF/L</span>
                }
              </button>
            }
          </div>
        }
      </div>
    </div>

    <!-- ─────────────────────────────────────────────── -->
    <!-- ÉTAPE 3 : Litres                                -->
    <!-- ─────────────────────────────────────────────── -->
    <div class="step-card" [class.done]="litres() > 0" [class.locked]="!affectationSelectionnee()">
      <div class="step-num">
        @if (litres() > 0) { <mat-icon class="done-icon">check_circle</mat-icon> }
        @else { <span>3</span> }
      </div>
      <div class="step-body">
        <div class="step-title">Quantité en litres</div>
        <div class="litres-row">
          <mat-form-field appearance="outline" class="litres-field">
            <input matInput type="number" inputmode="decimal"
                   [ngModel]="_litres()"
                   (ngModelChange)="_litres.set($event)"
                   placeholder="0"
                   [disabled]="!affectationSelectionnee()" />
            <span matSuffix>L</span>
          </mat-form-field>
          <div class="montant-display" [class.has-val]="montant() > 0">
            <span class="montant-label">Montant estimé</span>
            @if (montant() > 0) {
              <span class="montant-val">{{ montant() | number:'1.0-0' }} GNF</span>
            } @else {
              <span class="montant-hint">Calculé après soumission</span>
            }
          </div>
        </div>
      </div>
    </div>

    <!-- ── Bouton de validation ──────────────────────── -->
    <div class="submit-zone">
      <button mat-raised-button class="btn-valider"
              [disabled]="!peutValider() || loading()"
              (click)="valider()">
        @if (loading()) {
          <span>Enregistrement…</span>
        } @else {
          <ng-container><mat-icon>check_circle</mat-icon><span>Valider la créance</span></ng-container>
        }
      </button>
      <p class="submit-hint">
        @if (peutValider()) {
          {{ clientSelectionne()!.name }} ·
          {{ affectationSelectionnee()!.pistoletLabel }} ·
          {{ litres() | number:'1.0-0' }} L
        } @else {
          Complétez les 3 étapes pour valider
        }
      </p>
    </div>

  }
</div>
  `,
  styles: [`
    .page { padding: 1.25rem; max-width: 640px; margin: 0 auto; display: flex; flex-direction: column; gap: 1rem; }

    .page-header {
      display: flex; align-items: center; gap: 1rem;
      background: #fff; border-radius: 16px; padding: 1.25rem 1.5rem;
      box-shadow: 0 1px 3px rgba(0,0,0,.07);
    }
    .header-icon {
      width: 52px; height: 52px; border-radius: 14px; background: #fff3e0; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
      mat-icon { color: #f57c00; font-size: 26px; width: 26px; height: 26px; }
    }
    .page-title { margin: 0; font-size: 1.2rem; font-weight: 700; color: #0f172a; }
    .page-sub   { font-size: .78rem; color: #64748b; }

    .loading-card, .error-card {
      background: #fff; border-radius: 16px; padding: 2rem 1.5rem;
      box-shadow: 0 1px 3px rgba(0,0,0,.07);
      display: flex; flex-direction: column; align-items: center; gap: 1rem; text-align: center;
      p { color: #64748b; margin: 0; }
      mat-progress-bar { width: 100%; }
      mat-icon { font-size: 40px; width: 40px; height: 40px; color: #ef4444; }
    }

    .step-card {
      background: #fff; border-radius: 16px; padding: 1.25rem 1.5rem;
      box-shadow: 0 1px 3px rgba(0,0,0,.07);
      display: flex; gap: 1rem; align-items: flex-start;
      border: 2px solid transparent; transition: border-color .2s;
      &.done   { border-color: #bbf7d0; }
      &.locked { opacity: .5; pointer-events: none; }
    }
    .step-num {
      width: 36px; height: 36px; border-radius: 50%; background: #f1f5f9; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
      font-size: .95rem; font-weight: 700; color: #475569;
    }
    .done-icon { color: #16a34a; font-size: 28px; width: 28px; height: 28px; }
    .step-body { flex: 1; }
    .step-title { font-size: .95rem; font-weight: 700; color: #1e293b; margin-bottom: .75rem; }
    .w-full { width: 100%; }

    .search-field { width: 100%; }
    .suggestions-list { display: flex; flex-direction: column; gap: 4px; margin-top: 4px; }
    .suggestion-item {
      display: flex; align-items: center; gap: .75rem; width: 100%;
      padding: .625rem .875rem; border-radius: 10px; border: 1.5px solid #e2e8f0;
      background: #f8fafc; cursor: pointer; text-align: left; transition: all .15s;
      &:hover { border-color: #f57c00; background: #fff8f0; }
    }
    .sugg-avatar {
      width: 38px; height: 38px; border-radius: 50%; background: #f57c0022;
      display: flex; align-items: center; justify-content: center;
      font-size: .78rem; font-weight: 700; color: #f57c00; flex-shrink: 0;
    }
    .sugg-info  { flex: 1; display: flex; flex-direction: column; gap: 2px; }
    .sugg-nom   { font-size: .875rem; font-weight: 600; color: #1e293b; }
    .sugg-tel   { font-size: .75rem; color: #64748b; }
    .sugg-status { font-size: .72rem; font-weight: 600; color: #16a34a;
      &.inactive { color: #94a3b8; } }
    .no-result  { font-size: .82rem; color: #64748b; margin: .5rem 0 0; }

    .client-card {
      display: flex; align-items: center; gap: .875rem;
      padding: .75rem 1rem; border-radius: 10px;
      border: 2px solid #bbf7d0; background: #f0fdf4;
    }
    .client-avatar {
      width: 42px; height: 42px; border-radius: 50%; background: #388e3c22;
      display: flex; align-items: center; justify-content: center;
      font-size: .85rem; font-weight: 700; color: #388e3c; flex-shrink: 0;
    }
    .client-info { flex: 1; display: flex; flex-direction: column; gap: 2px; }
    .client-nom  { font-size: .9rem; font-weight: 700; color: #1e293b; }
    .client-tel  { font-size: .75rem; color: #64748b; }
    .change-btn  { color: #64748b !important; flex-shrink: 0; }

    .aff-btns { display: flex; gap: .625rem; flex-wrap: wrap; }
    .aff-btn {
      display: flex; flex-direction: column; align-items: flex-start; gap: 2px;
      padding: .75rem 1.25rem; border-radius: 12px; min-width: 130px;
      border: 2px solid #e2e8f0; background: #f8fafc; cursor: pointer; transition: all .2s;
      mat-icon { font-size: 22px; width: 22px; height: 22px; color: #f57c00; margin-bottom: 4px; }
      &.selected { border-color: #f57c00; background: #fff8f0; }
      &:hover:not(:disabled):not(.selected) { border-color: #f57c00; }
      &:disabled { opacity: .4; }
    }
    .aff-label   { font-size: .875rem; font-weight: 700; color: #1e293b; }
    .aff-produit { font-size: .72rem; font-weight: 600; color: #388e3c; }
    .aff-pompiste { font-size: .72rem; color: #64748b; }
    .prix-hint   { font-size: .65rem; color: #94a3b8; margin-top: 2px; }

    .litres-row   { display: flex; align-items: center; gap: 1rem; }
    .litres-field { width: 160px; }
    .montant-display {
      flex: 1; display: flex; flex-direction: column; gap: 2px;
      background: #f8fafc; border-radius: 10px; padding: .625rem 1rem;
      opacity: .5; transition: opacity .2s;
      &.has-val { opacity: 1; background: #e8f5e9; }
    }
    .montant-label { font-size: .68rem; font-weight: 600; color: #94a3b8; text-transform: uppercase; }
    .montant-val   { font-size: 1.2rem; font-weight: 800; color: #388e3c; }
    .montant-hint  { font-size: .75rem; color: #94a3b8; font-style: italic; }

    .submit-zone { padding: .5rem 0 1.5rem; display: flex; flex-direction: column; gap: .5rem; }
    .btn-valider {
      height: 56px; border-radius: 14px !important; font-size: 1rem; font-weight: 700;
      background: #388e3c !important; color: #fff !important;
      display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%;
      mat-icon { font-size: 22px; width: 22px; height: 22px; }
      &:disabled { opacity: .45; background: #94a3b8 !important; }
    }
    .submit-hint { text-align: center; font-size: .78rem; color: #94a3b8; margin: 0; }

    @media (max-width: 480px) {
      .page { padding: .75rem; }
      .litres-row  { flex-direction: column; align-items: stretch; }
      .litres-field { width: 100%; }
    }
  `],
})
export class CreanceRapideComponent implements OnInit {
  private readonly toastr         = inject(ToastrService);
  private readonly clientSvc      = inject(ClientService);
  private readonly affectationSvc = inject(AffectationPistoletService);
  private readonly pistoletSvc    = inject(PistoletService);
  private readonly employeeSvc    = inject(EmployeeService);
  private readonly creanceSvc     = inject(CreanceService);

  private readonly _clients      = signal<Client[]>([]);
  private readonly _affectations = signal<AffectationPistolet[]>([]);
  private readonly _pistolets    = signal<Pistolet[]>([]);
  private readonly _employees    = signal<Employee[]>([]);

  loadingData = signal(true);
  errorData   = signal('');
  loading     = signal(false);

  searchQuery        = '';
  suggestions        = signal<Client[]>([]);
  clientSelectionne  = signal<Client | null>(null);
  affectationSelectionnee = signal<DisplayAffectation | null>(null);
  _litres            = signal<number | null>(null);

  readonly displayAffectations = computed<DisplayAffectation[]>(() =>
    this._affectations()
      .filter(a => a.is_active)
      .map(a => {
        const p = this._pistolets().find(p2 => p2.id === a.pistolet_id);
        const e = this._employees().find(e2 => e2.id === a.employee_id);
        return {
          ...a,
          pistoletLabel:     p?.libelle ?? `Pistolet #${a.pistolet_id}`,
          hydrocarbureLabel: p?.hydrocarbure?.libelle ?? '—',
          employeeLabel:     e?.name ?? `Emp. #${a.employee_id}`,
          prix:              parseFloat(p?.hydrocarbure?.prix_vente ?? '0'),
        };
      })
  );

  readonly litres  = computed(() => this._litres() ?? 0);
  readonly montant = computed(() => {
    const aff = this.affectationSelectionnee();
    if (!aff || !aff.prix || !this.litres()) return 0;
    return Math.round(this.litres() * aff.prix);
  });
  readonly peutValider = computed(() =>
    this.clientSelectionne() !== null &&
    this.affectationSelectionnee() !== null &&
    this.litres() > 0
  );

  ngOnInit(): void { this.reload(); }

  reload(): void {
    this.loadingData.set(true);
    this.errorData.set('');
    forkJoin({
      clients:      this.clientSvc.list().pipe(catchError(() => of([] as Client[]))),
      affectations: this.affectationSvc.list().pipe(catchError(() => { this.toastr.warning('Aucune affectation disponible (serveur indisponible)', 'Avertissement'); return of([] as AffectationPistolet[]); })),
      pistolets:    this.pistoletSvc.list().pipe(catchError(() => of([] as Pistolet[]))),
      employees:    this.employeeSvc.list().pipe(catchError(() => of([] as Employee[]))),
    }).subscribe({
      next: ({ clients, affectations, pistolets, employees }) => {
        this._clients.set(clients.filter(c => c.is_active));
        this._affectations.set(affectations);
        this._pistolets.set(pistolets);
        this._employees.set(employees);
        this.loadingData.set(false);
      },
      error: (err: any) => {
        this.errorData.set(err?.error?.message || 'Erreur de connexion au serveur. Veuillez réessayer.');
        this.loadingData.set(false);
      },
    });
  }

  onSearch(query: string): void {
    const q = query.trim().toLowerCase();
    if (q.length < 2) { this.suggestions.set([]); return; }
    this.suggestions.set(
      this._clients().filter(c =>
        c.name.toLowerCase().includes(q) ||
        c.telephone.includes(q.replace(/\s/g, ''))
      ).slice(0, 8)
    );
  }

  selectionnerClient(c: Client): void {
    this.clientSelectionne.set(c);
    this.suggestions.set([]);
    this.searchQuery = '';
  }

  changerClient(): void {
    this.clientSelectionne.set(null);
    this.affectationSelectionnee.set(null);
    this._litres.set(null);
  }

  initiales(nom: string): string {
    return nom.split(' ').slice(0, 2).map(w => w[0] ?? '').join('').toUpperCase();
  }

  valider(): void {
    const client = this.clientSelectionne()!;
    const aff    = this.affectationSelectionnee()!;
    const today  = new Date().toISOString().split('T')[0];

    this.loading.set(true);
    this.creanceSvc.create({
      client_id:               client.id,
      affectation_pistolet_id: aff.id,
      date_creance:            today,
      total_litre:             this.litres(),
    }).subscribe({
      next: () => {
        this.loading.set(false);
        this.toastr.success(
          `${aff.pistoletLabel} · ${this.litres()} L · ${client.name}`,
          'Créance enregistrée',
        );
        this.clientSelectionne.set(null);
        this.affectationSelectionnee.set(null);
        this._litres.set(null);
        this.searchQuery = '';
      },
      error: (err: any) => {
        this.loading.set(false);
        this.toastr.error(err?.error?.message || 'Erreur lors de l\'enregistrement.', 'Erreur');
      },
    });
  }
}
