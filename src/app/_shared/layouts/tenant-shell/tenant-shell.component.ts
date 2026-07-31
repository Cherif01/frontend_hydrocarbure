import { Component, computed, inject, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthService } from '../../services/auth.service';
import { TENANT_MENU, APP_INFO, MenuItem } from './tenant-menu.token';
import { AppLoaderComponent } from '../../components/app-loader/app-loader.component';

@Component({
  selector: 'app-tenant-shell',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatDividerModule,
    MatTooltipModule,
    AppLoaderComponent,
  ],
  templateUrl: './tenant-shell.component.html',
  styleUrl: './tenant-shell.component.scss',
})
export class TenantShellComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  private rawMenu = inject(TENANT_MENU, { optional: true }) ?? [];
  appInfo = inject(APP_INFO, { optional: true }) ?? { name: 'Application', icon: 'apps', color: '#1a237e' };
  currentUser = this.authService.currentUser;

  isLoading = signal(true);
  sidebarCollapsed = signal(window.innerWidth < 768);
  desktopIconOnly = signal(false);

  groupedMenu = this.buildGroups();

  bottomNavItems = computed(() => {
    const flat = this.groupedMenu.flatMap(g => g.items);
    return flat.slice(0, 4);
  });

  private buildGroups(): { section: string | null; items: MenuItem[] }[] {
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

  onLoaded(): void {
    this.isLoading.set(false);
  }

  toggleSidebar(): void {
    this.sidebarCollapsed.update((v) => !v);
  }

  toggleDesktopMode(): void {
    this.desktopIconOnly.update((v) => !v);
  }

  onMobileNav(): void {
    if (window.innerWidth < 768) this.sidebarCollapsed.set(true);
  }

  goToApps(): void {
    this.router.navigate(['/apps']);
  }

  logout(): void {
    this.authService.logout();
  }
}
