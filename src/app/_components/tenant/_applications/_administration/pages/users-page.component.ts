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
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import {
  MatDialogModule,
  MatDialog,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ToastrService } from 'ngx-toastr';
import { UserService } from '../../../../../_shared/services/user.service';
import {
  User,
  UserRole,
  RegisterPayload,
} from '../../../../../_shared/api/models';

// ─── Dialog création utilisateur ──────────────────────────────────
@Component({
  selector: 'app-user-form-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
  ],
  template: `
    <div class="dlg-header">
      <div class="dlg-icon"><mat-icon>person_add</mat-icon></div>
      <div>
        <h2 mat-dialog-title>Nouvel utilisateur</h2>
        <p class="dlg-sub">Remplissez les informations du nouvel utilisateur</p>
      </div>
    </div>
    <mat-dialog-content>
      <form [formGroup]="form" class="form-grid">
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Nom complet *</mat-label>
          <mat-icon matPrefix>person</mat-icon>
          <input
            matInput
            formControlName="name"
            placeholder="Ex: Mamadou Diallo"
          />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Téléphone *</mat-label>
          <mat-icon matPrefix>phone</mat-icon>
          <input
            matInput
            formControlName="telephone"
            type="tel"
            placeholder="0700000000"
          />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Email</mat-label>
          <mat-icon matPrefix>email</mat-icon>
          <input
            matInput
            formControlName="email"
            type="email"
            placeholder="optionnel"
          />
        </mat-form-field>
        <mat-form-field appearance="outline" class="span2">
          <mat-label>Rôle</mat-label>
          <mat-icon matPrefix>security</mat-icon>
          <mat-select formControlName="role">
            <mat-option value="user">Utilisateur</mat-option>
            <mat-option value="admin">Administrateur</mat-option>
            <mat-option value="super_admin">Super Administrateur</mat-option>
            <mat-option value="client">Client</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Mot de passe *</mat-label>
          <mat-icon matPrefix>lock</mat-icon>
          <input matInput formControlName="password" type="password" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Confirmer *</mat-label>
          <mat-icon matPrefix>lock_outline</mat-icon>
          <input
            matInput
            formControlName="password_confirmation"
            type="password"
          />
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button
        mat-raised-button
        color="primary"
        (click)="submit()"
        [disabled]="form.invalid || saving()"
      >
        @if (saving()) {
          <mat-icon class="spin">sync</mat-icon>
        } @else {
          <mat-icon>person_add</mat-icon>
        }
        Créer l'utilisateur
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
        background: #dbeafe;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .dlg-icon mat-icon {
        color: #1d4ed8;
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
        min-width: 480px;
        padding-top: 12px;
      }
      .span2 {
        grid-column: span 2;
      }
      mat-form-field {
        width: 100%;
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
export class UserFormDialogComponent {
  private fb = inject(FormBuilder);
  private svc = inject(UserService);
  private dialogRef = inject(MatDialogRef<UserFormDialogComponent>);
  private toast = inject(ToastrService);

  saving = signal(false);

  form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    telephone: ['', [Validators.required, Validators.minLength(9)]],
    email: [''],
    role: ['user' as UserRole],
    password: ['', [Validators.required, Validators.minLength(6)]],
    password_confirmation: ['', Validators.required],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.value;
    const payload: RegisterPayload = {
      name: v.name!,
      telephone: v.telephone!,
      email: v.email || undefined,
      role: (v.role as UserRole) || 'user',
      password: v.password!,
      password_confirmation: v.password_confirmation!,
    };
    this.svc.createUser(payload).subscribe({
      next: (u) => {
        this.toast.success('Utilisateur créé avec succès');
        this.dialogRef.close(u);
      },
      error: (e) => {
        this.toast.error(e.message || 'Erreur lors de la création');
        this.saving.set(false);
      },
    });
  }
}

// ─── Page Utilisateurs ────────────────────────────────────────────
@Component({
  selector: 'app-users-page',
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
  ],
  template: `
    <div class="page-wrapper">
      <div class="page-header">
        <div class="header-left">
          <div class="page-icon" style="background:#f97316">
            <mat-icon>group</mat-icon>
          </div>
          <div class="header-text">
            <h1 class="page-title">Utilisateurs</h1>
            <span class="page-subtitle">
              @if (loading()) {
                Chargement...
              } @else {
                {{ users().length }} utilisateur{{
                  users().length !== 1 ? 's' : ''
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
          ><span class="btn-label">Nouvel utilisateur</span>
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
              placeholder="Rechercher un utilisateur…"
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
            <div class="sk-table">
              @for (_ of sk; track $index) {
                <div class="sk-row">
                  <div class="sk sk-avatar"></div>
                  <div class="sk-info">
                    <div class="sk sk-text-main"></div>
                    <div class="sk sk-text-sub"></div>
                  </div>
                  <div class="sk" style="width:110px;height:14px"></div>
                  <div
                    class="sk"
                    style="width:70px;height:22px;border-radius:999px"
                  ></div>
                  <div
                    class="sk"
                    style="width:70px;height:22px;border-radius:999px"
                  ></div>
                  <div class="sk" style="width:80px;height:14px"></div>
                  <div
                    class="sk"
                    style="width:100px;height:30px;border-radius:4px"
                  ></div>
                </div>
              }
            </div>
          } @else {
            <table mat-table [dataSource]="dataSource" matSort class="hg-table">
              <ng-container matColumnDef="avatar">
                <th mat-header-cell *matHeaderCellDef></th>
                <td mat-cell *matCellDef="let u">
                  @if (u.avatar_url) {
                    <img
                      [src]="u.avatar_url"
                      [alt]="u.name"
                      class="avatar-img"
                    />
                  } @else {
                    <div class="avatar-initials">{{ initials(u.name) }}</div>
                  }
                </td>
              </ng-container>

              <ng-container matColumnDef="name">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Nom</th>
                <td mat-cell *matCellDef="let u">
                  <div class="cell-main">{{ u.name }}</div>
                  <div class="cell-sub">{{ u.telephone }}</div>
                </td>
              </ng-container>

              <ng-container matColumnDef="email">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Email</th>
                <td mat-cell *matCellDef="let u" class="cell-muted">
                  {{ u.email || '—' }}
                </td>
              </ng-container>

              <ng-container matColumnDef="role">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Rôle</th>
                <td mat-cell *matCellDef="let u">
                  <span [class]="'chip chip-' + u.role">{{
                    roleLabel(u.role)
                  }}</span>
                </td>
              </ng-container>

              <ng-container matColumnDef="statut">
                <th mat-header-cell *matHeaderCellDef>Statut</th>
                <td mat-cell *matCellDef="let u">
                  <span
                    [class]="
                      u.is_active !== false
                        ? 'chip chip-actif'
                        : 'chip chip-inactif'
                    "
                  >
                    {{ u.is_active !== false ? 'Actif' : 'Inactif' }}
                  </span>
                </td>
              </ng-container>

              <ng-container matColumnDef="modules">
                <th mat-header-cell *matHeaderCellDef>Modules</th>
                <td mat-cell *matCellDef="let u">
                  @for (m of u.user_modules?.slice(0, 2); track m.id) {
                    <span class="mod-badge">{{ m.name }}</span>
                  }
                  @if (u.user_modules?.length > 2) {
                    <span class="mod-badge mod-more"
                      >+{{ u.user_modules.length - 2 }}</span
                    >
                  }
                  @if (!u.user_modules?.length) {
                    <span class="none">—</span>
                  }
                </td>
              </ng-container>

              <ng-container matColumnDef="created_at">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>
                  Créé le
                </th>
                <td mat-cell *matCellDef="let u" class="cell-muted">
                  {{ u.created_at }}
                </td>
              </ng-container>

              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Actions</th>
                <td mat-cell *matCellDef="let u" class="actions-cell">
                  <button
                    mat-raised-button
                    class="btn-toggle"
                    (click)="toggleStatus(u)"
                    [disabled]="toggling()[u.id]"
                  >
                    <mat-icon>swap_horiz</mat-icon>
                    <span class="btn-action-label">{{
                      u.is_active !== false ? 'Désactiver' : 'Activer'
                    }}</span>
                  </button>
                </td>
              </ng-container>

              <tr class="mat-row" *matNoDataRow>
                <td [colSpan]="cols.length" class="empty-state">
                  <mat-icon class="empty-icon">search_off</mat-icon>
                  <p>Aucun utilisateur trouvé pour « {{ searchValue }} »</p>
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
        min-width: 0;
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
        min-width: 800px;
      }

      ::ng-deep .hg-table .mat-mdc-header-row {
        background: #1565c0 !important;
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
        cursor: default;
      }
      .data-row:hover {
        background: #eff6ff !important;
      }
      .data-row:nth-child(even) {
        background: #f8fafc;
      }
      ::ng-deep .hg-table .mat-mdc-cell {
        font-size: 0.875rem;
        color: #1e293b;
        border: 1px solid #d1d5db !important;
        padding: 0 12px !important;
      }

      .avatar-img {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        object-fit: cover;
        border: 2px solid #e2e8f0;
      }
      .avatar-initials {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        background: #dbeafe;
        color: #1d4ed8;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 0.72rem;
        font-weight: 700;
        border: 2px solid #bfdbfe;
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
      .chip-admin {
        background: #ede9fe;
        color: #7c3aed;
      }
      .chip-super_admin {
        background: #fee2e2;
        color: #dc2626;
      }
      .chip-user {
        background: #dbeafe;
        color: #1d4ed8;
      }
      .chip-client {
        background: #ffedd5;
        color: #c2410c;
      }
      .chip-actif {
        background: #dcfce7;
        color: #15803d;
      }
      .chip-inactif {
        background: #fee2e2;
        color: #dc2626;
      }

      .mod-badge {
        display: inline-block;
        background: #f0fdf4;
        color: #16a34a;
        border: 1px solid #bbf7d0;
        border-radius: 4px;
        font-size: 0.68rem;
        padding: 1px 6px;
        margin: 1px;
        white-space: nowrap;
      }
      .mod-more {
        background: #f1f5f9;
        color: #64748b;
        border-color: #e2e8f0;
      }
      .none {
        color: #cbd5e1;
        font-size: 0.82rem;
      }

      .actions-cell {
        white-space: nowrap;
      }
      .btn-toggle {
        background: #f97316 !important;
        color: #fff !important;
        font-size: 0.72rem !important;
        height: 32px !important;
        line-height: 32px !important;
        min-width: 0 !important;
      }
      .btn-toggle mat-icon {
        font-size: 14px;
        width: 14px;
        height: 14px;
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

      .sk-table {
        padding: 0;
      }
      .sk-row {
        display: flex;
        align-items: center;
        gap: 16px;
        padding: 12px 16px;
        border-bottom: 1px solid #f1f5f9;
        background: #fff;
      }
      .sk-info {
        display: flex;
        flex-direction: column;
        gap: 6px;
        flex: 1;
        min-width: 0;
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
      .sk-avatar {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        flex-shrink: 0;
      }
      .sk-val {
        height: 28px;
        width: 60px;
        border-radius: 8px;
      }
      .sk-text-main {
        height: 14px;
        width: 70%;
        max-width: 180px;
      }
      .sk-text-sub {
        height: 11px;
        width: 50%;
        max-width: 120px;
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
        .stat-icon-wrap {
          width: 38px;
          height: 38px;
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
export class UsersPageComponent implements OnInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  private svc = inject(UserService);
  private dialog = inject(MatDialog);
  private toast = inject(ToastrService);

  loading = signal(true);
  users = signal<User[]>([]);
  toggling = signal<Record<number, boolean>>({});
  sk = Array(6).fill(0);

  dataSource = new MatTableDataSource<User>([]);
  searchValue = '';
  cols = [
    'avatar',
    'name',
    'email',
    'role',
    'statut',
    'modules',
    'created_at',
    'actions',
  ];

  stats = computed(() => {
    const list = this.users();
    const admins = list.filter(
      (u) => u.role === 'admin' || u.role === 'super_admin',
    ).length;
    const actifs = list.filter((u) => u.is_active !== false).length;
    const withModules = list.filter((u) => u.user_modules?.length > 0).length;
    return [
      {
        label: 'Total utilisateurs',
        value: list.length.toString(),
        icon: 'group',
        color: '#f97316',
      },
      {
        label: 'Administrateurs',
        value: admins.toString(),
        icon: 'admin_panel_settings',
        color: '#7c3aed',
      },
      {
        label: 'Actifs',
        value: actifs.toString(),
        icon: 'check_circle',
        color: '#10b981',
      },
      {
        label: 'Avec modules',
        value: withModules.toString(),
        icon: 'extension',
        color: '#3b82f6',
      },
    ];
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.svc.list().subscribe({
      next: (u) => {
        this.users.set(u);
        this.dataSource.data = u;
        this.loading.set(false);
        // Paginator/sort are inside @if(!loading()), so connect after DOM renders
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

  initials(name: string): string {
    return name
      .split(' ')
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  }

  roleLabel(role: UserRole): string {
    const map: Record<UserRole, string> = {
      user: 'Utilisateur',
      admin: 'Admin',
      super_admin: 'Super Admin',
      client: 'Client',
    };
    return map[role] ?? role;
  }

  openCreate(): void {
    this.dialog
      .open(UserFormDialogComponent, { width: '540px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe((r) => {
        if (r) this.load();
      });
  }

  toggleStatus(user: User): void {
    this.toggling.update((t) => ({ ...t, [user.id]: true }));
    this.svc.switchStatus(user.id).subscribe({
      next: (updated) => {
        this.users.update((list) =>
          list.map((u) => (u.id === updated.id ? updated : u)),
        );
        this.dataSource.data = this.users();
        this.toggling.update((t) => ({ ...t, [user.id]: false }));
        this.toast.success('Statut mis à jour');
      },
      error: (e) => {
        this.toast.error(e.message || 'Erreur');
        this.toggling.update((t) => ({ ...t, [user.id]: false }));
      },
    });
  }
}
