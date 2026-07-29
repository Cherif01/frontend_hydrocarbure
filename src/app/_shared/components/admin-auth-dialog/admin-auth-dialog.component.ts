import { Component, signal, inject } from '@angular/core';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { AdminAuthService } from '../../services/admin-auth.service';

@Component({
  selector: 'app-admin-auth-dialog',
  standalone: true,
  imports: [
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    FormsModule,
  ],
  template: `
    <div class="auth-dialog">
      <div class="dialog-header">
        <div class="shield-icon">
          <mat-icon>shield_lock</mat-icon>
        </div>
        <h2 mat-dialog-title>Accès Administration</h2>
        <p>Entrez votre code d'autorisation pour accéder au panneau d'administration.</p>
      </div>

      <mat-dialog-content>
        <mat-form-field appearance="outline" class="code-field">
          <mat-label>Code d'autorisation</mat-label>
          <mat-icon matPrefix>lock</mat-icon>
          <input
            matInput
            [(ngModel)]="code"
            [type]="showCode() ? 'text' : 'password'"
            placeholder="••••"
            maxlength="8"
            (keyup.enter)="verify()"
            (input)="error.set(false)"
          />
          <button mat-icon-button matSuffix type="button" (click)="toggleShowCode()">
            <mat-icon>{{ showCode() ? 'visibility_off' : 'visibility' }}</mat-icon>
          </button>
        </mat-form-field>

        @if (error()) {
          <div class="error-msg">
            <mat-icon>error_outline</mat-icon>
            Code incorrect. Veuillez réessayer.
          </div>
        }

        <div class="hint-box">
          <mat-icon>info_outline</mat-icon>
          <span>Code démo : <strong>1234</strong></span>
        </div>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button mat-dialog-close>Annuler</button>
        <button mat-raised-button color="warn" (click)="verify()" [disabled]="!code">
          <mat-icon>lock_open</mat-icon>
          Valider
        </button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .auth-dialog { padding: 0.25rem; min-width: 320px; }

    .dialog-header {
      text-align: center;
      padding: 1.5rem 1rem 0.5rem;

      .shield-icon {
        width: 60px; height: 60px;
        background: linear-gradient(135deg, #1a1a1a, #333);
        border-radius: 16px;
        display: flex; align-items: center; justify-content: center;
        margin: 0 auto 1rem;

        mat-icon { font-size: 1.8rem; width: 1.8rem; height: 1.8rem; color: #f97316; }
      }

      h2 { font-size: 1.15rem; font-weight: 700; color: #1e293b; margin: 0 0 0.4rem; }
      p  { font-size: 0.82rem; color: #94a3b8; margin: 0; line-height: 1.4; }
    }

    mat-dialog-content { padding: 1.25rem 1.5rem !important; }

    .code-field { width: 100%; }

    .error-msg {
      display: flex; align-items: center; gap: 0.4rem;
      font-size: 0.82rem; color: #dc2626;
      background: #fef2f2; border: 1px solid #fecaca;
      border-radius: 8px; padding: 0.5rem 0.75rem;
      margin-top: 0.25rem;
      mat-icon { font-size: 1rem; width: 1rem; height: 1rem; }
    }

    .hint-box {
      display: flex; align-items: center; gap: 0.4rem;
      font-size: 0.78rem; color: #64748b;
      background: #f8fafc; border-radius: 8px;
      padding: 0.5rem 0.75rem; margin-top: 0.75rem;
      mat-icon { font-size: 0.95rem; width: 0.95rem; height: 0.95rem; color: #94a3b8; }
      strong { color: #1e293b; }
    }

    mat-dialog-actions {
      padding: 0.5rem 1.5rem 1.25rem !important;
      gap: 0.5rem;
    }
  `],
})
export class AdminAuthDialogComponent {
  private authService = inject(AdminAuthService);
  private dialogRef = inject(MatDialogRef<AdminAuthDialogComponent>);

  code = '';
  showCode = signal(false);
  error = signal(false);

  toggleShowCode(): void {
    this.showCode.update((v) => !v);
  }

  verify(): void {
    if (!this.code) return;
    if (this.authService.authorize(this.code)) {
      this.dialogRef.close(true);
    } else {
      this.error.set(true);
      this.code = '';
    }
  }
}
