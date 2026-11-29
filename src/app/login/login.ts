import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { FirebaseError } from 'firebase/app';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  private authService = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  loading = signal(false);
  error = signal('');

  async submit() {
    if (!this.email || !this.password) {
      this.error.set('Remplis l’email et le mot de passe');
      return;
    }
    this.loading.set(true);
    this.error.set('');
    try {
      await this.authService.login(this.email, this.password);
      await this.router.navigateByUrl('/');
    } catch (e) {
      this.error.set(this.errorMessage(e instanceof FirebaseError ? e.code : undefined));
    } finally {
      this.loading.set(false);
    }
  }

  private errorMessage(code?: string) {
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Email ou mot de passe incorrect';
      case 'auth/invalid-email':
        return 'Adresse email invalide';
      case 'auth/too-many-requests':
        return 'Trop de tentatives, réessaie dans quelques minutes';
      case 'auth/network-request-failed':
        return 'Pas de connexion Internet';
      default:
        return 'Erreur de connexion';
    }
  }
}