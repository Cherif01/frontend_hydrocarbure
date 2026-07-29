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
import { forkJoin }             from 'rxjs';
import { AffectationPistoletService } from '../../../../../_shared/services/affectation-pistolet.service';
import { PistoletService }           from '../../../../../_shared/services/pistolet.service';
import { EmployeeService }           from '../../../../../_shared/services/employee.service';
import { AffectationPistolet, Pistolet, Employee } from '../../../../../_shared/api/models';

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
  ],
  template: `
<div class="page">

  <!-- ── En-tête ───────────────────────────────────────── -->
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

  <!-- ── Chargement ───────────────────────────────────── -->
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

    <!-- ── Index de fermeture ─────────────────────────── -->
    <div class="section-card">
      <div class="section-title"><mat-icon>speed</mat-icon> Relevé de clôture par pistolet</div>
      <p class="section-hint">Saisissez l'index de fermeture, les litres retournés et le montant encaissé pour chaque affectation.</p>

      <div class="pistolets-list">
        @for (row of rows(); track row.aff.id) {
          <div class="pist-row" [ngClass]="produitClass(row)">

            <div class="pist-meta">
              <span class="pist-nom">{{ row.pistolet?.libelle ?? 'Pistolet #' + row.aff.pistolet_id }}</span>
              <span class="pist-produit-badge">{{ row.pistolet?.hydrocarbure?.libelle ?? '—' }}</span>
              <span class="pist-pompiste">{{ row.employee?.name ?? 'Emp. #' + row.aff.employee_id }}</span>
            </div>

            <div class="index-bloc locked">
              <span class="idx-title">Index ouverture</span>
              <div class="idx-val">
                <mat-icon>lock</mat-icon>
                {{ row.aff.index_ouverture | number:'1.1-1' }}
              </div>
            </div>

            <div class="index-bloc editable">
              <span class="idx-title">Index fermeture</span>
              <mat-form-field appearance="outline" class="idx-field">
                <input matInput type="number" inputmode="decimal"
                       [(ngModel)]="indexFermeture[row.aff.id]"
                       [placeholder]="((row.aff.index_ouverture + 100) | number:'1.1-1') ?? ''" />
              </mat-form-field>
            </div>

            <div class="index-bloc">
              <span class="idx-title">Litres retournés</span>
              <mat-form-field appearance="outline" class="idx-field">
                <input matInput type="number" inputmode="decimal"
                       [(ngModel)]="litreRetouner[row.aff.id]"
                       placeholder="0" />
              </mat-form-field>
            </div>

            <div class="calc-bloc" [class.has-val]="volume(row.aff) > 0">
              <span class="calc-label">Volume</span>
              <span class="calc-val">{{ volume(row.aff) | number:'1.0-0' }} L</span>
            </div>

            <div class="encaiss-bloc">
              <span class="idx-title">Montant encaissé</span>
              <mat-form-field appearance="outline" class="idx-field">
                <input matInput type="number" inputmode="numeric"
                       [(ngModel)]="montantRecu[row.aff.id]"
                       placeholder="0" />
                <span matSuffix>GNF</span>
              </mat-form-field>
            </div>

            @if (row.prix > 0 && volume(row.aff) > 0) {
              <div class="ecart-bloc" [class.warn]="ecart(row) !== 0">
                <span class="calc-label">Écart</span>
                <span class="calc-val ecart" [class.neg]="ecart(row) < 0" [class.pos]="ecart(row) > 0">
                  {{ ecart(row) | number:'1.0-0' }} GNF
                </span>
              </div>
            }

          </div>
        }
      </div>
    </div>

    <!-- ── Soumettre ─────────────────────────────────── -->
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
    .page { padding: 1.25rem; max-width: 1100px; margin: 0 auto; display: flex; flex-direction: column; gap: 1rem; }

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
      font-size: .95rem; font-weight: 700; color: #1e293b; margin-bottom: .75rem;
      mat-icon { color: #388e3c; font-size: 20px; width: 20px; height: 20px; }
    }
    .section-hint { font-size: .8rem; color: #64748b; margin: 0 0 1rem; line-height: 1.5; }

    .pistolets-list { display: flex; flex-direction: column; gap: .625rem; }
    .pist-row {
      display: grid;
      grid-template-columns: 1.4fr 1fr 1fr 1fr .8fr 1fr;
      align-items: center; gap: .625rem;
      padding: .75rem 1rem; border-radius: 10px; border: 1.5px solid #e2e8f0; background: #f8fafc;
      &.gasoil  { border-color: #bfdbfe; background: #eff6ff; }
      &.petrole { border-color: #fde68a; background: #fefce8; }
    }
    .pist-meta { display: flex; flex-direction: column; gap: 3px; }
    .pist-nom  { font-size: .82rem; font-weight: 700; color: #1e293b; }
    .pist-produit-badge {
      display: inline-block; font-size: .68rem; font-weight: 700;
      background: #388e3c22; color: #388e3c; border-radius: 100px; padding: 1px 8px; width: fit-content;
    }
    .pist-pompiste { font-size: .72rem; color: #64748b; }

    .index-bloc { display: flex; flex-direction: column; gap: 3px; }
    .idx-title  { font-size: .68rem; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: .04em; }
    .idx-val    { font-size: .95rem; font-weight: 700; color: #475569; display: flex; align-items: center; gap: 4px;
      mat-icon { font-size: 13px; width: 13px; height: 13px; color: #94a3b8; }
    }
    .idx-field  { width: 100%; }

    .calc-bloc { display: flex; flex-direction: column; gap: 2px; opacity: .4; transition: opacity .2s;
      &.has-val { opacity: 1; }
    }
    .calc-label { font-size: .68rem; font-weight: 600; color: #94a3b8; text-transform: uppercase; }
    .calc-val   { font-size: .9rem; font-weight: 700; color: #0f172a; }

    .encaiss-bloc { display: flex; flex-direction: column; gap: 3px; }
    .ecart-bloc { display: flex; flex-direction: column; gap: 2px; }
    .calc-val.ecart { color: #64748b; }
    .calc-val.ecart.neg { color: #dc2626; }
    .calc-val.ecart.pos { color: #16a34a; }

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

    @media (max-width: 900px) {
      .pist-row { grid-template-columns: 1fr 1fr 1fr; }
      .pist-meta { grid-column: 1 / -1; }
    }
    @media (max-width: 600px) {
      .pist-row { grid-template-columns: 1fr 1fr; }
      .page { padding: .75rem; }
    }
    @media (max-width: 400px) {
      .pist-row { grid-template-columns: 1fr; }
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
  litreRetouner:  Record<number, number>        = {};
  montantRecu:    Record<number, number | null> = {};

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
      pistolets:    this.pistoletSvc.list(),
      employees:    this.employeeSvc.list(),
    }).subscribe({
      next: ({ affectations, pistolets, employees }) => {
        this._affectations.set(affectations);
        this._pistolets.set(pistolets);
        this._employees.set(employees);
        affectations.filter(a => a.is_active).forEach(a => {
          this.indexFermeture[a.id] = null;
          this.litreRetouner[a.id]  = 0;
          this.montantRecu[a.id]    = null;
        });
        this.loadingData.set(false);
      },
      error: (err: Error) => {
        this.errorData.set(err.message ?? 'Erreur de chargement');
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

  volume(aff: AffectationPistolet): number {
    const f = this.indexFermeture[aff.id];
    if (!f) return 0;
    return Math.max(0, f - aff.index_ouverture);
  }

  ecart(row: ClotureRow): number {
    const attendu = Math.round(this.volume(row.aff) * row.prix);
    const recu    = this.montantRecu[row.aff.id] ?? 0;
    return attendu - recu;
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
      error: (err: Error) => {
        this.loading.set(false);
        this.erreur.set(err.message ?? 'Erreur lors de la clôture.');
      },
    });
  }
}
