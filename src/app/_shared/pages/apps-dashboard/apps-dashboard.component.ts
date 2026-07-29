import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatMenuModule } from '@angular/material/menu';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatDialog, MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../services/auth.service';
import { AdminAuthService } from '../../services/admin-auth.service';
import { AdminAuthDialogComponent } from '../../components/admin-auth-dialog/admin-auth-dialog.component';
import { AppsService } from '../../services/apps.service';
import { ModuleService } from '../../services/module.service';
import { Application } from '../../models/application.model';
import { Module, UserModule } from '../../api/models';

// ─── Session cache pour les codes modules déjà vérifiés ──────────
const MODULE_SESSION_KEY = 'hg_module_auth';

function isModuleAuthorized(moduleId: number): boolean {
  try {
    const raw = sessionStorage.getItem(MODULE_SESSION_KEY);
    const ids: number[] = raw ? JSON.parse(raw) : [];
    return ids.includes(moduleId);
  } catch { return false; }
}

function authorizeModule(moduleId: number): void {
  try {
    const raw = sessionStorage.getItem(MODULE_SESSION_KEY);
    const ids: number[] = raw ? JSON.parse(raw) : [];
    if (!ids.includes(moduleId)) { ids.push(moduleId); sessionStorage.setItem(MODULE_SESSION_KEY, JSON.stringify(ids)); }
  } catch { /* ignore */ }
}

// ─── Dialog code d'accès module ──────────────────────────────────
@Component({
  selector: 'app-module-code-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatFormFieldModule,
            MatInputModule, MatButtonModule, MatIconModule],
  template: `
    <div class="dlg-top" [style.background]="data.app.color">
      <div class="dlg-app-icon">
        <mat-icon>{{ data.app.icon }}</mat-icon>
      </div>
      <div>
        <h2 mat-dialog-title>{{ data.app.name }}</h2>
        <p class="dlg-sub">Entrez votre code d'accès pour continuer</p>
      </div>
    </div>
    <mat-dialog-content>
      <div class="code-section">
        <mat-form-field appearance="outline" class="code-field">
          <mat-label>Code d'accès</mat-label>
          <mat-icon matPrefix>pin</mat-icon>
          <input matInput [(ngModel)]="code" type="password"
                 inputmode="numeric" maxlength="20"
                 placeholder="••••••" (keyup.enter)="verify()" />
        </mat-form-field>
        @if (error) {
          <div class="error-banner">
            <mat-icon>error_outline</mat-icon>
            <span>Code incorrect. Vérifiez votre code d'accès.</span>
          </div>
        }
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button mat-raised-button (click)="verify()" [disabled]="!code.trim()"
              [style.background]="data.app.color" style="color:#fff">
        <mat-icon>login</mat-icon> Entrer
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dlg-top { display:flex;align-items:center;gap:14px;padding:20px 24px;border-radius:4px 4px 0 0; }
    .dlg-app-icon { width:46px;height:46px;border-radius:12px;background:rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .dlg-app-icon mat-icon { color:#fff;font-size:26px;width:26px;height:26px; }
    h2[mat-dialog-title] { margin:0;font-size:1.05rem;font-weight:700;color:#fff; }
    .dlg-sub { margin:2px 0 0;font-size:0.78rem;color:rgba(255,255,255,.8); }
    .code-section { padding:16px 0 0; }
    .code-field { width:100%;min-width:320px; }
    .error-banner { display:flex;align-items:center;gap:8px;background:#fef2f2;color:#dc2626;border:1px solid #fca5a5;border-radius:8px;padding:10px 12px;font-size:0.82rem;margin-top:4px; }
    .error-banner mat-icon { font-size:18px;width:18px;height:18px;flex-shrink:0; }
  `],
})
export class ModuleCodeDialogComponent {
  data: { app: Application; userModule: UserModule } = inject(MAT_DIALOG_DATA);
  private dialogRef = inject(MatDialogRef<ModuleCodeDialogComponent>);

  code  = '';
  error = false;

