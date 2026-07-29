import { Component, signal, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent implements OnInit, OnDestroy {
  loginForm: FormGroup;
  hidePassword = signal(true);
  isLoading    = signal(false);
  loginError   = signal(false);

  slogans = [
    'Gérez votre entreprise avec intelligence',
    'Optimisez vos opérations pétrolières',
    'Une plateforme, toutes vos applications',
    'Efficacité et performance au cœur de votre activité',
  ];
  currentSloganIndex = signal(0);
  private sloganInterval: ReturnType<typeof setInterval> | null = null;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
  ) {
    this.loginForm = this.fb.group({
      phone:    ['', [Validators.required, Validators.pattern(/^[0-9]{9}$/)]],
      password: ['', Validators.required],
    });
  }

  ngOnInit(): void {
    if (this.authService.isLoggedIn()) {
      this.router.navigate(['/apps']);
      return;
    }
    this.sloganInterval = setInterval(() => {
      this.currentSloganIndex.update(i => (i + 1) % this.slogans.length);
    }, 3500);
  }

  ngOnDestroy(): void {
    if (this.sloganInterval) clearInterval(this.sloganInterval);
  }

  togglePassword(): void {
    this.hidePassword.update(v => !v);
  }

  onSubmit(): void {
    if (this.loginForm.invalid) return;
    this.isLoading.set(true);
    this.loginError.set(false);
    const { phone, password } = this.loginForm.value;
    this.authService.login(phone, password).subscribe({
      next:  () => this.router.navigate(['/apps']),
      error: () => { this.loginError.set(true); this.isLoading.set(false); },
    });
  }
}
