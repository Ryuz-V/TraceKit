# Design: Tema Detektif "Berkas Kasus"

**Status:** draft, belum diimplementasi
**Tanggal:** 17 Desember 2026
**Berlaku untuk:** `frontend/` (Milestone 1, data mock)

> Arah visualnya belum dikunci. Dokumen ini memakai **C. Berkas Kasus** sebagai default karena itu pilihan terakhir di mockup, dan juga pilihan saya. Alternatif A dan B ada di bagian 4. Semua yang ditandai **(usulan)** adalah keputusan saya, bukan keputusan pemilik project, jadi boleh diganti.

---

## 1. Kenapa

Agent ini bekerja seperti detektif. Dia menerima satu kasus (pertanyaan riset), mengikuti petunjuk ke banyak sumber, mengumpulkan bukti, memeriksa silang klaim, menandai kesaksian yang bertentangan, lalu menulis laporan yang setiap klaimnya bisa ditelusuri balik ke buktinya. Prinsip produknya (spec §0): *traceable, evidence-based, inspectable*.

Tampilan sekarang masih netral: abu-abu gelap dengan aksen biru, mirip app produktivitas pada umumnya. Tema detektif bikin identitas visual sejalan dengan fungsinya. Hasilnya, status bukti (terverifikasi / dibantah / belum dicek) bisa langsung kebaca dari bentuknya, bukan cuma dari warnanya.

## 2. Cakupan

Ada tiga lapis, dan ketiganya masuk:

1. **Warna & font**: token warna, tipografi, logo.
2. **Istilah**: teks UI (label, tombol, menu, empty state).
3. **Mindmap**: tampilan node, sitasi, status, garis, seleksi, mode isolasi.

## 3. Tujuan, Bukan Tujuan, Anti-Tujuan

**Tujuan**
- Orang yang buka app langsung nangkep "ini meja kerja penyelidik", tanpa harus baca penjelasan.
- Status verifikasi kebaca sekilas dari stempel dan gaya garis, bukan cuma dari warna.
- Mindmap tetap kebaca di 60–90 node, sama padatnya dengan sekarang.

**Bukan tujuan**
- Tidak mengubah data model atau tipe. `ResearchNode`, `verificationStatus`, `NodeType`, `ExecutionMode`, dan lainnya tetap. Istilah detektif hanya ada di teks UI.
- Tidak membuat tema terang atau theme switcher.
- Tidak menambah relasi "benang merah" antar-node di luar pohon. Itu butuh data model baru (lihat bagian 11).
- Tidak mengubah backend, service, atau store.

**Anti-tujuan** (gagal walaupun secara teknis jalan)
- **Kostum murahan**: kaca pembesar, topi, pipa, atau siluet detektif ditempel di mana-mana. Metaforanya cukup lewat bahasa arsip (map, stempel, exhibit), bukan clip-art.
- **Dekorasi tanpa makna**: setiap elemen bertema harus membawa informasi. Contohnya stempel = status, tab map = nomor kasus, exhibit = sitasi. Teks "redacted" di mockup C dibuang karena tidak mewakili data apa pun.
- **Mengorbankan keterbacaan**: font mesin tik tidak dipakai untuk paragraf panjang. Tidak ada tekstur kertas, noise, atau gradient berat (sesuai aturan brief awal `implemantion.md` §8).
- **Status cuma dari warna**: merah/hijau selalu disertai teks (`VERIFIED`, `DISPUTED`).

## 4. Pendekatan

Tiga arah yang dibandingkan di mockup (`.superpowers/brainstorm/…/visual-direction-v2.html`):

| | A. Noir | B. Papan Investigasi | C. Berkas Kasus (default) |
|---|---|---|---|
| Rasa | Kantor detektif tengah malam, lampu meja amber | Papan gabus, kartu ditempel pin, benang merah | Map arsip polisi, stempel, exhibit |
| Node | Teks di atas garis (seperti sekarang) | Kartu kertas terang, agak miring | Teks di atas garis + stempel & tab |
| Garis | Bezier amber | Benang merah lurus | Bezier abu, merah putus-putus untuk yang dibantah |
| Font | Playfair Display, Inter, IBM Plex Mono | Special Elite, Inter, Courier Prime | Inter, Courier Prime |
| Keterbacaan 90 node | Bagus | Buruk: kartu terang bikin rame | Bagus |
| Status bukti | Hanya warna chip | Stempel di kartu | Stempel + gaya garis |
| Besar perubahan | Kecil–sedang | Besar | Sedang |

