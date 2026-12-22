# Encuentro Taekwondo — Front-end

Front-end en Angular 22 de la página de inscripción de alumnos a eventos (torneos, encuentros, seminarios, cursos) de Taekwon-do ITF y otras disciplinas.

La API y la base de datos están en el repositorio [encuentro-taekwondo](https://github.com/barilattiguidoa/encuentro-taekwondo).

## Cómo levantarlo

Necesitás Node 22.

1. Levantá el back-end (ver su README); queda en http://localhost:8080.
2. `npm install`
3. `npm start` y abrí http://localhost:4200

En desarrollo, las llamadas a `/api` se redirigen al back-end con `proxy.conf.json`.

## Login y sesión

- `/registro`: alta de instructores. `/ingresar`: login con mail o usuario.
- El token de acceso se guarda **solo en memoria** (nunca en localStorage). Al recargar la página
  se recupera la sesión con una cookie HttpOnly que maneja el navegador.
- `src/app/auth/auth.interceptor.ts` agrega el token a los pedidos a `/api` y lo renueva solo cuando vence.
- `src/app/auth/inactividad.service.ts` cierra la sesión a los 3 minutos sin usar la página (mouse,
  teclado o pantalla táctil). 30 segundos antes avisa. La actividad en cualquier pestaña cuenta
  para todas, y el tiempo con la página cerrada también: al volver después de 3 minutos pide login.
- `src/app/auth/guards.ts` protege las pantallas (`autenticadoGuard`, `adminGuard`). Son solo
  para la navegación: los permisos de verdad los controla el back-end.
- Si la cuenta tiene verificación en dos pasos, `/ingresar` pide después el código de la app. Los
  administradores tienen que activarla en `/seguridad` antes de administrar.
- `/olvide` y `/restablecer`: recuperar la contraseña. `/verificar-mail`: confirmar el mail con el link.

## Pantallas

| Ruta                            | Quién | Qué hace                                                                                                                                                       |
| ------------------------------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/e/:codigo`                    | Todos | Link del evento que comparte el admin: única forma de entrar a un evento nuevo e inscribir alumnos.                                                            |
| `/eventos`, `/eventos/:id`      | Todos | "Eventos disponibles": los eventos cuyo link ya abriste, para inscribir alumnos (también alumnos nuevos que no estaban cargados) y ver o editar inscripciones. |
| `/alumnos`                      | Todos | Cargar y editar los alumnos propios.                                                                                                                           |
| `/admin/eventos`                | Admin | Crear eventos, definir los datos a pedir, abrir/cerrar la inscripción y copiar o renovar el link del evento.                                                   |
| `/admin/eventos/:id/inscriptos` | Admin | Lista de inscriptos y descarga a Excel (CSV).                                                                                                                  |
| `/seguridad`                    | Todos | Confirmar mail y verificación en dos pasos.                                                                                                                    |

Las medidas de seguridad están explicadas en el back-end, en `docs/seguridad.md`.

## Estética

Los colores y las letras salen del flyer del Encuentro Taekwondo. La paleta está en variables al
principio de `src/styles.scss` (`--azul`, `--celeste`, `--lima`, `--papel`...): para cambiar un color
en toda la página alcanza con cambiarlo ahí. Las letras son Oswald (textos) y Tektur (títulos), las
dos libres e incluidas en el proyecto, sin pedirlas a otro sitio.

## Comandos

- `npm start`: servidor de desarrollo
- `npm test`: tests (Vitest)
- `npm run build`: compilación de producción en `dist/`
