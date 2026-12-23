const params = new URLSearchParams(window.location.search);
const albumId = params.get("id");
const photoGrid = document.querySelector("#photoGrid");
const photoSearch = document.querySelector("#photoSearch");
const photoSort = document.querySelector("#photoSort");
const photoEmpty = document.querySelector("#photoEmpty");
let album, visiblePhotos = [], activeIndex = 0;

function esc(s) {
  if (!s) return "";
  return String(s).replace(/[&<>"']/g, function(c) {
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
  });
}

function getPhotoUrl(p) {
  return album.path + "/" + p.file;
}

function sortedPhotos() {
  const q = (photoSearch.value || "").trim().toLowerCase();
  let list = (album.photos || []).filter(function(p) {
    const searchStr = ((p.title || "") + " " + p.file).toLowerCase();
    return searchStr.indexOf(q) !== -1;
  });

  const mode = photoSort.value;
  list.sort(function(a, b) {
    const nameA = a.title || a.file;
    const nameB = b.title || b.file;
    if (mode === "az") return nameA.localeCompare(nameB);
    if (mode === "za") return nameB.localeCompare(nameA);
    const dateA = new Date(a.date || 0);
    const dateB = new Date(b.date || 0);
    return mode === "oldest" ? dateA - dateB : dateB - dateA;
  });
  return list;
}

function render() {
  visiblePhotos = sortedPhotos();
  document.querySelector("#photoCount").textContent = visiblePhotos.length + " foto";
  photoEmpty.hidden = visiblePhotos.length !== 0;

  photoGrid.innerHTML = visiblePhotos.map(function(p, i) {
    return '<article class="photo-card">' +
      '<img src="' + esc(getPhotoUrl(p)) + '" alt="' + esc(p.title || p.file) + '" loading="lazy" data-index="' + i + '">' +
      '<button class="photo-download" data-download="' + i + '" title="Download foto" aria-label="Download foto">↓</button>' +
      (p.title ? '<div class="photo-label">' + esc(p.title) + '</div>' : "") +
    '</article>';
  }).join("");
}

function openViewer(index) {
  activeIndex = index;
  const p = visiblePhotos[activeIndex];
  if (!p) return;
  const url = getPhotoUrl(p);
  const img = document.querySelector("#viewerImage");
  img.src = url;
  img.alt = p.title || p.file;
  document.querySelector("#viewerCaption").textContent = p.title || p.file;
  const link = document.querySelector("#downloadPhoto");
  link.href = url;
  link.download = p.file;
  document.querySelector("#viewerCounter").textContent = (activeIndex + 1) + " / " + visiblePhotos.length;
  document.querySelector("#lightbox").hidden = false;
  document.body.style.overflow = "hidden";
}

function closeViewer() {
  document.querySelector("#lightbox").hidden = true;
  document.body.style.overflow = "";
}

function moveViewer(delta) {
  if (!visiblePhotos.length) return;
  openViewer((activeIndex + delta + visiblePhotos.length) % visiblePhotos.length);
}

if (photoGrid) {
  photoGrid.addEventListener("click", function(e) {
    const dl = e.target.closest("[data-download]");
    if (dl) {
      const p = visiblePhotos[Number(dl.dataset.download)];
      const a = document.createElement("a");
      a.href = getPhotoUrl(p);
      a.download = p.file;
      document.body.appendChild(a);
      a.click();
      a.remove();
      return;
    }
    const img = e.target.closest("img[data-index]");
    if (img) openViewer(Number(img.dataset.index));
  });
}

const closeBtn = document.querySelector("#closeViewer");
if (closeBtn) closeBtn.addEventListener("click", closeViewer);

const prevBtn = document.querySelector("#prevPhoto");
if (prevBtn) prevBtn.addEventListener("click", function() { moveViewer(-1); });

const nextBtn = document.querySelector("#nextPhoto");
if (nextBtn) nextBtn.addEventListener("click", function() { moveViewer(1); });

const lightbox = document.querySelector("#lightbox");
if (lightbox) {
  lightbox.addEventListener("click", function(e) {
    if (e.target.id === "lightbox") closeViewer();
  });
}

document.addEventListener("keydown", function(e) {
  const lb = document.querySelector("#lightbox");
  if (lb && !lb.hidden) {
    if (e.key === "Escape") closeViewer();
    if (e.key === "ArrowLeft") moveViewer(-1);
    if (e.key === "ArrowRight") moveViewer(1);
  } else if (e.key === "/" && !["INPUT","TEXTAREA"].includes(document.activeElement.tagName)) {
    e.preventDefault();
    if (photoSearch) photoSearch.focus();
  }
});

if (photoSearch) photoSearch.addEventListener("input", render);
if (photoSort) photoSort.addEventListener("change", render);

const dlAlbumBtn = document.querySelector("#downloadAlbum");
if (dlAlbumBtn) {
  dlAlbumBtn.addEventListener("click", async function() {
    if (!window.fflate) { alert("Fitur ZIP membutuhkan koneksi internet."); return; }
    const list = sortedPhotos();
    if (!list.length) return;
    dlAlbumBtn.disabled = true;
    dlAlbumBtn.textContent = "Menyiapkan ZIP...";
    try {
      const files = {};
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        const response = await fetch(getPhotoUrl(p));
        if (!response.ok) throw new Error("Gagal mengambil " + p.file);
        files[p.file] = new Uint8Array(await response.arrayBuffer());
      }
      const zipped = fflate.zipSync(files, { level: 5 });
      const blob = new Blob([zipped], {type:"application/zip"});
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = album.id + ".zip";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert("ZIP gagal dibuat: " + err.message);
    } finally {
      dlAlbumBtn.disabled = false;
      dlAlbumBtn.textContent = "↓ Download ZIP";
    }
  });
}

async function init() {
  const yearEl = document.querySelector("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  if (!albumId) {
    window.location.href = "./";
    return;
  }

  try {
    const response = await fetch("data/albums.json");
    if (!response.ok) throw new Error("Gagal memuat data/albums.json");

    const data = await response.json();
    const albums = Array.isArray(data) ? data : (data.albums || []);

    // Cari album berdasarkan ID
    album = albums.filter(function(a) {
      return a.id === albumId && a.status !== "draft" && a.status !== "hidden";
    })[0];

    if (!album) {
      document.querySelector("#albumTitle").textContent = "Album tidak ditemukan";
      photoGrid.innerHTML = '<div class="empty-state"><h3>Album tidak tersedia</h3><p>Pastikan ID album benar atau album tidak dalam status draft.</p></div>';
      if (dlAlbumBtn) dlAlbumBtn.style.display = "none";
      return;
    }

    document.title = album.name + " · Ipil Photo Gallery";
    document.querySelector("#albumTitle").textContent = album.name;
    document.querySelector("#crumbName").textContent = album.name;
    document.querySelector("#albumDescription").textContent = album.description || "";
    render();
  } catch (err) {
    console.error(err);
    document.querySelector("#albumTitle").textContent = "Kesalahan Memuat";
    let msg = err.message;
    if (window.location.protocol === 'file:') {
      msg = "Browser memblokir akses data. Gunakan 'Live Server' atau upload ke hosting/GitHub Pages.";
    }
    photoGrid.innerHTML = '<div class="empty-state" style="color:#ff6b6b"><h3>Gagal Memuat Foto</h3><p>' + esc(msg) + '</p></div>';
  }
}

init();
