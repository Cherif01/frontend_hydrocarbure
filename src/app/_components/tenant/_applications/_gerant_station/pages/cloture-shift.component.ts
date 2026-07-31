import { Component, signal, computed, OnInit, inject } from '@angular/core';
import { CommonModule }         from '@angular/common';
import { FormsModule }          from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { MatIconModule }        from '@angular/material/icon';
import { MatButtonModule }      from '@angular/material/button';
import { MatFormFieldModule }   from '@angular/material/form-field';
import { MatInputModule }       from '@angular/material/input';
import { MatTooltipModule }     from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ToastrService }        from 'ngx-toastr';
import { forkJoin, of }         from 'rxjs';
import { catchError }           from 'rxjs/operators';
import { AffectationPistoletService } from '../../../../../_shared/services/affectation-pistolet.service';
import { PistoletService }           from '../../../../../_shared/services/pistolet.service';
import { EmployeeService }           from '../../../../../_shared/services/employee.service';
import { AffectationPistolet, Pistolet, Employee } from '../../../../../_shared/api/models';
import { NumberSpacingDirective } from '../../../../../_shared/directives/number-spacing.directive';

interface ClotureRow {
  aff:      AffectationPistolet;
  pistolet: Pistolet | undefined;
  employee: Employee | undefined;
  prix:     number;
}

