/* ============================================================================
   LinkHub — Lógica de la aplicación
   ----------------------------------------------------------------------------
   Modelo de filtrado:
     - categoría: selección única (una activa, o ninguna = "Todos")  -> AND
     - precio:    selección múltiple (Gratis/Freemium/Pago)          -> OR interno
     - búsqueda:  texto sobre título + dominio + tags                -> AND
   Los conteos de cada categoría se recalculan sobre el set ya filtrado
   por búsqueda + precio (feedback útil), no sobre el total.
   ============================================================================ */

(function () {
  "use strict";

  const { CATEGORIAS, RECURSOS } = window.LINKHUB || { CATEGORIAS: [], RECURSOS: [] };
  const catMap = new Map(CATEGORIAS.map((c) => [c.slug, c]));

  const PRECIO_LABEL = { gratis: "Gratis", freemium: "Freemium", pago: "Pago" };

  /* ---- Estado ---- */
  const state = {
    query: "",
    category: null,          // slug o null
    prices: new Set(),       // subconjunto de {gratis,freemium,pago}
  };

  /* ---- Refs ---- */
  const $ = (sel) => document.querySelector(sel);
  const grid = $("#grid");
  const empty = $("#empty");
  const catList = $("#cat-list");
  const priceFilters = $("#price-filters");
  const searchInput = $("#search");
  const resultCount = $("#result-count");
  const mainTitle = $("#main-title");
  const mainSub = $("#main-sub");
  const sidebar = $("#sidebar");
  const scrim = $("#scrim");
  const btnOpen = $("#btn-open");
  const btnClose = $("#btn-close");

  /* ---- Utilidades ---- */
  // Normaliza para búsqueda insensible a mayúsculas y acentos.
  const norm = (s) =>
    String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

  function dominioDe(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return url;
    }
  }

  /* ---- Render de una tarjeta ---- */
  function renderCard(item) {
    const cat = catMap.get(item.categoria);
    const color = cat ? cat.color : "var(--text)";
    const onColor = cat ? cat.textoSobreColor : "#fff";
    const dominio = dominioDe(item.url);

    const card = document.createElement("article");
    card.className = "resource-card";
    card.style.setProperty("--cat", color);
    card.style.setProperty("--on", onColor);

    // Banda de categoría
    const band = document.createElement("div");
    band.className = "card-band";
    card.appendChild(band);

    // Estrella de destacado
    if (item.destacado) {
      const star = document.createElement("span");
      star.className = "card-star";
      star.textContent = "★";
      star.title = "Destacado";
      star.setAttribute("aria-label", "Destacado");
      card.appendChild(star);
    }

    // Cabecera: favicon + dominio
    const head = document.createElement("div");
    head.className = "card-head";

    const fav = document.createElement("img");
    fav.className = "card-favicon";
    fav.src = "https://www.google.com/s2/favicons?domain=" + encodeURIComponent(dominio) + "&sz=64";
    fav.alt = "Favicon de " + dominio;
    fav.loading = "lazy";
    fav.width = 28;
    fav.height = 28;
    fav.addEventListener("error", () => {
      const fallback = document.createElement("span");
      fallback.className = "card-favicon card-favicon--fallback";
      fallback.textContent = (dominio[0] || "?").toUpperCase();
      fallback.setAttribute("aria-hidden", "true");
      fav.replaceWith(fallback);
    });
    head.appendChild(fav);

    const dom = document.createElement("span");
    dom.className = "card-domain";
    dom.textContent = dominio;
    head.appendChild(dom);
    card.appendChild(head);

    // Cuerpo
    const body = document.createElement("div");
    body.className = "card-body";

    if (cat) {
      const pill = document.createElement("span");
      pill.className = "card-cat-pill";
      pill.textContent = cat.nombre;
      body.appendChild(pill);
    }

    const title = document.createElement("a");
    title.className = "card-title";
    title.href = item.url;
    title.target = "_blank";
    title.rel = "noopener noreferrer";
    title.textContent = item.titulo;
    body.appendChild(title);

    const desc = document.createElement("p");
    desc.className = "card-desc";
    desc.textContent = item.descripcion;
    body.appendChild(desc);

    const badge = document.createElement("span");
    badge.className = "price-badge price-badge--" + item.precio;
    badge.textContent = PRECIO_LABEL[item.precio] || item.precio;
    body.appendChild(badge);

    if (Array.isArray(item.tags) && item.tags.length) {
      const tags = document.createElement("div");
      tags.className = "card-tags";
      const visibles = item.tags.slice(0, 4);
      visibles.forEach((t) => {
        const tag = document.createElement("span");
        tag.className = "tag";
        tag.textContent = "#" + t;
        tags.appendChild(tag);
      });
      if (item.tags.length > visibles.length) {
        const more = document.createElement("span");
        more.className = "tag";
        more.textContent = "+" + (item.tags.length - visibles.length);
        tags.appendChild(more);
      }
      body.appendChild(tags);
    }
    card.appendChild(body);

    // Pie: botón visitar
    const foot = document.createElement("div");
    foot.className = "card-foot";
    const btn = document.createElement("a");
    btn.className = "btn-visit";
    btn.href = item.url;
    btn.target = "_blank";
    btn.rel = "noopener noreferrer";
    btn.setAttribute("aria-label", "Visitar " + item.titulo + " en " + dominio + " (se abre en nueva pestaña)");
    const btnText = document.createElement("span");
    btnText.textContent = "Visitar";
    const btnArrow = document.createElement("span");
    btnArrow.className = "btn-visit__arrow";
    btnArrow.setAttribute("aria-hidden", "true");
    btnArrow.textContent = "→";
    btn.append(btnText, btnArrow);
    foot.appendChild(btn);
    card.appendChild(foot);

    return card;
  }

  /* ---- Filtrado ---- */
  function matchesQueryPrice(item) {
    if (state.prices.size && !state.prices.has(item.precio)) return false;
    if (state.query) {
      const q = norm(state.query);
      // Busca en título, dominio, etiquetas Y descripción.
      const haystack = norm(
        item.titulo + " " +
        dominioDe(item.url) + " " +
        (item.tags || []).join(" ") + " " +
        (item.descripcion || "")
      );
      if (!haystack.includes(q)) return false;
    }
    return true;
  }

  function applyFilters() {
    // Set filtrado por búsqueda + precio (base para conteos).
    const base = RECURSOS.filter(matchesQueryPrice);

    // Conteos por categoría sobre la base.
    const counts = {};
    base.forEach((it) => { counts[it.categoria] = (counts[it.categoria] || 0) + 1; });
    updateCounts(counts, base.length);

    // Set visible: además filtra por categoría.
    const visible = state.category
      ? base.filter((it) => it.categoria === state.category)
      : base;

    renderGrid(visible);
    updateHeader(visible.length);
  }

  function renderGrid(items) {
    grid.replaceChildren();
    items.forEach((it) => grid.appendChild(renderCard(it)));
    const vacio = items.length === 0;
    empty.hidden = !vacio;
    grid.hidden = vacio;
  }

  function updateCounts(counts, total) {
    document.querySelectorAll(".cat-item").forEach((btn) => {
      const slug = btn.dataset.cat;
      const n = slug === "__all__" ? total : (counts[slug] || 0);
      const el = btn.querySelector(".cat-count");
      if (el) el.textContent = n;
    });
  }

  function updateHeader(n) {
    const cat = state.category ? catMap.get(state.category) : null;
    mainTitle.textContent = cat ? cat.nombre : "Todos los recursos";
    const recurso = n === 1 ? "recurso" : "recursos";
    resultCount.textContent = n + " " + recurso;

    const partes = [];
    if (state.prices.size) {
      partes.push([...state.prices].map((p) => PRECIO_LABEL[p]).join(" · "));
    }
    if (state.query) partes.push('"' + state.query + '"');
    mainSub.textContent =
      n + " " + recurso + (partes.length ? " · " + partes.join(" · ") : "");
  }

  /* ---- Construcción de la sidebar ---- */
  function buildCategoryList() {
    const frag = document.createDocumentFragment();

    const makeItem = (slug, nombre, color, on) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cat-item";
      btn.dataset.cat = slug;
      btn.setAttribute("aria-pressed", "false");
      if (color) btn.style.setProperty("--dot", color);
      if (on) btn.style.setProperty("--on", on);

      const dot = document.createElement("span");
      dot.className = "cat-dot";
      dot.setAttribute("aria-hidden", "true");

      const name = document.createElement("span");
      name.className = "cat-name";
      name.textContent = nombre;

      const count = document.createElement("span");
      count.className = "cat-count";
      count.textContent = "0";

      btn.append(dot, name, count);
      btn.addEventListener("click", () => onCategoryClick(slug));
      li.appendChild(btn);
      return li;
    };

    frag.appendChild(makeItem("__all__", "Todos", "#1A1A1A", "#fff"));
    CATEGORIAS.forEach((c) =>
      frag.appendChild(makeItem(c.slug, c.nombre, c.color, c.textoSobreColor))
    );
    catList.appendChild(frag);
  }

  function onCategoryClick(slug) {
    state.category = slug === "__all__" ? null : slug;
    syncCategoryUI();
    applyFilters();
    if (isDrawerOpen()) closeDrawer();
  }

  function syncCategoryUI() {
    document.querySelectorAll(".cat-item").forEach((btn) => {
      const slug = btn.dataset.cat;
      const active =
        (slug === "__all__" && !state.category) || slug === state.category;
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  /* ---- Filtros de precio ---- */
  function bindPriceFilters() {
    priceFilters.querySelectorAll(".price-toggle").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = btn.dataset.precio;
        if (state.prices.has(p)) state.prices.delete(p);
        else state.prices.add(p);
        btn.setAttribute("aria-pressed", String(state.prices.has(p)));
        applyFilters();
      });
    });
  }

  /* ---- Búsqueda (con debounce) ---- */
  function bindSearch() {
    let t;
    searchInput.addEventListener("input", () => {
      clearTimeout(t);
      t = setTimeout(() => {
        state.query = searchInput.value.trim();
        applyFilters();
      }, 120);
    });
  }

  /* ---- Limpiar filtros ---- */
  function clearAll() {
    state.query = "";
    state.category = null;
    state.prices.clear();
    searchInput.value = "";
    syncCategoryUI();
    priceFilters
      .querySelectorAll(".price-toggle")
      .forEach((b) => b.setAttribute("aria-pressed", "false"));
    applyFilters();
  }

  function bindClear() {
    document.querySelectorAll("#btn-clear, [data-clear]").forEach((b) =>
      b.addEventListener("click", clearAll)
    );
  }

  /* ---- Drawer móvil (con focus trap) ---- */
  const isDrawerOpen = () => sidebar.classList.contains("is-open");

  function openDrawer() {
    sidebar.classList.add("is-open");
    scrim.hidden = false;
    document.body.classList.add("drawer-open");
    btnOpen.setAttribute("aria-expanded", "true");
    btnClose.focus();
  }

  function closeDrawer() {
    sidebar.classList.remove("is-open");
    scrim.hidden = true;
    document.body.classList.remove("drawer-open");
    btnOpen.setAttribute("aria-expanded", "false");
    btnOpen.focus();
  }

  function trapFocus(e) {
    if (e.key !== "Tab" || !isDrawerOpen()) return;
    const focusables = sidebar.querySelectorAll(
      'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])'
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function bindDrawer() {
    btnOpen.addEventListener("click", openDrawer);
    btnClose.addEventListener("click", closeDrawer);
    scrim.addEventListener("click", closeDrawer);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isDrawerOpen()) closeDrawer();
      trapFocus(e);
    });
  }

  /* ---- Init ---- */
  function init() {
    buildCategoryList();
    bindPriceFilters();
    bindSearch();
    bindClear();
    bindDrawer();
    syncCategoryUI();
    applyFilters();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
