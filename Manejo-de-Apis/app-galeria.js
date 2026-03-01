/**
 * ═══════════════════════════════════════════════════════════════
 * EJERCICIO 1 — GALERÍA DE IMÁGENES
 * Datos:    https://jsonplaceholder.typicode.com/photos
 * Imágenes: https://picsum.photos/seed/{id}/600/400
 *
 * Cada objeto de la API tiene:
 *  { id, albumId, title, url, thumbnailUrl }
 *
 * Cada tarjeta muestra en español y completo:
 *  📷 Imagen real (Picsum, seed consistente por id)
 *  🔢 Número de fotografía
 *  📁 Álbum al que pertenece
 *  📝 Título completo (sin recortar)
 * ═══════════════════════════════════════════════════════════════
 */

const GALLERY_CONFIG = {
  DATA_URL:   'https://jsonplaceholder.typicode.com/photos',
  IMG_BASE:   'https://picsum.photos/seed',
  IMG_WIDTH:  600,
  IMG_HEIGHT: 400,
  LIMIT:      20,
};

const galleryDOM = {
  grid:   document.getElementById('gallery-grid'),
  loader: document.getElementById('gallery-loader'),
  error:  document.getElementById('gallery-error'),
  errMsg: document.getElementById('gallery-error-msg'),
  count:  document.getElementById('gallery-count'),
  btn:    document.getElementById('btn-load-gallery'),
};

/* ── CAPA DE DATOS ─────────────────────────────────────── */
async function fetchPhotos(limit = GALLERY_CONFIG.LIMIT) {
  const url = `${GALLERY_CONFIG.DATA_URL}?_limit=${limit}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Error HTTP ${response.status}: ${response.statusText}`);
  }

  return await response.json();
}

/* ── CAPA DE VISTA ─────────────────────────────────────── */
function renderGallery(photos) {
  galleryDOM.grid.innerHTML = '';
  const fragment = document.createDocumentFragment();
  photos.forEach(photo => fragment.appendChild(createImageCard(photo)));
  galleryDOM.grid.appendChild(fragment);
  galleryDOM.count.textContent = `${photos.length} fotografías cargadas`;
}

/**
 * createImageCard(photo)
 *
 * Estructura de la tarjeta:
 *  <article class="img-card">
 *    <div class="img-thumb">        ← solo la imagen, con overflow hidden
 *      <img ... />
 *    </div>
 *    <div class="img-info">         ← info SIEMPRE visible, fuera del thumb
 *      <div class="img-meta">
 *        <span class="img-badge">Fotografía #5</span>
 *        <span class="img-album">Álbum 1</span>
 *      </div>
 *      <p class="img-title">titulo completo aqui</p>
 *    </div>
 *  </article>
 *
 * ¿Por qué separar .img-thumb del .img-info?
 *  El overflow:hidden necesario para que la imagen no se salga
 *  al hacer hover-zoom estaba aplastando el bloque de texto.
 *  Al ponerlos como hermanos (no padre/hijo) se resuelve.
 */
function createImageCard(photo) {
  const { IMG_BASE, IMG_WIDTH, IMG_HEIGHT } = GALLERY_CONFIG;
  const imgUrl = `${IMG_BASE}/${photo.id}/${IMG_WIDTH}/${IMG_HEIGHT}`;

  const card = document.createElement('article');
  card.className = 'img-card';

  // — Contenedor de imagen (overflow:hidden solo aquí) —
  const thumb = document.createElement('div');
  thumb.className = 'img-thumb';

  const img = document.createElement('img');
  img.src     = imgUrl;
  img.alt     = photo.title;
  img.loading = 'lazy';
  img.onerror = () => {
    img.src = `https://picsum.photos/${IMG_WIDTH}/${IMG_HEIGHT}?random=${photo.id}`;
  };

  thumb.appendChild(img);

  // — Bloque de información (siempre visible) —
  const info = document.createElement('div');
  info.className = 'img-info';

  // Fila de metadatos: número de foto + álbum
  const meta = document.createElement('div');
  meta.className = 'img-meta';
  meta.innerHTML = `
    <span class="img-badge">Fotografía #${photo.id}</span>
    <span class="img-album">Álbum ${photo.albumId}</span>
  `;

  // Título completo capitalizado
  const title = document.createElement('p');
  title.className = 'img-title';
  // capitalize: primera letra en mayúscula
  title.textContent = photo.title.charAt(0).toUpperCase() + photo.title.slice(1);

  info.appendChild(meta);
  info.appendChild(title);

  card.appendChild(thumb);
  card.appendChild(info);
  return card;
}

/* ── HELPERS UI ────────────────────────────────────────── */
function showLoader(el) { el.classList.remove('hidden'); }
function hideLoader(el) { el.classList.add('hidden'); }
function showError(msg) {
  galleryDOM.errMsg.textContent = msg;
  galleryDOM.error.classList.remove('hidden');
}
function hideError() { galleryDOM.error.classList.add('hidden'); }

/* ── ORQUESTADOR ───────────────────────────────────────── */
const galleryApp = {
  async load() {
    galleryDOM.btn.disabled = true;
    galleryDOM.btn.textContent = 'Cargando…';
    hideError();
    showLoader(galleryDOM.loader);

    try {
      const photos = await fetchPhotos();
      renderGallery(photos);

    } catch (error) {
      console.error('[GalleryApp] Error:', error);
      showError(`No se pudieron cargar las fotografías. ${error.message}`);

    } finally {
      hideLoader(galleryDOM.loader);
      galleryDOM.btn.disabled = false;
      galleryDOM.btn.innerHTML = '<span class="btn-icon">↺</span> Recargar';
    }
  }
};

galleryDOM.btn.addEventListener('click', () => galleryApp.load());
