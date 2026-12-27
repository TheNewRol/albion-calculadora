# Reglas para trabajar en este repositorio

App estática (un solo `index.html`) publicada con GitHub Pages desde `main`. Arquitectura en `docs/ARQUITECTURA.md`.

## Comandos

- `npm ci` una vez.
- `python3 build.py` genera `index.html`. **No se edita a mano.**
- `npm run check`: formato, arquitectura, build y tests.
- `python3 tests/smoke.py`: prueba en navegador (necesita Playwright).
- `python3 tools/update_data.py`: actualiza los datos del juego tras un parche.

## Git

- `main` siempre desplegable: lo que entra se publica. Trabaja en `feature/`, `fix/` o `hotfix/` y abre un PR.
- Commits pequeños con Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`).
- Pide confirmación antes de fusionar en `main`.

## Terminado significa

- `npm run check` en verde e `index.html` regenerado e incluido en el commit.
- Todo cálculo nuevo o corregido tiene su test en `tests/`.
- No se rompen datos del usuario: las claves `albion-*` del navegador y `personaje.json` solo cambian de forma
  aditiva. Un cambio incompatible sube `version` y migra lo anterior.
- Sin librerías en la app: las dependencias son solo de desarrollo.
- Sin secretos ni `personaje.json` en el repositorio. Todo texto que venga de un archivo o de fuera se escapa.
