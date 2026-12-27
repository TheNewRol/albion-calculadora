# Arquitectura

Monolito modular: un único entregable (`index.html`) y módulos separados por contexto. Sin servidor.

## Capas

En orden de carga, que es el de `architecture.json`:

| Carpeta          | Se ocupa de                                 | Puede usar               |
| ---------------- | ------------------------------------------- | ------------------------ |
| `src/shared`     | ajustes, nombres, almacenamiento, avisos    | —                        |
| `src/market`     | API, precios e histórico                    | shared                   |
| `src/crafting`   | recetas, especialización, coste y beneficio | shared, market           |
| `src/operations` | compras y ventas apuntadas                  | shared                   |
| `src/planning`   | rutas del Plan de hoy                       | shared, market, crafting |
| `src/character`  | `personaje.json`                            | shared, crafting         |
| `src/ui`         | pantallas                                   | todas                    |

- Solo `ui` toca el DOM y solo `shared/storage.js` toca `localStorage`. Así el resto se prueba sin navegador.
- Cada capa publica una fachada (`exposes` en `architecture.json`). ESLint falla si otra capa usa algo que no
  está ahí o escribe en su estado. Para exponer algo nuevo se añade a la lista.
- Las capas de abajo avisan hacia arriba con `status`, `notify` e `invalidate` (`shared/hooks.js`).

## Decisiones

- **Sin framework ni módulos ES:** `build.py` concatena los archivos, así `index.html` también funciona abierto
  con doble clic. Revisar si la app deja de caber en unos pocos miles de líneas.
- **Datos del juego versionados** en `data/game.json`: el build es reproducible y no depende de terceros.
- **API:** tiempo límite de 20 s, 3 intentos con espera creciente y aleatoria, 30 s si limita.
- **No aplicado a propósito:** versionado de API, logs estructurados, feature flags y observabilidad. No hay
  servidor ni despliegues independientes. Volver atrás es revertir el commit en `main`.
