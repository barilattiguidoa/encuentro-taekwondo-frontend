import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './auth/auth.service';
import { InactividadService } from './auth/inactividad.service';

@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly auth = inject(AuthService);
  protected readonly titulo = 'Inscripciones a eventos';
  /** Al crearse empieza a vigilar la inactividad. */
  protected readonly inactividad = inject(InactividadService);
}
