import { DOCUMENT, effect, inject, Injectable, signal } from '@angular/core';
import { AuthService } from './auth.service';

/** Tiempo sin actividad después del cual se cierra la sesión. */
export const LIMITE_INACTIVIDAD_MS = 3 * 60 * 1000;

/** Cuánto antes del cierre se muestra el aviso. */
export const ANTICIPACION_AVISO_MS = 30 * 1000;

/** Solo guarda la hora de la última actividad: ningún dato de la sesión. */
const CLAVE = 'ultima-actividad';

/** Lo que cuenta como actividad: mouse, teclado, rueda y pantalla táctil. */
const EVENTOS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchmove'];

/** El mouse genera muchos eventos por segundo: alcanza con anotar uno. */
const INTERVALO_REGISTRO_MS = 1000;

/**
 * Cierra la sesión si el usuario pasa 3 minutos sin usar la página. 30 segundos antes avisa.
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
  private readonly _segundosParaCierre = signal<number | null>(null);

  /** Segundos que faltan para cerrar la sesión, o null si todavía no hay que avisar. */
  readonly segundosParaCierre = this._segundosParaCierre.asReadonly();

  constructor() {
    effect((alLimpiar) => {
      if (!this.auth.logueado()) return;
      this.iniciar();
      alLimpiar(() => this.detener());
    });
  }

  /**
   * Al abrir la página recupera la sesión, salvo que hayan pasado 3 minutos desde la última
   * actividad: el tiempo con la página cerrada también cuenta. Si no hay registro de actividad
   * tampoco la recupera, porque la sesión anterior ya se cerró.
   */
  restaurarSesion(): Promise<void> {
    return this.vencio(Date.now()) ? this.auth.descartarSesion() : this.auth.restaurarSesion();
  }

  /** El usuario eligió seguir conectado. */
  seguirConectado(): void {
    if (!this.auth.logueado()) return;
    if (this.vencio(Date.now())) {
      this.cerrar();
      return;
    }
    this.registrar(Date.now());
    this.controlar();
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
    this.olvidar();
    clearTimeout(this.temporizador);
    this._segundosParaCierre.set(null);
    for (const evento of EVENTOS) {
      this.document.removeEventListener(evento, this.alHaberActividad, { capture: true });
    }
    this.document.removeEventListener('visibilitychange', this.controlar);
  }

  private readonly alHaberActividad = (evento: Event): void => {
    const ahora = Date.now();
    const avisando = this._segundosParaCierre() !== null;
    // Con el aviso a la vista, mover el mouse no alcanza: si lo ocultara, al ir a tocar el
    // botón el clic caería en lo que está debajo.
    if (avisando && evento.type === 'pointermove' && !this.vencio(ahora)) return;
    if (ahora - this.ultima < INTERVALO_REGISTRO_MS) return;
    // Al volver de una suspensión, el primer movimiento no tiene que revivir una sesión vencida.
    if (this.vencio(ahora)) {
      this.cerrar();
    } else {
      this.registrar(ahora);
      if (avisando) this.controlar();
    }
  };

  /** Cierra la sesión si ya pasó el límite, o avisa si falta poco; si no, vuelve a controlar. */
  private readonly controlar = (): void => {
    clearTimeout(this.temporizador);
    const ahora = Date.now();
    if (this.vencio(ahora)) {
      this.cerrar();
      return;
    }
    const falta = this.ultimaActividad() + LIMITE_INACTIVIDAD_MS - ahora;
    const avisar = falta <= ANTICIPACION_AVISO_MS;
    this._segundosParaCierre.set(avisar ? Math.ceil(falta / 1000) : null);
    // Durante el aviso controla cada segundo, para la cuenta regresiva y por si hubo actividad
    // en otra pestaña.
    this.temporizador = setTimeout(
      this.controlar,
      avisar ? Math.min(falta, 1000) : falta - ANTICIPACION_AVISO_MS,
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

  /** Al terminar la sesión se borra el registro, para que no se la recupere al volver. */
  private olvidar(): void {
    this.ultima = 0;
    try {
      localStorage.removeItem(CLAVE);
    } catch {
      // Sin localStorage no hay nada que borrar.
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
