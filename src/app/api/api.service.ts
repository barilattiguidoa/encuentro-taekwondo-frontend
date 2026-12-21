import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import {
  Alumno,
  AlumnoDatos,
  Campo,
  DatosInscripcion,
  Disciplina,
  EstadoEvento,
  EstadoInscripcion,
  EventoDatos,
  EventoDetalle,
  EventoResumen,
  Inscripcion,
  Inscripto,
  Plantilla,
} from './modelos';

/** Todas las llamadas a la API de eventos, alumnos e inscripciones. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private disciplinas$?: Observable<Disciplina[]>;

  /** Las disciplinas casi no cambian: se piden una vez por sesión. */
  disciplinas(): Observable<Disciplina[]> {
    this.disciplinas$ ??= this.http.get<Disciplina[]>('/api/disciplinas').pipe(shareReplay(1));
    return this.disciplinas$;
  }

  // ===== Eventos (instructor) =====
  // A un evento se entra con el link del admin (código); abrirlo lo suma a la lista del instructor.

  /** "Eventos disponibles": los eventos cuyo link abrió el instructor. */
  eventosInscriptos(): Observable<EventoResumen[]> {
    return this.http.get<EventoResumen[]>('/api/eventos/inscriptos');
  }
  /** Abre el evento con el código del link y lo suma a "Eventos disponibles" del instructor. */
  eventoPorCodigo(codigo: string): Observable<EventoDetalle> {
    return this.http.post<EventoDetalle>(`/api/eventos/acceso/${encodeURIComponent(codigo)}`, {});
  }
  evento(id: number): Observable<EventoDetalle> {
    return this.http.get<EventoDetalle>(`/api/eventos/${id}`);
  }
  precarga(
    eventoId: number,
    alumnoId: number,
    codigo?: string | null,
  ): Observable<DatosInscripcion> {
    const params: Record<string, string | number> = codigo ? { alumnoId, codigo } : { alumnoId };
    return this.http.get<DatosInscripcion>(`/api/eventos/${eventoId}/precarga`, { params });
  }

  // ===== Alumnos =====
  alumnos(): Observable<Alumno[]> {
    return this.http.get<Alumno[]>('/api/alumnos');
  }
  alumno(id: number): Observable<Alumno> {
    return this.http.get<Alumno>(`/api/alumnos/${id}`);
  }
  crearAlumno(datos: AlumnoDatos): Observable<Alumno> {
    return this.http.post<Alumno>('/api/alumnos', datos);
  }
  actualizarAlumno(id: number, datos: AlumnoDatos): Observable<Alumno> {
    return this.http.put<Alumno>(`/api/alumnos/${id}`, datos);
  }
  borrarAlumno(id: number): Observable<void> {
    return this.http.delete<void>(`/api/alumnos/${id}`);
  }

  // ===== Inscripciones =====
  inscribir(
    eventoId: number,
    alumnoId: number,
    datos: DatosInscripcion,
    codigo?: string | null,
  ): Observable<Inscripcion> {
    return this.http.post<Inscripcion>(`/api/eventos/${eventoId}/inscripciones`, {
      alumnoId,
      datos,
      codigo: codigo ?? null,
    });
  }
  /** Inscribe a un alumno que no estaba cargado: queda también en "Mis alumnos". */
  inscribirNuevo(
    eventoId: number,
    alumnoNuevo: AlumnoDatos,
    datos: DatosInscripcion,
    codigo?: string | null,
  ): Observable<Inscripcion> {
    return this.http.post<Inscripcion>(`/api/eventos/${eventoId}/inscripciones`, {
      alumnoNuevo,
      datos,
      codigo: codigo ?? null,
    });
  }
  misInscripciones(eventoId?: number): Observable<Inscripcion[]> {
    const params: Record<string, number> = eventoId ? { eventoId } : {};
    return this.http.get<Inscripcion[]>('/api/inscripciones', { params });
  }
  actualizarInscripcion(id: number, datos: DatosInscripcion): Observable<Inscripcion> {
    return this.http.put<Inscripcion>(`/api/inscripciones/${id}`, { datos });
  }
  cancelarInscripcion(id: number): Observable<Inscripcion> {
    return this.http.delete<Inscripcion>(`/api/inscripciones/${id}`);
  }

  // ===== Admin =====
  eventosAdmin(): Observable<EventoResumen[]> {
    return this.http.get<EventoResumen[]>('/api/admin/eventos');
  }
  eventoAdmin(id: number): Observable<EventoDetalle> {
    return this.http.get<EventoDetalle>(`/api/admin/eventos/${id}`);
  }
  crearEvento(datos: EventoDatos, plantillaId?: number | null): Observable<EventoDetalle> {
    const params: Record<string, number> = plantillaId ? { plantillaId } : {};
    return this.http.post<EventoDetalle>('/api/admin/eventos', datos, { params });
  }
  actualizarEvento(id: number, datos: EventoDatos): Observable<EventoDetalle> {
    return this.http.put<EventoDetalle>(`/api/admin/eventos/${id}`, datos);
  }
  guardarCampos(id: number, campos: Campo[]): Observable<EventoDetalle> {
    return this.http.put<EventoDetalle>(`/api/admin/eventos/${id}/campos`, { campos });
  }
  cambiarEstado(id: number, estado: EstadoEvento): Observable<EventoDetalle> {
    return this.http.put<EventoDetalle>(`/api/admin/eventos/${id}/estado`, { estado });
  }
  /** Genera un link nuevo para el evento: el anterior deja de funcionar. */
  regenerarLink(id: number): Observable<EventoDetalle> {
    return this.http.post<EventoDetalle>(`/api/admin/eventos/${id}/codigo-acceso`, {});
  }
  borrarEvento(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/eventos/${id}`);
  }
  plantillas(): Observable<Plantilla[]> {
    return this.http.get<Plantilla[]>('/api/admin/plantillas');
  }
  inscriptos(eventoId: number): Observable<Inscripto[]> {
    return this.http.get<Inscripto[]>(`/api/admin/eventos/${eventoId}/inscripciones`);
  }
  inscriptosCsv(eventoId: number): Observable<Blob> {
    return this.http.get(`/api/admin/eventos/${eventoId}/inscripciones.csv`, {
      responseType: 'blob',
    });
  }
  cambiarEstadoInscripcion(id: number, estado: EstadoInscripcion): Observable<Inscripto> {
    return this.http.put<Inscripto>(`/api/admin/inscripciones/${id}/estado`, { estado });
  }
}
