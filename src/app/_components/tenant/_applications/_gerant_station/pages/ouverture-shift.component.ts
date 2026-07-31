import { Component, signal, computed, OnInit, inject } from '@angular/core';
import { CommonModule }         from '@angular/common';
import { FormsModule }          from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule }        from '@angular/material/icon';
import { MatButtonModule }      from '@angular/material/button';
import { MatSelectModule }      from '@angular/material/select';
import { MatFormFieldModule }   from '@angular/material/form-field';
import { MatInputModule }       from '@angular/material/input';
import { MatTooltipModule }     from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ToastrService }        from 'ngx-toastr';
import { forkJoin, from, EMPTY, of } from 'rxjs';
import { concatMap, catchError } from 'rxjs/operators';
import { PistoletService }           from '../../../../../_shared/services/pistolet.service';
import { EmployeeService }           from '../../../../../_shared/services/employee.service';
import { AffectationPistoletService } from '../../../../../_shared/services/affectation-pistolet.service';
import { Pistolet, Employee, AffectationPistolet } from '../../../../../_shared/api/models';

@Component({
  selector: 'app-ouverture-shift',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterLink,
    MatIconModule, MatButtonModule, MatSelectModule,
    MatFormFieldModule, MatInputModule, MatTooltipModule,
    MatProgressBarModule,
  ],
  template: `
<div class="page">

  <!-- En-tête -->
  <div class="page-header">
    <div class="header-left">
      <div class="header-icon"><mat-icon>play_circle</mat-icon></div>
      <div>
        <h1 class="page-title">Ouverture de shift</h1>
        <span class="page-sub">{{ nowLabel }}</span>
      </div>
    </div>
  </div>

  <!-- Chargement -->
  @if (loadingData()) {
    <div class="loading-card">
      <mat-progress-bar mode="indeterminate"></mat-progress-bar>
      <p>Chargement des pistolets et employés…</p>
    </div>
  } @else if (errorData()) {
    <div class="error-card">
      <mat-icon>error_outline</mat-icon>
      <p>{{ errorData() }}</p>
      <button mat-raised-button (click)="reload()">Réessayer</button>
    </div>

  } @else {

    <!-- Type de shift -->
    <div class="section-card">
      <div class="section-title"><mat-icon>schedule</mat-icon> Informations du shift</div>
      <div class="info-field">
        <label>Type de shift</label>
        <div class="toggle-group">
          @for (s of shiftTypes; track s.value) {
            <button class="toggle-btn" [class.active]="selectedShift() === s.value"
                    (click)="selectedShift.set(s.value)">
              {{ s.label }}
            </button>
          }
        </div>
      </div>
    </div>

    <!-- Bannière info : pistolets déjà affectés (non bloquant) -->
    @if (hasActiveShift()) {
      <div class="info-banner">
        <mat-icon>info</mat-icon>
        <div class="info-banner-body">
          <span class="info-banner-title">
            {{ activeAffectations().length }} pistolet{{ activeAffectations().length > 1 ? 's' : '' }}
            déjà en cours — seuls les pistolets libres peuvent être affectés.
          </span>
          <div class="as-chips">
            @for (a of activeAffectations(); track a.id) {
              <span class="as-chip">
                <mat-icon>speed</mat-icon>{{ getPistoletLabel(a.pistolet_id) }}
              </span>
            }
          </div>
        </div>
        @if (disponiblePistolets().length === 0) {
          <a mat-raised-button class="btn-cloture" [routerLink]="['../cloture-shift']">
            <mat-icon>task_alt</mat-icon>Clôturer
          </a>
        }
      </div>
    }

    <!-- Affectations pistolets -->
    <div class="section-card">
      <div class="section-title">
        <mat-icon>speed</mat-icon>
        Affectations des pistolets
      </div>
      <p class="section-hint">Pour chaque pistolet libre, saisissez l'index d'ouverture et affectez un pompiste.</p>

      @if (activePistolets().length === 0) {
        <div class="empty-state">
          <mat-icon>info_outline</mat-icon>
          <span>Aucun pistolet actif disponible pour cette station.</span>
        </div>
      } @else {
        <div class="pistolets-grid">
          @for (p of activePistolets(); track p.id; let i = $index) {
            <div class="pistolet-card" [ngClass]="produitClass(p)"
                 [class.pist-done]="affecteDone[p.id]"
                 [class.pist-en-cours]="affecteEnCours[p.id]"
                 [class.pist-busy]="busyPistoletIds().has(p.id)">
              <div class="pist-header">
                <span class="pist-label">{{ p.libelle }}</span>
                <span class="pist-produit">{{ p.hydrocarbure?.libelle ?? '—' }}</span>
                @if (busyPistoletIds().has(p.id)) {
                  <span class="pist-busy-chip"><mat-icon>lock</mat-icon>Actif</span>
                } @else if (affecteDone[p.id]) {
                  <mat-icon class="pist-check">check_circle</mat-icon>
                } @else if (affecteEnCours[p.id]) {
                  <mat-icon class="pist-spin">sync</mat-icon>
                } @else {
                  <span class="pist-num">{{ i + 1 }}</span>
                }
              </div>
              <div class="pist-index-row">
                <mat-form-field appearance="outline" class="full-field">
                  <mat-label>Index d'ouverture</mat-label>
                  <input matInput type="number" inputmode="decimal"
                         [(ngModel)]="indexOuvertures[p.id]"
                         [disabled]="affecteDone[p.id] || busyPistoletIds().has(p.id)"
                         placeholder="0.0" />
                </mat-form-field>
              </div>
              <div class="pist-pompiste-row">
                <label>Pompiste affecté</label>
                <mat-form-field appearance="outline" class="full-field">
                  <mat-select [(ngModel)]="employeeAffectes[p.id]"
                              [disabled]="affecteDone[p.id] || busyPistoletIds().has(p.id)"
                              placeholder="Sélectionner…">
                    @for (emp of pompistes(); track emp.id) {
                      <mat-option [value]="emp.id">
                        <span class="emp-type-badge">{{ emp.post?.libelle ?? '—' }}</span>
                        {{ emp.name }}
                      </mat-option>
                    }
                  </mat-select>
                </mat-form-field>
              </div>
            </div>
          }
        </div>
        @if (loading()) {
          <div class="progress-info">
            <mat-icon class="spin-sm">sync</mat-icon>
            Affectation {{ affecteCount() }} / {{ disponiblePistolets().length }} en cours…
          </div>
        }
      }
    </div>

    <!-- Bouton d'ouverture -->
    @if (disponiblePistolets().length > 0) {
      <div class="submit-zone">
        @if (erreur()) {
          <div class="erreur-msg"><mat-icon>error_outline</mat-icon>{{ erreur() }}</div>
        }
        <button mat-raised-button class="btn-ouvrir" (click)="ouvrir()"
                [disabled]="loading()">
          @if (loading()) {
            <mat-icon class="spin">sync</mat-icon>
            <span>Ouverture en cours…</span>
          } @else {
            <mat-icon>play_circle</mat-icon>
          }
          @if (!loading()) {
            <span>Ouvrir {{ disponiblePistolets().length }} pistolet{{ disponiblePistolets().length > 1 ? 's' : '' }} — shift {{ shiftLabel() }}</span>
          }
        </button>
      </div>
    }

  }
</div>
  `,
  styles: [`
    .page { padding: 1.25rem; max-width: 900px; margin: 0 auto; display: flex; flex-direction: column; gap: 1rem; }

    .page-header {
      display: flex; align-items: center; gap: .75rem; flex-wrap: wrap;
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

    .loading-card, .error-card {
      background: #fff; border-radius: 16px; padding: 2rem 1.5rem;
      box-shadow: 0 1px 3px rgba(0,0,0,.07);
      display: flex; flex-direction: column; align-items: center; gap: 1rem; text-align: center;
      p { color: #64748b; margin: 0; }
      mat-progress-bar { width: 100%; }
      mat-icon { font-size: 40px; width: 40px; height: 40px; color: #ef4444; }
    }

    .section-card {
      background: #fff; border-radius: 16px; padding: 1.25rem 1.5rem;
      box-shadow: 0 1px 3px rgba(0,0,0,.07);
    }
    .section-title {
      display: flex; align-items: center; gap: 7px;
      font-size: 0.95rem; font-weight: 700; color: #1e293b; margin-bottom: .75rem;
      mat-icon { color: #388e3c; font-size: 20px; width: 20px; height: 20px; }
    }
    .section-hint { font-size: 0.8rem; color: #64748b; margin: 0 0 1rem; line-height: 1.5; }

    .info-field > label { display: block; font-size: 0.78rem; font-weight: 600; color: #64748b; margin-bottom: .5rem; }
    .toggle-group { display: flex; gap: 6px; flex-wrap: wrap; }
    .toggle-btn {
      padding: 0 16px; height: 40px; border-radius: 8px;
      border: 1.5px solid #e2e8f0; background: #f8fafc;
      font-size: 0.875rem; font-weight: 500; color: #475569; cursor: pointer;
      transition: all .15s;
      &.active { background: #388e3c; border-color: #388e3c; color: #fff; }
    }

    .pistolets-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: .75rem; }
    .pistolet-card {
      border: 1.5px solid #e2e8f0; border-radius: 12px; padding: .875rem;
      background: #f8fafc; position: relative; transition: all .2s;
      &.gasoil  { border-color: #bfdbfe; background: #eff6ff; }
      &.petrole { border-color: #fde68a; background: #fefce8; }
      &.pist-done { border-color: #86efac !important; background: #f0fdf4 !important; opacity: .8; }
      &.pist-en-cours { border-color: #388e3c !important; box-shadow: 0 0 0 2px #bbf7d050; }
    }
    .pist-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: .5rem; gap: 4px; }
    .pist-label  { font-size: 0.78rem; font-weight: 700; color: #1e293b; flex: 1; }
    .pist-produit { font-size: 0.7rem; font-weight: 600; color: #64748b; }
    .pist-num { width: 22px; height: 22px; border-radius: 50%; background: #e2e8f0; color: #64748b; font-size: 0.72rem; font-weight: 700; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .pist-check { color: #16a34a !important; font-size: 20px; width: 20px; height: 20px; flex-shrink: 0; }
    .pist-spin { color: #388e3c !important; font-size: 20px; width: 20px; height: 20px; flex-shrink: 0; animation: spin 1s linear infinite; }
    .pist-index-row { margin-bottom: .5rem; }
    .pist-pompiste-row { display: flex; flex-direction: column; gap: 2px; }
    .pist-pompiste-row > label { font-size: 0.72rem; font-weight: 600; color: #64748b; margin-bottom: 2px; display: block; }
    .full-field { width: 100%; }
    .progress-info { display: flex; align-items: center; gap: 6px; color: #388e3c; font-size: 0.82rem; font-weight: 600; margin-top: .5rem; padding: .5rem .75rem; background: #e8f5e9; border-radius: 8px; }
    .spin-sm { font-size: 16px; width: 16px; height: 16px; animation: spin 1s linear infinite; }

    .empty-state {
      display: flex; align-items: center; gap: 8px; padding: 1rem;
      color: #64748b; font-size: .88rem;
      mat-icon { font-size: 20px; width: 20px; height: 20px; }
    }

    .submit-zone { padding: .5rem 0 1.5rem; display: flex; flex-direction: column; gap: .75rem; }
    .erreur-msg {
      display: flex; align-items: center; gap: 6px;
      background: #fee2e2; color: #dc2626; border-radius: 10px; padding: .75rem 1rem;
      font-size: .85rem; font-weight: 500;
      mat-icon { font-size: 18px; width: 18px; height: 18px; }
    }
    .btn-ouvrir {
      height: 56px; border-radius: 14px !important; font-size: 1rem; font-weight: 700;
      background: #388e3c !important; color: #fff !important;
      display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%;
      letter-spacing: .3px;
      mat-icon { font-size: 22px; width: 22px; height: 22px; }
      &:disabled { opacity: .55; }
    }

    @media (max-width: 700px) { .pistolets-grid { grid-template-columns: 1fr 1fr; } }
    @media (max-width: 480px) { .pistolets-grid { grid-template-columns: 1fr; } .page { padding: .75rem; } }

    .info-banner {
      background: #fff7ed; border: 1.5px solid #fed7aa; border-radius: 14px;
      padding: 1rem 1.25rem; display: flex; align-items: flex-start; gap: .875rem;
      flex-wrap: wrap; box-shadow: 0 1px 3px rgba(0,0,0,.05);
      > mat-icon { color: #ea580c; font-size: 20px; width: 20px; height: 20px; flex-shrink: 0; margin-top: 2px; }
    }
    .info-banner-body { flex: 1; display: flex; flex-direction: column; gap: .5rem; }
    .info-banner-title { font-size: .82rem; font-weight: 600; color: #c2410c; }
    .as-chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .as-chip  {
      display: inline-flex; align-items: center; gap: 4px;
      background: #ffedd5; border: 1px solid #fdba74; border-radius: 100px;
      padding: 3px 10px; font-size: .75rem; font-weight: 600; color: #c2410c;
      mat-icon { font-size: 14px; width: 14px; height: 14px; }
    }
    .btn-cloture {
      background: #1565c0 !important; color: #fff !important;
      border-radius: 10px !important; white-space: nowrap;
      display: flex; align-items: center; gap: 6px;
      mat-icon { font-size: 18px; width: 18px; height: 18px; }
    }
    .pist-busy-chip {
      display: inline-flex; align-items: center; gap: 3px;
      background: #fef3c7; color: #92400e; border-radius: 100px;
      font-size: .65rem; font-weight: 700; padding: 2px 8px;
      mat-icon { font-size: 11px; width: 11px; height: 11px; }
    }
    .pist-busy { opacity: .65; pointer-events: none; }

    .emp-type-badge {
      display: inline-flex; align-items: center;
      background: #dcfce7; color: #15803d;
      border-radius: 100px; font-size: .6rem; font-weight: 700;
      padding: 1px 7px; margin-right: 6px; text-transform: uppercase; letter-spacing: .4px;
    }
  `],
})
export class OuvertureShiftComponent implements OnInit {
  private readonly router    = inject(Router);
  private readonly route     = inject(ActivatedRoute);
  private readonly toastr    = inject(ToastrService);
  private readonly pistoletSvc    = inject(PistoletService);
  private readonly employeeSvc    = inject(EmployeeService);
  private readonly affectationSvc = inject(AffectationPistoletService);