**Kenapa C (usulan):** dari ketiganya, C yang paling banyak mengubah *informasi* jadi bahasa detektif. Status jadi stempel, sitasi jadi exhibit, proyek jadi kasus bernomor. Struktur mindmap yang sudah jalan tetap dipertahankan.
- **A** paling murah, tapi hampir cuma ganti warna. Status bukti tidak jadi lebih jelas.
- **B** paling kuat rasa detektifnya, tapi melanggar aturan "bukan card" di brief, dan papan berisi 60–90 kartu terang jadi susah dibaca.

**Kalau mau pindah ke A:** cukup ganti bagian 5 (token & font). Bagian 6 dan 7 tetap bisa dipakai.

## 5. Lapis 1: Warna & Font

### 5.1 Token warna

Nama token lama dipertahankan supaya class Tailwind yang ada (`bg-canvas`, `text-secondary`, `bg-accent/15`, dll.) tetap jalan. Ada token baru untuk status dan garis.

| Token | Lama | Baru | Dipakai untuk |
|---|---|---|---|
| `canvas` | `#171717` | `#14161A` | Latar app & kanvas (malam kebiruan) |
| `surface` | `#202020` | `#191C21` | Sidebar |
| `toolbar` | `#1D1D1D` | `#171A1E` | Toolbar atas |
| `panel` | `#1C1C1C` | `#16191D` | Panel assistant |
| `overlay` | `#222222` | `#1E2228` | Menu, composer, dialog |
| `line` | `#303030` | `#2A2E35` | Border, garis bawah topic |
| `primary` | `#E5E7EB` | `#DFE1E4` | Teks utama |
| `secondary` | `#9CA3AF` | `#A7ADB8` | Teks sekunder |
| `accent` | `#3B82F6` | `#C8A46A` | **Kraft / map arsip**: tombol utama, seleksi, fokus, tab kasus |
| `evidence` | `#2F9E6E` | `#C8A46A` | Tag exhibit & kutipan bukti (sewarna map) |
| `edge` *(baru)* | – | `#646B77` | Garis mindmap |
| `verified` *(baru)* | – | `#6FAE7C` | Stempel VERIFIED |
| `disputed` *(baru)* | – | `#E06A5C` | Stempel DISPUTED, garis yang dibantah |
| `muted` *(baru)* | – | `#8C93A0` | Meta (tanggal, nomor kasus kecil), status UNVERIFIED |

**Kontras (WCAG), dihitung terhadap `canvas`:**

| Warna | Rasio | Syarat |
|---|---|---|
| Teks utama | 13.8 : 1 | lolos AA |
| Teks sekunder | 8.0 : 1 | lolos AA |
| Kraft (teks/tag) | 7.7 : 1 | lolos AA; teks `#14161A` di atas tombol kraft juga 7.7 : 1 |
| Verified | 6.9 : 1 | lolos AA |
| Disputed | 5.5 : 1 | lolos AA (di `overlay` 4.9 : 1) |
| Muted | 5.9 : 1 | lolos AA |
| Garis `edge` | 3.4 : 1 | lolos 3 : 1 untuk elemen grafis |

> Merah `#D0574B` dari mockup cuma 4.4 : 1 (gagal di teks kecil), jadi diganti `#E06A5C`. Garis `#4A505B` dari mockup cuma 2.2 : 1 (masalah "garis terlalu redup" yang sudah ada sekarang), jadi diganti `#646B77`.

**Pola titik di kanvas:** warna `#22262C`, sama seperti sekarang, cuma ganti warna.

**Warna node pilihan user** (menu "Change Node Color", 6 swatch), diganti jadi palet "spidol arsip". Semuanya ≥ 4.5 : 1 di kanvas dan di latar seleksi:

| Kraft | Hijau | Merah | Biru baja | Ungu | Kuning stabilo |
|---|---|---|---|---|---|
| `#C8A46A` | `#6FAE7C` | `#E06A5C` | `#7A9CC6` | `#A98BC2` | `#D9C27A` |

### 5.2 Font

