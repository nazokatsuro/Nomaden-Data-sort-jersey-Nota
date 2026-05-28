import React, { useState, useEffect, useMemo } from "react";
import { 
  Shirt, 
  Plus, 
  Trash2, 
  Download, 
  Printer, 
  RotateCcw, 
  FileText, 
  Sparkles, 
  SlidersHorizontal, 
  Users, 
  Hash, 
  Scale, 
  Check, 
  AlertCircle,
  HelpCircle,
  TrendingUp,
  X,
  Search,
  AlertTriangle,
  ChevronRight,
  Sparkle,
  Layers,
  Settings,
  ShieldAlert,
  Files
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { PlayerJersey, SPKConfig, JERSEY_SIZES, JerseyFilter } from "./types";
import { generateId, parseLocalJerseyText, exportToExcel, getSizeRank, exportToPDF } from "./utils/parser";
import { MOCK_RAW_WHATSAPP_CHAT } from "./utils/mockData";
import { NomadenLogo } from "./components/NomadenLogo";
import { InstagramModal } from "./components/InstagramModal";
import { JerseyDesignForm } from "./components/JerseyDesignForm";
import { InvoiceGenerator } from "./components/InvoiceGenerator";

export default function App() {
  // Tabs active state
  const [activeTab, setActiveTab] = useState<"parser" | "invoice">("parser");

  // Input raw text state
  const [rawText, setRawText] = useState("");
  const [parserMode, setParserMode] = useState<"ai" | "local">("local");
  const [isLoading, setIsLoading] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [apiNotice, setApiNotice] = useState<{ type: "success" | "error" | "info" | null, message: string }>({
    type: null,
    message: ""
  });

  // Jersey records state
  const [jerseys, setJerseys] = useState<PlayerJersey[]>([]);

  // Filter & Sort states
  const [selectedFilter, setSelectedFilter] = useState<JerseyFilter>("ALL");
  const [sortBy, setSortBy] = useState<"name" | "number" | "size" | "input">("input");

  // SPK Documents printing configuration
  const [spkConfig, setSpkConfig] = useState<SPKConfig>({
    vendorName: "NOMADEN APPAREL & GARMENT",
    spkNumber: "SPK-NOMADEN-2026",
    dateStr: new Date().toISOString().split("T")[0],
    additionalNotes: "",
    layoutMode: "split-by-size",
    bentukKerah: "O-Neck",
    customKerah: "",
    catatanModel: "",
    mockupImages: []
  });

  // Print Preview Dialog State
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  // Auto-load raw text example on first boot for premium immediate visualization
  useEffect(() => {
    setRawText(MOCK_RAW_WHATSAPP_CHAT);
    const initialList = parseLocalJerseyText(MOCK_RAW_WHATSAPP_CHAT);
    setJerseys(initialList);
    setApiNotice({
      type: "success",
      message: "✨ Selamat Datang di Nomaden Apparel! Contoh chat pesanan otomatis dimuat & siap diproduksi."
    });
  }, []);

  // Compute duplicate jersey numbers to warn the user
  const duplicateNumbersMap = useMemo(() => {
    const counts: Record<string, number> = {};
    jerseys.forEach(item => {
      const num = item.number.trim();
      if (num && num !== "-" && num !== "") {
        counts[num] = (counts[num] || 0) + 1;
      }
    });
    return counts;
  }, [jerseys]);

  const duplicateNumbersList = useMemo(() => {
    return Object.entries(duplicateNumbersMap)
      .filter(([_, count]) => (count as number) > 1)
      .map(([num]) => num);
  }, [duplicateNumbersMap]);

  // Dynamic active sizes based on sizes actually parsed or entered in input jerseys
  const activeSizes = useMemo(() => {
    if (jerseys.length === 0) {
      return [...JERSEY_SIZES];
    }
    const uniqueSizes = Array.from(new Set(jerseys.map(j => j.size.trim().toUpperCase()))) as string[];
    const mapped: string[] = uniqueSizes.map(sz => {
      const match = JERSEY_SIZES.find(jsz => jsz.toUpperCase() === sz);
      return match ? String(match) : sz;
    });
    mapped.sort((a, b) => getSizeRank(a) - getSizeRank(b));
    return mapped;
  }, [jerseys]);

  // Adjust filter fallback if the filtered size disappears
  useEffect(() => {
    if (selectedFilter !== "ALL" && !activeSizes.includes(selectedFilter)) {
      setSelectedFilter("ALL");
    }
  }, [activeSizes, selectedFilter]);

  // Handle PDF SPK Document download
  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    try {
      await exportToPDF(sortedJerseysForPDF, spkConfig);
    } catch (err: any) {
      console.error(err);
      alert("Gagal mengunduh PDF: " + (err.message || err));
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  // Filter & Sort math
  const sortedAndFilteredJerseys = useMemo(() => {
    let result = [...jerseys];

    // 1. Filter by Size
    if (selectedFilter !== "ALL") {
      result = result.filter(item => item.size === selectedFilter);
    }

    // 2. Filter by Live Search Query
    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase();
      result = result.filter(item => 
        item.name.toLowerCase().includes(q) || 
        item.number.toLowerCase().includes(q) ||
        (item.notes || "").toLowerCase().includes(q)
      );
    }

    // 3. Sort operations
    if (sortBy === "name") {
      result.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === "number") {
      result.sort((a, b) => {
        const numA = parseInt(a.number.replace(/\D/g, "")) || 0;
        const numB = parseInt(b.number.replace(/\D/g, "")) || 0;
        return numA - numB || a.number.localeCompare(b.number);
      });
    } else if (sortBy === "size") {
      result.sort((a, b) => getSizeRank(a.size) - getSizeRank(b.size));
    }

    return result;
  }, [jerseys, selectedFilter, sortBy, searchQuery]);

  // List of standard sizes we always want to show statistics for
  const standardLayoutSizes = ["S", "M", "L", "XL", "XXL", "3XL"];

  // Size distribution mapping for standard sizes + non-standard
  const sizeCountMap = useMemo(() => {
    const counts: Record<string, number> = {};
    // Initialize standard sizes to 0
    standardLayoutSizes.forEach(size => {
      counts[size] = 0;
    });

    jerseys.forEach(item => {
      const sizeKey = item.size.toUpperCase();
      counts[sizeKey] = (counts[sizeKey] || 0) + 1;
    });

    return counts;
  }, [jerseys]);

  const totalPcs = useMemo(() => {
    return jerseys.length;
  }, [jerseys]);

  const sortedJerseysForPDF = useMemo(() => {
    return [...jerseys].sort((a, b) => getSizeRank(a.size) - getSizeRank(b.size));
  }, [jerseys]);

  // Dynamic Step Progress computation
  const currentStep = useMemo(() => {
    if (!rawText.trim()) return 1; // Step 1: Tempel Pesanan
    if (jerseys.length === 0) return 2; // Step 2: Parsing AI / Saring
    if (jerseys.length > 0 && duplicateNumbersList.length > 0) return 3; // Step 3: Validasi (has warnings)
    if (jerseys.length > 0) return 4; // Step 4: Ready to Export!
    return 1;
  }, [rawText, jerseys, duplicateNumbersList]);

  // Parsing Handler
  const handleProcessParsing = async () => {
    if (!rawText.trim()) {
      setApiNotice({
        type: "error",
        message: "Silakan tempelkan atau ketik data teks pesanan terlebih dahulu di panel kiri."
      });
      return;
    }

    setIsLoading(true);
    setApiNotice({ type: null, message: "" });

    if (parserMode === "ai") {
      try {
        const response = await fetch("/api/parse-jersey", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rawText })
        });

        const result = await response.json();

        if (response.ok && result.success) {
          const apiJerseys: PlayerJersey[] = result.data.map((item: any) => ({
            id: generateId(),
            name: item.name,
            number: item.number,
            size: item.size,
            notes: item.notes
          }));

          setJerseys(apiJerseys);
          setApiNotice({
            type: "success",
            message: `✨ AI Smart Parser berhasil mengurai & memvalidasi ${apiJerseys.length} data jersey secara instan.`
          });
        } else {
          // If server AI fails / offline, run local parser
          console.warn("AI parsing server error, fallback to local parser:", result.error);
          const localJerseys = parseLocalJerseyText(rawText);
          setJerseys(localJerseys);
          
          setApiNotice({
            type: "info",
            message: `Parser Lokal Standar berhasil menyaring ${localJerseys.length} data jersey (Koreksi pintar diaktifkan).`
          });
        }
      } catch (err: any) {
        console.error("Fetch API error, fallback to local:", err);
        const localJerseys = parseLocalJerseyText(rawText);
        setJerseys(localJerseys);
        setApiNotice({
          type: "info",
          message: `Parser Lokal Teroptimalisasi berhasil memisahkan ${localJerseys.length} jersey dengan akurat.`
        });
      } finally {
        setIsLoading(false);
      }
    } else {
      // Manual Parser
      const localJerseys = parseLocalJerseyText(rawText);
      setJerseys(localJerseys);
      setApiNotice({
        type: "success",
        message: `✓ Selesai memilah ${localJerseys.length} data pesanan menggunakan algoritma lokal.`
      });
      setIsLoading(false);
    }
  };

  // Row Manipulation
  const handleAddRow = () => {
    const newRow: PlayerJersey = {
      id: generateId(),
      name: "PEMAIN BARU",
      number: "-",
      size: "L",
      notes: ""
    };
    setJerseys(prev => [newRow, ...prev]);
  };

  const handleUpdateRow = (id: string, field: keyof PlayerJersey, value: string) => {
    setJerseys(prev => 
      prev.map(item => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleDeleteRow = (id: string) => {
    setJerseys(prev => prev.filter(item => item.id !== id));
  };

  const handleReset = () => {
    setRawText("");
    setJerseys([]);
    setSelectedFilter("ALL");
    setSortBy("input");
    setSearchQuery("");
    setApiNotice({
      type: "info",
      message: "Seluruh data masukan & hasil filter telah di-reset ke kondisi awal."
    });
  };

  const handleLoadSample = () => {
    setRawText(MOCK_RAW_WHATSAPP_CHAT);
    const initialList = parseLocalJerseyText(MOCK_RAW_WHATSAPP_CHAT);
    setJerseys(initialList);
    setSearchQuery("");
    setApiNotice({ 
      type: "success", 
      message: "Contoh teks pesanan WhatsApp berhasil dimuat. Siap diproses & ditata." 
    });
  };

  // Grouping for Split Pagination prints (PDF Preview layout modal only)
  const groupedJerseysBySize = useMemo(() => {
    const groups: Record<string, PlayerJersey[]> = {};
    jerseys.forEach(item => {
      const sz = item.size.toUpperCase();
      if (!groups[sz]) {
        groups[sz] = [];
      }
      groups[sz].push(item);
    });
    return groups;
  }, [jerseys]);

  return (
    <div className="min-h-screen bg-neutral-50/50 font-sans text-zinc-800 antialiased" id="main-container">
      
      {/* Instagram Promo Follow Modal */}
      <InstagramModal />

      {/* SaaS Premium Top Navigation Header */}
      <header className="sticky top-0 z-40 bg-zinc-950 text-white border-b border-zinc-800/80 shadow-md backdrop-blur-md no-print" id="header-section">
        <div className="max-w-7xl mx-auto px-4 py-3.5 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          
          {/* Brand Logo & Subtitle */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-600 rounded-xl shadow-[0_0_15px_rgba(16,185,129,0.2)] border border-emerald-500/30 flex items-center justify-center">
              <NomadenLogo className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-extrabold tracking-tight font-display bg-gradient-to-r from-white via-zinc-200 to-emerald-400 bg-clip-text text-transparent">
                  Nomaden Apparel
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-950 text-emerald-400 border border-emerald-800/60 rounded-full tracking-wider uppercase">
                  SaaS SPK v2.1
                </span>
              </div>
              <p className="text-xs text-zinc-400 font-medium mt-0.5">
                Konversi & Pengurai Data Jersey dan Jaket ke PDF SPK Produksi & Excel
              </p>
            </div>
          </div>

          {/* Core Controls */}
          <div className="flex items-center gap-2.5 shrink-0 self-stretch md:self-auto justify-end">
            <button
              id="btn-contoh-data"
              onClick={handleLoadSample}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 hover:text-white rounded-xl text-xs font-semibold border border-zinc-800/60 cursor-pointer shadow-sm transition-all"
              title="Muat contoh chat WhatsApp"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Contoh Data
            </button>
            
            <button
              id="btn-reset"
              onClick={handleReset}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-zinc-900 hover:bg-rose-950/40 text-rose-400 hover:text-rose-300 rounded-xl text-xs font-semibold border border-rose-950 cursor-pointer transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Reset Input
            </button>

            {/* Profile Avatar decoration */}
            <div className="h-8 w-8 ml-1.5 rounded-full bg-gradient-to-tr from-emerald-600 to-zinc-800 p-[1.5px] cursor-help shadow-md" title="Akun Operator: chipperpool@gmail.com">
              <div className="h-full w-full bg-zinc-950 rounded-full flex items-center justify-center font-bold text-[10px] text-emerald-400">
                CH
              </div>
            </div>
          </div>

        </div>
      </header>

      {/* Main Container Wrapper */}
      <main className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8 space-y-8 no-print" id="main-content">

        {/* Modern Tab Selector Navigation */}
        <div className="flex bg-zinc-950 p-1.5 rounded-2xl border border-zinc-850 shadow-2xl max-w-sm mx-auto items-center no-print">
          <button
            type="button"
            onClick={() => setActiveTab("parser")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-black uppercase rounded-xl transition-all cursor-pointer ${
              activeTab === "parser" 
                ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/10 border border-emerald-500" 
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Parser SPK
          </button>
          
          <button
            type="button"
            onClick={() => setActiveTab("invoice")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-black uppercase rounded-xl transition-all cursor-pointer relative ${
              activeTab === "invoice" 
                ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/10 border border-emerald-500" 
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Generator Nota
            <span className="absolute -top-1.5 -right-1 flex h-4 w-10">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full text-[7px] font-black uppercase bg-emerald-500 text-white border border-emerald-300 px-1.5 py-0.5 leading-none items-center shadow-md">
                NEW
              </span>
            </span>
          </button>
        </div>

        {activeTab === "parser" ? (
          <>
            {/* Step Progress Flow Indicator */}
            <section className="bg-white rounded-2xl border border-zinc-200/80 p-5 shadow-sm" id="step-progress-section">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 bg-zinc-100 rounded-lg text-zinc-500">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest leading-none">Alur Penanganan Dokumen</h2>
                <p className="text-sm font-bold text-zinc-800 mt-1">Sistem Otomasi Produksi Nomaden</p>
              </div>
            </div>
            
            {/* The actual steps chain */}
            <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-3 max-w-3xl">
              
              {/* Step 1 */}
              <div className={`p-2.5 rounded-xl border flex items-center gap-2 transition-all ${
                currentStep >= 1 ? "bg-emerald-50/40 border-emerald-200 text-emerald-950 font-bold" : "bg-zinc-50 border-zinc-100 text-zinc-400"
              }`}>
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                  currentStep > 1 ? "bg-emerald-600 text-white" : "bg-emerald-100 text-emerald-800 font-extrabold"
                }`}>
                  {currentStep > 1 ? <Check className="w-3 h-3" /> : "1"}
                </div>
                <div className="leading-tight">
                  <p className="text-[11px] block">Tempel Pesanan</p>
                  <span className="text-[9px] text-zinc-400 font-normal">Input obrolan</span>
                </div>
              </div>

              {/* Step 2 */}
              <div className={`p-2.5 rounded-xl border flex items-center gap-2 transition-all ${
                currentStep >= 2 ? "bg-emerald-50/40 border-emerald-200 text-emerald-950 font-bold" : "bg-zinc-100/50 border-zinc-200/40 text-zinc-400"
              }`}>
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                  currentStep > 2 ? "bg-emerald-600 text-white" : currentStep === 2 ? "bg-emerald-200 text-emerald-900 font-semibold" : "bg-zinc-200 text-zinc-500"
                }`}>
                  {currentStep > 2 ? <Check className="w-3 h-3" /> : "2"}
                </div>
                <div className="leading-tight">
                  <p className="text-[11px] block">Parsing AI</p>
                  <span className="text-[9px] text-zinc-400 font-normal">Ekstraksi otomatis</span>
                </div>
              </div>

              {/* Step 3 */}
              <div className={`p-2.5 rounded-xl border flex items-center gap-2 transition-all ${
                currentStep >= 3 ? "bg-emerald-50/40 border-emerald-200 text-emerald-950 font-bold" : "bg-zinc-100/50 border-zinc-200/40 text-zinc-400"
              }`}>
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                  currentStep > 3 ? "bg-emerald-600 text-white" : currentStep === 3 ? "bg-amber-400 text-amber-950 font-bold animate-pulse" : "bg-zinc-200 text-zinc-500"
                }`}>
                  {currentStep > 3 ? <Check className="w-3 h-3" /> : "3"}
                </div>
                <div className="leading-tight">
                  <p className="text-[11px] block">Validasi Data</p>
                  <span className="text-[9px] text-zinc-400 font-normal">Cek ganda & edit</span>
                </div>
              </div>

              {/* Step 4 */}
              <div className={`p-2.5 rounded-xl border flex items-center gap-2 transition-all ${
                currentStep >= 4 ? "bg-emerald-600 text-white font-bold shadow-sm" : "bg-zinc-100/50 border-zinc-200/40 text-zinc-400"
              }`}>
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                  currentStep >= 4 ? "bg-white text-emerald-900 font-extrabold" : "bg-zinc-200 text-zinc-500"
                }`}>
                  "4"
                </div>
                <div className="leading-tight">
                  <p className="text-[11px] block">Eksport SPK</p>
                  <span className={`text-[9px] font-normal block ${currentStep >= 4 ? "text-emerald-200" : "text-zinc-400"}`}>Unduh PDF & Excel</span>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* Global Alert Notification Drawer */}
        <AnimatePresence>
          {apiNotice.type && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: -10 }}
              className={`p-4 rounded-2xl border flex items-start gap-3 shadow-md ${
                apiNotice.type === "success" 
                  ? "bg-emerald-50 border-emerald-200 text-emerald-900" 
                  : apiNotice.type === "error"
                  ? "bg-rose-50 border-rose-200 text-rose-900"
                  : "bg-zinc-50 border-zinc-200 text-zinc-900"
              }`}
            >
              <div className="p-1 rounded-lg bg-white/80 shrink-0 shadow-xs border border-zinc-100">
                {apiNotice.type === "error" ? (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                ) : (
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                )}
              </div>
              <div className="flex-1 text-xs font-semibold leading-relaxed relative pr-6">
                <span className="block text-[10px] text-zinc-400 uppercase tracking-widest font-bold font-sans">Status Parser</span>
                {apiNotice.message}
                <button 
                  onClick={() => setApiNotice({ type: null, message: "" })} 
                  className="absolute right-0 top-0.5 text-zinc-400 hover:text-zinc-650"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Layout Grid Area */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="workspace-grid">
          
          {/* Left Panel: Input Chat and Setting Specs */}
          <div className="col-span-1 lg:col-span-4 space-y-6" id="left-sidebar">
            
            {/* Input WhatsApp pasting panel */}
            <div className="bg-white rounded-2xl shadow-sm border border-zinc-200/80 p-5 space-y-4" id="paste-section-card">
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-emerald-50 rounded-lg text-emerald-600">
                    <FileText className="w-4 h-4" />
                  </div>
                  <h2 className="text-sm font-bold text-zinc-950 font-display">
                    Tempel Data Mentah
                  </h2>
                </div>
                <span className="text-[10px] font-bold px-2.5 py-1 bg-zinc-150 text-zinc-600 rounded-lg border border-zinc-200 tracking-wide">
                  WHATSAPP CHAT
                </span>
              </div>
              
              <p className="text-xs text-zinc-500 leading-relaxed">
                Tempelkan salinan pesan dari obrolan WhatsApp grup, teks pesanan, atau format bebas apa adanya. Sistem kami akan mengenali tumpukan nama pemain, nomor punggung, dan ukuran secara tepat.
              </p>

              <div>
                <textarea
                  id="raw-jersey-textarea"
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder="Contoh format paste:&#10;1. Bambang - no 7 - L&#10;2. Messi 10 M (Kiper)&#10;M (18)  tanpa nama&#10;Format can vary freely..."
                  rows={12}
                  className="w-full text-xs font-mono p-3 bg-zinc-950 text-emerald-450 rounded-xl border border-zinc-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/80 shadow-inner leading-relaxed resize-y focus:border-emerald-600 transition-all text-lime-400"
                />
              </div>

              {/* Central Process Buttons */}
              <button
                id="btn-proses-saring"
                type="button"
                onClick={handleProcessParsing}
                disabled={isLoading}
                className={`w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold shadow-md tracking-wider text-white uppercase transition-all select-none cursor-pointer border transform active:scale-[0.99] ${
                  isLoading 
                    ? "bg-zinc-400 border-zinc-350 cursor-not-allowed" 
                    : "bg-gradient-to-r from-zinc-900 via-zinc-950 to-zinc-900 border-zinc-800 hover:shadow-[0_0_20px_rgba(16,185,129,0.35)] shadow-zinc-950/20"
                }`}
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Memilah & Memproses...
                  </>
                ) : (
                  <>
                    <Sparkle className="w-4 h-4 text-emerald-400 animate-pulse" />
                    Proses & Saring Data (Mulai)
                  </>
                )}
              </button>

            </div>

            {/* Informasi Desain Jersey (Mockups & Collar configuration) */}
            <JerseyDesignForm spkConfig={spkConfig} setSpkConfig={setSpkConfig} />

            {/* Print configuration parameters summary card */}
            <div className="bg-white rounded-2xl shadow-sm border border-zinc-200/80 p-5 space-y-4 font-sans" id="metadata-section-card">
              
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-emerald-50 rounded-lg text-emerald-600">
                  <Settings className="w-4 h-4" />
                </div>
                <h2 className="text-sm font-bold text-zinc-950 font-display">
                  Pengaturan Cetak / SPK
                </h2>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-extrabold text-zinc-500 uppercase tracking-widest mb-1">
                    Nama Vendor / Garment:
                  </label>
                  <input
                    type="text"
                    value={spkConfig.vendorName}
                    onChange={(e) => setSpkConfig({ ...spkConfig, vendorName: e.target.value })}
                    className="w-full text-xs p-2.5 border border-zinc-200 rounded-xl text-zinc-800 font-bold focus:ring-1 focus:ring-emerald-500 focus:outline-none focus:border-emerald-500 bg-zinc-50/50"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-extrabold text-zinc-500 uppercase tracking-widest mb-1">
                      Nomor SPK:
                    </label>
                    <input
                      type="text"
                      value={spkConfig.spkNumber}
                      onChange={(e) => setSpkConfig({ ...spkConfig, spkNumber: e.target.value })}
                      className="w-full text-xs p-2.5 border border-zinc-200 rounded-xl text-zinc-800 font-semibold focus:ring-1 focus:ring-emerald-500 focus:outline-none focus:border-emerald-500 bg-zinc-50/50"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-extrabold text-zinc-500 uppercase tracking-widest mb-1">
                      Tanggal Produksi:
                    </label>
                    <input
                      type="date"
                      value={spkConfig.dateStr}
                      onChange={(e) => setSpkConfig({ ...spkConfig, dateStr: e.target.value })}
                      className="w-full text-xs p-2.5 border border-zinc-200 rounded-xl text-zinc-800 font-semibold focus:ring-1 focus:ring-emerald-500 focus:outline-none focus:border-emerald-500 bg-zinc-50/50"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold text-zinc-500 uppercase tracking-widest mb-1">
                    Aturan Halaman Cetak:
                  </label>
                  <select
                    value={spkConfig.layoutMode}
                    onChange={(e) => setSpkConfig({ ...spkConfig, layoutMode: e.target.value as any })}
                    className="w-full text-xs p-2.5 border border-zinc-200 bg-zinc-50/50 rounded-xl text-zinc-800 font-semibold focus:ring-1 focus:ring-emerald-500 focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    <option value="split-by-size">Pisah Lembar Per Ukuran (S, M, L... Terpisah)</option>
                    <option value="all-in-one">Semua Ukuran Gabung (Satu Lembar Rapi)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold text-zinc-500 uppercase tracking-widest mb-1">
                    Catatan Tambahan (Bahan / Model):
                  </label>
                  <textarea
                    value={spkConfig.additionalNotes}
                    onChange={(e) => setSpkConfig({ ...spkConfig, additionalNotes: e.target.value })}
                    rows={3}
                    className="w-full text-xs p-2.5 border border-zinc-200 rounded-xl text-zinc-700 font-medium focus:ring-1 focus:ring-emerald-500 focus:outline-none focus:border-emerald-500 bg-zinc-50/50 resize-none placeholder:text-zinc-400/70"
                    placeholder="Contoh: Bahan: Dryfit Milano premium, Sablon: Sublimasi Full Print High-Density, Kerah: V-Neck Ribbed..."
                  />
                </div>
              </div>

            </div>

          </div>

          {/* Right Panel: Distribution statistics and central interactive table */}
          <div className="col-span-1 lg:col-span-8 space-y-6" id="right-workspace">
            
            {/* Top Summaries: size widgets grid */}
            <div className="bg-white rounded-2xl border border-zinc-200/80 p-5 space-y-4 shadow-sm" id="distribution-card">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 pb-3">
                <div className="flex items-center gap-1.5">
                  <div className="p-1.5 bg-emerald-50 rounded-lg text-emerald-600">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-zinc-950 font-display">
                    Ringkasan & Total Ukuran
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-[11px] font-semibold text-zinc-500">
                    Saringan Aktif: <span className="text-emerald-600 uppercase font-black">{selectedFilter}</span>
                  </div>
                  <div className="text-xs font-black text-white bg-zinc-950 px-3 py-1 rounded-lg">
                    TOTAL TOTAL: {totalPcs} PCS
                  </div>
                </div>
              </div>

              {/* Standard Sizes stats styled in clean glassmorphic columns */}
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-3" id="standard-sizes-statistics-grid">
                {standardLayoutSizes.map(size => {
                  const qty = sizeCountMap[size] || 0;
                  const ratio = totalPcs > 0 ? (qty / totalPcs) * 100 : 0;
                  const isPopulated = qty > 0;

                  return (
                    <div 
                      key={size}
                      onClick={() => setSelectedFilter(selectedFilter === size ? "ALL" : size as any)}
                      className={`group transition-all duration-200 text-center p-3 rounded-xl border flex flex-col justify-between cursor-pointer ${
                        selectedFilter === size
                          ? "bg-zinc-950 text-white border-zinc-950 scale-102 ring-2 ring-emerald-500 shadow-md"
                          : isPopulated
                          ? "bg-white hover:bg-zinc-50 border-zinc-200 hover:border-zinc-300 shadow-2xs"
                          : "bg-zinc-50/50 border-zinc-150 text-zinc-400 opacity-60"
                      }`}
                    >
                      <div className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 group-hover:text-emerald-500 transition-colors">
                        Ukuran {size}
                      </div>
                      
                      <div className="my-2.5">
                        <span className={`text-xl font-bold font-mono tracking-tight ${
                          selectedFilter === size ? "text-emerald-400" : isPopulated ? "text-zinc-950" : "text-zinc-400"
                        }`}>
                          {qty}
                        </span>
                        <span className="text-[10px] font-semibold text-zinc-400 ml-0.5">Pcs</span>
                      </div>

                      {/* Spark line or visual dynamic percentage bar */}
                      <div className="w-full h-1.5 bg-zinc-100/80 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-emerald-500 transition-all duration-300"
                          style={{ width: `${Math.min(ratio, 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Display custom other sizes like children sizing or custom size labels if present */}
              {Object.entries(sizeCountMap).filter(([sz]) => !standardLayoutSizes.includes(sz) && sizeCountMap[sz] > 0).length > 0 && (
                <div className="pt-2 border-t border-zinc-150 flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest block">Ukuran Khusus Lainnya:</span>
                  {Object.entries(sizeCountMap)
                    .filter(([sz]) => !standardLayoutSizes.includes(sz) && sizeCountMap[sz] > 0)
                    .map(([sz, qty]) => (
                      <button
                        key={sz}
                        onClick={() => setSelectedFilter(selectedFilter === sz ? "ALL" : sz as any)}
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg border transition-all ${
                          selectedFilter === sz
                            ? "bg-emerald-600 text-white border-emerald-500 shadow-xs"
                            : "bg-emerald-50/30 text-emerald-800 border-emerald-100 hover:bg-emerald-50"
                        }`}
                      >
                        {sz} ({qty} Pcs)
                      </button>
                    ))}
                </div>
              )}

            </div>

            {/* Main Interactive Editor Table Panel */}
            <div className="bg-white rounded-2xl border border-zinc-200/80 p-5 space-y-4 shadow-sm" id="data-table-card">
              
              {/* Header inside of editable database */}
              <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 border-b border-zinc-100 pb-4">
                
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-emerald-50 rounded-lg text-emerald-600">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-zinc-950 font-display">
                      Pratinjau & Edit Data Produksi
                    </h2>
                    <p className="text-[11px] text-zinc-400 font-medium">Lakukan pengeditan instan di baris tabel mana saja sebelum diunduh.</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Total item indicator pill */}
                  <div className="px-3 py-1.5 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-lg border border-emerald-100">
                    {sortedAndFilteredJerseys.length} Di-filter
                  </div>
                  
                  {/* Append Row Button */}
                  <button
                    id="btn-tambah-baris"
                    onClick={handleAddRow}
                    className="flex items-center gap-1 bg-zinc-950 hover:bg-zinc-850 text-white rounded-xl text-xs font-bold px-3.5 py-1.5 transition-all outline-none border border-zinc-800"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah Baris
                  </button>
                </div>

              </div>

              {/* Dynamic Warning Alert for Duplicate Jersey Numbers */}
              {duplicateNumbersList.length > 0 && (
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-xs text-amber-900 shadow-2xs font-sans">
                  <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-amber-950 uppercase block text-[10px] tracking-wider mb-0.5">⚠️ Deteksi Nomor Punggung Ganda</span>
                    Terdapat nomor pangkat/squad yang sama di daftar: <span className="font-mono font-bold text-amber-950">{duplicateNumbersList.join(", ")}</span>. Rawan tertukar jika tidak disengaja.
                  </div>
                </div>
              )}

              {/* Advanced search, filter, and sorting bars combined */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-zinc-50 p-3 rounded-xl border border-zinc-200/60 font-sans">
                
                {/* Search Bar query */}
                <div className="col-span-1 md:col-span-5 relative">
                  <span className="absolute left-3 top-2.5 text-zinc-400">
                    <Search className="w-3.5 h-3.5" />
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama pemain, nomor, keterangan..."
                    className="w-full text-xs pl-8 pr-3 py-2 bg-white border border-zinc-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 rounded-lg placeholder-zinc-400 text-zinc-700 hover:border-zinc-300 transition-colors"
                  />
                </div>

                {/* Filter Selector */}
                <div className="col-span-1 md:col-span-3 flex items-center gap-2">
                  <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest shrink-0">Baju:</span>
                  <select
                    id="select-filter"
                    value={selectedFilter}
                    onChange={(e) => setSelectedFilter(e.target.value as any)}
                    className="w-full text-xs p-1.5 border border-zinc-200 bg-white hover:border-zinc-300 rounded-lg text-zinc-700 font-semibold focus:ring-1 focus:ring-emerald-500 focus:outline-none cursor-pointer"
                  >
                    <option value="ALL">Semua Ukuran</option>
                    {activeSizes.map(sz => (
                      <option key={sz} value={sz}>Ukuran {sz}</option>
                    ))}
                  </select>
                </div>

                {/* Sorter Selector */}
                <div className="col-span-1 md:col-span-4 flex items-center gap-2">
                  <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest shrink-0">Urut:</span>
                  <select
                    id="select-sort"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="w-full text-xs p-1.5 border border-zinc-200 bg-white hover:border-zinc-300 rounded-lg text-zinc-700 font-semibold focus:ring-1 focus:ring-emerald-500 focus:outline-none cursor-pointer"
                  >
                    <option value="input">Bawaan Teks Asal</option>
                    <option value="name">Nama Pemain (A - Z)</option>
                    <option value="number">No Punggung (Kecil - Besar)</option>
                    <option value="size">Ukuran (Urutan S -&gt; XXXL)</option>
                  </select>
                </div>

              </div>

              {/* Data Table Container with scroll settings */}
              <div className="overflow-x-auto rounded-xl border border-zinc-200/80 max-h-[500px] overflow-y-auto shadow-inner bg-zinc-50/50">
                <table className="min-w-full divide-y divide-zinc-200 text-left text-xs" id="interactive-preview-table">
                  <thead className="bg-[#1e293b] text-white uppercase text-[10px] tracking-wider font-bold sticky top-0 z-10 shadow-xs">
                    <tr>
                      <th className="px-3.5 py-3 text-center w-12 border-r border-[#334155]">No</th>
                      <th className="px-4 py-3 border-r border-[#334155]">Nama Pemain pada Jersey</th>
                      <th className="px-3 py-3 text-center w-28 border-r border-[#334155]">No Punggung</th>
                      <th className="px-3 py-3 text-center w-28 border-r border-[#334155]">Ukuran</th>
                      <th className="px-4 py-3 border-r border-[#334155]">Keterangan Khusus</th>
                      <th className="px-3 py-3 text-center w-12">Hapus</th>
                    </tr>
                  </thead>
                  
                  <tbody className="divide-y divide-zinc-200/80 bg-white">
                    {sortedAndFilteredJerseys.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-16 text-center text-zinc-400 font-semibold bg-white">
                          Tidak ditemukan data jersey yang sesuai dengan pencarian atau filter ini.
                          <button
                            onClick={() => { setSelectedFilter("ALL"); setSearchQuery(""); }}
                            className="block mx-auto mt-2 text-emerald-600 hover:text-emerald-700 font-bold"
                          >
                            Reset Filter & Kueri
                          </button>
                        </td>
                      </tr>
                    ) : (
                      sortedAndFilteredJerseys.map((item, index) => {
                        const isDuplicateNumber = item.number.trim() !== "-" && duplicateNumbersList.includes(item.number.trim());

                        return (
                          <tr 
                            key={item.id} 
                            className={`transition-colors duration-150 group ${
                              index % 2 === 1 ? "bg-zinc-50/40" : "bg-white"
                            } ${isDuplicateNumber ? "bg-amber-50/60 hover:bg-amber-100/40" : "hover:bg-zinc-100/60"}`}
                          >
                            {/* Row Index */}
                            <td className="px-3.5 py-2 text-center font-mono font-bold text-zinc-400 border-r border-zinc-100">
                              {index + 1}
                            </td>

                            {/* Player Name Edit */}
                            <td className="px-4 py-2 border-r border-zinc-100">
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={item.name}
                                  onChange={(e) => handleUpdateRow(item.id, "name", e.target.value)}
                                  className="w-full bg-transparent hover:bg-zinc-100/80 font-bold text-zinc-900 focus:bg-white focus:ring-1 focus:ring-emerald-500 rounded-lg p-1.5 focus:outline-none transition-all leading-none"
                                  placeholder="NAMA PEMAIN"
                                />

                                {/* AI Smart Correction Sparkles Badge */}
                                <div className="hidden group-hover:flex shrink-0">
                                  <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[9px] font-extrabold rounded-md border border-emerald-100 tracking-wider flex items-center gap-0.5" title="Koreksi Pintar: Nama otomatis dibersihkan & dikapitalisasi">
                                    <Sparkles className="w-2.5 h-2.5 text-emerald-500" />
                                    AI Smart
                                  </span>
                                </div>
                              </div>
                            </td>

                            {/* Squad Number Edit */}
                            <td className="px-3 py-2 border-r border-zinc-100 text-center">
                              <div className="relative flex items-center justify-center">
                                <input
                                  type="text"
                                  value={item.number}
                                  onChange={(e) => handleUpdateRow(item.id, "number", e.target.value)}
                                  className={`w-full bg-transparent text-center hover:bg-zinc-100/80 font-mono font-extrabold text-sm focus:bg-white focus:ring-1 focus:ring-emerald-500 rounded-lg p-1.5 focus:outline-none transition-all ${
                                    isDuplicateNumber ? "text-amber-700 bg-amber-100/30" : "text-zinc-800"
                                  }`}
                                  placeholder="-"
                                />

                                {/* Warning icon overlay for duplicate squad number */}
                                {isDuplicateNumber && (
                                  <div className="absolute right-1 text-amber-500 cursor-help" title="Nombor pangkat/squad ini ganda dengan pakaian lain!">
                                    <AlertTriangle className="w-3.5 h-3.5" />
                                  </div>
                                )}
                              </div>
                            </td>

                            {/* Jersey Size Selector */}
                            <td className="px-3 py-2 border-r border-zinc-100">
                              <select
                                value={item.size}
                                onChange={(e) => handleUpdateRow(item.id, "size", e.target.value)}
                                className="w-full bg-transparent hover:bg-zinc-100/80 font-bold text-zinc-900 border-none focus:bg-white focus:ring-1 focus:ring-emerald-500 rounded-lg p-1.5 focus:outline-none transition-all cursor-pointer text-center"
                              >
                                {activeSizes.map(sz => (
                                  <option key={sz} value={sz}>{sz}</option>
                                ))}
                              </select>
                            </td>

                            {/* Keterangan / Notes Edit */}
                            <td className="px-4 py-2 border-r border-zinc-100">
                              <input
                                type="text"
                                value={item.notes}
                                onChange={(e) => handleUpdateRow(item.id, "notes", e.target.value)}
                                className="w-full bg-transparent hover:bg-zinc-100/80 text-zinc-600 focus:bg-white focus:ring-1 focus:ring-emerald-500 rounded-lg p-1.5 focus:outline-none transition-all"
                                placeholder="..."
                              />
                            </td>

                            {/* Trash Delete Column Button */}
                            <td className="px-3 py-2 text-center">
                              <button
                                onClick={() => handleDeleteRow(item.id)}
                                className="text-zinc-400 hover:text-rose-600 hover:scale-105 p-1 rounded-lg hover:bg-rose-50/50 transition-all cursor-pointer"
                                title="Hapus Pemain"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Bottom Actions of Table: Exports Panel */}
              <div className="pt-4 border-t border-zinc-150 flex flex-col sm:flex-row items-center justify-end gap-3.5" id="exports-action-panel">
                
                {/* Excel Export Button in gorgeous emerald green theme */}
                <button
                  id="btn-export-excel"
                  onClick={() => exportToExcel(jerseys, spkConfig)}
                  disabled={jerseys.length === 0}
                  className={`w-full sm:w-auto flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold shadow-xs border text-emerald-750 border-emerald-250 bg-emerald-50/80 hover:bg-emerald-100 hover:border-emerald-300 cursor-pointer transition-all ${
                    jerseys.length === 0 ? "opacity-40 cursor-not-allowed" : "active:scale-98"
                  }`}
                >
                  <Download className="w-4 h-4 text-emerald-600" />
                  Unduh Excel Produksi (.xlsx)
                </button>

                {/* PDF Print Preview Call */}
                <button
                  id="btn-print-preview"
                  onClick={() => setIsPrintModalOpen(true)}
                  disabled={jerseys.length === 0}
                  className={`w-full sm:w-auto flex items-center justify-center gap-1.5 px-6 py-2.5 rounded-xl text-xs font-bold shadow-md cursor-pointer transition-all text-white border ${
                    jerseys.length === 0 
                      ? "bg-zinc-400 border-zinc-350 cursor-not-allowed text-zinc-200" 
                      : "bg-emerald-600 border-emerald-500 hover:bg-emerald-700 active:scale-98 shadow-emerald-600/10 hover:shadow-lg"
                  }`}
                >
                  <Printer className="w-4 h-4 text-emerald-100 animate-pulse" />
                  Pratinjau SPK & Cetak PDF
                </button>

              </div>

            </div>

          </div>

        </div>
          </>
        ) : (
          <InvoiceGenerator />
        )}

      </main>

      {/* Footer Branding Area */}
      <footer className="bg-zinc-950 border-t border-zinc-800 text-zinc-500 py-8 mt-16 text-center text-xs no-print">
        <div className="max-w-7xl mx-auto px-4 space-y-2">
          <p className="font-semibold text-zinc-400">© 2026 Nomaden Apparel ERP Dash. Seluruh hak cipta dilindungi.</p>
          <p className="text-zinc-650 max-w-xl mx-auto text-[11px]">Sistem operasional parsing data chat jersey terotomatisasi, diadaptasi demi kelancaran rantai produksi saring sublimasi garmen & konveksi digital Indonesia.</p>
        </div>
      </footer>

      {/* Highly Polished PRINT-READY SPK MODAL VIEWPORT */}
      <AnimatePresence>
        {isPrintModalOpen && (
          <div className="fixed inset-0 z-50 bg-zinc-950/80 backdrop-blur-sm flex items-center justify-center overflow-y-auto p-4 sm:p-6" id="print-modal-viewport">
            
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="bg-zinc-50 rounded-2xl shadow-2xl max-w-4xl w-full flex flex-col overflow-hidden max-h-[92vh] border border-zinc-200"
            >
              
              {/* Modal Header controls */}
              <div className="bg-zinc-950 text-white p-4.5 flex items-center justify-between no-print shadow-md border-b border-zinc-800">
                <div className="flex items-center gap-2">
                  <div className="p-1 bg-emerald-600 rounded">
                    <Printer className="w-4 h-4 text-white" />
                  </div>
                  <span className="font-extrabold tracking-tight text-xs font-display">Pratinjau Dokumen Cetak / Unduh PDF SPK</span>
                </div>
                
                <div className="flex items-center gap-2">
                  {/* DIRECT INSTANT DOWNLOAD PDF */}
                  <button
                    onClick={handleDownloadPdf}
                    disabled={isDownloadingPdf}
                    className="flex items-center gap-1.5 px-4 py-2 bg-zinc-800 hover:bg-zinc-900 disabled:opacity-75 rounded-xl text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer text-white border border-zinc-700"
                  >
                    {isDownloadingPdf ? (
                      <span className="animate-spin rounded-full h-3 w-3 border-2 border-white border-t-transparent inline-block"></span>
                    ) : (
                      <Download className="w-4 h-4 text-zinc-300" />
                    )}
                    {isDownloadingPdf ? "Menyiapkan..." : "Unduh PDF SPK"}
                  </button>

                  <button
                    onClick={() => window.print()}
                    className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-xl text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer border border-emerald-500 text-white"
                  >
                    <Printer className="w-4 h-4" />
                    Cetak Lembar SPK (Sistem)
                  </button>
                  
                  <button
                    onClick={() => setIsPrintModalOpen(false)}
                    className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-all cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Modal preview box body */}
              <div className="flex-1 overflow-y-auto p-8 bg-zinc-100/60" id="print-document-content">
                
                {/* PDF instructions tip box */}
                <div className="max-w-2xl mx-auto mb-5 p-4 bg-zinc-950 text-zinc-200 border border-zinc-800 rounded-2xl text-xs flex items-start gap-3 shadow-sm no-print">
                  <span className="flex h-2.5 w-2.5 relative shrink-0 mt-1">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                  </span>
                  <div className="space-y-1">
                    <p className="font-bold text-emerald-400">Instruksi Pengunduhan PDF & Cetak SPK:</p>
                    <p>1. <span className="font-bold text-white">Unduh PDF SPK:</span> Klik tombol <span className="font-bold text-emerald-400">"Unduh PDF SPK"</span> untuk mendapatkan file dokumen `.pdf` instan berskala rapi otomatis.</p>
                    <p>2. <span className="font-bold text-white">Cetak Sistem:</span> Ubah <span className="font-bold">Tujuan (Destination)</span> menjadi <span className="font-bold">"Simpan sebagai PDF" (Save as PDF)</span> pada kotak cetak sistem web.</p>
                  </div>
                </div>

                {/* Printable sheet paper simulation container */}
                <div className="bg-white shadow-xl mx-auto max-w-2xl px-10 py-12 rounded-xs border border-zinc-200 font-sans print-card text-black" id="printable-sheet">
                  
                  {/* Print Modality option: All sizes unified in one table list */}
                  {spkConfig.layoutMode === "all-in-one" ? (
                    <div className="space-y-6">
                      
                      {/* Header title */}
                      <div className="border-b-4 border-slate-900 pb-4 flex justify-between items-center">
                        <div>
                          <h2 className="text-xl font-black uppercase tracking-tight text-slate-900 leading-none">
                            {spkConfig.vendorName}
                          </h2>
                          <p className="text-xs text-slate-500 mt-1.5 uppercase font-bold tracking-wider">
                            SURAT PERINTAH KERJA (SPK) PRODUKSI JERSEY
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-2xl font-black text-slate-950 font-mono">
                            {jerseys.length} Pcs
                          </span>
                        </div>
                      </div>

                      {/* Specs details card under spk config */}
                      <div className="grid grid-cols-2 gap-4 text-xs font-semibold border-b border-dashed border-slate-300 pb-4 text-slate-800">
                        <div>
                          <p className="flex justify-between max-w-[240px]">
                            <span className="text-slate-400">Nomor SPK:</span> 
                            <span className="font-mono text-black font-bold uppercase">{spkConfig.spkNumber}</span>
                          </p>
                          <p className="flex justify-between max-w-[240px] mt-1.5">
                            <span className="text-slate-400">Tanggal SPK:</span> 
                            <span className="text-black font-bold">{spkConfig.dateStr}</span>
                          </p>
                        </div>
                        <div>
                          <p className="flex justify-between max-w-[320px]">
                            <span className="text-slate-400">Layout Metode:</span> 
                            <span className="text-black font-bold uppercase">Semua Ukuran Gabung</span>
                          </p>
                          <p className="flex justify-between max-w-[320px] mt-1.5">
                            <span className="text-slate-400">Tally Baju:</span> 
                            <span className="font-mono text-black font-bold truncate leading-none">
                              {Object.entries(sizeCountMap).filter(([_, qty]) => (qty as number) > 0).map(([sz, num]) => `${sz}=${num}`).join(", ")}
                            </span>
                          </p>
                        </div>
                      </div>

                      {/* Details Content Table */}
                      <div className="space-y-2">
                        <span className="block text-xs font-extrabold uppercase tracking-widest text-slate-900">
                          DAFTAR NAMA & UKURAN BAJU:
                        </span>
                        
                        <table className="w-full text-xs text-left border-collapse border border-slate-900">
                          <thead>
                            <tr className="bg-slate-100 text-slate-900 uppercase font-bold text-[10px] tracking-wider border-b border-slate-950">
                              <th className="border border-slate-900 px-3 py-2 text-center w-12">No</th>
                              <th className="border border-slate-900 px-4 py-2">Nama Punggung Jersey</th>
                              <th className="border border-slate-900 px-3 py-2 text-center w-24">No Punggung</th>
                              <th className="border border-slate-900 px-3 py-2 text-center w-24">Ukuran Baju</th>
                              <th className="border border-slate-900 px-4 py-2">Notes Produksi</th>
                            </tr>
                          </thead>
                          <tbody>
                            {sortedJerseysForPDF.map((item, index) => (
                              <tr key={item.id} className="border-b border-slate-300">
                                <td className="border border-slate-900 px-3 py-1.5 text-center font-mono text-slate-600">
                                  {index + 1}
                                </td>
                                <td className="border border-slate-900 px-4 py-1.5 font-bold text-black text-xs">
                                  {item.name || "-"}
                                </td>
                                <td className="border border-slate-900 px-3 py-1.5 text-center font-mono font-bold text-black text-sm">
                                  {item.number}
                                </td>
                                <td className="border border-slate-900 px-3 py-1.5 text-center font-bold text-black text-sm">
                                  {item.size}
                                </td>
                                <td className="border border-slate-900 px-4 py-1.5 text-slate-600 text-[11px]">
                                  {item.notes || "-"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Signatures and specifications */}
                      <div className="space-y-4 pt-4">
                        {spkConfig.additionalNotes && (
                          <div className="bg-slate-50 p-3 rounded-lg border border-slate-300 text-xs text-slate-800">
                            <span className="font-bold block mb-1">📋 Instruksi Khusus Garment:</span>
                            {spkConfig.additionalNotes}
                          </div>
                        )}

                        {/* Signatures columns */}
                        <div className="grid grid-cols-2 gap-8 pt-8 text-center text-xs">
                          <div>
                            <p className="text-slate-500 mb-14">Administrasi / Desainer</p>
                            <div className="border-b border-black w-32 mx-auto"></div>
                            <p className="mt-1 font-mono text-slate-400">Ttd & Stampel</p>
                          </div>
                          <div>
                            <p className="text-slate-500 mb-14">Pimpinan Produksi / Koordinator</p>
                            <div className="border-b border-black w-32 mx-auto"></div>
                            <p className="mt-1 font-mono text-slate-400">Ttd & Cap</p>
                          </div>
                        </div>
                      </div>

                    </div>
                  ) : (
                    
                    /* Print Modality option: splits tables onto distinct blocks based on jersey size groupings */
                    <div className="space-y-12">
                      
                      <div className="no-print p-3 bg-zinc-50 border border-zinc-200 text-xs text-zinc-800 font-bold mb-4 text-center rounded-lg">
                        💡 Catatan: Mode Cetak per-Ukuran aktif. Setiap pengelompokan ukuran akan mengambil halaman cetak terpisah secara rapi demi pembagian tugas ke divisi penjahit terkait.
                      </div>

                      {Object.keys(groupedJerseysBySize).sort((a, b) => getSizeRank(a) - getSizeRank(b)).map((sizeKey, sizeIndex) => {
                        const sizeGroup = groupedJerseysBySize[sizeKey];
                        
                        return (
                          <div 
                            key={sizeKey} 
                            className={`pdf-page-block space-y-5 bg-white ${sizeIndex > 0 ? "page-break-before pointer-events-none border-t-2 border-dashed border-slate-350 pt-8" : ""}`}
                            style={{ pageBreakBefore: sizeIndex > 0 ? "always" : "auto" }}
                          >
                            {/* Size-specific details card */}
                            <div className="border-b-4 border-slate-950 pb-3 flex justify-between items-center">
                              <div>
                                <h2 className="text-xl font-black uppercase text-slate-900 leading-none">
                                  {spkConfig.vendorName}
                                </h2>
                                <p className="text-xs text-emerald-700 mt-1 uppercase font-bold tracking-wider">
                                  SPK JERSEY - PENJAHIT KHUSUS UKURAN: ( {sizeKey} )
                                </p>
                              </div>
                              <div className="text-right">
                                <span className="text-xl font-black text-slate-950 font-mono">
                                  {sizeGroup.length} Pcs
                                </span>
                              </div>
                            </div>

                            {/* Minimal key reference parameters */}
                            <div className="grid grid-cols-2 gap-4 text-xs font-semibold text-slate-700">
                              <div>
                                <p>Nomor SPK: <span className="font-mono text-black font-bold uppercase">{spkConfig.spkNumber}</span></p>
                                <p className="mt-1">Tanggal Produksi: <span className="text-black font-bold">{spkConfig.dateStr}</span></p>
                              </div>
                              <div className="text-right">
                                <p className="text-slate-900 font-bold">SPK Khusus Ukuran {sizeKey}</p>
                                <p className="mt-1 text-slate-500">Lembar {sizeIndex + 1} dari {Object.keys(groupedJerseysBySize).length} Bagian</p>
                              </div>
                            </div>

                            {/* Main content list table */}
                            <table className="w-full text-xs text-left border-collapse border border-slate-900">
                              <thead>
                                <tr className="bg-slate-100 text-slate-900 uppercase font-black text-[10px] tracking-wider border-b border-slate-900">
                                  <th className="border border-slate-900 px-3 py-1.5 text-center w-12">No</th>
                                  <th className="border border-slate-900 px-4 py-1.5">Nama Punggung</th>
                                  <th className="border border-slate-900 px-3 py-1.5 text-center w-24">No Punggung</th>
                                  <th className="border border-slate-900 px-3 py-1.5 text-center w-20">Ukuran</th>
                                  <th className="border border-slate-900 px-4 py-1.5">Notes Cetak</th>
                                </tr>
                              </thead>
                              <tbody>
                                {sizeGroup.map((item, index) => (
                                  <tr key={item.id} className="border-b border-slate-200">
                                    <td className="border border-slate-900 px-3 py-1.5 text-center font-mono">
                                      {index + 1}
                                    </td>
                                    <td className="border border-slate-900 px-4 py-1.5 font-bold text-black text-xs">
                                      {item.name || "-"}
                                    </td>
                                    <td className="border border-slate-900 px-3 py-1.5 text-center font-mono font-bold text-black text-sm">
                                      {item.number}
                                    </td>
                                    <td className="border border-slate-900 px-3 py-1.5 text-center font-bold text-black text-sm">
                                      {item.size}
                                    </td>
                                    <td className="border border-slate-900 px-4 py-1.5 text-slate-600 text-[11px]">
                                      {item.notes || "-"}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>

                            {/* Size-specific signature units */}
                            <div className="grid grid-cols-2 gap-4 pb-4 pt-6 text-center text-[10px] text-slate-500">
                              <div>
                                <p>Disusun Oleh Desainer</p>
                                <div className="border-b border-slate-350 w-24 mx-auto mt-6"></div>
                              </div>
                              <div>
                                <p>Koordinator Penjahit ({sizeKey})</p>
                                <div className="border-b border-slate-350 w-24 mx-auto mt-6"></div>
                              </div>
                            </div>

                          </div>
                        );
                      })}
                    </div>
                  )}

                </div>

              </div>

            </motion.div>

          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
