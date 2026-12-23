const DATA_URL = "data/albums.json";
let allAlbums = [];

function esc(s) {
    if (!s) return "";
    return String(s).replace(/[&<>"']/g, function(c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
}

function render() {
    const grid = document.getElementById("albumGrid");
    const count = document.getElementById("albumCount");
    const search = document.getElementById("searchInput");
    const sort = document.getElementById("sortSelect");

    if (!grid) return;

    const q = (search ? search.value : "").toLowerCase().trim();
    const mode = sort ? sort.value : "newest";

    // Tampilkan album yang berstatus published
    let filtered = allAlbums.filter(function(a) {
        return a.status === "published" || a.status === "active" || !a.status;
    });

    if (q) {
        filtered = filtered.filter(function(a) {
            return (a.name || "").toLowerCase().indexOf(q) !== -1 ||
                   (a.description || "").toLowerCase().indexOf(q) !== -1;
        });
    }

    filtered.sort(function(a, b) {
        if (mode === "az") return (a.name || "").localeCompare(b.name || "");
        if (mode === "za") return (b.name || "").localeCompare(a.name || "");
        return new Date(b.date || 0) - new Date(a.date || 0);
    });

    if (count) count.textContent = filtered.length + " album";

    if (filtered.length === 0) {
        grid.innerHTML = '<div class="empty-state"><h3>Belum ada album</h3><p>Pastikan file data/albums.json berisi data album dengan status "published".</p></div>';
        return;
    }

    grid.innerHTML = filtered.map(function(a) {
        const cover = a.cover ? a.path + "/" + a.cover : "";
        const photosCount = (a.photos || []).length;
        return '<article class="album-card">' +
            '<a href="album.html?id=' + encodeURIComponent(a.id) + '">' +
                '<div class="cover-wrap">' +
                    '<img class="album-cover" src="' + esc(cover) + '" alt="' + esc(a.name) + '" loading="lazy" onerror="this.src=\'https://via.placeholder.com/400x300?text=Foto+Tidak+Ditemukan\'">' +
                '</div>' +
                '<div class="album-meta">' +
                    '<div>' +
                        '<h3>' + esc(a.name) + '</h3>' +
                        '<p>' + esc(a.description || "Koleksi foto") + '</p>' +
                    '</div>' +
                    '<span class="album-count">' + photosCount + ' foto</span>' +
                '</div>' +
            '</a>' +
        '</article>';
    }).join("");
}

async function init() {
    const yearEl = document.getElementById("year");
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    try {
        const res = await fetch(DATA_URL + "?t=" + Date.now());
        if (!res.ok) throw new Error("Gagal mengambil data dari " + DATA_URL);
        const data = await res.json();
        allAlbums = Array.isArray(data) ? data : (data.albums || []);
        render();

        const sInput = document.getElementById("searchInput");
        const sSelect = document.getElementById("sortSelect");
        if (sInput) sInput.addEventListener("input", render);
        if (sSelect) sSelect.addEventListener("change", render);
    } catch (e) {
        console.error("Gallery Error:", e);
        const grid = document.getElementById("albumGrid");
        if (grid) {
            let msg = e.message;
            if (window.location.protocol === 'file:') {
                msg = "<strong>Browser Memblokir Akses File:</strong> Anda membuka file HTML secara langsung. Browser tidak diizinkan membaca data JSON dari folder.<br><br><strong>Solusi:</strong> Gunakan extension <strong>Live Server</strong> di VS Code atau upload ke GitHub Pages.";
            }
            grid.innerHTML = '<div class="empty-state" style="color:#ff8888; background:rgba(255,0,0,0.05); padding:30px; border-radius:15px; border:1px solid rgba(255,0,0,0.1)">' +
                '<h3>Gagal Memuat Galeri</h3><p>' + msg + '</p></div>';
        }
    }
}

init();