| Font | Untuk | Catatan |
|---|---|---|
| **Inter** (sudah ada) | Semua teks UI, judul node, deskripsi node, chat | Keterbacaan tetap nomor satu |
| **Courier Prime** 400/700 (baru) | Kutipan bukti di node, tag exhibit, stempel, nomor kasus, label kecil uppercase (section header, meta) | Muat lewat `next/font/google` seperti Inter. **Tidak** untuk paragraf lebih dari 2 baris |

### 5.3 Logo & nama

- Ikon logo diganti `Fingerprint` dari `lucide-react` (sudah terpasang). Sidik jari = jejak = *trace*.
- Nama yang tampil: **TraceKit**, dengan subjudul "Research Intelligence" **(usulan; lihat bagian 11)**. Sekarang tertulis "Research Intelligence" / "Workspace".

## 6. Lapis 2: Istilah

**Aturan:**
1. Hanya teks UI yang berubah. Nilai data, nama tipe, dan nama fungsi tetap.
2. Kata kerja fungsional tetap: Undo, Redo, Save, Share, Search, Zoom, Delete, Duplicate, Edit. Metafora tidak boleh bikin orang mikir dua kali buat aksi dasar.
3. Label **"Mock response"** tetap ditulis persis begitu, karena itu syarat kejujuran di brief.
4. Bahasa UI tetap Inggris **(usulan; lihat bagian 11)**.

### 6.1 Navigasi & shell

| Sekarang | Jadi | Lokasi |
|---|---|---|
| Projects | **Cases** | `Sidebar.tsx` |
| + New Research | **+ Open New Case** | `Sidebar.tsx` |
| Knowledge Bases | **Archives** | `Sidebar.tsx` |
| Research Sources | **Witnesses & Sources** | `Sidebar.tsx` |
| Research Reports | **Case Reports** | `Sidebar.tsx` |
| Workspace (subjudul logo) | Research Intelligence | `Sidebar.tsx` |
| Item daftar proyek: judul + tanggal | **CASE #0142** (kecil, Courier Prime) di atas judul + tanggal | `Sidebar.tsx` |
| Search nodes, findings, sources… | **Search clues, evidence, witnesses…** | `TopToolbar.tsx` |
| `<title>` Research Intelligence | TraceKit — Research Intelligence | `app/layout.tsx` |

**Nomor kasus (usulan):** `Project` tidak punya field nomor. Tampilkan nomor urut proyek berdasarkan tanggal paling lama, 4 digit (`#0001`). Ini hanya untuk tampilan, tidak disimpan.

### 6.2 Tipe node

| `NodeType` | Label UI | Arti di kasus |
|---|---|---|
| root (node tanpa parent) | **The Case** | Pertanyaan yang diselidiki |
| `topic` | **Lead** | Jalur penyelidikan utama |
| `subtopic` | **Sub-lead** | Cabang dari jalur |
| `finding` | **Clue** | Temuan |
| `evidence` | **Evidence** | Bukti |
| `claim` | **Claim** | Klaim yang perlu dicek |
| `question` | **Open Question** | Yang belum terjawab |
| `source` | **Witness** | Sumber |
| `conclusion` | **Deduction** | Kesimpulan |

Label ini muncul di panel Properties dan di tooltip. Di kanvas, label tipe tidak ditampilkan (sama seperti sekarang).

### 6.3 Status verifikasi

| `VerificationStatus` | Stempel | Warna | Muncul di kanvas? |
|---|---|---|---|
| `verified` | `VERIFIED` | `verified` | Ya |
| `disputed` | `DISPUTED` | `disputed` | Ya |
| `unverified` | `UNVERIFIED` | `muted` | **Tidak** di kanvas, hanya di Properties. Supaya kanvas tidak penuh stempel |

### 6.4 Sitasi

| Sekarang | Jadi |
|---|---|
| Chip `Yao et al. 2023 Sec. 3` | Tag **`EXHIBIT A · Yao 2023 §3`** |
| Ikon rail "Citations" (badge jumlah) | **Exhibits** (badge tetap) |
| Panel CitationViewer judul "Citations" | **Exhibits** |
| Menu "Citations" | **View Exhibits** |

**Huruf exhibit:** ditentukan dari urutan sitasi di daftar sitasi proyek (A, B, …, Z, AA, AB, …). Satu sitasi selalu punya huruf yang sama di semua node dalam satu kasus. Node dengan lebih dari satu sitasi: `EXHIBIT B, C`.

