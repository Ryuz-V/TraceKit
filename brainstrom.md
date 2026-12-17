fitur utama
Aku membagi fitur menjadi enam bagian supaya arsitekturnya lebih mudah dirancang.

01. Research Planner

Agent menerima topik dan mengubahnya menjadi beberapa pertanyaan penelitian.

Contoh:
- Apa yang sedang diteliti?
- Apa aspek yang perlu dibandingkan?
- Informasi apa yang masih belum tersedia?
Output: research plan.

02. Information Retrieval

Agent mengumpulkan informasi dari berbagai sumber.
- Web search.
- Documentation.
- Academic papers.
- GitHub repositories.
- Uploaded documents.
Output: kumpulan sumber penelitian.

03. Information Extraction

Agent membaca dan mengekstrak informasi penting dari sumber yang ditemukan.
- Key findings.
- Technical specifications.
- Important claims.
- Dates and context.
Output: extracted research data.

04. Evidence & Source Analysis

Agent mengevaluasi kualitas dan relevansi sumber.
- Apakah sumber relevan?
- Apakah informasi memiliki bukti?
- Apakah sumber saling bertentangan?
- Apakah informasinya sudah usang?
Output: evidence collection.

05. Cross-Source Analysis

Agent membandingkan hasil dari beberapa sumber.
- Identifikasi persamaan.
- Identifikasi perbedaan.
- Temukan informasi yang bertentangan.
- Identifikasi research gaps.
Output: comparative analysis.

06. Report Generation

Agent menyusun seluruh hasil menjadi laporan.
- Markdown report.
- References.
- Tables.
- Executive summary.
- Conclusions.
Output: final research report.

Hasil akhirnya berupa laporan yang memiliki:
- Executive summary.
- Research methodology.
- Findings.
- Source comparison.
- Evidence and citations.
- Identified limitations.
- Final conclusion.

Target pengguna potensial:
- Software developers.
- Students and researchers.
- Technology enthusiasts.
- Technical analysts.

4. Ide fitur tambahan yang bisa menjadi pembeda
Setelah fitur utama berjalan, aku punya beberapa ide yang bisa membuat proyek ini lebih menarik.
Fitur	Fungsi
Research History	Menyimpan penelitian sebelumnya
Source Credibility Analysis	Memberikan indikator kualitas sumber
Citation Tracking	Menghubungkan klaim dengan sumber
Contradiction Detection	Menandai informasi yang bertentangan
Research Depth Control	Mengatur kedalaman penelitian
Knowledge Graph	Memetakan hubungan antartemuan
Export Reports	Mengekspor laporan
Follow-up Research	Melanjutkan penelitian sebelumnya

Ada satu fitur yang menurutku wajib diprioritaskan: Citation Tracking.

Misalnya agent menulis:
LangGraph menyediakan mekanisme persistence untuk mempertahankan state workflow dan mendukung pemulihan setelah interupsi.

Maka laporan harus bisa menunjukkan sumber dokumentasi yang mendukung klaim tersebut, bukan sekadar menampilkan daftar URL di bagian akhir.

Ini penting agar hasil penelitian bisa diperiksa kembali oleh manusia.

Bagaimana Sentry digunakan untuk eksperimen?
Kita perlu merancang eksperimen sejak awal, bukan memasang Sentry di akhir proyek.

Berikut beberapa skenario yang bisa diuji:
Skenario	Masalah yang dicari
Repeated Search	Agent mencari informasi yang sama berkali-kali
Excessive Context	Terlalu banyak teks dikirim ke LLM
Slow Extraction	Pengambilan halaman terlalu lambat
Failed Sources	Beberapa halaman gagal diakses
Retry Loop	Agent mengulangi pekerjaan tanpa alasan
Poor Source Selection	Agent menggunakan sumber yang tidak relevan
Incomplete Research	Agent menghasilkan laporan meskipun bukti belum cukup

Contoh eksperimen:
Eksperimen: Excessive Context
Simulasi masalah
Sebelum optimasi

Agent mengumpulkan 15 halaman web dan mengirim hampir seluruh kontennya ke LLM.
- Input token tinggi.
- Latency meningkat.
- Biaya meningkat.

Setelah optimasi
Sesudah optimasi

Agent mengekstrak informasi relevan terlebih dahulu, menghapus duplikasi, kemudian hanya mengirim evidence yang diperlukan.
- Context lebih kecil.
- Token lebih efisien.
- Waktu pemrosesan berpotensi berkurang.

Hasil sebelum dan sesudah harus benar-benar berasal dari pengujianmu. Jangan membuat angka performa hanya untuk mempercantik artikel.

6. Rekomendasi teknologi
Untuk membangun proyek ini, aku menyarankan stack berikut.
Suggested technology stack
Recommended

Python
Bahasa pemrograman utama
Core

LangGraph
Agent orchestration dan workflow

Tavily
Web search dan information retrieval

LLM Provider
Model untuk planning, extraction, dan analysis

Sentry
Agent tracing dan observability

FastAPI
Backend API

React
Frontend interface (opsional)