@Component({
  selector: 'app-cloture-shift',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatIconModule, MatButtonModule,
    MatFormFieldModule, MatInputModule, MatTooltipModule,
    MatProgressBarModule,
    NumberSpacingDirective,
  ],
  template: `
<div class="page">

  <!-- En-tête -->
  <div class="page-header">
    <div class="header-left">
      <div class="header-icon"><mat-icon>task_alt</mat-icon></div>
      <div>
        <h1 class="page-title">Clôture de shift</h1>
        <span class="page-sub">{{ nowLabel }}</span>
      </div>
    </div>
    @if (!loadingData() && rows().length > 0) {
      <div class="shift-badge">
        <mat-icon>schedule</mat-icon>
        {{ rows().length }} affectation{{ rows().length > 1 ? 's' : '' }} en cours
      </div>
    }
  </div>

  <!-- Chargement -->
  @if (loadingData()) {
    <div class="loading-card">
      <mat-progress-bar mode="indeterminate"></mat-progress-bar>
      <p>Chargement des affectations en cours…</p>
    </div>
  } @else if (errorData()) {
    <div class="error-card">
      <mat-icon>error_outline</mat-icon>
      <p>{{ errorData() }}</p>
      <button mat-raised-button (click)="reload()">Réessayer</button>
    </div>
  } @else if (rows().length === 0) {
    <div class="empty-card">
      <mat-icon>info_outline</mat-icon>
      <p>Aucun shift en cours à clôturer.</p>
    </div>
  } @else {

    <div class="section-card">
      <div class="section-title"><mat-icon>speed</mat-icon> Relevé de clôture par pistolet</div>
      <p class="section-hint">Saisissez l'index de fermeture, les litres retournés et le montant encaissé pour chaque affectation.</p>

      <div class="pistolets-list">
        @for (row of rows(); track row.aff.id) {
          <div class="pist-card" [ngClass]="produitClass(row)">

            <!-- En-tête de la carte -->
            <div class="pist-card-header">
              <div class="pist-meta">
                <span class="pist-nom">{{ row.pistolet?.libelle ?? 'Pistolet #' + row.aff.pistolet_id }}</span>
                <span class="pist-produit-badge">{{ row.pistolet?.hydrocarbure?.libelle ?? '—' }}</span>
              </div>
              <div class="pist-employee">
                <mat-icon>person</mat-icon>
                {{ row.employee?.name ?? 'Emp. #' + row.aff.employee_id }}
              </div>
            </div>

            <!-- Grille d'inputs responsive -->
            <div class="inputs-grid">

              <!-- Index ouverture (lecture seule) -->
              <div class="input-group">
                <label class="input-label">Index ouverture</label>
                <div class="idx-locked">
                  <mat-icon>lock</mat-icon>
                  {{ row.aff.index_ouverture | number:'1.1-1' }}
                </div>
              </div>

              <!-- Index fermeture -->
              <div class="input-group">
                <label class="input-label">Index fermeture *</label>
                <mat-form-field appearance="outline" class="w-full">
                  <input matInput [appNumberSpacing]="1"
                         [(ngModel)]="indexFermeture[row.aff.id]"
                         placeholder="ex : {{ fmtNum(row.aff.index_ouverture + 100, 1) }}" />
                </mat-form-field>
              </div>

              <!-- Litres retournés -->
              <div class="input-group">
                <label class="input-label">Litres retournés</label>
                <mat-form-field appearance="outline" class="w-full">
                  <input matInput [appNumberSpacing]="1"
                         [(ngModel)]="litreRetouner[row.aff.id]"
                         placeholder="0" />
                  <span matSuffix class="gnf-suffix">L</span>
                </mat-form-field>
              </div>

              <!-- Volume calculé -->
              <div class="input-group">
                <label class="input-label">Volume calculé</label>
                <div class="calc-box" [class.has-val]="volume(row.aff) > 0">
                  <span class="calc-val">{{ fmtNum(volume(row.aff), 1) }} L</span>
                  @if (litresCompteur(row.aff) > 0 && (litreRetouner[row.aff.id] ?? 0) > 0) {
                    <span class="calc-formula">
                      {{ fmtNum(litresCompteur(row.aff), 1) }} − {{ fmtNum(litreRetouner[row.aff.id] ?? 0, 1) }} retours
                    </span>
                  }
                </div>
              </div>

              <!-- Montant encaissé -->
              <div class="input-group">
                <label class="input-label">Montant encaissé *</label>
                <mat-form-field appearance="outline" class="w-full">
                  <input matInput appNumberSpacing
                         [(ngModel)]="montantRecu[row.aff.id]"
                         placeholder="0" />
                  <span matSuffix class="gnf-suffix">GNF</span>
                </mat-form-field>
              </div>

              <!-- Écart calculé -->
              @if (row.prix > 0 && volume(row.aff) > 0) {
                <div class="input-group">
                  <label class="input-label">Écart</label>
                  <div class="ecart-box" [class.neg]="ecart(row) < 0" [class.pos]="ecart(row) > 0" [class.zero]="ecart(row) === 0">
                    {{ ecart(row) > 0 ? '+' : '' }}{{ fmtNum(ecart(row), 0) }} GNF
                  </div>
                </div>
              }

              <!-- Commentaire pleine largeur -->
              <div class="input-group span-full">
                <label class="input-label">Commentaire</label>
                <mat-form-field appearance="outline" class="w-full">
                  <input matInput [(ngModel)]="commentaires[row.aff.id]"
                         placeholder="Observation (facultatif)" />
                </mat-form-field>
              </div>

            </div>
          </div>
        }
      </div>
    </div>

    <!-- Soumettre -->
    <div class="submit-zone">
      @if (erreur()) {
        <div class="erreur-msg"><mat-icon>error_outline</mat-icon>{{ erreur() }}</div>
      }
      <button mat-raised-button class="btn-cloturer"
              (click)="soumettre()" [disabled]="loading()">
        @if (loading()) {
          <span>Clôture en cours…</span>
        } @else {
          <ng-container><mat-icon>lock</mat-icon><span>Soumettre la clôture</span></ng-container>
        }
      </button>
    </div>

  }
</div>
  `,
  styles: [`
    .page { padding: 1.25rem; max-width: 900px; margin: 0 auto; display: flex; flex-direction: column; gap: 1rem; }

    .page-header {
      display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem;
      background: #fff; border-radius: 16px; padding: 1.25rem 1.5rem;
      box-shadow: 0 1px 3px rgba(0,0,0,.07);
    }
    .header-left { display: flex; align-items: center; gap: 1rem; }
    .header-icon {
      width: 52px; height: 52px; border-radius: 14px; background: #e8f5e9;
      display: flex; align-items: center; justify-content: center;
      mat-icon { color: #388e3c; font-size: 26px; width: 26px; height: 26px; }
    }
    .page-title { margin: 0; font-size: 1.25rem; font-weight: 700; color: #0f172a; }
    .page-sub   { font-size: 0.82rem; color: #64748b; }
    .shift-badge {
      display: inline-flex; align-items: center; gap: 5px;
      background: #e8f5e9; border-radius: 100px; padding: 5px 14px;
      font-size: 0.78rem; font-weight: 600; color: #388e3c;
      mat-icon { font-size: 15px; width: 15px; height: 15px; }
    }

    .loading-card, .error-card, .empty-card {
      background: #fff; border-radius: 16px; padding: 2rem 1.5rem;
      box-shadow: 0 1px 3px rgba(0,0,0,.07);
      display: flex; flex-direction: column; align-items: center; gap: 1rem; text-align: center;
      p { color: #64748b; margin: 0; }
      mat-progress-bar { width: 100%; }
      mat-icon { font-size: 40px; width: 40px; height: 40px; }
    }
    .error-card mat-icon { color: #ef4444; }
    .empty-card mat-icon { color: #94a3b8; }

    .section-card {
      background: #fff; border-radius: 16px; padding: 1.25rem 1.5rem;
      box-shadow: 0 1px 3px rgba(0,0,0,.07);
    }
    .section-title {
      display: flex; align-items: center; gap: 7px;
      font-size: .95rem; font-weight: 700; color: #1e293b; margin-bottom: .5rem;
      mat-icon { color: #388e3c; font-size: 20px; width: 20px; height: 20px; }
    }
    .section-hint { font-size: .8rem; color: #64748b; margin: 0 0 1rem; line-height: 1.5; }

    /* ── Cartes pistolet ─────────────────────────── */
    .pistolets-list { display: flex; flex-direction: column; gap: 1rem; }

    .pist-card {
      border: 1.5px solid #e2e8f0; border-radius: 14px; background: #f8fafc; overflow: hidden;
      &.gasoil  { border-color: #bfdbfe; background: #eff6ff; }
      &.petrole { border-color: #fde68a; background: #fefce8; }
    }

    .pist-card-header {
      display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .5rem;
      padding: .875rem 1.25rem;
      border-bottom: 1px solid rgba(0,0,0,.06);
      background: rgba(255,255,255,.65);
    }
    .pist-meta { display: flex; align-items: center; gap: .625rem; flex-wrap: wrap; }
    .pist-nom  { font-size: .9rem; font-weight: 700; color: #1e293b; }
    .pist-produit-badge {
      font-size: .7rem; font-weight: 700; background: #388e3c22; color: #388e3c;
      border-radius: 100px; padding: 2px 10px;
    }
    .pist-employee {
      display: flex; align-items: center; gap: 4px;
      font-size: .78rem; color: #64748b; font-weight: 500;
      mat-icon { font-size: 15px; width: 15px; height: 15px; }
    }

    /* ── Grille d'inputs ─────────────────────────── */
    .inputs-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: .5rem 1rem;
      padding: 1rem 1.25rem 1.25rem;
    }
    @media (max-width: 768px) { .inputs-grid { grid-template-columns: repeat(2, 1fr); } }
    @media (max-width: 480px) { .inputs-grid { grid-template-columns: 1fr; } }

    .input-group  { display: flex; flex-direction: column; gap: 3px; }
    .span-full    { grid-column: 1 / -1; }
    .input-label  { font-size: .68rem; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: .05em; }
    .w-full       { width: 100%; }
    .gnf-suffix   { font-size: .75rem; color: #64748b; }

    .idx-locked {
      display: flex; align-items: center; gap: 6px;
      min-height: 56px; padding: 0 12px;
      background: #f1f5f9; border-radius: 8px; border: 1.5px solid #e2e8f0;
      font-size: .95rem; font-weight: 700; color: #475569;
      mat-icon { font-size: 14px; width: 14px; height: 14px; color: #94a3b8; }
    }

    .calc-box {
      display: flex; flex-direction: column; justify-content: center; gap: 2px;
      min-height: 56px; padding: 6px 12px;
      background: #f1f5f9; border-radius: 8px; border: 1.5px solid #e2e8f0;
      transition: all .2s;
      &.has-val { background: #e8f5e9; border-color: #bbf7d0; }
    }
    .calc-val {
      font-size: 1rem; font-weight: 700; color: #94a3b8;
      .has-val & { color: #15803d; }
    }
    .calc-formula {
      font-size: .67rem; color: #64748b; font-style: italic;
      .has-val & { color: #4ade80; }
    }

    .ecart-box {
      display: flex; align-items: center;
      min-height: 56px; padding: 0 12px;
      background: #f8fafc; border-radius: 8px; border: 1.5px solid #e2e8f0;
      font-size: 1rem; font-weight: 700; color: #94a3b8;
      &.neg  { background: #fee2e2; border-color: #fecaca; color: #dc2626; }
      &.pos  { background: #dcfce7; border-color: #bbf7d0; color: #16a34a; }
      &.zero { background: #f1f5f9; border-color: #e2e8f0; color: #64748b; }
    }

    /* ── Soumission ──────────────────────────────── */
    .submit-zone { padding: .5rem 0 1.5rem; display: flex; flex-direction: column; gap: .75rem; }
    .erreur-msg {
      display: flex; align-items: center; gap: 6px;
      background: #fee2e2; color: #dc2626; border-radius: 10px; padding: .75rem 1rem;
      font-size: .85rem; font-weight: 500;
      mat-icon { font-size: 18px; width: 18px; height: 18px; }
    }
    .btn-cloturer {
      height: 56px; border-radius: 14px !important; font-size: 1rem; font-weight: 700;
      background: #1565c0 !important; color: #fff !important;
      display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%;
      mat-icon { font-size: 22px; width: 22px; height: 22px; }
      &:disabled { opacity: .55; }
    }

    @media (max-width: 600px) {
      .page { padding: .75rem; }
      .page-title { font-size: 1.1rem; }
      .pist-card-header { padding: .75rem 1rem; }
      .inputs-grid { padding: .75rem 1rem 1rem; }
    }
  `],
})
export class ClotureShiftComponent implements OnInit {
  private readonly router    = inject(Router);
  private readonly route     = inject(ActivatedRoute);
  private readonly toastr    = inject(ToastrService);
  private readonly affectationSvc = inject(AffectationPistoletService);
  private readonly pistoletSvc    = inject(PistoletService);
  private readonly employeeSvc    = inject(EmployeeService);