### 6.5 Menu klik kanan

| Sekarang | Jadi |
|---|---|
| AI Verify Selected Node | **Cross-examine** (F3) |
| Add to Agent Context | **Add to Case Notes** (A) |
| Enter Isolation Mode | **Isolate Lead** (I) |
| Properties | **Case Details** |
| Citations | **View Exhibits** |
| Group header EDIT / STRUCTURE / AI / VIEW / DANGER / INFO | Tetap |
| Edit Node, Toggle Bold, Change Node Color, Add Child, Add Sibling, Duplicate, Toggle Collapse, Zoom to Node, Delete | Tetap |

### 6.6 Panel assistant

| Sekarang | Jadi |
|---|---|
| Research Assistant (judul panel) | **Case Partner** |
| No node selected | No lead selected |
| Focused: *nama node* | On the trail: *nama node* |
| SELECTED NODE · AI INSIGHT | **CASE NOTES · PARTNER'S READ** |
| No summary yet. Ask the assistant to expand this branch or verify this claim. | No read on this yet. Ask your partner to follow this lead or cross-examine it. |
| Empty state: "Ask the assistant to expand a branch, find academic sources, or verify a claim. Replies are marked Mock response." | "Brief your partner: follow a lead, find expert witnesses, or cross-examine a claim. Replies are marked Mock response." |
| Placeholder: Ask the research agent… | **Brief your partner…** |
| Follow-up: Expand this branch | **Follow this lead** |
| Follow-up: Find academic sources | **Find expert witnesses** |
| Follow-up: Verify this claim | **Cross-examine this claim** |
| Follow-up: Compare findings | **Compare clues** |
| Follow-up: Find contradictory evidence | **Find conflicting testimony** |
| Tool card: Applying mindmap edits | **Updating the case board** |
| Context chip "Context" | **Case Notes** |

**Execution mode:** nama tetap (Autonomous / Human-Assisted / Hybrid) karena itu konsep produk di spec §4. Yang ditambah cuma deskripsi satu baris di selector **(usulan)**:
- Autonomous: *Works the case solo and reports back.*
- Human-Assisted: *Checks in with you at every step.*
- Hybrid: *Works solo, calls you when the trail goes cold.*

### 6.7 Icon rail

| Sekarang | Jadi |
|---|---|
| Chat | Partner |
| Assistant | Partner Settings |
| Citations | Exhibits |
| Edit / Properties | Case Details |
| Sources | Witnesses |
| Tags | Tags (tetap) |

## 7. Lapis 3: Mindmap

Layout pohon kiri-kanan, auto-layout, pan/zoom/drag/collapse tetap sama. Yang berubah cara node dan garis digambar.

### 7.1 Anatomi node

```
            ┌───────────┐
            │CASE #0142 │                     ← tab kraft, Courier Prime 9px
 The Case   ├───────────┴────────────────┐    ← garis atas 2px kraft
            │ Open-Source AI Coding Agents│   ← Inter 14px semibold
            └─────────────────────────────┘

 Lead       Agent Architectures                ← Inter 13px semibold
            ─────────────────────              ← garis bawah 1px `line`

 Clue       Reasoning + Acting Loops  [VERIFIED]   ← Inter 12px + stempel
            Interleaves reasoning steps with tool  ← deskripsi Inter 11px `secondary`,
            calls so the plan reacts to…              maks 3 baris (sudah begitu)
            ┃ "interleaving thought and action…"   ← kutipan bukti: Courier Prime 10px,
                                                     garis kiri 2px kraft, maks 2 baris
            ▌EXHIBIT A · Yao 2023 §3               ← tag exhibit
```

- **Root (The Case):** tab kraft berisi nomor kasus di atas judul, garis atas 2px kraft. Pengganti tampilan root yang sekarang.
- **Lead / Sub-lead:** seperti sekarang (teks + garis bawah), warna garis `line`.
- **Clue / Evidence / Claim / Question / Witness / Deduction:** judul + stempel (jika verified/disputed) + deskripsi + kutipan bukti (maks 2, seperti sekarang) + tag exhibit.
- **Tag exhibit:** teks Courier Prime 9px warna kraft, garis kiri 2px kraft, latar kraft 8% opacity. Bisa diklik untuk membuka panel Exhibits di sitasi itu (perilaku chip sekarang).
- **Deduction (`conclusion`)** **(usulan):** judul bold dengan garis bawah ganda kraft, sebagai tanda "kesimpulan kasus".