  verify(): void {
    if (!this.code.trim()) return;
    if (this.code.trim() === this.data.userModule.code_acces) {
      authorizeModule(this.data.userModule.id);
      this.dialogRef.close(true);
    } else {
      this.error = true;
      this.code  = '';
    }
  }
}

// ─── Apps Dashboard ───────────────────────────────────────────────
@Component({
  selector: 'app-apps-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatToolbarModule,
    MatMenuModule,
    MatChipsModule,
    MatDividerModule,
    MatDialogModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './apps-dashboard.component.html',
  styleUrl: './apps-dashboard.component.scss',
})
export class AppsDashboardComponent implements OnInit {
  private authService  = inject(AuthService);
  private adminAuth    = inject(AdminAuthService);
  private appsService  = inject(AppsService);
  private moduleSvc    = inject(ModuleService);
  private router       = inject(Router);
  private dialog       = inject(MatDialog);

  currentUser  = this.authService.currentUser;
  isAdmin      = this.authService.isAdmin;
  applications = this.appsService.applications;

  loadingModules = signal(true);
  systemModules  = signal<Module[]>([]);

  // Administration est dans la navbar — toutes les autres apps sont visibles dans la grille
  visibleApps = computed(() => {
    if (!this.currentUser()) return [];
    return this.applications.filter(app => app.id !== 'administration');
  });

  accessibleCount = computed(
    () => this.visibleApps().filter(app => this.canAccess(app)).length,
  );

  ngOnInit(): void {
    this.moduleSvc.list().subscribe({
      next: (mods) => { this.systemModules.set(mods); this.loadingModules.set(false); },
      error: ()    => { this.loadingModules.set(false); },
    });
  }

  canAccess(app: Application): boolean {
    if (!this.authService.isLoggedIn()) return false;
    if (app.status !== 'active') return false;

    const user = this.currentUser();
    if (!user) return false;
    if (user.role === 'admin' || user.role === 'super_admin') return true;

    // Utilisateur standard : doit avoir une affectation active sur ce module
    if (!app.moduleKey) return false;
    return user.user_modules?.some(m => m.name === app.moduleKey && m.is_active) ?? false;
  }

  openApp(app: Application): void {
    if (!this.canAccess(app)) return;
    this.navigateToApp(app);
  }

  goToAdmin(): void {
    this.router.navigate(['/administration']);
  }

  private navigateToApp(app: Application): void {
    const user = this.currentUser();

    // super_admin : navigation directe
    if (user?.role === 'super_admin') {
      this.router.navigate([app.route]);
      return;
    }

    // admin : dialog PIN
    if (user?.role === 'admin') {
      if (this.adminAuth.isAuthorized()) {
        this.router.navigate([app.route]);
        return;
      }
      const ref = this.dialog.open(AdminAuthDialogComponent, { disableClose: true, width: '380px' });
      ref.afterClosed().subscribe((ok: boolean) => { if (ok) this.router.navigate([app.route]); });
      return;
    }

    // Utilisateur : vérification du code d'accès module
    if (app.moduleKey) {
      const userModule = user?.user_modules?.find(m => m.name === app.moduleKey && m.is_active);
      if (!userModule) return;

      // Déjà autorisé dans cette session
      if (isModuleAuthorized(userModule.id)) {
        this.router.navigate([app.route]);
        return;
      }

      const ref = this.dialog.open(ModuleCodeDialogComponent, {
        disableClose: true,
        width: '400px',
        data: { app, userModule },
      });
      ref.afterClosed().subscribe((ok: boolean) => { if (ok) this.router.navigate([app.route]); });
    }
  }

  logout(): void {
    sessionStorage.removeItem(MODULE_SESSION_KEY);
    this.authService.logout();
  }

  getLockedReason(app: Application): string {
    if (app.status === 'coming-soon') return 'Bientôt disponible';
    if (app.status === 'maintenance') return 'En maintenance';

    const user = this.currentUser();
    if (user?.role === 'user' && app.moduleKey) {
      const has = user.user_modules?.some(m => m.name === app.moduleKey && m.is_active);
      if (!has) return 'Aucune affectation — contactez votre administrateur';
    }
    return 'Accès non autorisé';
  }
}
