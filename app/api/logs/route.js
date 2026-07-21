import { NextResponse } from "next/server";

export async function GET() {
  try {
    const SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQAhZO5FdAH5ciEvvbzAm1rsUgrdNfMjq8qUK1lTdpQyGR-sZWUKZwjXXo-Q_gFrg6vzCiKijmkiy37/pub?gid=0&single=true&output=csv";

    // Ambil Data CSV dari Google Sheets (cache: 'no-store' agar selalu dapat data paling baru)
    const response = await fetch(SHEET_CSV_URL, {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("Gagal mengambil data dari Google Sheets");
    }

    const csvData = await response.text();

    // 1. Split berdasarkan baris baru
    const lines = csvData.split(/\r?\n/).filter((line) => line.trim() !== "");

    // 2. Parser CSV Pintar: Menangani koma di dalam tanda kutip secara aman
    const parseCSVLine = (text) => {
      const regex = /(?:,|\n|^)("(?:(?:"")*[^"]*)*"|[^",\n]*|(?:\n|$))/g;
      const matches = [];
      let match;
      while ((match = regex.exec(text)) !== null) {
        if (match.index === regex.lastIndex) regex.lastIndex++;
        let val = match[1];
        if (val !== undefined) {
          // Hapus tanda kutip luar dan spasi ekstra
          val = val.replace(/^"|"$/g, "").replace(/""/g, '"').trim();
          matches.push(val);
        }
      }
      return matches;
    };

    // 3. Mapping data per baris (melewati baris header paling atas)
    const logs = lines
      .slice(1)
      .map((line) => {
        const row = parseCSVLine(line);

        // Abaikan jika baris kosong atau tidak memiliki nama_user/waktu
        if (!row[0] || !row[1]) return null;

        return {
          waktu: row[0] || "",
          nama_user: row[1] || "",
          jenis_aktivitas: row[2] || "-",
          detail_perintah: row[3] || "-",
          platform_pemicu: row[4] || "Telegram Client",
          waktu_proses_detik: row[5] || "0 detik",
        };
      })
      .filter(Boolean);

    return NextResponse.json({ success: true, data: logs });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