### 7.2 Stempel

- Teks uppercase, Courier Prime bold 9px, `letter-spacing: .08em`, border 1.5px warna status, padding `0 4px`, radius 1px.
- Diputar −4° sampai −6°. Sudutnya diambil dari id node (bukan acak tiap render) supaya stabil dan tidak "goyang" saat re-render **(usulan)**.
- Tanpa tekstur tinta, tanpa animasi "dicap". Kalau nanti ada animasi, wajib menghormati `prefers-reduced-motion`.
- Tidak boleh menutupi judul. Posisinya di kanan judul, dan turun ke baris berikutnya kalau judul panjang.

### 7.3 Garis (edge)

| Kondisi | Gaya |
|---|---|
| Biasa | Bezier, 1.25px, `edge` |
| Ke node `disputed` | Bezier, 1.25px, `disputed`, **putus-putus** `4 3` (kesaksian bertentangan) |
| Jalur ke node terpilih (root → … → node terpilih) | 1.5px, `accent` (kraft). Seperti mengikuti jejak |
| Ke node yang di-collapse | Seperti biasa (tidak berubah) |

Garis putus-putus memberi tanda yang tidak bergantung pada warna, jadi tetap terbaca oleh pengguna buta warna.

### 7.4 Seleksi & hover

- **Terpilih:** outline putus-putus 1px kraft, offset 3px, latar kraft 8% opacity. Pengganti latar biru + ring biru.
- **Hover:** latar `overlay` 60% opacity, tanpa outline.
- Ring fokus keyboard: 2px kraft solid (beda dari seleksi yang putus-putus).

### 7.5 Mode isolasi ("Isolate Lead")

Sekarang isolasi cuma menyaring node. Tambahannya: efek **senter** **(usulan, opsional)**. Area di luar cabang yang diisolasi digelapkan dengan vignette radial (`canvas` 70% di tepi, transparan di tengah), memakai overlay CSS dengan `pointer-events: none`. Tidak ada animasi.

### 7.6 Lain-lain di kanvas

- **Minimap:** node warna `secondary`, node terpilih `accent`, mask `canvas` 70%.
- **Kontrol zoom:** ikon tetap, latar `overlay`, border `line`.

## 8. Bagian UI Lain

- **Sidebar:** latar `surface`, item aktif latar `overlay` + garis kiri 2px kraft (pengganti blok terang). Tombol "+ Open New Case" kraft dengan teks `#14161A`.
- **Toolbar:** pill status "Unsaved changes" pakai kraft, bukan biru. Label "Updated Dec 15, 2026" Courier Prime `muted`.
- **Panel assistant:** pesan user di latar `overlay`. Pesan assistant tetap tanpa bubble. Header section ("Suggested follow-ups" → **"Next leads"**, ditampilkan uppercase) pakai Courier Prime uppercase `muted`.
- **Panel Exhibits (CitationViewer):** judul "Citations for “…”" jadi **"Exhibits for “…”"**; tiap sitasi diawali huruf exhibit besar (Courier Prime 18px kraft), lalu judul, penulis, tanggal, locator, snippet.
- **Panel Case Details (Properties):** label tipe dari 6.2, status sebagai stempel dari 6.3.
- **Tombol hapus/bahaya:** merah pakai token `disputed`, bukan `red-500` bawaan Tailwind.

## 9. Aksesibilitas

- Semua teks ≥ 4.5 : 1 dan garis ≥ 3 : 1 (angka di 5.1).
- Status tidak pernah dibedakan hanya dari warna: ada teks stempel, dan garis putus-putus untuk yang dibantah.
- Font mesin tik hanya untuk potongan pendek (≤ 2 baris).
- Rotasi stempel kecil (≤ 6°) dan statis.
- Semua label baru yang ada di tombol ikon juga dipakai di `aria-label` dan tooltip.

## 10. Catatan untuk Implementasi

