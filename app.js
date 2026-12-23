const DATA_URL = "data/albums.json";
const grid = document.querySelector("#albumGrid");
const search = document.querySelector("#searchInput");
const sort = document.querySelector("#sortSelect");
const count = document.querySelector("#albumCount");
const empty = document.querySelector("#emptyState");
let albums = [];

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const albumUrl = id => `album.html?id=${encodeURIComponent(id)}`;

function render() {
  const q = search.value.trim().toLocaleLowerCase("id");
  let items = albums.filter(a => a.visible === true && a.status !== "draft" && a.status !== "hidden");
  items = items.filter(a => `${a.name} ${a.description || ""}`.toLocaleLowerCase("id").includes(q));
  const mode = sort.value;
  items.sort((a,b) => {
    if (mode === "az") return a.name.localeCompare(b.name, "id");
    if (mode === "za") return b.name.localeCompare(a.name, "id");
    const d = new Date(b.date || 0) - new Date(a.date || 0);
    return mode === "oldest" ? -d : d;
  });
  count.textContent = `${items.length} album`;
  empty.hidden = items.length !== 0;
  grid.innerHTML = items.map(a => {
    const cover = a.cover ? `${a.path}/${a.cover}` : "";
    return `<article class="album-card">
      <a href="${albumUrl(encodeURIComponent(a.id))}" aria-label="Buka album ${esc(a.name)}">
        <div class="cover-wrap"><img class="album-cover" src="${esc(cover)}" alt="${esc(a.name)}" loading="lazy"></div>
        <div class="album-meta"><div><h3>${esc(a.name)}</h3><p>${esc(a.description || "Koleksi foto")}</p></div><span class="album-count">${Number(a.photos?.length || 0)} foto</span></div>
      </a>
    </article>`;
  }).join("");
}

async function init() {
  document.querySelector("#year").textContent = new Date().getFullYear();
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error("Gagal memuat albums.json");
    const data = await response.json();
    albums = Array.isArray(data) ? data : data.albums || [];
    render();
  } catch (err) {
    count.textContent = "Gagal memuat album";
    grid.innerHTML = `<p class="muted">${esc(err.message)}. Jalankan melalui GitHub Pages atau server lokal.</p>`;
  }
}
search.addEventListener("input", render);
sort.addEventListener("change", render);
document.addEventListener("keydown", e => {
  if (e.key === "/" && !["INPUT","TEXTAREA"].includes(document.activeElement.tagName)) {
    e.preventDefault(); search.focus();
  }
});
init();
