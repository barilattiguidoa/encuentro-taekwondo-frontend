import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  private readonly http = inject(HttpClient);

  protected readonly titulo = 'Inscripciones a eventos';
  protected readonly estadoApi = signal('consultando...');

  constructor() {
    this.http.get<{ estado: string }>('/api/estado').subscribe({
      next: (r) => this.estadoApi.set(r.estado),
      error: () => this.estadoApi.set('sin conexión'),
    });
  }
}
