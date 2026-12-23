# Ipil Photo Gallery

Galeri foto statis berbasis GitHub Pages. Foto ditambahkan melalui Finder lalu di-push memakai GitHub Desktop. Tidak ada backend atau login admin.

## 1. Menyiapkan repository

1. Buat repository GitHub bernama `photo-gallery`.
2. Clone repository menggunakan GitHub Desktop.
3. Salin semua isi project ini ke folder repository lokal.
4. Commit dan Push ke GitHub.

## 2. Menambah foto

1. Buat folder album di `photos/`, misalnya `photos/liburan/`.
2. Masukkan file `.jpg`, `.jpeg`, `.png`, atau `.webp`.
3. Jalankan `python3 scripts/scan_photos.py` dari Terminal pada root project.
4. Edit `data/albums.json`: isi nama, deskripsi, cover, dan status album.
5. Commit dan Push melalui GitHub Desktop.

Script scan hanya menambahkan/memperbarui daftar foto; metadata album yang sudah ada dipertahankan. Album baru otomatis dibuat sebagai `draft` dan `visible: false`.

## 3. Status album

- `public`: tampil untuk pengunjung.
- `hidden`: tidak tampil di beranda dan URL album menolak tampilan publik.
- `draft`: belum dipublikasikan.

Untuk mempublikasikan album, set `status` menjadi `public` dan `visible` menjadi `true`.
Untuk menyembunyikan album, set `status` menjadi `hidden` dan `visible` menjadi `false`.

**Penting:** status hidden/draft hanya menyembunyikan album dari antarmuka. Karena repository dan GitHub Pages publik, foto yang sudah di-push tetap dapat diakses melalui URL file langsung. Jangan gunakan untuk foto rahasia/pribadi.

## 4. Mengatur cover

Di `data/albums.json`, nilai `cover` harus sama dengan nama file di folder album. Contoh:
`"cover": "IMG_001.webp"`

## 5. Menjalankan lokal

Karena browser membatasi `fetch()` pada file lokal, jalankan server lokal dari root:

```bash
python3 -m http.server 8000
```

Buka `http://localhost:8000`.

## 6. Mengaktifkan GitHub Pages

1. Buka repository di GitHub.
2. Masuk **Settings → Pages**.
3. Pada **Build and deployment**, pilih **Deploy from a branch**.
4. Pilih branch `main` dan folder `/ (root)`.
5. Klik Save.
6. Tunggu proses deployment selesai. URL umumnya `https://USERNAME.github.io/photo-gallery/`.

## 7. Catatan penting

- Galeri mengandalkan daftar foto di `albums.json`; jalankan script scan setiap kali menambah/menghapus foto.
- Album ZIP dibuat di browser menggunakan fflate dari jsDelivr, sehingga fitur ZIP memerlukan koneksi internet dan browser dengan memori cukup. Untuk album sangat besar, download satu per satu atau pecah album menjadi beberapa bagian.
- Browser dapat memperlakukan download lintas domain sebagai navigasi. Jika tombol download tidak memaksa penyimpanan di semua browser, buka foto lalu gunakan menu Save Image As.
- GitHub Pages bukan CDN foto khusus. Untuk ribuan foto, kompres foto (misalnya WebP) dan pertimbangkan batas repository serta bandwidth GitHub Pages.
- File yang dihapus dari versi terbaru masih mungkin ada di riwayat Git. Jangan push data sensitif.
