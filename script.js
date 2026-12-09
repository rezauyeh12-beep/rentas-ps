// Data tetap: harga per jam dan nomor WhatsApp
const HARGA = { PS4: 10000, PS5: 15000 };
const NOMOR_WA = "6285282004392";

// Tautan WhatsApp: api.whatsapp.com/send bisa dibuka di HP (membuka aplikasi) dan di komputer (WhatsApp Web)
const linkWA = (pesan) => "https://api.whatsapp.com/send?phone=" + NOMOR_WA + "&text=" + encodeURIComponent(pesan);
const JAM_BUKA = 10;   // buka pukul 10.00
const JAM_TUTUP = 23;  // tutup pukul 23.00

// Singkatan untuk mengambil elemen HTML lewat id
const $ = (id) => document.getElementById(id);

/* ===== Menu di HP: tombol garis tiga membuka/menutup daftar menu ===== */
const menuBtn = $("menuBtn");
const nav = $("nav");
menuBtn.addEventListener("click", () => {
    const terbuka = nav.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", terbuka);
});

/* ===== Status buka/tutup: dihitung dari jam sekarang di zona WIB ===== */
const jamWib = Number(new Date().toLocaleString("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", hour12: false }));
const sedangBuka = jamWib >= JAM_BUKA && jamWib < JAM_TUTUP;
document.querySelectorAll("[data-status]").forEach((el) => {
    el.classList.toggle("open", sedangBuka);
    el.lastElementChild.textContent = sedangBuka
        ? "Buka sekarang, tutup pukul 23.00"
        : "Tutup sekarang, buka lagi pukul 10.00";
});

/* ===== Halaman booking ===== */
// Kode di bawah hanya untuk booking.html. Halaman lain tidak punya form, jadi berhenti di sini.
const form = $("bookingForm");
if (form) {
    const jam = $("jam");
    const tanggal = $("tanggal");
    const sukses = $("sukses");

    // Ubah angka ke format rupiah, contoh: Rp10.000
    const rupiah = (n) => "Rp" + n.toLocaleString("id-ID");

    // Nilai pilihan radio (kosong jika belum dipilih)
    const pilihPs = () => form.elements["ps"].value;
    const pilihDurasi = () => form.elements["durasi"].value;

    // Tanggal sebelum hari ini tidak bisa dipilih (format YYYY-MM-DD)
    tanggal.min = new Date().toLocaleDateString("en-CA");

    // Jam selesai = jam mulai + durasi (% 24 agar lewat tengah malam tetap valid)
    function jamSelesai() {
        if (!jam.value || !pilihDurasi()) return "-";
        const [h, m] = jam.value.split(":");
        return String((Number(h) + Number(pilihDurasi())) % 24).padStart(2, "0") + ":" + m;
    }

    // Total harga = harga per jam x durasi
    function hitungTotal() {
        const harga = HARGA[pilihPs()] || 0;
        $("hargaJam").textContent = harga ? rupiah(harga) : "-";
        $("selesai").textContent = jamSelesai();
        $("total").textContent = rupiah(harga * Number(pilihDurasi()));
    }

    // Hitung ulang otomatis setiap ada isian yang berubah
    form.addEventListener("change", hitungTotal);

    // Tombol "Pilih PS4/PS5" di halaman paket membuka booking.html?ps=PS4 (atau PS5).
    // Nilai "ps" dibaca dari alamat halaman, lalu pilihan konsol di form terisi otomatis.
    const dariUrl = new URLSearchParams(window.location.search).get("ps");
    if (HARGA[dariUrl]) {
        form.elements["ps"].value = dariUrl;
        hitungTotal();
    }

    let pesanWA = ""; // isi pesan terakhir, dipakai tombol "Salin ringkasan"

    // Saat form dikirim: susun pesan lalu buat tautan WhatsApp
    form.addEventListener("submit", (e) => {
        e.preventDefault(); // cegah halaman dimuat ulang

        const tgl = new Date(tanggal.value).toLocaleDateString("id-ID", {
            weekday: "long", day: "numeric", month: "long", year: "numeric"
        });
        const detail = [
            "Nama: " + $("nama").value,
            "WhatsApp: " + $("telepon").value,
            "PlayStation: " + pilihPs(),
            "Tanggal: " + tgl,
            "Jam: " + jam.value + " - " + jamSelesai() + " (" + pilihDurasi() + " jam)",
            "Total: " + $("total").textContent
        ].join("\n");

        $("ringkasan").textContent = detail;
        pesanWA = "Halo PlayZone, saya ingin booking:\n" + detail;
        $("waLink").href = linkWA(pesanWA);

        form.hidden = true;
        sukses.hidden = false;
    });

    // Cadangan jika WhatsApp tidak terbuka: salin pesan ke clipboard
    $("salinPesan").addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(pesanWA);
            $("salinInfo").textContent = "Ringkasan tersalin. Tempel di chat WhatsApp 0852-8200-4392.";
        } catch (err) {
            $("salinInfo").textContent = "Gagal menyalin otomatis. Blok teks ringkasan di atas lalu salin manual.";
        }
    });

    // Tombol "Booking lagi": kosongkan form
    $("bookingBaru").addEventListener("click", () => {
        form.reset();
        hitungTotal();
        sukses.hidden = true;
        form.hidden = false;
    });
}
