import { Component, inject, signal, OnInit } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { AuthService } from '../../services/auth.service';
import { AdminAuthService } from '../../services/admin-auth.service';
import { AdminAuthDialogComponent } from '../../components/admin-auth-dialog/admin-auth-dialog.component';
import { AppLoaderComponent } from '../../components/app-loader/app-loader.component';
import { TENANT_MENU, APP_INFO, MenuItem, AppInfo, REQUIRE_AUTH_CODE } from './admin-menu.token';

@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatTooltipModule,
    MatDividerModule,
    MatDialogModule,
    AppLoaderComponent,
  ],
  templateUrl: './admin-shell.component.html',
  styleUrl: './admin-shell.component.scss',
})
export class AdminShellComponent implements OnInit {
  private authService = inject(AuthService);
  private adminAuth = inject(AdminAuthService);
  private dialog = inject(MatDialog);
  private router = inject(Router);

  currentUser = this.authService.currentUser;

  private rawMenu = inject(TENANT_MENU, { optional: true }) ?? [];
  appInfo: AppInfo = inject(APP_INFO, { optional: true }) ?? { name: 'Administration', icon: 'admin_panel_settings', color: '#f97316' };
  private requireAuthCode = inject(REQUIRE_AUTH_CODE, { optional: true }) ?? true;

  isLoading = signal(true);
  sidebarOpen = signal(window.innerWidth >= 768);

  ngOnInit(): void {}

  onLoaded(): void {
    this.isLoading.set(false);
    const isSuperAdmin = this.authService.currentUser()?.role === 'super_admin';
    if (this.requireAuthCode && !isSuperAdmin && !this.adminAuth.isAuthorized()) {
      this.openAuthDialog();
    }
  }

  private openAuthDialog(): void {
    const ref = this.dialog.open(AdminAuthDialogComponent, {
      disableClose: true,
      width: '380px',
    });
    ref.afterClosed().subscribe((ok: boolean) => {
      if (!ok) this.router.navigate(['/apps']);
    });
  }

  groupedMenu(): { section: string | null; items: MenuItem[] }[] {
    const groups: { section: string | null; items: MenuItem[] }[] = [];
    let current: { section: string | null; items: MenuItem[] } | null = null;
    for (const item of this.rawMenu) {
      if (item.section || current === null) {
        current = { section: item.section ?? null, items: [] };
        groups.push(current);
      }
      current.items.push(item);
    }
    return groups;
  }

  toggleSidebar(): void {
    this.sidebarOpen.update((v) => !v);
  }

  onMobileNav(): void {
    if (window.innerWidth < 768) this.sidebarOpen.set(false);
  }

  goToApps(): void {
    this.router.navigate(['/apps']);
  }

  logout(): void {
    this.adminAuth.revoke();
    this.authService.logout();
  }
}
