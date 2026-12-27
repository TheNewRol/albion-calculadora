# Albion: qué me renta

Calculadora para **Albion Online** que te dice qué comprar, qué fabricar y dónde vender, con los precios del mercado. Es un solo archivo HTML: sin cuentas, sin servidor y sin instalar nada.

## Qué hace

- **Plan de hoy:** hasta 3 rutas (refinado, capas, bolsas, encantamientos y, si viajas, comercio entre ciudades) según tu plata y tu ciudad.
- **Mi personaje:** tier, especialización y, al fabricar, maestría.
- **Mis operaciones:** lo que has comprado y el beneficio real.
- **Calculadora avanzada:** refinado, fabricación, encantamientos, artefactos, cultivos y pescadería.
- Histórico de 30 días con aviso de picos de precio y tiempo estimado de venta.

## Cómo usarla

**Ábrela en el navegador: https://thenewrol.github.io/albion-calculadora/**

También puedes descargar `index.html` y abrirlo en tu equipo. En ambos casos necesita conexión para pedir los precios.

## Instalarla en el móvil

Abre la web en el móvil y:

- **Android (Chrome):** pulsa **Instalar app**, o el menú ⋮ → _Añadir a pantalla de inicio_.
- **iPhone / iPad (Safari):** botón Compartir → _Añadir a pantalla de inicio_.

Se abre a pantalla completa, con su icono. Abre sin conexión, pero para ver precios necesita internet.

## Configurar tu personaje

Copia `personaje.example.json` como `personaje.json`, rellénalo y cárgalo desde la pestaña **Mi personaje**. Si sirves la app por HTTP y dejas `personaje.json` en la misma carpeta, se carga solo.

No publiques tu `personaje.json` si no quieres que se vea (ya está en `.gitignore`).

## Desarrollar

```bash
npm ci            # herramientas de desarrollo (la app no lleva librerías)
python3 build.py  # genera index.html a partir de src/ y data/
npm run check     # formato, arquitectura, build y tests
```

Reglas en [AGENTS.md](AGENTS.md) y diseño en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md). Tras un parche del juego,
`python3 tools/update_data.py` actualiza las recetas.

## Limitaciones

- Los precios los aportan jugadores al Albion Online Data Project: pueden estar desfasados o faltar. Compruébalos en el juego antes de comprar.
- El coste de foco usa constantes sin confirmar; compáralo con el que te muestra el juego.
- Los cálculos se han probado con datos simulados más que contra el mercado real.
- La API limita a 180 peticiones por minuto y 300 cada 5 minutos.

## Créditos

- Inspirada en las hojas de cálculo de **Dave Okey**. Visita su canal de YouTube: [@daveokey](https://www.youtube.com/@daveokey).
- Precios: [Albion Online Data Project](https://www.albion-online-data.com/).
- Datos del juego: [ao-data/ao-bin-dumps](https://github.com/ao-data/ao-bin-dumps).

## Licencia

El código es MIT (ver `LICENSE`). Los datos y nombres del juego incluidos en `index.html` pertenecen a Sandbox Interactive GmbH y no están cubiertos por esa licencia. Proyecto de fans, sin relación oficial con Sandbox Interactive.