  readonly nowLabel = new Date().toLocaleString('fr-GN', { dateStyle: 'full', timeStyle: 'short' });
  readonly shiftTypes = [
    { value: 'matin', label: 'Matin (06h–14h)'       },
    { value: 'apm',   label: 'Après-midi (14h–22h)'   },
    { value: 'nuit',  label: 'Nuit (22h–06h)'         },
  ];

  pistolets   = signal<Pistolet[]>([]);
  employees   = signal<Employee[]>([]);
  loadingData = signal(true);
  errorData   = signal('');
  loading     = signal(false);
  erreur      = signal('');
  selectedShift = signal<string>('matin');

  employeeAffectes: Record<number, number | null> = {};
  indexOuvertures:  Record<number, number | null> = {};
  affecteDone:    Record<number, boolean> = {};
  affecteEnCours: Record<number, boolean> = {};
  affecteCount  = signal(0);

  activeAffectations = signal<AffectationPistolet[]>([]);
  readonly hasActiveShift   = computed(() => this.activeAffectations().length > 0);
  readonly busyPistoletIds  = computed(() => new Set(this.activeAffectations().map(a => a.pistolet_id)));

  readonly activePistolets    = computed(() => this.pistolets().filter(p => p.is_active));
  readonly disponiblePistolets = computed(() =>
    this.activePistolets().filter(p => !this.busyPistoletIds().has(p.id))
  );
  readonly shiftLabel = computed(() =>
    this.shiftTypes.find(s => s.value === this.selectedShift())?.label ?? ''
  );