  readonly nowLabel = new Date().toLocaleString('fr-GN', { dateStyle: 'medium', timeStyle: 'short' });

  private readonly _affectations = signal<AffectationPistolet[]>([]);
  private readonly _pistolets    = signal<Pistolet[]>([]);
  private readonly _employees    = signal<Employee[]>([]);

  loadingData = signal(true);
  errorData   = signal('');
  loading     = signal(false);
  erreur      = signal('');

  indexFermeture: Record<number, number | null> = {};
  litreRetouner:  Record<number, number | null> = {};
  montantRecu:    Record<number, number | null> = {};
  commentaires:   Record<number, string>        = {};

  readonly rows = computed<ClotureRow[]>(() =>
    this._affectations()
      .filter(a => a.is_active)
      .map(a => ({
        aff:      a,
        pistolet: this._pistolets().find(p => p.id === a.pistolet_id),
        employee: this._employees().find(e => e.id === a.employee_id),
        prix:     parseFloat(this._pistolets().find(p => p.id === a.pistolet_id)?.hydrocarbure?.prix_vente ?? '0'),
      }))
  );

  ngOnInit(): void { this.reload(); }

  reload(): void {
    this.loadingData.set(true);
    this.errorData.set('');
    forkJoin({
      affectations: this.affectationSvc.list(),
      pistolets:    this.pistoletSvc.list().pipe(catchError(() => of([] as Pistolet[]))),
      employees:    this.employeeSvc.list().pipe(catchError(() => of([] as Employee[]))),
    }).subscribe({
      next: ({ affectations, pistolets, employees }) => {
        this._affectations.set(affectations);
        this._pistolets.set(pistolets);
        this._employees.set(employees);
        affectations.filter(a => a.is_active).forEach(a => {
          this.indexFermeture[a.id] = null;
          this.litreRetouner[a.id]  = null;
          this.montantRecu[a.id]    = null;
          this.commentaires[a.id]   = '';
        });
        this.loadingData.set(false);
      },
      error: (err: any) => {
        this.errorData.set(err?.error?.message || 'Erreur de connexion au serveur. Veuillez réessayer.');
        this.loadingData.set(false);
      },
    });
  }

