import { DOCUMENT, effect, inject, Injectable } from '@angular/core';
import { AuthService } from './auth.service';

/** Tiempo sin actividad después del cual se cierra la sesión. */
export const LIMITE_INACTIVIDAD_MS = 3 * 60 * 1000;

/** Solo guarda la hora de la última actividad: ningún dato de la sesión. */
const CLAVE = 'ultima-actividad';

/** Lo que cuenta como actividad: mouse, teclado, rueda y pantalla táctil. */
const EVENTOS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchmove'];

/** El mouse genera muchos eventos por segundo: alcanza con anotar uno. */
const INTERVALO_REGISTRO_MS = 1000;

/**
 * Cierra la sesión si el usuario pasa 3 minutos sin usar la página.
 *
 * La hora de la última actividad se comparte entre pestañas con localStorage, para que
 * trabajar en una no cierre la sesión en otra. Se compara contra el reloj, y no solo con un
 * temporizador, porque el navegador los frena en segundo plano o con la computadora suspendida.
 */
@Injectable({ providedIn: 'root' })
export class InactividadService {
  private readonly auth = inject(AuthService);
  private readonly document = inject(DOCUMENT);
  private temporizador: ReturnType<typeof setTimeout> | undefined;
  private ultima = 0;

  constructor() {
    effect((alLimpiar) => {
      if (!this.auth.logueado()) return;
      this.iniciar();
      alLimpiar(() => this.detener());
    });
  }

  private iniciar(): void {
    this.registrar(Date.now());
    for (const evento of EVENTOS) {
      this.document.addEventListener(evento, this.alHaberActividad, {
        capture: true,
        passive: true,
      });
    }
    this.document.addEventListener('visibilitychange', this.controlar);
    this.controlar();
  }

  private detener(): void {
    clearTimeout(this.temporizador);
    for (const evento of EVENTOS) {
      this.document.removeEventListener(evento, this.alHaberActividad, { capture: true });
    }
    this.document.removeEventListener('visibilitychange', this.controlar);
  }

  private readonly alHaberActividad = (): void => {
    const ahora = Date.now();
    if (ahora - this.ultima < INTERVALO_REGISTRO_MS) return;
    // Al volver de una suspensión, el primer movimiento no tiene que revivir una sesión vencida.
    if (this.vencio(ahora)) {
      this.cerrar();
    } else {
      this.registrar(ahora);
    }
  };

  /** Cierra la sesión si ya pasó el límite; si no, vuelve a controlar cuando se cumpla. */
  private readonly controlar = (): void => {
    clearTimeout(this.temporizador);
    const ahora = Date.now();
    if (this.vencio(ahora)) {
      this.cerrar();
      return;
    }
    this.temporizador = setTimeout(
      this.controlar,
      this.ultimaActividad() + LIMITE_INACTIVIDAD_MS - ahora,
    );
  };

  private vencio(ahora: number): boolean {
    return ahora - this.ultimaActividad() >= LIMITE_INACTIVIDAD_MS;
  }

  private cerrar(): void {
    this.detener();
    this.auth.cerrarPorInactividad();
  }

  private registrar(ahora: number): void {
    this.ultima = ahora;
    try {
      localStorage.setItem(CLAVE, String(ahora));
    } catch {
      // Sin localStorage, cada pestaña controla su propia actividad.
    }
  }

  /** La más reciente entre esta pestaña y las demás. */
  private ultimaActividad(): number {
    try {
      return Math.max(this.ultima, Number(localStorage.getItem(CLAVE)) || 0);
    } catch {
      return this.ultima;
    }
  }
}