  /** Filtre pompistes ; si aucun trouvé, affiche tous les employés actifs */
  readonly pompistes = computed(() => {
    const all = this.employees();
    const filtered = all.filter(e =>
      e.post?.libelle?.toLowerCase().includes('pompiste')
    );
    return filtered.length ? filtered : all;
  });

  ngOnInit(): void { this.reload(); }

  reload(): void {
    this.loadingData.set(true);
    this.errorData.set('');
    forkJoin({
      pistolets:    this.pistoletSvc.list().pipe(catchError(() => of([] as Pistolet[]))),
      employees:    this.employeeSvc.list().pipe(catchError(() => of([] as Employee[]))),
      affectations: this.affectationSvc.list().pipe(catchError(() => of([] as AffectationPistolet[]))),
    }).subscribe({
      next: ({ pistolets, employees, affectations }) => {
        this.pistolets.set(pistolets);
        this.employees.set(employees.filter(e => e.is_active));
        this.activeAffectations.set(affectations.filter(a => a.is_active));
        this.loadingData.set(false);
      },
      error: (err: any) => {
        this.errorData.set(err?.error?.message || 'Erreur de connexion au serveur. Veuillez réessayer.');
        this.loadingData.set(false);
      },
    });
  }

  produitClass(p: Pistolet): string {
    const lib = (p.hydrocarbure?.libelle ?? '').toLowerCase();
    if (lib.includes('gasoil')) return 'gasoil';
    if (lib.includes('pétrole') || lib.includes('petrole')) return 'petrole';
    return '';
  }

