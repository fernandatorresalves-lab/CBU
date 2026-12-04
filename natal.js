// ============================================================
// LISTA DE NATAL (wishlist)
// Se usa en index.html y sportwear.html.
// La lista se guarda en el teléfono de cada persona (localStorage "cbu_wishlist").
// Cada item: { key, group, t ('b' belleza | 'r' ropa), id, talla, name, price, img, encargo }
// ============================================================
(function () {
  const WISH_KEY = 'cbu_wishlist';
  const NAME_KEY = 'cbu_wishlist_nombre';
  const IMG_EXTS = ['png', 'jpg', 'PNG', 'JPG', 'jpeg'];

  function load() { try { return JSON.parse(localStorage.getItem(WISH_KEY)) || []; } catch (e) { return []; } }
  function save() { try { localStorage.setItem(WISH_KEY, JSON.stringify(wish)); } catch (e) {} }
  let wish = load();
  const registry = {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function money(n) { return '$' + Number(n || 0).toLocaleString('es-CL'); }
  function tallaTxt(t) { return /^no aplica$/i.test(t || '') ? 'Única' : t; }

  // Foto: prueba .png, .jpg, etc. hasta encontrar la que existe
  function imgTag(base, alt, cls) {
    return `<img class="${cls || ''}" src="${esc(base)}.${IMG_EXTS[0]}" alt="${esc(alt)}" loading="lazy" data-base="${esc(base)}" data-ext="0" onerror="NatalWish._imgErr(this)">`;
  }
  function imgErr(img) {
    const k = (parseInt(img.dataset.ext, 10) || 0) + 1;
    if (k < IMG_EXTS.length) { img.dataset.ext = k; img.src = img.dataset.base + '.' + IMG_EXTS[k]; }
    else img.style.visibility = 'hidden';
  }

  const HEART_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';

  function hasGroup(group) { return wish.some(w => w.group === String(group)); }

  // Corazón para una tarjeta. entry = datos del producto; onclick opcional (ropa con varias tallas)
  function heart(entry, onclickJs) {
    const key = entry.t === 'r' ? entry.id + '~' + entry.talla : String(entry.id);
    const e = { ...entry, key, id: String(entry.id), group: String(entry.group || entry.id) };
    registry[key] = e;
    const click = onclickJs || `NatalWish.toggle('${esc(key)}')`;
    return `<button type="button" class="wish-heart ${hasGroup(e.group) ? 'on' : ''}" data-wish-group="${esc(e.group)}"
      aria-label="Agregar a mi lista de Natal" onclick="event.stopPropagation(); ${click}">${HEART_SVG}</button>`;
  }

  function toggle(key) {
    const e = registry[key];
    if (!e) return;
    if (hasGroup(e.group)) wish = wish.filter(w => w.group !== e.group);
    else { wish.push(e); pulse(); }
    save(); refresh();
  }
  function add(entry) {
    const key = entry.t === 'r' ? entry.id + '~' + entry.talla : String(entry.id);
    registry[key] = { ...entry, key, id: String(entry.id), group: String(entry.group || entry.id) };
    toggle(key);
  }
  function remove(key) { wish = wish.filter(w => w.key !== key); save(); refresh(); renderModal(); }

  function refresh() {
    document.querySelectorAll('[data-wish-group]').forEach(b => b.classList.toggle('on', hasGroup(b.dataset.wishGroup)));
    const pill = document.getElementById('wishPill');
    if (pill) {
      pill.style.display = wish.length ? 'flex' : 'none';
      document.getElementById('wishCount').textContent = wish.length;
    }
  }
  function pulse() {
    const pill = document.getElementById('wishPill');
    if (!pill) return;
    pill.classList.remove('pulse'); void pill.offsetWidth; pill.classList.add('pulse');
  }

  // ---------- Link para compartir ----------
  function shareUrl() {
    const nombre = (document.getElementById('wishNombre') || {}).value || '';
    const base = new URL('./', location.href).href;
    return base + '?lista=' + encodeURIComponent(nombre.trim() || 'mí') +
      '&i=' + wish.map(w => encodeURIComponent(w.key)).join(',');
  }
  function needName() {
    const inp = document.getElementById('wishNombre');
    if (inp && !inp.value.trim()) {
      inp.focus();
      document.getElementById('wishNombreHint').style.display = 'block';
      return true;
    }
    return false;
  }
  function shareWhatsapp() {
    if (!wish.length || needName()) return;
    const nombre = document.getElementById('wishNombre').value.trim();
    const texto = `🎁 Mi lista de regalos de Navidad en Closebyfer (${nombre}): ${shareUrl()}`;
    window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank');
  }
  function copyLink() {
    if (!wish.length || needName()) return;
    const link = shareUrl();
    const done = () => { const b = document.getElementById('wishCopyBtn'); b.textContent = '✓ Link copiado'; setTimeout(() => { b.textContent = 'Copiar link'; }, 2200); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done, () => prompt('Copia este link:', link));
    else prompt('Copia este link:', link);
  }

  // ---------- Botones para ir a ver productos ----------
  function ctasHtml(titulo) {
    return `<div class="wish-ctas-title">${titulo}</div>
      <div class="wish-ctas">
        <button type="button" class="wish-cta" onclick="NatalWish.go('entrega')">Ya en Chile<span>Entrega inmediata</span></button>
        <button type="button" class="wish-cta" onclick="NatalWish.go('ropa')">Ropa deportiva<span>Ya en Chile</span></button>
        <button type="button" class="wish-cta" onclick="NatalWish.go('encargo')">Por encargo<span>Desde el 28 de diciembre</span></button>
        <button type="button" class="wish-cta" onclick="NatalWish.go('todos')">Ver todo<span>Todo el catálogo</span></button>
      </div>`;
  }
  function go(cat) {
    close();
    const enSport = /sportwear\.html/.test(location.pathname);
    if (cat === 'ropa') {
      if (!enSport) location.href = 'sportwear.html';
      return;
    }
    if (typeof window.openCat === 'function' && document.getElementById('catalog-view')) {
      if (document.body.classList.contains('in-shared') && typeof window.salirDeLista === 'function') window.salirDeLista(false);
      window.openCat(cat);
    } else {
      location.href = 'index.html?ver=' + cat;
    }
  }

  // ---------- Ventana "Mi lista de Natal" ----------
  function renderModal() {
    const box = document.getElementById('wishItems');
    if (!box) return;
    const actions = document.getElementById('wishActions');
    if (!wish.length) {
      box.innerHTML = `<div class="wish-empty">Toca el <span class="wish-mini">${HEART_SVG}</span> en los productos que te gustan y aparecen acá.<br>Después compartes tu lista por WhatsApp para que sepan qué regalarte 🎁</div>` + ctasHtml('Ir a ver productos');
      actions.style.display = 'none';
      document.getElementById('wishMore').innerHTML = '';
      return;
    }
    actions.style.display = 'flex';
    document.getElementById('wishMore').innerHTML = ctasHtml('¿Quieres agregar más?');
    box.innerHTML = wish.map(w => `
      <div class="wish-item">
        ${imgTag(w.img, w.name, 'wish-item-img')}
        <div class="wish-item-info">
          <div class="wish-item-name">${esc(w.name)}</div>
          <div class="wish-item-meta">${money(w.price)}${w.talla ? ' · Talla ' + esc(tallaTxt(w.talla)) : ''}${w.encargo ? ' · <span class="wish-tag">Encargo</span>' : ''}</div>
        </div>
        <button type="button" class="wish-remove" aria-label="Quitar de la lista" onclick="NatalWish.remove('${esc(w.key)}')">✕</button>
      </div>`).join('');
  }
  function open() {
    renderModal();
    const inp = document.getElementById('wishNombre');
    try { inp.value = localStorage.getItem(NAME_KEY) || ''; } catch (e) {}
    document.getElementById('wishNombreHint').style.display = 'none';
    document.getElementById('wishModal').classList.add('open');
  }
  function close() { document.getElementById('wishModal').classList.remove('open'); }

  // ---------- Estilos y HTML que se agregan solos a la página ----------
  const css = `
  .wish-heart { position:absolute; top:6px; right:6px; width:40px; height:40px; border:none; border-radius:999px;
    background:rgba(248,244,239,0.92); color:var(--rose); display:flex; align-items:center; justify-content:center;
    cursor:pointer; z-index:7; padding:0; }
  .wish-heart svg path { fill:none; }
  .wish-heart.on svg path { fill:var(--pink); }
  .wish-pill { position:fixed; left:20px; bottom:24px; z-index:200; display:none; align-items:center; gap:8px;
    background:var(--rose); color:var(--nude); border:1.5px solid var(--pink); border-radius:999px; padding:13px 18px;
    font-family:'Archivo',sans-serif; font-size:13px; font-weight:600; cursor:pointer; box-shadow:0 6px 24px rgba(77,14,19,0.3); }
  .wish-pill svg path { fill:var(--pink); stroke:var(--pink); }
  .wish-pill.pulse { animation:wishPulse .45s ease; }
  @keyframes wishPulse { 0%{transform:scale(1)} 40%{transform:scale(1.12)} 100%{transform:scale(1)} }
  .wish-sub { font-size:13px; color:var(--latte); margin:-6px 0 14px; line-height:1.4; }
  .wish-empty { font-size:14px; color:var(--latte); line-height:1.6; padding:18px 4px; text-align:center; }
  .wish-mini svg { width:16px; height:16px; vertical-align:-3px; color:var(--rose); }
  .wish-mini svg path { fill:none; }
  .wish-item { display:flex; gap:12px; align-items:center; background:#FFFFFF; border:1px solid var(--nude); border-radius:6px; padding:8px; margin-bottom:8px; }
  .wish-item-img { width:56px; height:56px; object-fit:contain; background:#FAF6F2; border-radius:4px; flex-shrink:0; }
  .wish-item-info { flex:1; min-width:0; }
  .wish-item-name { font-size:14px; font-weight:800; font-stretch:80%; text-transform:uppercase; color:var(--dark); line-height:1.1; }
  .wish-item-meta { font-size:13px; color:var(--dark); margin-top:3px; }
  .wish-tag { font-size:11px; font-weight:600; letter-spacing:0.06em; text-transform:uppercase; color:var(--latte); }
  .wish-remove { width:40px; height:40px; border:none; background:none; color:var(--latte); font-size:16px; cursor:pointer; flex-shrink:0; }
  .wish-actions { display:flex; flex-direction:column; gap:10px; margin-top:14px; }
  .wish-label { font-size:11px; font-weight:600; letter-spacing:0.1em; text-transform:uppercase; color:var(--latte); }
  .wish-input { font-family:'Archivo',sans-serif; font-size:16px; padding:13px 16px; border:1px solid var(--sand); border-radius:999px; background:#FFFFFF; color:var(--dark); }
  .wish-hint { display:none; font-size:12px; color:var(--rose); font-weight:600; }
  .wish-btn { border:none; border-radius:999px; padding:15px; font-family:'Archivo',sans-serif; font-size:15px; font-weight:600; cursor:pointer; background:var(--rose); color:var(--nude); }
  .wish-ctas-title { font-size:11px; font-weight:600; letter-spacing:0.1em; text-transform:uppercase; color:var(--latte); margin:18px 0 8px; }
  .wish-ctas { display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:8px; }
  .wish-cta { min-height:56px; text-align:left; border:none; border-radius:6px; background:var(--nude); color:var(--rose); padding:10px 12px;
    font-family:'Archivo',sans-serif; font-size:14px; font-weight:800; font-stretch:80%; text-transform:uppercase; cursor:pointer; }
  .wish-cta span { display:block; font-size:11px; font-weight:400; font-stretch:100%; text-transform:none; color:var(--latte); margin-top:2px; }
  .wish-cta:hover { background:var(--sand); }
  .wish-btn.outline { background:none; border:1.5px solid var(--rose); color:var(--rose); font-size:14px; }
  @media (min-width:900px) { .wish-pill { left:4vw; bottom:32px; } }
  `;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  const wrap = document.createElement('div');
  wrap.innerHTML = `
  <button type="button" class="wish-pill" id="wishPill" onclick="NatalWish.open()">${HEART_SVG} Mi lista · <span id="wishCount">0</span></button>
  <div class="modal-overlay" id="wishModal" onclick="if(event.target===this)NatalWish.close()">
    <div class="cart-modal">
      <div class="modal-header">
        <h3>Mi lista de Natal</h3>
        <button class="close-btn" onclick="NatalWish.close()" aria-label="Cerrar">✕</button>
      </div>
      <p class="wish-sub">Tus favoritos para que sepan qué regalarte. Se guardan en este teléfono.</p>
      <div id="wishItems"></div>
      <div class="wish-actions" id="wishActions">
        <label class="wish-label" for="wishNombre">¿A nombre de quién es la lista?</label>
        <input class="wish-input" id="wishNombre" type="text" placeholder="Tu nombre" maxlength="30"
          oninput="try{localStorage.setItem('${NAME_KEY}',this.value)}catch(e){}; document.getElementById('wishNombreHint').style.display='none'">
        <div class="wish-hint" id="wishNombreHint">Escribe tu nombre para que sepan que la lista es tuya</div>
        <button type="button" class="wish-btn" onclick="NatalWish.shareWhatsapp()">Compartir por WhatsApp</button>
        <button type="button" class="wish-btn outline" id="wishCopyBtn" onclick="NatalWish.copyLink()">Copiar link</button>
      </div>
      <div id="wishMore"></div>
    </div>
  </div>`;
  while (wrap.firstElementChild) document.body.appendChild(wrap.firstElementChild);

  window.NatalWish = { go, heart, toggle, add, remove, refresh, open, close, shareWhatsapp, copyLink, imgTag, esc, money, tallaTxt, hasGroup, _imgErr: imgErr, items: () => wish.slice() };
  refresh();
})();
