# LinkHub 🔗

Un **directorio de recursos en tarjetas** (herramientas, sitios educativos, recursos gratuitos, documentación, etc.) con estilo artístico **neobrutalism**, pensado para alojarse gratis en **GitHub Pages**.

- 🎴 Recursos en tarjetas con favicon del sitio, dominio, descripción, **badge de precio** (Gratis / Freemium / Pago), etiquetas y botón _Visitar_.
- 🗂️ **Dashboard** con barra lateral: búsqueda en vivo, filtro por categoría (con conteo) y por precio.
- 📱 Totalmente **responsive**: la barra lateral se convierte en un menú deslizable (drawer) en móvil.
- ⚡ **HTML/CSS/JS puro** — sin compilación, sin dependencias, sin backend.
- ♿ Accesible: contraste alto (WCAG AA), foco visible, navegación por teclado y `prefers-reduced-motion`.

![Vista previa de LinkHub](preview-desktop.png)

---

## 📁 Estructura

```
LinkHub/
├── index.html          # Estructura de la página
├── css/styles.css      # Sistema de diseño neobrutalism
├── js/app.js           # Render, filtros, búsqueda y drawer
├── data/recursos.js    # ← TUS RECURSOS (el único archivo que editas a diario)
├── .nojekyll           # Hace que GitHub Pages sirva todo sin procesar
└── README.md
```

## ✏️ Cómo añadir o editar recursos

Todo vive en [data/recursos.js](data/recursos.js). Para añadir un recurso, copia un bloque dentro de `RECURSOS` y rellena los campos:

```js
{
  titulo:      "Nombre del sitio",
  descripcion: "Una frase corta de qué hace (máx ~110 caracteres).",
  url:         "https://ejemplo.com",
  categoria:   "desarrollo",      // slug de una categoría (ver abajo)
  precio:      "gratis",          // "gratis" | "freemium" | "pago"
  tags:        ["tag1", "tag2"],  // 2-4 etiquetas cortas
  destacado:   false              // true = marca ★ en la tarjeta
}
```

- El **dominio** y el **favicon** se calculan automáticamente desde la `url`. No hay que escribirlos.
- Las **categorías** (nombre y color de su banda) se definen en el array `CATEGORIAS` del mismo archivo. Para crear una nueva categoría, añade una entrada con `slug`, `nombre`, `color` (hex) y `textoSobreColor` (`#FFFFFF` o `#0A0A0A` según el contraste).

### Categorías incluidas

| slug | Nombre |
|------|--------|
| `desarrollo` | Herramientas de Desarrollo |
| `ia` | IA y Productividad |
| `diseno` | Diseño y UI/UX |
| `educacion` | Educación y Cursos |
| `recursos` | Recursos Gratuitos |
| `lectura` | Lectura y Documentación |

## 👀 Ver en local

- **Opción rápida:** abre `index.html` con doble clic. Funciona porque los datos están en un `.js` (no requiere servidor).
- **Opción servidor** (recomendada para probar tal cual GitHub Pages):
  ```bash
  python -m http.server 8000
  # luego abre http://localhost:8000
  ```

> Nota: los favicons se cargan desde el servicio de Google, así que necesitas conexión a internet para verlos.

## 🚀 Desplegar en GitHub Pages

1. Crea un repositorio en GitHub y sube estos archivos:
   ```bash
   git init
   git add .
   git commit -m "LinkHub: versión inicial"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/TU_REPO.git
   git push -u origin main
   ```
2. En GitHub: **Settings → Pages**.
3. En **Source**, elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`. Guarda.
4. En 1-2 minutos tu sitio estará en `https://TU_USUARIO.github.io/TU_REPO/`.

El archivo `.nojekyll` ya está incluido para que GitHub Pages sirva todos los archivos correctamente.

## 🎨 Personalización rápida

- **Colores y medidas**: variables CSS en `:root` dentro de [css/styles.css](css/styles.css) (`--accent`, `--bg`, sombras, bordes, etc.).
- **Tipografías**: Archivo Black (titulares), Inter (cuerpo) y Space Mono (metadato), cargadas desde Google Fonts en `index.html`.
- **Nombre y eslogan**: edita el bloque del logo en `index.html`.

---

Hecho con estilo neobrutalism. Bordes gruesos, sombras duras y cero blur. 🖤