  getPistoletLabel(id: number): string {
    return this.pistolets().find(p => p.id === id)?.libelle ?? `Pistolet #${id}`;
  }

  ouvrir(): void {
    this.erreur.set('');
    const pistolets = this.disponiblePistolets();
    if (!pistolets.length) { this.erreur.set('Aucun pistolet libre à affecter.'); return; }

    for (const p of pistolets) {
      if (!this.employeeAffectes[p.id]) {
        this.erreur.set(`Veuillez affecter un pompiste au ${p.libelle}.`); return;
      }
      const idx = this.indexOuvertures[p.id];
      if (idx === null || idx === undefined) {
        this.erreur.set(`Index d'ouverture requis pour ${p.libelle}.`); return;
      }
    }

    this.loading.set(true);
    this.affecteCount.set(0);
    this.affecteDone    = {};
    this.affecteEnCours = {};

    from(pistolets).pipe(
      concatMap(p => {
        this.affecteEnCours[p.id] = true;
        return this.affectationSvc.create({
          employee_id:     this.employeeAffectes[p.id]!,
          pistolet_id:     p.id,
          index_ouverture: +this.indexOuvertures[p.id]!,
        }).pipe(
          catchError((err: any) => {
            this.loading.set(false);
            this.affecteEnCours[p.id] = false;
            this.erreur.set(`${p.libelle} : ${err?.error?.message || err?.message || 'Erreur'}`);
            return EMPTY;
          })
        );
      })
    ).subscribe({
      next: (result) => {
        const p = pistolets.find(x => x.id === result.pistolet_id);
        if (p) {
          this.affecteEnCours[p.id] = false;
          this.affecteDone[p.id]    = true;
        }
        this.affecteCount.update(n => n + 1);
      },
      complete: () => {
        if (this.erreur()) return;
        this.loading.set(false);
        this.toastr.success(`${pistolets.length} pistolet(s) affecté(s)`, `Shift ${this.shiftLabel()} ouvert`);
        this.router.navigate(['../shifts'], { relativeTo: this.route });
      },
    });
  }
}
