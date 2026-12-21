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
- `src/app/auth/guards.ts` protege las pantallas (`autenticadoGuard`, `rolGuard('ADMIN')`). Son solo
  para la navegación: los permisos de verdad los controla el back-end.

Las medidas de seguridad están explicadas en el back-end, en `docs/seguridad.md`.

## Comandos

- `npm start`: servidor de desarrollo
- `npm test`: tests (Vitest)
- `npm run build`: compilación de producción en `dist/`
