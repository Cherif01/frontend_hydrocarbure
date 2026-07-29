import { Component, signal, computed, OnInit, inject } from '@angular/core';
import { CommonModule }         from '@angular/common';
import { FormsModule }          from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { MatIconModule }        from '@angular/material/icon';
import { MatButtonModule }      from '@angular/material/button';
import { MatSelectModule }      from '@angular/material/select';
import { MatFormFieldModule }   from '@angular/material/form-field';
import { MatInputModule }       from '@angular/material/input';
import { MatTooltipModule }     from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ToastrService }        from 'ngx-toastr';
import { forkJoin }             from 'rxjs';
import { PistoletService }           from '../../../../../_shared/services/pistolet.service';
import { EmployeeService }           from '../../../../../_shared/services/employee.service';
import { AffectationPistoletService } from '../../../../../_shared/services/affectation-pistolet.service';
import { Pistolet, Employee }        from '../../../../../_shared/api/models';

@Component({
  selector: 'app-ouverture-shift',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatIconModule, MatButtonModule, MatSelectModule,
    MatFormFieldModule, MatInputModule, MatTooltipModule,
    MatProgressBarModule,
  ],
  template: `
<div class="page">

  <!-- ── En-tête ───────────────────────────────────────── -->
  <div class="page-header">
    <div class="header-left">
      <div class="header-icon"><mat-icon>play_circle</mat-icon></div>
      <div>
        <h1 class="page-title">Ouverture de shift</h1>
        <span class="page-sub">{{ nowLabel }}</span>
      </div>
    </div>
  </div>

  <!-- ── Chargement ───────────────────────────────────── -->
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

    <!-- ── Type de shift ─────────────────────────────── -->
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

    <!-- ── Affectations pistolets ─────────────────────── -->
    <div class="section-card">
      <div class="section-title">
        <mat-icon>speed</mat-icon>
        Affectations des pistolets
      </div>
      <p class="section-hint">Pour chaque pistolet actif, saisissez l'index d'ouverture et affectez un pompiste.</p>

      @if (activePistolets().length === 0) {
        <div class="empty-state">
          <mat-icon>info_outline</mat-icon>
          <span>Aucun pistolet actif disponible pour cette station.</span>
        </div>
      } @else {
        <div class="pistolets-grid">
          @for (p of activePistolets(); track p.id) {
            <div class="pistolet-card" [ngClass]="produitClass(p)">
              <div class="pist-header">
                <span class="pist-label">{{ p.libelle }}</span>
                <span class="pist-produit">{{ p.hydrocarbure?.libelle ?? '—' }}</span>
              </div>
              <div class="pist-index-row">
                <mat-form-field appearance="outline" class="full-field">
                  <mat-label>Index d'ouverture</mat-label>
                  <input matInput type="number" inputmode="decimal"
                         [(ngModel)]="indexOuvertures[p.id]"
                         placeholder="0.0" />
                </mat-form-field>
              </div>
              <div class="pist-pompiste-row">
                <label>Pompiste affecté</label>
                <mat-form-field appearance="outline" class="full-field">
                  <mat-select [(ngModel)]="employeeAffectes[p.id]" placeholder="Sélectionner…">
                    @for (emp of employees(); track emp.id) {
                      <mat-option [value]="emp.id">{{ emp.name }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
              </div>
            </div>
          }
        </div>
      }
    </div>

    <!-- ── Bouton d'ouverture ─────────────────────────── -->
    <div class="submit-zone">
      @if (erreur()) {
        <div class="erreur-msg"><mat-icon>error_outline</mat-icon>{{ erreur() }}</div>
      }
      <button mat-raised-button class="btn-ouvrir" (click)="ouvrir()"
              [disabled]="loading() || activePistolets().length === 0">
        @if (loading()) {
          <span>Ouverture en cours…</span>
        } @else {
          <ng-container><mat-icon>play_circle</mat-icon><span>Ouvrir le shift {{ shiftLabel() }}</span></ng-container>
        }
      </button>
    </div>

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
      background: #f8fafc;
      &.gasoil  { border-color: #bfdbfe; background: #eff6ff; }
      &.petrole { border-color: #fde68a; background: #fefce8; }
    }
    .pist-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: .5rem; }
    .pist-label  { font-size: 0.78rem; font-weight: 700; color: #1e293b; }
    .pist-produit { font-size: 0.7rem; font-weight: 600; color: #64748b; }
    .pist-index-row { margin-bottom: .5rem; }
    .pist-pompiste-row { display: flex; flex-direction: column; gap: 2px; }
    .pist-pompiste-row > label { font-size: 0.72rem; font-weight: 600; color: #64748b; margin-bottom: 2px; display: block; }
    .full-field { width: 100%; }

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

  readonly activePistolets = computed(() => this.pistolets().filter(p => p.is_active));
  readonly shiftLabel = computed(() =>
    this.shiftTypes.find(s => s.value === this.selectedShift())?.label ?? ''
  );

  ngOnInit(): void { this.reload(); }

  reload(): void {
    this.loadingData.set(true);
    this.errorData.set('');
    forkJoin({
      pistolets: this.pistoletSvc.list(),
      employees: this.employeeSvc.list(),
    }).subscribe({
      next: ({ pistolets, employees }) => {
        this.pistolets.set(pistolets);
        this.employees.set(employees.filter(e => e.is_active));
        this.loadingData.set(false);
      },
      error: (err: Error) => {
        this.errorData.set(err.message ?? 'Erreur de chargement');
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

  ouvrir(): void {
    this.erreur.set('');
    const pistolets = this.activePistolets();
    if (!pistolets.length) { this.erreur.set('Aucun pistolet actif disponible.'); return; }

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
    forkJoin(
      pistolets.map(p => this.affectationSvc.create({
        employee_id:     this.employeeAffectes[p.id]!,
        pistolet_id:     p.id,
        index_ouverture: +this.indexOuvertures[p.id]!,
      }))
    ).subscribe({
      next: () => {
        this.loading.set(false);
        this.toastr.success(`Shift ${this.shiftLabel()} ouvert`, 'Shift ouvert');
        this.router.navigate(['../tableau-de-bord'], { relativeTo: this.route });
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.erreur.set(err.message ?? "Erreur lors de l'ouverture du shift.");
      },
    });
  }
}
