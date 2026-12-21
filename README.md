# Encuentro Taekwondo — Front-end

Front-end en Angular 22 de la página de inscripción de alumnos a eventos (torneos, encuentros, seminarios, cursos) de Taekwon-do ITF y otras disciplinas.

La API y la base de datos están en el repositorio [encuentro-taekwondo](https://github.com/barilattiguidoa/encuentro-taekwondo).

## Cómo levantarlo

Necesitás Node 22.

1. Levantá el back-end (ver su README); queda en http://localhost:8080.
2. `npm install`
3. `npm start` y abrí http://localhost:4200

En desarrollo, las llamadas a `/api` se redirigen al back-end con `proxy.conf.json`.

## Comandos

- `npm start`: servidor de desarrollo
- `npm test`: tests (Vitest)
- `npm run build`: compilación de producción en `dist/`
