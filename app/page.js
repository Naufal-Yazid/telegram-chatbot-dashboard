"use client";

import { useState, useEffect, useMemo } from "react";
import { Activity, Clock, Zap, Users, BarChart2, PieChart as PieIcon, Search, Sparkles, ChevronLeft, ChevronRight } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from "recharts";

const COLORS = ["#0052cc", "#00A3BF", "#FFAB00", "#FF5630", "#36B37E"];

export default function DashboardPage() {
  const [logsData, setLogsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  // 📄 State Pagination untuk Tabel
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8; // Menampilkan 8 baris per halaman agar ringkas

  // Fetching Data dari API Route tiap 10 detik secara live
  const fetchLogs = async () => {
    try {
      const res = await fetch("/api/logs");
      const json = await res.json();
      if (json.success) {
        setLogsData(json.data);
      }
    } catch (err) {
      console.error("Gagal mengambil log:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
    const interval = setInterval(fetchLogs, 10000);
    return () => clearInterval(interval);
  }, []);

  // Cleaning Data & Menghitung Metrik Analitik
  const { cleanedLogs, summary, latencyData, featureUsageData } = useMemo(() => {
    // Reverse agar data log TERBARU dari Google Sheets berada di Paling Atas
    const reversedData = [...logsData].reverse();

    const logs = reversedData.map((item) => {
      const timeNum = parseFloat((item.waktu_proses_detik || "").replace(" detik", "").replace(",", ".")) || 0;
      return { ...item, duration: timeNum };
    });

    const totalInteractions = logs.length;
    const avgLatency = totalInteractions ? (logs.reduce((acc, curr) => acc + curr.duration, 0) / totalInteractions).toFixed(2) : 0;
    const uniqueUsers = new Set(logs.map((item) => item.nama_user)).size;

    const featureCount = {};
    const featureLatencySum = {};

    logs.forEach((item) => {
      const act = item.jenis_aktivitas || "Lainnya";
      featureCount[act] = (featureCount[act] || 0) + 1;
      featureLatencySum[act] = (featureLatencySum[act] || 0) + item.duration;
    });

    let topFitur = "-";
    let maxCount = 0;
    Object.keys(featureCount).forEach((act) => {
      if (featureCount[act] > maxCount) {
        maxCount = featureCount[act];
        topFitur = act;
      }
    });

    const latencyChart = Object.keys(featureLatencySum)
      .map((act) => ({
        name: act,
        avgTime: parseFloat((featureLatencySum[act] / featureCount[act]).toFixed(2)),
      }))
      .sort((a, b) => b.avgTime - a.avgTime);

    const featureChart = Object.keys(featureCount).map((act) => ({
      name: act,
      value: featureCount[act],
    }));

    return {
      cleanedLogs: logs,
      summary: { totalInteractions, avgLatency, uniqueUsers, topFitur },
      latencyData: latencyChart,
      featureUsageData: featureChart,
    };
  }, [logsData]);

  // Filter Search
  const filteredLogs = cleanedLogs.filter(
    (log) =>
      (log.jenis_aktivitas || "").toLowerCase().includes(searchTerm.toLowerCase()) || (log.nama_user || "").toLowerCase().includes(searchTerm.toLowerCase()) || (log.detail_perintah || "").toLowerCase().includes(searchTerm.toLowerCase()),
  );

  // Pagination Logic
  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage) || 1;
  const paginatedLogs = filteredLogs.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA]">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs font-semibold text-[#0A255C]">Memuat Dashboard & Data Google Sheets...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-gray-800 font-sans p-6 md:p-10">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-[#0052cc] rounded-full text-xs font-semibold mb-2">
              <Sparkles size={12} /> Telegram Expense Bot Monitoring
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-[#0A255C] tracking-tight">Chatbot Performance Dashboard</h1>
            <p className="text-xs md:text-sm text-gray-500 mt-1">Analisis kecepatan respon, efisiensi server, dan pola penggunaan fitur user Telegram.</p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-1">Total Aktivitas</p>
              <h3 className="text-2xl font-black text-[#0A255C]">
                {summary.totalInteractions} <span className="text-xs font-normal text-gray-400">log</span>
              </h3>
            </div>
            <div className="p-3.5 bg-blue-50 text-[#0052cc] rounded-2xl">
              <Activity size={22} />
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-1">Avg Response Time</p>
              <h3 className="text-2xl font-black text-[#0A255C]">
                {summary.avgLatency} <span className="text-xs font-normal text-gray-400">detik</span>
              </h3>
            </div>
            <div className="p-3.5 bg-amber-50 text-amber-600 rounded-2xl">
              <Clock size={22} />
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-1">Fitur Terpopuler</p>
              <h3 className="text-base font-bold text-[#0A255C] truncate max-w-[150px]">{summary.topFitur}</h3>
            </div>
            <div className="p-3.5 bg-emerald-50 text-emerald-600 rounded-2xl">
              <Zap size={22} />
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-1">Pengguna Aktif</p>
              <h3 className="text-2xl font-black text-[#0A255C]">
                {summary.uniqueUsers} <span className="text-xs font-normal text-gray-400">user</span>
              </h3>
            </div>
            <div className="p-3.5 bg-purple-50 text-purple-600 rounded-2xl">
              <Users size={22} />
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
            <h3 className="text-base font-bold text-[#0A255C] flex items-center gap-2 mb-4">
              <BarChart2 size={18} className="text-[#0052cc]" /> Rata-Rata Kecepatan Respon per Fitur
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={latencyData} layout="vertical" margin={{ top: 0, right: 30, left: 40, bottom: 0 }}>
                  <XAxis type="number" unit="s" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={120} />
                  <Tooltip formatter={(val) => [`${val} detik`, "Rata-rata Waktu"]} />
                  <Bar dataKey="avgTime" radius={[0, 8, 8, 0]}>
                    {latencyData.map((entry, idx) => (
                      <Cell key={`cell-${idx}`} fill={entry.avgTime > 4 ? "#FF5630" : entry.avgTime > 2 ? "#FFAB00" : "#36B37E"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
            <h3 className="text-base font-bold text-[#0A255C] flex items-center gap-2 mb-4">
              <PieIcon size={18} className="text-[#0052cc]" /> Distribusi Fitur
            </h3>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={featureUsageData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={4}>
                    {featureUsageData.map((entry, idx) => (
                      <Cell key={`cell-${idx}`} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-1 gap-2 pt-2 border-t border-gray-50">
              {featureUsageData.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                    <span className="text-gray-600 truncate max-w-[140px]">{item.name}</span>
                  </div>
                  <span className="font-bold text-gray-800">{item.value}x</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live Logs Table DENGAN PAGINATION & SCROLL CONTROL */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-[#0A255C]">Detail Logs Performa Terakhir</h3>
              <p className="text-xs text-gray-400 mt-0.5">Menampilkan log aktivitas terbaru di bagian paling atas.</p>
            </div>

            <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 w-full md:w-64">
              <Search size={16} className="text-gray-400 mr-2" />
              <input
                type="text"
                placeholder="Cari fitur, user..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1); // Reset page ke 1 saat mengetik pencarian
                }}
                className="w-full bg-transparent outline-none text-xs text-gray-700"
              />
            </div>
          </div>

          {/* Area Tabel dengan Scrollbar Lembut */}
          <div className="overflow-x-auto max-h-[480px] overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-[#F9FAFB] shadow-sm z-10">
                <tr className="border-b border-gray-100 text-[11px] font-bold text-gray-400 uppercase">
                  <th className="py-3.5 px-6">Waktu</th>
                  <th className="py-3.5 px-6">User</th>
                  <th className="py-3.5 px-6">Jenis Aktivitas</th>
                  <th className="py-3.5 px-6">Detail Perintah</th>
                  <th className="py-3.5 px-6">Platform</th>
                  <th className="py-3.5 px-6 text-right">Waktu Proses</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-xs text-gray-700">
                {paginatedLogs.map((log, index) => {
                  let badgeStyle = "bg-emerald-50 text-emerald-700 border-emerald-200";
                  if (log.duration > 4) badgeStyle = "bg-red-50 text-red-700 border-red-200";
                  else if (log.duration > 2) badgeStyle = "bg-amber-50 text-amber-700 border-amber-200";

                  return (
                    <tr key={index} className="hover:bg-gray-50/80 transition-colors">
                      <td className="py-3.5 px-6 font-mono text-[11px] text-gray-500">{log.waktu}</td>
                      <td className="py-3.5 px-6 font-semibold text-gray-900">{log.nama_user}</td>
                      <td className="py-3.5 px-6 font-medium text-[#0A255C]">{log.jenis_aktivitas}</td>
                      <td className="py-3.5 px-6">
                        <code className="bg-gray-100 text-gray-600 px-2 py-1 rounded text-[11px] font-mono max-w-[200px] truncate inline-block">{log.detail_perintah || "-"}</code>
                      </td>
                      <td className="py-3.5 px-6 text-gray-500">{log.platform_pemicu}</td>
                      <td className="py-3.5 px-6 text-right font-mono">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badgeStyle}`}>{log.waktu_proses_detik}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Footer Pagination */}
          <div className="p-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500 bg-gray-50/50">
            <span>
              Menampilkan {paginatedLogs.length} dari {filteredLogs.length} total log
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="font-semibold text-gray-700">
                {currentPage} / {totalPages}
              </span>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