**Satu sumber warna.** Sekarang warna ditulis dua kali: CSS variable di `app/globals.css` dan hex di `tailwind.config.ts`. Komponen memakai class Tailwind, jadi yang efektif adalah config Tailwind. Saran: definisikan warna sebagai channel RGB di CSS (`--color-accent: 200 164 106;`), lalu Tailwind merujuk `rgb(var(--color-accent) / <alpha-value>)`. Dengan begitu modifier opacity seperti `bg-accent/15` tetap jalan dan tema cukup diubah di satu tempat.

**File yang kena** (dari pencarian di kode):

| File | Perubahan |
|---|---|
| `app/globals.css`, `tailwind.config.ts` | Token warna (5.1), satu sumber |
| `app/layout.tsx` | Muat Courier Prime, `<title>` |
| `components/canvas/ResearchNode.tsx` | Anatomi node, stempel, tag exhibit, tab root (7.1–7.2) |
| `components/canvas/ResearchEdge.tsx` | Gaya garis per status & jalur terpilih (7.3). Status node tujuan dan daftar ancestor perlu dikirim lewat `data` edge; `getAncestorIds` sudah ada di `lib/tree.ts` |
| `components/canvas/ResearchCanvas.tsx` | Warna titik latar & minimap (hex `#2a2a2a` ada di dua tempat), vignette isolasi |
| `lib/nodeHelpers.ts` | `citationChip` → format exhibit dengan huruf (6.4) |
| `components/canvas/NodeContextMenu.tsx` **dan** `NodeContextMenuItems.tsx` | Label menu (6.5) + 6 swatch warna (5.1). Swatch dan class `red-500` ada di **kedua** file |
| `components/details/NodePropertiesPanel.tsx` | Label tipe & status, swatch (hex hard-coded di sini juga), `red-500` |
| `components/details/CitationViewer.tsx` | Tampilan Exhibits (8) |
| `components/shell/Sidebar.tsx` | Logo, nama, navigasi, nomor kasus |
| `components/shell/TopToolbar.tsx` | Placeholder search, pill status |
| `components/shell/IconRail.tsx` | Label rail (6.7) |
| `components/assistant/ResearchAssistantPanel.tsx`, `ResearchChat.tsx`, `ExecutionModeSelector.tsx` | Istilah panel, follow-up, deskripsi mode (6.6) |
| `components/ui/primitives.tsx` | `red-500` → `disputed` |

**Yang diserahkan ke builder:** struktur kode untuk menampung teks UI (ganti langsung di tempat atau dikumpulkan), cara menghitung huruf exhibit dan nomor kasus (asal sesuai aturan di 6.1 dan 6.4), dan detail spacing di luar yang disebut di sini.

## 11. Keputusan Terbuka (pemilik project)

1. **Arah visual:** C (default), atau A / B / gabungan? Di mockup pilihan terakhir C.
2. **Nama yang tampil:** "TraceKit" atau tetap "Research Intelligence"?
3. **Bahasa UI:** tetap Inggris, atau istilah detektifnya pakai Bahasa Indonesia ("Kasus", "Petunjuk", "Barang Bukti", "Saksi")?
4. **Benang merah antar-node:** garis merah antar-klaim yang saling bertentangan (di luar pohon) itu fitur yang paling "detektif", tapi butuh relasi baru di data model (misalnya `contradicts: string[]` di `ResearchNode`). Mau dimasukkan ke milestone berikutnya?
5. **Efek senter di mode isolasi (7.5):** dipakai atau tidak?

## 12. Selesai Kalau

- [ ] Semua token di 5.1 terpasang dari satu sumber. Tidak ada sisa `#3B82F6`, `#2F9E6E`, `#2a2a2a`, atau `red-500` di `components/`.
- [ ] Courier Prime termuat, hanya dipakai di tempat yang disebut 5.2.
- [ ] Semua istilah di bagian 6 terpasang. "Mock response" tetap persis.
- [ ] Node verified/disputed menampilkan stempel, unverified tidak (di kanvas).
- [ ] Sitasi tampil sebagai `EXHIBIT <huruf> · …`, dengan huruf konsisten dalam satu kasus.
- [ ] Garis ke node disputed merah putus-putus. Jalur ke node terpilih kraft.
- [ ] Data model, tipe, store, dan service tidak berubah.
- [ ] `npm run typecheck`, `npm run lint`, `npm run build` lolos.
- [ ] Screenshot 1920×1080 kasus contoh: 0 node bertumpuk, semua stempel kebaca.