  produitClass(row: ClotureRow): string {
    const lib = (row.pistolet?.hydrocarbure?.libelle ?? '').toLowerCase();
    if (lib.includes('gasoil')) return 'gasoil';
    if (lib.includes('pétrole') || lib.includes('petrole')) return 'petrole';
    return '';
  }

  /** Litres bruts du compteur (fermeture − ouverture) */
  litresCompteur(aff: AffectationPistolet): number {
    const f = this.indexFermeture[aff.id];
    if (!f) return 0;
    return Math.max(0, f - aff.index_ouverture);
  }

  /** Volume réellement vendu = litres compteur − retours */
  volume(aff: AffectationPistolet): number {
    const retour = this.litreRetouner[aff.id] ?? 0;
    return Math.max(0, this.litresCompteur(aff) - retour);
  }

  /** Montant attendu basé sur le volume calculé */
  montantAttendu(row: ClotureRow): number {
    return Math.round(this.volume(row.aff) * row.prix);
  }

  /** Écart = reçu − attendu (positif = excédent, négatif = manque) */
  ecart(row: ClotureRow): number {
    const recu = this.montantRecu[row.aff.id] ?? 0;
    return recu - this.montantAttendu(row);
  }

  fmtNum(n: number, dec = 0): string {
    return n.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: dec });
  }

  soumettre(): void {
    this.erreur.set('');
    const rows = this.rows();

    for (const row of rows) {
      const f = this.indexFermeture[row.aff.id];
      if (!f) {
        this.erreur.set(`Index de fermeture requis pour ${row.pistolet?.libelle ?? 'Pistolet #' + row.aff.pistolet_id}.`);
        return;
      }
      if (f <= row.aff.index_ouverture) {
        this.erreur.set(`L'index de fermeture doit être supérieur à l'index d'ouverture (${row.aff.index_ouverture}).`);
        return;
      }
      const m = this.montantRecu[row.aff.id];
      if (m === null || m === undefined) {
        this.erreur.set(`Montant encaissé requis pour ${row.pistolet?.libelle ?? 'Pistolet #' + row.aff.pistolet_id}.`);
        return;
      }
    }

    this.loading.set(true);
    forkJoin(
      rows.map(row => this.affectationSvc.close(row.aff.id, {
        is_active:       false,
        index_fermeture: +this.indexFermeture[row.aff.id]!,
        litre_retouner:  +( this.litreRetouner[row.aff.id] ?? 0 ),
        montant_recu:    +this.montantRecu[row.aff.id]!,
        commentaire:     this.commentaires[row.aff.id] || undefined,
      }))
    ).subscribe({
      next: () => {
        this.loading.set(false);
        this.toastr.success(
          `${rows.length} affectation${rows.length > 1 ? 's' : ''} clôturée${rows.length > 1 ? 's' : ''}`,
          'Clôture soumise',
        );
        this.router.navigate(['../tableau-de-bord'], { relativeTo: this.route });
      },
      error: (err: any) => {
        this.loading.set(false);
        this.erreur.set(err?.error?.message || err?.message || 'Erreur lors de la clôture.');
      },
    });
  }
}
