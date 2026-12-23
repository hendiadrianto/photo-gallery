const params = new URLSearchParams(location.search);
const albumId = params.get("id");
const photoGrid = document.querySelector("#photoGrid");
const photoSearch = document.querySelector("#photoSearch");
const photoSort = document.querySelector("#photoSort");
const photoEmpty = document.querySelector("#photoEmpty");
let album, visiblePhotos = [], activeIndex = 0;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const photoUrl = p => `${album.path}/${p.file}`;

function sortedPhotos() {
  const q = photoSearch.value.trim().toLocaleLowerCase("id");
  let list = (album.photos || []).filter(p => `${p.title || ""} ${p.file}`.toLocaleLowerCase("id").includes(q));
  const mode = photoSort.value;
  list.sort((a,b) => {
    if (mode === "az") return (a.title || a.file).localeCompare(b.title || b.file, "id");
    if (mode === "za") return (b.title || b.file).localeCompare(a.title || a.file, "id");
    const d = new Date(b.date || 0) - new Date(a.date || 0);
    return mode === "oldest" ? -d : d;
  });
  return list;
}
function render() {
  visiblePhotos = sortedPhotos();
  document.querySelector("#photoCount").textContent = `${visiblePhotos.length} foto`;
  photoEmpty.hidden = visiblePhotos.length !== 0;
  photoGrid.innerHTML = visiblePhotos.map((p,i) => `
    <article class="photo-card">
      <img src="${esc(photoUrl(p))}" alt="${esc(p.title || p.file)}" loading="lazy" data-index="${i}">
      <button class="photo-download" data-download="${i}" title="Download foto" aria-label="Download foto">↓</button>
      ${p.title ? `<div class="photo-label">${esc(p.title)}</div>` : ""}
    </article>`).join("");
}
function openViewer(index) {
  activeIndex = index;
  const p = visiblePhotos[activeIndex];
  if (!p) return;
  const url = photoUrl(p);
  const img = document.querySelector("#viewerImage");
  img.src = url; img.alt = p.title || p.file;
  document.querySelector("#viewerCaption").textContent = p.title || p.file;
  const link = document.querySelector("#downloadPhoto");
  link.href = url; link.download = p.file;
  document.querySelector("#viewerCounter").textContent = `${activeIndex+1} / ${visiblePhotos.length}`;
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
photoGrid.addEventListener("click", e => {
  const dl = e.target.closest("[data-download]");
  if (dl) {
    const p = visiblePhotos[Number(dl.dataset.download)];
    const a = document.createElement("a"); a.href = photoUrl(p); a.download = p.file;
    document.body.appendChild(a); a.click(); a.remove(); return;
  }
  const img = e.target.closest("img[data-index]");
  if (img) openViewer(Number(img.dataset.index));
});
document.querySelector("#closeViewer").addEventListener("click", closeViewer);
document.querySelector("#prevPhoto").addEventListener("click", () => moveViewer(-1));
document.querySelector("#nextPhoto").addEventListener("click", () => moveViewer(1));
document.querySelector("#lightbox").addEventListener("click", e => { if (e.target.id === "lightbox") closeViewer(); });
document.addEventListener("keydown", e => {
  if (!document.querySelector("#lightbox").hidden) {
    if (e.key === "Escape") closeViewer();
    if (e.key === "ArrowLeft") moveViewer(-1);
    if (e.key === "ArrowRight") moveViewer(1);
  } else if (e.key === "/" && !["INPUT","TEXTAREA"].includes(document.activeElement.tagName)) {
    e.preventDefault(); photoSearch.focus();
  }
});
photoSearch.addEventListener("input", render);
photoSort.addEventListener("change", render);

document.querySelector("#downloadAlbum").addEventListener("click", async () => {
  const button = document.querySelector("#downloadAlbum");
  if (!window.fflate) { alert("Fitur ZIP membutuhkan koneksi internet. Silakan download foto satu per satu."); return; }
  const list = sortedPhotos();
  if (!list.length) return;
  button.disabled = true; button.textContent = "Menyiapkan ZIP...";
  try {
    const files = {};
    for (const p of list) {
      const response = await fetch(photoUrl(p));
      if (!response.ok) throw new Error(`Gagal mengambil ${p.file}`);
      files[p.file.replace(/^.*[\\/]/, "")] = new Uint8Array(await response.arrayBuffer());
    }
    const zipped = fflate.zipSync(files, { level: 5 });
    const blob = new Blob([zipped], {type:"application/zip"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url;
    a.download = `${album.id}.zip`; a.click();
    URL.revokeObjectURL(url);
  } catch (err) { alert(`ZIP gagal dibuat: ${err.message}`); }
  finally { button.disabled = false; button.textContent = "↓ Download ZIP"; }
});

async function init() {
  document.querySelector("#year").textContent = new Date().getFullYear();
  if (!albumId) { location.href = "./"; return; }
  try {
    const response = await fetch("data/albums.json");
    const data = await response.json();
    const albums = Array.isArray(data) ? data : data.albums || [];
    album = albums.find(a => a.id === albumId && a.visible === true && a.status !== "draft" && a.status !== "hidden");
    if (!album) { document.querySelector("#albumTitle").textContent = "Album tidak ditemukan"; document.querySelector("#photoGrid").innerHTML = '<p class="muted">Album ini tidak tersedia untuk publik.</p>'; document.querySelector("#downloadAlbum").hidden = true; return; }
    document.title = `${album.name} · Ipil Photo Gallery`;
    document.querySelector("#albumTitle").textContent = album.name;
    document.querySelector("#crumbName").textContent = album.name;
    document.querySelector("#albumDescription").textContent = album.description || "";
    render();
  } catch (err) {
    document.querySelector("#albumTitle").textContent = "Gagal memuat album";
    document.querySelector("#photoGrid").textContent = err.message;
  }
}
init();
