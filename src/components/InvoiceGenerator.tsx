import React, { useState, useEffect, useRef } from "react";
import { 
  Plus, 
  Trash2, 
  FileText, 
  Download, 
  Printer, 
  FileSpreadsheet, 
  Share2, 
  Upload, 
  Image as ImageIcon, 
  Eye, 
  Copy, 
  Search, 
  Filter, 
  Moon, 
  Sun, 
  TrendingUp, 
  Calendar, 
  CheckCircle2, 
  QrCode, 
  Maximize2, 
  X, 
  RefreshCw, 
  ArrowRight,
  Info,
  DollarSign,
  Store
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import XLSX from "xlsx-js-style";
import { InvoiceData, InvoiceItem } from "../types";

// Constant Defaults
const DEFAULT_SHOP_INFO = {
  vendorName: "NOMADEN APPAREL",
  vendorAddress: "Komp.Taman Bunga No.2 Blok M1, Sukamukti, Kec. Katapang, Kabupaten Bandung, Jawa Barat 40921, Indonesia",
  vendorPhone: "0851-6666-4161",
  vendorInstagram: "nomadenapparel",
  vendorWebsite: "www.nomadenapparel.com"
};

// Helper to replace oklch and oklab color strings with fallback rgb/rgba format because html2canvas CSS parsing crashes on modern color spaces
const replaceOklch = (cssText: string): string => {
  if (!cssText || typeof cssText !== "string") return cssText;

  // 1. Process oklch
  const oklchRegex = /oklch\(\s*([+-]?[\d\.]+%?)[,\s]+([+-]?[\d\.]+%?)[,\s]+([+-]?[\d\.]+(?:deg|rad|turn)?%?)(?:\s*[\/,]\s*([+-]?[\d\.]+%?))?\s*\)/gi;
  let result = cssText.replace(oklchRegex, (match, lStr, cStr, hStr, aStr) => {
    try {
      let l = lStr.endsWith("%") ? parseFloat(lStr) / 100 : parseFloat(lStr);
      let c = cStr.endsWith("%") ? parseFloat(cStr) / 100 : parseFloat(cStr);
      
      let h = 0;
      if (hStr) {
        if (hStr.endsWith("deg")) {
          h = parseFloat(hStr);
        } else if (hStr.endsWith("rad")) {
          h = (parseFloat(hStr) * 180) / Math.PI;
        } else if (hStr.endsWith("turn")) {
          h = parseFloat(hStr) * 360;
        } else {
          h = parseFloat(hStr);
        }
      }

      let a = aStr ? (aStr.endsWith("%") ? parseFloat(aStr) / 100 : parseFloat(aStr)) : undefined;

      // Bound safety
      l = isNaN(l) ? 1 : Math.max(0, Math.min(1, l));
      c = isNaN(c) ? 0 : Math.max(0, Math.min(0.4, c));
      h = isNaN(h) ? 0 : h % 360;
      if (h < 0) h += 360;

      // Convert OKLCH to OKLAB
      const hRad = (h * Math.PI) / 180;
      const a_ = c * Math.cos(hRad);
      const b_ = c * Math.sin(hRad);

      // Convert OKLAB to LMS
      const l_ = l + 0.3963377774 * a_ + 0.2158037573 * b_;
      const m_ = l - 0.1055613458 * a_ - 0.0638541728 * b_;
      const s_ = l - 0.0894841775 * a_ - 1.291485548 * b_;

      // Convert LMS to Linear RGB
      const l3 = l_ * l_ * l_;
      const m3 = m_ * m_ * m_;
      const s3 = s_ * s_ * s_;

      let r = +4.0767245293 * l3 - 3.3072168827 * m3 + 0.2307590544 * s3;
      let g = -1.2681437731 * l3 + 2.6093323202 * m3 - 0.3411344234 * s3;
      let bProxy = -0.0041119885 * l3 - 0.7034763098 * m3 + 1.7068625689 * s3;

      // Linear RGB to sRGB (gamma correction)
      const fn = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055);

      r = Math.round(Math.max(0, Math.min(1, fn(r))) * 255);
      g = Math.round(Math.max(0, Math.min(1, fn(g))) * 255);
      bProxy = Math.round(Math.max(0, Math.min(1, fn(bProxy))) * 255);

      if (a !== undefined) {
        a = isNaN(a) ? 1 : Math.max(0, Math.min(1, a));
        return `rgba(${r}, ${g}, ${bProxy}, ${a})`;
      }
      return `rgb(${r}, ${g}, ${bProxy})`;
    } catch (e) {
      return "rgb(120, 120, 120)";
    }
  });

  // 2. Process oklab
  const oklabRegex = /oklab\(\s*([+-]?[\d\.]+%?)[,\s]+([+-]?[\d\.]+%?)[,\s]+([+-]?[\d\.]+%?)(?:\s*[\/,]\s*([+-]?[\d\.]+%?))?\s*\)/gi;
  result = result.replace(oklabRegex, (match, lStr, aStr, bStr, alphaStr) => {
    try {
      let l = lStr.endsWith("%") ? parseFloat(lStr) / 100 : parseFloat(lStr);
      let aVal = aStr.endsWith("%") ? parseFloat(aStr) / 100 : parseFloat(aStr);
      let bVal = bStr.endsWith("%") ? parseFloat(bStr) / 100 : parseFloat(bStr);
      let alpha = alphaStr ? (alphaStr.endsWith("%") ? parseFloat(alphaStr) / 100 : parseFloat(alphaStr)) : undefined;

      // Bound safety
      l = isNaN(l) ? 1 : Math.max(0, Math.min(1, l));
      aVal = isNaN(aVal) ? 0 : Math.max(-0.4, Math.min(0.4, aVal));
      bVal = isNaN(bVal) ? 0 : Math.max(-0.4, Math.min(0.4, bVal));

      const a_ = aVal;
      const b_ = bVal;

      // Convert OKLAB to LMS
      const l_ = l + 0.3963377774 * a_ + 0.2158037573 * b_;
      const m_ = l - 0.1055613458 * a_ - 0.0638541728 * b_;
      const s_ = l - 0.0894841775 * a_ - 1.291485548 * b_;

      // Convert LMS to Linear RGB
      const l3 = l_ * l_ * l_;
      const m3 = m_ * m_ * m_;
      const s3 = s_ * s_ * s_;

      let r = +4.0767245293 * l3 - 3.3072168827 * m3 + 0.2307590544 * s3;
      let g = -1.2681437731 * l3 + 2.6093323202 * m3 - 0.3411344234 * s3;
      let bProxy = -0.0041119885 * l3 - 0.7034763098 * m3 + 1.7068625689 * s3;

      // Linear RGB to sRGB (gamma correction)
      const fn = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055);

      r = Math.round(Math.max(0, Math.min(1, fn(r))) * 255);
      g = Math.round(Math.max(0, Math.min(1, fn(g))) * 255);
      bProxy = Math.round(Math.max(0, Math.min(1, fn(bProxy))) * 255);

      if (alpha !== undefined) {
        alpha = isNaN(alpha) ? 1 : Math.max(0, Math.min(1, alpha));
        return `rgba(${r}, ${g}, ${bProxy}, ${alpha})`;
      }
      return `rgb(${r}, ${g}, ${bProxy})`;
    } catch (e) {
      return "rgb(120, 120, 120)";
    }
  });

  return result;
};

export function InvoiceGenerator() {
  // Saved Drafts List
  const [drafts, setDrafts] = useState<InvoiceData[]>([]);
  const [selectedDraftId, setSelectedDraftId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"Semua" | "Lunas" | "DP" | "Belum Bayar">("Semua");
  const [vendorFilter, setVendorFilter] = useState<string>("Semua");
  
  // Local Dark Mode for Invoice Workspace
  const [isInvoiceDarkMode, setIsInvoiceDarkMode] = useState(false);

  // Active Invoice form data
  const [invoice, setInvoice] = useState<InvoiceData>({
    id: "",
    invoiceNumber: "",
    dateStr: "",
    dueDateStr: "",
    status: "Belum Bayar",
    paymentMethod: "Transfer",
    
    vendorLogoUrl: "", // Start with empty custom, fallback to default built-in
    vendorName: DEFAULT_SHOP_INFO.vendorName,
    vendorAddress: DEFAULT_SHOP_INFO.vendorAddress,
    vendorPhone: DEFAULT_SHOP_INFO.vendorPhone,
    vendorInstagram: DEFAULT_SHOP_INFO.vendorInstagram,
    vendorWebsite: DEFAULT_SHOP_INFO.vendorWebsite,
    qrisImageUrl: "",

    customerName: "",
    customerPhone: "",
    customerAddress: "",
    customerTeam: "",

    items: [
      { id: "1", productName: "Jersey Nomaden Premium Full Print (Spandex/Milano)", qty: 12, price: 115000 }
    ],
    discount: 0,
    shippingFee: 0,
    downPayment: 0,

    mockupImages: [],
    coverImageIndex: 0,

    additionalNotes: "Catatan Pembayaran:\n- DP minimal 50% untuk mulai produksi.\n- Pelunasan wajib diselesaikan sebelum barang dikirim.\n- BCA : 3790341871 a/n GILANG NUR ALAMSYAH.\n- DANA, OVO, SHOPEE PAY : 085155413994 a/n GILANG NUR ALAMSYAH"
  });

  // Modal / Feedback state
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error" | null; message: string }>({ type: null, message: "" });
  const [draftIdToDelete, setDraftIdToDelete] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState<string>("");
  
  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const qrisInputRef = useRef<HTMLInputElement>(null);
  const mockupInputRef = useRef<HTMLInputElement>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null);

  // Load drafts and active edits on mount
  useEffect(() => {
    // Load local dark mode setting
    const storedDarkMode = localStorage.getItem("nomaden_invoice_dark_mode");
    if (storedDarkMode === "true") {
      setIsInvoiceDarkMode(true);
    }

    const storedDrafts = localStorage.getItem("nomaden_invoice_drafts");
    let loadedDrafts: InvoiceData[] = [];
    if (storedDrafts) {
      try {
        const parsed = JSON.parse(storedDrafts) as InvoiceData[];
        setDrafts(parsed);
        loadedDrafts = parsed;
      } catch (err) {
        console.error("Failed to parse invoice drafts", err);
      }
    }

    // Load active in-progress edit from previous session if exists
    const storedActive = localStorage.getItem("nomaden_active_invoice");
    const storedActiveId = localStorage.getItem("nomaden_active_draft_id");

    if (storedActive) {
      try {
        const parsedActive = JSON.parse(storedActive) as InvoiceData;
        setInvoice(parsedActive);
        if (storedActiveId) {
          setSelectedDraftId(storedActiveId);
        }
      } catch (err) {
        console.error("Failed to parse active invoice", err);
        if (loadedDrafts.length > 0) {
          setInvoice(loadedDrafts[0]);
          setSelectedDraftId(loadedDrafts[0].id);
        } else {
          resetToNewInvoice();
        }
      }
    } else {
      if (loadedDrafts.length > 0) {
        setInvoice(loadedDrafts[0]);
        setSelectedDraftId(loadedDrafts[0].id);
      } else {
        resetToNewInvoice();
      }
    }

    setIsInitialized(true);
  }, []);

  // Save workspace dark mode preference
  useEffect(() => {
    localStorage.setItem("nomaden_invoice_dark_mode", isInvoiceDarkMode ? "true" : "false");
  }, [isInvoiceDarkMode]);

  // Auto-save active draft and edits whenever changes occur
  useEffect(() => {
    if (!isInitialized) return;

    // 1. Save active edit state (so refresh preserves exactly current screen state)
    localStorage.setItem("nomaden_active_invoice", JSON.stringify(invoice));
    localStorage.setItem("nomaden_active_draft_id", selectedDraftId || "");

    // 2. Auto-save / Auto-update in drafts list if it is a saved draft
    setDrafts(prevDrafts => {
      const draftExists = prevDrafts.some(d => d.id === invoice.id);
      if (draftExists) {
        const updated = prevDrafts.map(d => d.id === invoice.id ? invoice : d);
        const currentStored = localStorage.getItem("nomaden_invoice_drafts");
        const nextStored = JSON.stringify(updated);
        if (currentStored !== nextStored) {
          localStorage.setItem("nomaden_invoice_drafts", nextStored);
        }
        return updated;
      }
      return prevDrafts;
    });

    // Update auto-save indicator time
    const now = new Date();
    const timeStr = now.toTimeString().split(' ')[0]; // HH:mm:ss
    setLastSavedTime(timeStr);
  }, [invoice, selectedDraftId, isInitialized]);

  // Sync drafts helper
  const saveDraftsToStorage = (updatedDrafts: InvoiceData[]) => {
    setDrafts(updatedDrafts);
    localStorage.setItem("nomaden_invoice_drafts", JSON.stringify(updatedDrafts));
  };

  // Auto layout triggers
  const generateInvoiceNumber = () => {
    const prefix = "INV/ND";
    const date = new Date();
    const datePart = date.getFullYear().toString() + 
                     (date.getMonth() + 1).toString().padStart(2, "0") + 
                     date.getDate().toString().padStart(2, "0");
    const rand = Math.floor(100 + Math.random() * 900); // 3 digits
    return `${prefix}/${datePart}/${rand}`;
  };

  const resetToNewInvoice = () => {
    const emptyInvoice: InvoiceData = {
      id: "draft_" + Math.random().toString(36).substring(2, 9),
      invoiceNumber: generateInvoiceNumber(),
      dateStr: new Date().toISOString().split("T")[0],
      dueDateStr: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      status: "Belum Bayar",
      paymentMethod: "Transfer",
      vendorLogoUrl: "",
      vendorName: DEFAULT_SHOP_INFO.vendorName,
      vendorAddress: DEFAULT_SHOP_INFO.vendorAddress,
      vendorPhone: DEFAULT_SHOP_INFO.vendorPhone,
      vendorInstagram: DEFAULT_SHOP_INFO.vendorInstagram,
      vendorWebsite: DEFAULT_SHOP_INFO.vendorWebsite,
      qrisImageUrl: "",
      customerName: "",
      customerPhone: "",
      customerAddress: "",
      customerTeam: "",
      items: [
        { id: "1", productName: "Jersey Nomaden Premium Full Print (Spandex/Milano)", qty: 12, price: 115000 }
      ],
      discount: 0,
      shippingFee: 0,
      downPayment: 0,
      mockupImages: [],
      coverImageIndex: 0,
      additionalNotes: "Catatan Pembayaran:\n- DP minimal 50% untuk mulai produksi.\n- Pelunasan wajib diselesaikan sebelum barang dikirim.\n- Transfer hanya ke Rekening BCA : 3790341871 a/n GILANG NUR ALAMSYAH.\n- DANA, OVO, SHOPEE PAY : 085155413994 a/n GILANG NUR ALAMSYAH"
    };
    setInvoice(emptyInvoice);
    setSelectedDraftId(null);
  };

  // Draft Actions
  const handleSaveDraft = () => {
    let updated;
    const existingIndex = drafts.findIndex(d => d.id === invoice.id);
    if (existingIndex >= 0) {
      updated = [...drafts];
      updated[existingIndex] = invoice;
      showFeedback("success", `Nota ${invoice.invoiceNumber} berhasil diperbarui di memori lokal.`);
    } else {
      updated = [invoice, ...drafts];
      setSelectedDraftId(invoice.id);
      showFeedback("success", `Nota ${invoice.invoiceNumber} berhasil disimpan sebagai draft baru.`);
    }
    saveDraftsToStorage(updated);
  };

  const handleDeleteDraft = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDraftIdToDelete(id);
  };

  const confirmDeleteDraft = () => {
    if (!draftIdToDelete) return;
    const id = draftIdToDelete;
    const filtered = drafts.filter(d => d.id !== id);
    saveDraftsToStorage(filtered);
    showFeedback("success", "Draft nota telah dihapus.");
    if (invoice.id === id) {
      if (filtered.length > 0) {
        setInvoice(filtered[0]);
        setSelectedDraftId(filtered[0].id);
      } else {
        resetToNewInvoice();
      }
    }
    setDraftIdToDelete(null);
  };

  const handleDuplicateDraft = (draft: InvoiceData) => {
    const duplicated: InvoiceData = {
      ...draft,
      id: "draft_" + Math.random().toString(36).substring(2, 9),
      invoiceNumber: generateInvoiceNumber(),
      dateStr: new Date().toISOString().split("T")[0]
    };
    const updated = [duplicated, ...drafts];
    setInvoice(duplicated);
    setSelectedDraftId(duplicated.id);
    saveDraftsToStorage(updated);
    showFeedback("success", `Nota berhasil diduplikasi ke nomor: ${duplicated.invoiceNumber}`);
  };

  const handleSelectDraft = (draft: InvoiceData) => {
    setInvoice(draft);
    setSelectedDraftId(draft.id);
  };

  // Feedback Toast Handler
  const showFeedback = (type: "success" | "error", message: string) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback({ type: null, message: "" });
    }, 4000);
  };

  // Format Helper
  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(val);
  };

  // Math totals calculation
  const subtotalAmount = invoice.items.reduce((acc, current) => acc + (current.qty * current.price), 0);
  const totalAmount = Math.max(0, subtotalAmount + invoice.shippingFee - invoice.discount);
  const remainingAmount = Math.max(0, totalAmount - invoice.downPayment);

  // Form Fields Change Helpers
  const handleItemChange = (itemId: string, field: keyof InvoiceItem, value: any) => {
    const updatedItems = invoice.items.map(item => {
      if (item.id === itemId) {
        const updated = { ...item, [field]: value };
        return updated;
      }
      return item;
    });
    setInvoice({ ...invoice, items: updatedItems });
  };

  const handleAddItemRow = () => {
    const newItem: InvoiceItem = {
      id: Math.random().toString(36).substring(2, 9),
      productName: "",
      qty: 1,
      price: 100000
    };
    setInvoice({ ...invoice, items: [...invoice.items, newItem] });
  };

  const handleRemoveItemRow = (itemId: string) => {
    if (invoice.items.length <= 1) {
      showFeedback("error", "Minimal nomor nota harus berisi satu baris produk.");
      return;
    }
    setInvoice({
      ...invoice,
      items: invoice.items.filter(item => item.id !== itemId)
    });
  };

  // Logo Upload handlers
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setInvoice({ ...invoice, vendorLogoUrl: reader.result as string });
        showFeedback("success", "Logo kustom berhasil diunggah.");
      };
      reader.readAsDataURL(file);
    }
  };

  // QRIS Barcode Upload handlers
  const handleQrisUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setInvoice({ ...invoice, qrisImageUrl: reader.result as string });
        showFeedback("success", "Barcode QRIS kustom berhasil diunggah.");
      };
      reader.readAsDataURL(file);
    }
  };

  // Mockups Upload handler
  const handleMockupUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const fileList = Array.from(files);
      const fileReaders: Promise<string>[] = fileList.map((file: File) => {
        return new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => {
             resolve(reader.result as string);
          };
          reader.readAsDataURL(file);
        });
      });

      Promise.all(fileReaders).then(base64Images => {
        setInvoice(prev => ({
          ...prev,
          mockupImages: [...prev.mockupImages, ...base64Images]
        }));
        showFeedback("success", `${base64Images.length} mockup desain berhasil ditambahkan.`);
      });
    }
  };

  const handleRemoveMockup = (index: number) => {
    setInvoice(prev => {
      const updatedImages = prev.mockupImages.filter((_, idx) => idx !== index);
      let newCoverIndex = prev.coverImageIndex;
      if (prev.coverImageIndex >= updatedImages.length) {
        newCoverIndex = Math.max(0, updatedImages.length - 1);
      }
      return {
        ...prev,
        mockupImages: updatedImages,
        coverImageIndex: newCoverIndex
      };
    });
  };

  const handleSetCover = (index: number) => {
    setInvoice(prev => ({
      ...prev,
      coverImageIndex: index
    }));
    showFeedback("success", `Gambar ke-${index + 1} ditetapkan sebagai Cover Nota.`);
  };

  // --- COMPREHENSIVE EXPORTS ---

  // Helper function to safely render the invoice preview to canvas with modern style conversions (OKLCH color fallback)
  const renderInvoiceCanvas = async (element: HTMLElement): Promise<HTMLCanvasElement> => {
    const originalGetComputedStyle = window.getComputedStyle;

    // Temporarily patch main window getComputedStyle to yield clean RGB values instead of OKLCH fallback
    window.getComputedStyle = function(elt, pseudoElt) {
      const style = originalGetComputedStyle(elt, pseudoElt);
      return new Proxy(style, {
        get(target: any, prop: string | symbol) {
          if (prop === 'getPropertyValue') {
            return function(key: string) {
              const val = target.getPropertyValue(key);
              return typeof val === 'string' ? replaceOklch(val) : val;
            };
          }
          const val = target[prop];
          if (typeof val === 'function') {
            return val.bind(target);
          }
          if (typeof prop === 'string' && typeof val === 'string') {
            return replaceOklch(val);
          }
          return val;
        }
      }) as unknown as CSSStyleDeclaration;
    };

    try {
      const canvas = await html2canvas(element, {
        scale: 2.2, // Retina resolution scaling
        useCORS: true,
        allowTaint: true,
        backgroundColor: "#ffffff",
        logging: false,
        onclone: (clonedDoc) => {
          // Preprocess all style tag rules inside the clone to transparently substitute oklch() / oklab() colors with rgb fallbacks
          const styleTags = clonedDoc.getElementsByTagName("style");
          for (let i = 0; i < styleTags.length; i++) {
            const tag = styleTags[i];
            if (tag.innerHTML && (tag.innerHTML.includes("oklch") || tag.innerHTML.includes("oklab"))) {
              tag.innerHTML = replaceOklch(tag.innerHTML);
            }
          }

          // Preprocess element inline styles for oklch / oklab colors
          const allElements = clonedDoc.getElementsByTagName("*");
          for (let i = 0; i < allElements.length; i++) {
            const el = allElements[i] as HTMLElement;
            if (el.getAttribute) {
              const inlineStyle = el.getAttribute("style");
              if (inlineStyle && (inlineStyle.includes("oklch") || inlineStyle.includes("oklab"))) {
                el.setAttribute("style", replaceOklch(inlineStyle));
              }
            }
          }

          // Force the target printed element to have exact A4-proportioned dimensions so responsive layouts remain crisp and perfectly aligned
          const clonedElement = clonedDoc.getElementById("invoice-print-area");
          if (clonedElement) {
            clonedElement.style.width = "210mm";
            clonedElement.style.minHeight = "297mm";
            clonedElement.style.maxWidth = "none";
            clonedElement.style.transform = "none";
            clonedElement.style.margin = "0";
          }

          // Proxy computed style conversion inside the iframe cloned document
          const clonedWindow = clonedDoc.defaultView;
          if (clonedWindow) {
            const originalClonedGetComputedStyle = clonedWindow.getComputedStyle;
            clonedWindow.getComputedStyle = function(elt, pseudoElt) {
              const style = originalClonedGetComputedStyle(elt, pseudoElt);
              return new Proxy(style, {
                get(target: any, prop: string | symbol) {
                  if (prop === 'getPropertyValue') {
                    return function(key: string) {
                      const val = target.getPropertyValue(key);
                      return typeof val === 'string' ? replaceOklch(val) : val;
                    };
                  }
                  const val = target[prop];
                  if (typeof val === 'function') {
                    return val.bind(target);
                  }
                  if (typeof prop === 'string' && typeof val === 'string') {
                    return replaceOklch(val);
                  }
                  return val;
                }
              }) as unknown as CSSStyleDeclaration;
            };
          }
        }
      });

      return canvas;
    } finally {
      // Restore standard window getComputedStyle
      window.getComputedStyle = originalGetComputedStyle;
    }
  };

  // 1. PDF Download using html2canvas & jsPDF for maximum pixel high-fidelity preview
  const handleExportPDF = async () => {
    setIsGenerating(true);
    showFeedback("success", "🔄 Sedang memproses dokumen PDF... Harap tunggu.");
    
    // Allow React to render state and ensure images loaded completely
    await new Promise((resolve) => setTimeout(resolve, 800));

    const element = previewContainerRef.current;
    if (!element) {
      setIsGenerating(false);
      showFeedback("error", "Gagal memproses preview cetak.");
      return;
    }

    try {
      const canvas = await renderInvoiceCanvas(element);
      const imgData = canvas.toDataURL("image/jpeg", 0.95);
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
      });

      const imgWidth = 210; // A4 standard width
      const pageHeight = 297; // A4 standard height
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      // Fit to A4 height cleanly or split to page 2 if needed
      pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`NOTA-NOMADEN-${invoice.invoiceNumber.replace(/\//g, "-")}.pdf`);
      showFeedback("success", "🎉 PDF Nota berhasil diunduh!");
    } catch (err: any) {
      console.error(err);
      showFeedback("error", "Gagal ekspor PDF: " + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  // 1.5. JPG Download using html2canvas with oklch fix
  const handleExportJPG = async () => {
    setIsGenerating(true);
    showFeedback("success", "🔄 Sedang memproses gambar JPG... Harap tunggu.");
    
    // Allow React to render state and ensure images loaded completely
    await new Promise((resolve) => setTimeout(resolve, 800));

    const element = previewContainerRef.current;
    if (!element) {
      setIsGenerating(false);
      showFeedback("error", "Gagal memproses preview cetak.");
      return;
    }

    try {
      const canvas = await renderInvoiceCanvas(element);
      const imgData = canvas.toDataURL("image/jpeg", 0.95);
      const link = document.createElement("a");
      link.href = imgData;
      link.download = `NOTA-NOMADEN-${invoice.invoiceNumber.replace(/\//g, "-")}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      showFeedback("success", "🎉 Gambar JPG Nota berhasil diunduh!");
    } catch (err: any) {
      console.error(err);
      showFeedback("error", "Gagal ekspor JPG: " + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  // 2. Direct Window Browser Print Link
  const handlePrint = () => {
    window.print();
  };

  // 3. Export Excel (highly structured table with pricing, totals, and client records)
  const handleExportExcel = () => {
    try {
      // Setup raw records for sheet
      const bookData = [
        ["NOTED INVOICE - NOMADEN APPAREL & GARMENT"],
        ["No. Invoice", invoice.invoiceNumber],
        ["Tanggal Nota", invoice.dateStr],
        ["Jatuh Tempo", invoice.dueDateStr],
        ["Status Pembayaran", invoice.status],
        ["Metode Pembayaran", invoice.paymentMethod],
        [],
        ["INFORMASI TOKO", "", "INFORMASI PELANGGAN"],
        ["Nama Toko", invoice.vendorName, "Nama Customer", invoice.customerName],
        ["Alamat", invoice.vendorAddress, "WhatsApp No", invoice.customerPhone],
        ["WhatsApp Toko", invoice.vendorPhone, "Alamat Customer", invoice.customerAddress],
        ["Instagram", invoice.vendorInstagram, "Tim / Komunitas", invoice.customerTeam],
        [],
        ["DAFTAR DETAIL PESANAN PRODUK"],
        ["No", "Nama Produk / Deskripsi Item", "Qty (Pcs)", "Harga Satuan (IDR)", "Subtotal (IDR)"]
      ];

      // Add products rows
      invoice.items.forEach((item, index) => {
        bookData.push([
          (index + 1).toString(),
          item.productName,
          item.qty.toString(),
          item.price.toString(),
          (item.qty * item.price).toString()
        ]);
      });

      // Spacing and summaries
      bookData.push(
        [],
        ["", "", "", "SUBTOTAL TOTAL:", subtotalAmount.toString()],
        ["", "", "", "ONGKOS KIRIM:", invoice.shippingFee.toString()],
        ["", "", "", "POTONGAN DISKON:", invoice.discount.toString()],
        ["", "", "", "TOTAL TAGIHAN:", totalAmount.toString()],
        ["", "", "", "DOWN PAYMENT (DP):", invoice.downPayment.toString()],
        ["", "", "", "SISA TAGIHAN WAJIB:", remainingAmount.toString()]
      );

      const worksheet = XLSX.utils.aoa_to_sheet(bookData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Invoice Detail");

      XLSX.writeFile(workbook, `EXCEL-NOTA-${invoice.invoiceNumber.replace(/\//g, "-")}.xlsx`);
      showFeedback("success", "📊 Excel file Berhasil diekspor!");
    } catch (err: any) {
      console.error(err);
      showFeedback("error", "Gagal ekspor Excel: " + err.message);
    }
  };

  // 4. WhatsApp Sharing Link Generator
  const handleShareWhatsApp = () => {
    const textCode = `*NOTA INVOICE NOMADEN APPAREL*
========================
*Nomor Invoice:* ${invoice.invoiceNumber}
*Tanggal:* ${invoice.dateStr}
*Status Pembayaran:* ${invoice.status.toUpperCase()}

*DETAIL PELANGGAN:*
👤 *Nama:* ${invoice.customerName || "-"}
👥 *Tim / Komunitas:* ${invoice.customerTeam || "-"}
📞 *No. WA:* ${invoice.customerPhone || "-"}

*DETAIL PESANAN:*
${invoice.items.map((item, idx) => `_#${idx + 1} ${item.productName}_ (${item.qty} Pcs) @ ${formatRupiah(item.price)}`).join("\n")}

========================
*Catatan:* ${invoice.additionalNotes || "-"}
*Subtotal:* ${formatRupiah(subtotalAmount)}
*Ongkir:* ${formatRupiah(invoice.shippingFee)}
*Diskon:* ${formatRupiah(invoice.discount)}
------------------------
*TOTAL AKHIR:* ${formatRupiah(totalAmount)}
*Sudah Bayar (DP):* ${formatRupiah(invoice.downPayment)}
*SISA TAGIHAN:* *${formatRupiah(remainingAmount)}*
========================
_Terima kasih telah melakukan order kustom jersey di Nomaden Apparel!_`;

    const encodedText = encodeURIComponent(textCode);
    const waUrl = `https://api.whatsapp.com/send?phone=${invoice.customerPhone.replace(/[^0-9]/g, "")}&text=${encodedText}`;
    window.open(waUrl, "_blank");
    showFeedback("success", "📲 Mengalihkan ke pesan WhatsApp...");
  };

  // Filter drafts list based on query
  const filteredDrafts = drafts.filter(draft => {
    const draftVendor = draft.vendorName || "NOMADEN APPAREL";
    const matchesSearch = 
      draft.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      draft.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      draft.customerTeam.toLowerCase().includes(searchQuery.toLowerCase()) ||
      draftVendor.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === "Semua" || draft.status === statusFilter;
    const matchesVendor = vendorFilter === "Semua" || draftVendor === vendorFilter;

    return matchesSearch && matchesStatus && matchesVendor;
  });

  // Unique vendor names for dynamic category filtering
  const uniqueVendors = Array.from(new Set(drafts.map(d => d.vendorName || "NOMADEN APPAREL"))).filter(Boolean);

  return (
    <div className={`rounded-2xl transition-all ${isInvoiceDarkMode ? "bg-zinc-950 text-zinc-100 dark-theme-scope" : "bg-zinc-50/20 text-zinc-800"}`}>
      
      {/* Toast alert inside component */}
      <AnimatePresence>
        {feedback.type && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-6 right-6 z-50 p-4 rounded-xl shadow-2xl border flex items-center gap-3 ${
              feedback.type === "success" 
                ? "bg-emerald-600 text-white border-emerald-500" 
                : "bg-rose-600 text-white border-rose-500"
            }`}
          >
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span className="text-xs font-bold">{feedback.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* --- LEFT CONTROL PANEL: FORM EDITOR --- */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Dashboard Header Bar with Theme Changer */}
          <div className={`p-5 rounded-2xl border ${isInvoiceDarkMode ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-200"} flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs`}>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-emerald-500" />
                  <h3 className="text-base font-extrabold tracking-tight uppercase">Generator Nota Kustom</h3>
                </div>
                {lastSavedTime && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[9px] font-black uppercase tracking-wider leading-none align-middle select-none animate-pulse-slow">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Auto-Save Aktif: {lastSavedTime}
                  </div>
                )}
              </div>
              <p className="text-xs text-zinc-400 mt-1">Buat invoice pesanan jersey pelanggan dengan tampilan premium, rapi, & elegan.</p>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsInvoiceDarkMode(!isInvoiceDarkMode)}
                className={`p-2.5 rounded-xl border flex items-center justify-center cursor-pointer transition-all ${
                  isInvoiceDarkMode ? "bg-zinc-800 border-zinc-700 text-amber-400" : "bg-zinc-100 border-zinc-200 text-zinc-600"
                }`}
                title="Ganti interface mode invoice"
              >
                {isInvoiceDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              
              <button
                type="button"
                onClick={resetToNewInvoice}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-lg shadow-emerald-600/10 active:scale-98 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Buat Nota Baru
              </button>
            </div>
          </div>

          {/* Form Segment Collapse Accordion equivalent */}
          <div className="space-y-6">
            
            {/* 1. INFORMASI TOKO & KUSTOM LOGO */}
            <div className={`p-6 rounded-2xl border ${isInvoiceDarkMode ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-200"} space-y-5 shadow-xs`}>
              <div className="flex items-center gap-2 border-b pb-3 border-zinc-200/50 dark:border-zinc-800">
                <div className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center font-bold text-xs">A</div>
                <h4 className="text-xs font-extrabold uppercase tracking-widest text-zinc-400">Section A: Informasi Toko & Logo Premium</h4>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                {/* Drag and Drop Logo */}
                <div className="md:col-span-3 flex flex-col items-center justify-start">
                  <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2 self-start">Logo Nota</span>
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className={`group w-full aspect-square border-2 border-dashed rounded-2xl flex flex-col items-center justify-center p-4 text-center cursor-pointer transition-all relative overflow-hidden ${
                      isInvoiceDarkMode 
                        ? "border-zinc-700 hover:border-emerald-500 bg-zinc-950" 
                        : "border-zinc-200 hover:border-emerald-500 bg-zinc-50"
                    }`}
                  >
                    {invoice.vendorLogoUrl ? (
                      <div className="absolute inset-0 bg-white flex items-center justify-center p-3 relative group">
                        <img 
                          src={invoice.vendorLogoUrl} 
                          alt="Custom logo input" 
                          className="max-h-full max-w-full object-contain" 
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all">
                          <p className="text-[10px] text-white font-bold flex items-center gap-1">
                            <RefreshCw className="w-3 h-3 animate-spin-slow" /> Ganti Logo
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center">
                        <Upload className="w-6 h-6 text-zinc-400 group-hover:text-emerald-500 transition-all mb-2" />
                        <span className="text-[10px] font-bold text-zinc-500 group-hover:text-emerald-400">Unggah Logo</span>
                        <span className="text-[9px] text-zinc-400 mt-1 block">PNG Transparan</span>
                      </div>
                    )}
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleLogoUpload} 
                      accept="image/*" 
                      className="hidden" 
                    />
                  </div>
                  {invoice.vendorLogoUrl && (
                    <button
                      type="button"
                      onClick={() => setInvoice({ ...invoice, vendorLogoUrl: "" })}
                      className="text-[9px] font-black text-rose-500 uppercase tracking-widest mt-2 hover:underline cursor-pointer"
                    >
                      Hapus Logo Kustom
                    </button>
                  )}
                </div>

                {/* Upload QRIS Barcode */}
                <div className="md:col-span-3 flex flex-col items-center justify-start">
                  <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2 self-start">Barcode / QRIS</span>
                  <div 
                    onClick={() => qrisInputRef.current?.click()}
                    className={`group w-full aspect-square border-2 border-dashed rounded-2xl flex flex-col items-center justify-center p-4 text-center cursor-pointer transition-all relative overflow-hidden ${
                      isInvoiceDarkMode 
                        ? "border-zinc-700 hover:border-emerald-500 bg-zinc-950" 
                        : "border-zinc-200 hover:border-emerald-500 bg-zinc-50"
                    }`}
                  >
                    {invoice.qrisImageUrl ? (
                      <div className="absolute inset-0 bg-white flex items-center justify-center p-3 relative group">
                        <img 
                          src={invoice.qrisImageUrl} 
                          alt="Custom QRIS Barcode" 
                          className="max-h-full max-w-full object-contain" 
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all">
                          <p className="text-[10px] text-white font-bold flex items-center gap-1">
                            <RefreshCw className="w-3 h-3 animate-spin-slow" /> Ganti Barcode
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center">
                        <Upload className="w-6 h-6 text-zinc-400 group-hover:text-emerald-500 transition-all mb-2" />
                        <span className="text-[10px] font-bold text-zinc-500 group-hover:text-emerald-400">Unggah QRIS</span>
                        <span className="text-[9px] text-zinc-400 mt-1 block">PNG / JPG</span>
                      </div>
                    )}
                    <input 
                      type="file" 
                      ref={qrisInputRef} 
                      onChange={handleQrisUpload} 
                      accept="image/*" 
                      className="hidden" 
                    />
                  </div>
                  {invoice.qrisImageUrl && (
                    <button
                      type="button"
                      onClick={() => setInvoice({ ...invoice, qrisImageUrl: "" })}
                      className="text-[9px] font-black text-rose-500 uppercase tracking-widest mt-2 hover:underline cursor-pointer"
                    >
                      Hapus Barcode Custom
                    </button>
                  )}
                </div>

                {/* Induk Fields */}
                <div className="md:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Nama Toko Vendor</label>
                    <input 
                      type="text" 
                      value={invoice.vendorName}
                      onChange={(e) => setInvoice({...invoice, vendorName: e.target.value})}
                      className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-semibold ${
                        isInvoiceDarkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-zinc-50 border-zinc-200"
                      }`}
                    />
                  </div>
                  
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Alamat Jalan Toko</label>
                    <textarea 
                      rows={2}
                      value={invoice.vendorAddress}
                      onChange={(e) => setInvoice({...invoice, vendorAddress: e.target.value})}
                      className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-semibold resize-none ${
                        isInvoiceDarkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-zinc-50 border-zinc-200"
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">WhatsApp Toko</label>
                    <input 
                      type="text" 
                      value={invoice.vendorPhone}
                      onChange={(e) => setInvoice({...invoice, vendorPhone: e.target.value})}
                      className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-semibold ${
                        isInvoiceDarkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-zinc-50 border-zinc-200"
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Akun Instagram</label>
                    <input 
                      type="text" 
                      value={invoice.vendorInstagram}
                      onChange={(e) => setInvoice({...invoice, vendorInstagram: e.target.value})}
                      className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-semibold ${
                        isInvoiceDarkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-zinc-50 border-zinc-200"
                      }`}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 2. INFORMASI CUSTOMER */}
            <div className={`p-6 rounded-2xl border ${isInvoiceDarkMode ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-200"} space-y-5 shadow-xs`}>
              <div className="flex items-center gap-2 border-b pb-3 border-zinc-200/50 dark:border-zinc-800">
                <div className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center font-bold text-xs">B</div>
                <h4 className="text-xs font-extrabold uppercase tracking-widest text-zinc-400">Section B: Informasi Pelanggan (Customer)</h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Nama Lengkap Customer</label>
                  <input 
                    type="text" 
                    placeholder="Contoh: Muhammad Rafli"
                    value={invoice.customerName}
                    onChange={(e) => setInvoice({...invoice, customerName: e.target.value})}
                    className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-semibold ${
                      isInvoiceDarkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-zinc-50 border-zinc-200"
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">No. WhatsApp Pelanggan</label>
                  <input 
                    type="text" 
                    placeholder="Contoh: 081234567890"
                    value={invoice.customerPhone}
                    onChange={(e) => setInvoice({...invoice, customerPhone: e.target.value})}
                    className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-semibold ${
                      isInvoiceDarkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-zinc-50 border-zinc-200"
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Nama Tim / Komunitas</label>
                  <input 
                    type="text" 
                    placeholder="Contoh: Nomaden United FC"
                    value={invoice.customerTeam}
                    onChange={(e) => setInvoice({...invoice, customerTeam: e.target.value})}
                    className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-semibold ${
                      isInvoiceDarkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-zinc-50 border-zinc-200"
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Alamat Pengiriman</label>
                  <input 
                    type="text" 
                    placeholder="Kota Bandung, Jawa Barat"
                    value={invoice.customerAddress}
                    onChange={(e) => setInvoice({...invoice, customerAddress: e.target.value})}
                    className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-semibold ${
                      isInvoiceDarkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-zinc-50 border-zinc-200"
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* 3. DETAIL PESANAN TABLE */}
            <div className={`p-6 rounded-2xl border ${isInvoiceDarkMode ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-200"} space-y-4 shadow-xs`}>
              <div className="flex items-center justify-between border-b pb-3 border-zinc-200/50 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center font-bold text-xs">C</div>
                  <h4 className="text-xs font-extrabold uppercase tracking-widest text-zinc-400">Section C: Daftar Detail Pesanan</h4>
                </div>
                <button
                  type="button"
                  onClick={handleAddItemRow}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/30 dark:hover:bg-emerald-950/60 dark:text-emerald-400 text-[10px] font-extrabold uppercase rounded-lg border border-emerald-200/50 dark:border-emerald-800/60 transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Baris
                </button>
              </div>

              {/* Responsive table items */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-400 uppercase text-[9px] font-bold tracking-widest">
                      <th className="py-2 w-12 text-center">No</th>
                      <th className="py-2 px-3">Nama Produk / Deskripsi Jersey</th>
                      <th className="py-2 px-3 w-20 text-center">Qty</th>
                      <th className="py-2 px-3 w-36">Harga Satuan (Rp)</th>
                      <th className="py-2 px-3 w-32 text-right">Subtotal</th>
                      <th className="py-2 w-10 text-center"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.items.map((item, index) => (
                      <tr 
                        key={item.id}
                        className="border-b border-zinc-100 dark:border-zinc-850 hover:bg-zinc-50/50 dark:hover:bg-zinc-950/30"
                      >
                        <td className="py-3 text-center text-zinc-400 font-bold">{index + 1}</td>
                        <td className="py-3 px-2">
                          <input 
                            type="text" 
                            placeholder="Deskripsi produk kustom jersey"
                            value={item.productName}
                            onChange={(e) => handleItemChange(item.id, "productName", e.target.value)}
                            className={`w-full p-2 text-xs rounded-lg border focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-medium ${
                              isInvoiceDarkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-white border-zinc-200"
                            }`}
                          />
                        </td>
                        <td className="py-3 px-2 text-center">
                          <input 
                            type="number" 
                            min="1"
                            value={item.qty}
                            onChange={(e) => handleItemChange(item.id, "qty", parseInt(e.target.value) || 0)}
                            className={`w-full p-2 text-xs text-center rounded-lg border focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-mono font-bold ${
                              isInvoiceDarkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-white border-zinc-200"
                            }`}
                          />
                        </td>
                        <td className="py-3 px-2">
                          <input 
                            type="number" 
                            step="500"
                            value={item.price}
                            onChange={(e) => handleItemChange(item.id, "price", parseFloat(e.target.value) || 0)}
                            className={`w-full p-2 text-xs rounded-lg border focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-mono font-bold ${
                              isInvoiceDarkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-white border-zinc-200"
                            }`}
                          />
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-zinc-900 dark:text-white">
                          {formatRupiah(item.qty * item.price)}
                        </td>
                        <td className="py-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveItemRow(item.id)}
                            className="p-1 px-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-500 dark:bg-rose-950/20 dark:hover:bg-rose-950/50 dark:text-rose-450 transition-all cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Total Calculation Form */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-zinc-200/50 dark:border-zinc-800">
                <div className="space-y-3">
                  <div className="flex gap-2.5 items-center">
                    <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider w-24">Diskon (Rp)</span>
                    <input 
                      type="number" 
                      placeholder="Uang Diskon"
                      value={invoice.discount}
                      onChange={(e) => setInvoice({...invoice, discount: parseFloat(e.target.value) || 0})}
                      className={`w-36 p-1.5 text-xs text-right rounded-lg border focus:outline-none focus:ring-1 font-mono font-bold ${
                        isInvoiceDarkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-white border-zinc-200"
                      }`}
                    />
                  </div>
                  
                  <div className="flex gap-2.5 items-center">
                    <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider w-24">Ongkir (Rp)</span>
                    <input 
                      type="number" 
                      placeholder="Ongkos Kirim"
                      value={invoice.shippingFee}
                      onChange={(e) => setInvoice({...invoice, shippingFee: parseFloat(e.target.value) || 0})}
                      className={`w-36 p-1.5 text-xs text-right rounded-lg border focus:outline-none focus:ring-1 font-mono font-bold ${
                        isInvoiceDarkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-white border-zinc-200"
                      }`}
                    />
                  </div>

                  <div className="flex gap-2.5 items-center">
                    <span className="block text-[10px] font-bold text-emerald-500 uppercase tracking-wider w-24">Bayar DP / Kas</span>
                    <input 
                      type="number" 
                      placeholder="DP Dibayar"
                      value={invoice.downPayment}
                      onChange={(e) => setInvoice({...invoice, downPayment: parseFloat(e.target.value) || 0})}
                      className={`w-36 p-1.5 text-xs text-right rounded-lg border border-emerald-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono font-bold bg-emerald-50/20 dark:bg-emerald-950/10 text-emerald-600 dark:text-emerald-400`}
                    />
                  </div>
                </div>

                {/* Sub-Summary Card */}
                <div className={`p-4 rounded-2xl border ${isInvoiceDarkMode ? "bg-zinc-950 border-zinc-850" : "bg-zinc-50 border-zinc-200/80"} space-y-2`}>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-zinc-400 font-medium font-sans">Kalkulasi Subtotal:</span>
                    <span className="font-mono font-bold">{formatRupiah(subtotalAmount)}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-zinc-400 font-medium font-sans">Diskon / Potongan:</span>
                    <span className="font-mono font-bold text-rose-500">-{formatRupiah(invoice.discount)}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-zinc-400 font-medium font-sans">Ongkir:</span>
                    <span className="font-mono font-bold">+{formatRupiah(invoice.shippingFee)}</span>
                  </div>
                  <div className="border-t border-dashed border-zinc-300 dark:border-zinc-800 my-2 pt-2 flex justify-between items-center">
                    <span className="text-xs font-extrabold text-zinc-950 dark:text-white">TOTAL NOTA:</span>
                    <span className="text-sm font-extrabold font-mono text-emerald-600 dark:text-emerald-400">{formatRupiah(totalAmount)}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs border-t border-zinc-200 dark:border-zinc-800 pt-1.5">
                    <span className="text-zinc-400 font-semibold text-[10px] uppercase">Sudah Dibayar (DP):</span>
                    <span className="font-mono font-bold text-emerald-600">{formatRupiah(invoice.downPayment)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black uppercase text-rose-500">Sisa Tagihan (Wajib):</span>
                    <span className="text-sm font-black font-mono text-rose-500">{formatRupiah(remainingAmount)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 4. UPLOAD MOCKUP JERSEY */}
            <div className={`p-6 rounded-2xl border ${isInvoiceDarkMode ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-200"} space-y-4 shadow-xs`}>
              <div className="flex items-center justify-between border-b pb-3 border-zinc-200/50 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center font-bold text-xs">D</div>
                  <h4 className="text-xs font-extrabold uppercase tracking-widest text-zinc-400">Section D: Unggah Mockup Desain Jersey</h4>
                </div>
                {invoice.mockupImages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setInvoice(prev => ({ ...prev, mockupImages: [], coverImageIndex: 0 }));
                      showFeedback("success", "Semua gambar mockup berhasil dihapus.");
                    }}
                    className="text-[10px] font-black text-rose-500 hover:text-rose-600 uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Hapus Semua ({invoice.mockupImages.length})
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div 
                  onClick={() => mockupInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center text-center cursor-pointer transition-all aspect-video md:aspect-square ${
                    isInvoiceDarkMode ? "border-zinc-700 bg-zinc-950 hover:border-emerald-500" : "border-zinc-200 bg-zinc-50 hover:border-emerald-500"
                  }`}
                >
                  <ImageIcon className="w-6 h-6 text-zinc-400 mb-1" />
                  <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500">Pilih Mockup</span>
                  <span className="text-[9px] text-zinc-450 mt-1">Multi Gambar</span>
                  <input 
                    type="file"
                    ref={mockupInputRef}
                    multiple
                    accept="image/*"
                    onChange={handleMockupUpload}
                    className="hidden"
                  />
                </div>

                {/* Listing uploads */}
                <div className="md:col-span-3 grid grid-cols-3 gap-3">
                  <AnimatePresence>
                    {invoice.mockupImages.map((img, idx) => {
                      const isCover = invoice.coverImageIndex === idx;
                      return (
                        <motion.div 
                          key={img} 
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.8 }}
                          transition={{ duration: 0.2 }}
                          className={`group relative rounded-xl border aspect-square overflow-hidden bg-white flex items-center justify-center border-zinc-200 cursor-help`}
                          title="Klik untuk preview mockup"
                        >
                          <img 
                            src={img} 
                            alt="mockup customer item" 
                            className="h-full w-full object-cover" 
                            referrerPolicy="no-referrer"
                          />
                          
                          {/* Overlay Controls */}
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-all z-10 rounded-xl">
                            {/* Hapus Button */}
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handleRemoveMockup(idx); }}
                              className="absolute top-2 right-2 bg-rose-600 hover:bg-rose-700 text-white p-1.5 rounded-lg shadow-md cursor-pointer transition-all active:scale-95 flex items-center justify-center"
                              title="Hapus gambar"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>

                            {/* Zoom Button */}
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); setLightboxIndex(idx); }}
                              className="absolute inset-0 m-auto w-9 h-9 flex items-center justify-center bg-zinc-900/80 hover:bg-zinc-950 text-white rounded-full shadow-md backdrop-blur-xs cursor-pointer transition-all active:scale-90"
                              title="Perbesar"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {/* Cover Toggle Button */}
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handleSetCover(idx); }}
                              className={`absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-1 text-[8px] font-black uppercase tracking-wider rounded-full shadow-md transition-all cursor-pointer ${
                                isCover 
                                  ? "bg-amber-500 text-zinc-950 hover:bg-amber-600" 
                                  : "bg-white text-zinc-800 hover:bg-zinc-100"
                              }`}
                            >
                              {isCover ? "★ COVER UTAMA" : "Set Cover"}
                            </button>
                          </div>

                          {/* Covered badge on cover image */}
                          {isCover && (
                            <span className="absolute top-1.5 left-1.5 bg-amber-500 text-zinc-950 font-black text-[8px] px-2 py-0.5 rounded-full shadow-xs uppercase tracking-widest select-none">
                              Cover Nota
                            </span>
                          )}
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* 5. REGULATION INVOICE SETTINGS */}
            <div className={`p-6 rounded-2xl border ${isInvoiceDarkMode ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-200"} space-y-4 shadow-xs`}>
              <div className="flex items-center gap-2 border-b pb-3 border-zinc-200/50 dark:border-zinc-800">
                <div className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center font-bold text-xs">E</div>
                <h4 className="text-xs font-extrabold uppercase tracking-widest text-zinc-400">Section E: Pengaturan Unik Nota</h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Nomor Nota Invoice</label>
                  <div className="relative flex items-center">
                    <input 
                      type="text" 
                      value={invoice.invoiceNumber}
                      onChange={(e) => setInvoice({...invoice, invoiceNumber: e.target.value})}
                      className={`w-full p-2.5 pr-10 text-xs font-mono font-bold rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 ${
                        isInvoiceDarkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-zinc-50 border-zinc-200"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setInvoice({ ...invoice, invoiceNumber: generateInvoiceNumber() })}
                      className={`absolute right-2 p-1.5 rounded-lg border cursor-pointer transition-colors ${
                        isInvoiceDarkMode 
                          ? "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800"
                          : "border-zinc-200 bg-white text-zinc-650 hover:bg-zinc-50 hover:text-emerald-500"
                      }`}
                      title="Generate auto nomor baru"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Tanggal Cetak Nota</label>
                  <input 
                    type="date" 
                    value={invoice.dateStr}
                    onChange={(e) => setInvoice({...invoice, dateStr: e.target.value})}
                    className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-semibold ${
                      isInvoiceDarkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-zinc-50 border-zinc-200"
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Jatuh Tempo Pembayaran</label>
                  <input 
                    type="date" 
                    value={invoice.dueDateStr}
                    onChange={(e) => setInvoice({...invoice, dueDateStr: e.target.value})}
                    className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-semibold ${
                      isInvoiceDarkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-zinc-50 border-zinc-200"
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Status Pelunasan</label>
                  <select
                    value={invoice.status}
                    onChange={(e) => setInvoice({...invoice, status: e.target.value as any})}
                    className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-bold ${
                      isInvoiceDarkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-zinc-50 border-zinc-200"
                    }`}
                  >
                    <option value="Belum Bayar">🔴 Belum Bayar</option>
                    <option value="DP">🟡 DP (Down Payment)</option>
                    <option value="Lunas">🟢 Lunas</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Metode Pembayaran</label>
                  <select
                    value={invoice.paymentMethod}
                    onChange={(e) => setInvoice({...invoice, paymentMethod: e.target.value as any})}
                    className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-bold ${
                      isInvoiceDarkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-zinc-50 border-zinc-200"
                    }`}
                  >
                    <option value="Transfer">Bank Transfer</option>
                    <option value="Cash">Tunai / Cash</option>
                    <option value="QRIS">QRIS / Link Instan</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Keterangan / Aturan Tambahan Garment</label>
                <textarea 
                  rows={3}
                  placeholder="Ketik catatan khusus untuk bank, syarat produksi, toleransi jahit, dll..."
                  value={invoice.additionalNotes}
                  onChange={(e) => setInvoice({...invoice, additionalNotes: e.target.value})}
                  className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-semibold resize-y ${
                    isInvoiceDarkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-zinc-50 border-zinc-200"
                  }`}
                />
              </div>
            </div>

            {/* ACTION FOOTER BUTTONS */}
            <div className={`p-4 rounded-xl border ${isInvoiceDarkMode ? "bg-zinc-900 border-zinc-800" : "bg-emerald-50 border-emerald-100"} flex flex-wrap gap-3 items-center justify-between`}>
              <div className="flex items-center gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="flex items-center gap-1.5 px-5 py-2 bg-zinc-950 text-white hover:bg-zinc-850 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 text-emerald-400" />
                  Simpan Draft Nota
                </button>
                {lastSavedTime && (
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono font-semibold flex items-center gap-1.5 select-none md:border-l md:border-zinc-300 dark:md:border-zinc-700 md:pl-3">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Tersimpan otomatis: {lastSavedTime}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleExportPDF}
                  disabled={isGenerating}
                  className={`flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black shadow-sm cursor-pointer transition-all ${
                    isGenerating ? "opacity-60 cursor-wait" : ""
                  }`}
                >
                  <Download className="w-3.5 h-3.5" />
                  Unduh PDF
                </button>

                <button
                  type="button"
                  onClick={handleExportJPG}
                  disabled={isGenerating}
                  className={`flex items-center gap-1.5 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black shadow-sm cursor-pointer transition-all ${
                    isGenerating ? "opacity-60 cursor-wait" : ""
                  }`}
                >
                  <Download className="w-3.5 h-3.5 text-amber-200" />
                  Unduh JPG
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="flex items-center gap-1.5 px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 border border-zinc-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak / Print
                </button>

                <button
                  type="button"
                  onClick={handleShareWhatsApp}
                  disabled={!invoice.customerPhone}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black text-white hover:bg-opacity-90 transition-all cursor-pointer ${
                    invoice.customerPhone ? "bg-green-600 border border-green-500" : "bg-zinc-300 border-zinc-200 cursor-not-allowed"
                  }`}
                  title={!invoice.customerPhone ? "Isi no WhatsApp customer terlebih dahulu" : "Kirim ringkasan nota ke WA Customer"}
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Bagikan (WA)
                </button>
              </div>
            </div>

          </div>

        </div>

        {/* --- RIGHT PANEL: HIGH FI LIVE PREVIEW (Fully scrollable & custom proportion) --- */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* A. LIVE PREVIEW BLOCK */}
          <div className="space-y-3">
            <span className="block text-[10px] font-black uppercase text-zinc-400 tracking-widest">
              Live Preview Nota Pelanggan (Instan A4):
            </span>
            
            {/* The Print Container target */}
            <div className="overflow-x-auto scrollbar-thin rounded-2xl border border-zinc-300 shadow-2xl bg-white max-w-full">
              
              <div 
                id="invoice-print-area"
                ref={previewContainerRef} 
                className="bg-white text-zinc-950 p-6 sm:p-8 space-y-6 font-sans text-xs w-[210mm] min-w-[210mm] origin-top"
                style={{
                  minHeight: "297mm",
                  color: "#000000",
                }}
              >
                
                {/* PDF Upper Header block */}
                <div className="flex justify-between items-start border-b-2 border-zinc-900 pb-5">
                  <div className="space-y-1 md:max-w-md">
                    {/* Render standard vector icon default OR custom logo */}
                    {invoice.vendorLogoUrl ? (
                      <div className="h-10 w-24 mb-2 flex items-center">
                        <img 
                          src={invoice.vendorLogoUrl} 
                          alt="Brand Logo Invoice" 
                          className="max-h-full max-w-full object-contain object-left" 
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    ) : (
                      <div className="text-zinc-950 flex items-center gap-1.5 mb-2">
                        <div className="p-1 px-1.5 bg-zinc-950 rounded text-white flex items-center justify-center font-bold text-xs uppercase tracking-tight">
                          N
                        </div>
                        <span className="text-sm font-black tracking-tight uppercase">Nomaden Apparel</span>
                      </div>
                    )}
                    <h3 className="text-xs font-black uppercase leading-tight font-sans tracking-tight">{invoice.vendorName}</h3>
                    <p className="text-[10px] text-zinc-650 leading-relaxed max-w-[280px] font-medium">{invoice.vendorAddress}</p>
                    <p className="text-[9px] text-zinc-500 font-mono">
                      WA: {invoice.vendorPhone} | IG: {invoice.vendorInstagram}
                    </p>
                  </div>

                  <div className="text-right space-y-1.5">
                    <span className="flex items-center justify-center w-[120px] h-7 bg-zinc-950 text-white rounded-xl font-extrabold uppercase tracking-[3px] text-[10px] border border-zinc-800 leading-none pt-[1px]">
                      INVOICE NOTA
                    </span>
                    <p className="text-[9px] font-bold text-zinc-400 mt-2">Nomor Invoice:</p>
                    <p className="text-xs font-mono font-black text-black tracking-tight uppercase leading-none">{invoice.invoiceNumber || "INV-MOCK-999"}</p>
                    
                    {/* Invoice status Badge */}
                    <div className="mt-1 flex justify-end">
                      {invoice.status === "Lunas" ? (
                        <span className="inline-flex items-center justify-center gap-1 px-2 bg-emerald-100 text-emerald-800 border border-emerald-300 font-extrabold text-[8px] rounded uppercase tracking-wider h-5 leading-none align-middle">
                          <span className="flex items-center justify-center" style={{ fontSize: "8px", display: "inline-flex" }}>🟢</span>
                          <span className="flex items-center justify-center">LUNAS</span>
                        </span>
                      ) : invoice.status === "DP" ? (
                        <span className="inline-flex items-center justify-center gap-1 px-2 bg-amber-100 text-amber-800 border border-amber-300 font-extrabold text-[8px] rounded uppercase tracking-wider h-5 leading-none align-middle">
                          <span className="flex items-center justify-center" style={{ fontSize: "8px", display: "inline-flex" }}>🟡</span>
                          <span className="flex items-center justify-center">DP PAID</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center justify-center gap-1 px-2 bg-rose-100 text-rose-800 border border-rose-300 font-extrabold text-[8px] rounded uppercase tracking-wider h-5 leading-none align-middle">
                          <span className="flex items-center justify-center" style={{ fontSize: "8px", display: "inline-flex" }}>🔴</span>
                          <span className="flex items-center justify-center">BELUM BAYAR</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Date and Client details summary cards */}
                <div className="grid grid-cols-2 gap-6 text-[10px] border-b border-dashed border-zinc-200 pb-4">
                  <div className="space-y-1 font-semibold text-zinc-800">
                    <span className="block text-[8px] text-zinc-400 uppercase tracking-widest leading-none mb-1">DATA PELANGGAN:</span>
                    <p className="text-[11px] font-black text-black">{invoice.customerName || "Sdr/Sdri Customer"}</p>
                    {invoice.customerTeam && (
                      <p className="font-bold text-zinc-700 font-sans tracking-wide">Tim / Club: <span className="text-emerald-700 uppercase font-extrabold">{invoice.customerTeam}</span></p>
                    )}
                    <p className="text-zinc-500 mt-1 font-medium">{invoice.customerAddress || "Tidak ada alamat"}</p>
                    <p className="font-mono text-zinc-500 text-[9px]">WA: {invoice.customerPhone || "-"}</p>
                  </div>

                  <div className="space-y-1 font-semibold text-zinc-800 text-right">
                    <span className="block text-[8px] text-zinc-400 uppercase tracking-widest leading-none mb-1">Rincian Dokumen:</span>
                    <p>Tanggal Nota: <span className="text-black font-bold">{invoice.dateStr}</span></p>
                    <p className="mt-0.5">Jatuh Tempo: <span className="text-rose-600 font-bold">{invoice.dueDateStr}</span></p>
                    <p className="mt-0.5">Metode Bayar: <span className="text-black font-bold uppercase">{invoice.paymentMethod}</span></p>
                  </div>
                </div>

                {/* Items Listing Table in A4 Output */}
                <div className="space-y-2">
                  <span className="block text-[8px] font-black uppercase text-zinc-400 tracking-wider">Rincian Belanja / Produk Garment:</span>
                  <table className="w-full text-[10px] text-left border-collapse border border-zinc-900">
                    <thead>
                      <tr className="bg-zinc-100 text-black uppercase font-black text-[9px] border-b border-zinc-900">
                        <th className="border border-zinc-900 px-3 py-1.5 text-center w-10">No</th>
                        <th className="border border-zinc-900 px-3 py-1.5">Nama Barang / Spesifikasi Pesanan</th>
                        <th className="border border-zinc-900 px-3 py-1.5 text-center w-14">Qty</th>
                        <th className="border border-zinc-900 px-3 py-1.5 text-right w-24">Harga (Rp)</th>
                        <th className="border border-zinc-900 px-3 py-1.5 text-right w-24">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoice.items.map((item, index) => (
                        <tr key={item.id} className="border-b border-zinc-300">
                          <td className="border border-zinc-900 px-3 py-1.5 text-center font-bold text-zinc-500">{index + 1}</td>
                          <td className="border border-zinc-900 px-3 py-1.5 font-bold font-sans text-zinc-900">{item.productName || "Produk Jersey Kustom"}</td>
                          <td className="border border-zinc-900 px-3 py-1.5 text-center font-mono font-bold">{item.qty} Pcs</td>
                          <td className="border border-zinc-900 px-3 py-1.5 text-right font-mono font-medium">{formatRupiah(item.price)}</td>
                          <td className="border border-zinc-900 px-3 py-1.5 text-right font-mono font-bold text-zinc-950">{formatRupiah(item.qty * item.price)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Math values summaries & QR block split */}
                <div className="grid grid-cols-12 gap-6 items-start">
                  
                  {/* Notes & QR Code on left of summary A4 */}
                  <div className="col-span-7 space-y-3">
                    {invoice.additionalNotes && (
                      <div className="bg-zinc-50 p-2.5 rounded-lg border border-zinc-300 text-[8px] leading-relaxed text-zinc-700">
                        <span className="font-extrabold block text-zinc-950 mb-0.5">📋 Syarat & Ketentuan Produksi:</span>
                        <p className="whitespace-pre-line font-medium leading-relaxed">{invoice.additionalNotes}</p>
                      </div>
                    )}
                    
                    {/* Elegant QR Code QRIS visual box inside PDF */}
                    <div className="p-3 border border-dashed border-zinc-300 rounded-xl flex items-center gap-3.5 bg-zinc-50/50">
                      <div className="shrink-0 p-1 bg-white border border-zinc-200 rounded-lg w-[74px] h-[74px] flex items-center justify-center">
                        <img 
                          src={invoice.qrisImageUrl || `https://api.qrserver.com/v1/create-qr-code/?size=72x72&color=059669&data=${encodeURIComponent(`NOMADEN-APPAREL:${invoice.invoiceNumber}:${remainingAmount}`)}`}
                          alt="QRIS payment qrcode"
                          className="w-16 h-16 object-contain"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-1">
                          <QrCode className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-[9px] font-black uppercase text-zinc-950">Pembayaran Instan</span>
                        </div>
                        <p className="text-[8px] text-zinc-500 font-medium leading-normal">
                          {invoice.qrisImageUrl 
                            ? "Silakan pindai barcode QRIS di samping untuk pembayaran cepat dan aman."
                            : "Pindai kode QR di samping untuk transfer tagihan Anda secara cepat & aman."}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Summary math table right A4 */}
                  <div className="col-span-5 space-y-1.5 text-right font-sans">
                    <p className="flex justify-between text-[10px] font-medium text-zinc-500">
                      <span>Subtotal:</span>
                      <span className="font-mono font-bold text-zinc-950">{formatRupiah(subtotalAmount)}</span>
                    </p>
                    
                    {invoice.discount > 0 && (
                      <p className="flex justify-between text-[10px] font-medium text-zinc-500">
                        <span>Potongan Diskon:</span>
                        <span className="font-mono font-bold text-rose-600">-{formatRupiah(invoice.discount)}</span>
                      </p>
                    )}

                    {invoice.shippingFee > 0 && (
                      <p className="flex justify-between text-[10px] font-medium text-zinc-500">
                        <span>Ongkos Kirim:</span>
                        <span className="font-mono font-bold text-zinc-950">+{formatRupiah(invoice.shippingFee)}</span>
                      </p>
                    )}

                    <div className="border-t border-zinc-400 my-1 pt-1 flex justify-between text-[11px] font-black text-black">
                      <span>TOTAL BILL:</span>
                      <span className="font-mono text-xs">{formatRupiah(totalAmount)}</span>
                    </div>

                    <p className="flex justify-between text-[10px] font-semibold text-emerald-600">
                      <span>DP / Nominal Dibayar:</span>
                      <span className="font-mono">-{formatRupiah(invoice.downPayment)}</span>
                    </p>

                    <div className="border-t border-dashed border-zinc-400 pt-1 flex justify-between text-xs font-black text-zinc-900 bg-zinc-100 p-1.5 rounded">
                      <span className="text-zinc-650 uppercase text-[9px]">SISA TAGIHAN:</span>
                      <span className="font-mono text-black font-extrabold">{formatRupiah(remainingAmount)}</span>
                    </div>
                  </div>

                </div>

                {/* Visual mockup small collage in PDF */}
                {invoice.mockupImages.length > 0 && (
                  <div className="pt-2 border-t border-dashed border-zinc-200 space-y-2">
                    <span className="block text-[8px] font-black uppercase text-zinc-400 tracking-wider">Preview Desain Terdaftar (Mockup):</span>
                    <div className="grid grid-cols-6 gap-2">
                      {invoice.mockupImages.map((img, idx) => (
                        <div 
                          key={idx} 
                          className={`border rounded-lg aspect-square overflow-hidden bg-zinc-50 flex items-center justify-center p-0.5 ${
                            invoice.coverImageIndex === idx ? "border-amber-500 bg-amber-50" : "border-zinc-300"
                          }`}
                        >
                          <img 
                            src={img} 
                            alt={`Preview Mockup ${idx}`} 
                            className="h-full w-full object-cover rounded" 
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Brand Greetings Footer block */}
                <div className="text-center border-t border-dashed border-zinc-300 pt-5 mt-4 space-y-1">
                  <p className="text-[10px] font-black tracking-widest text-zinc-950">TERIMA KASIH TELAH BELANJA DI NOMADEN APPAREL</p>
                  <p className="text-[8px] text-zinc-400 font-mono">Growth With Nomaden Apparel.</p>
                </div>

              </div>

            </div>
          </div>

        </div>

      </div>

      {/* B. SAVED DRAFTS / HISTORY PANEL WITH SEARCH & FILTERS AT THE VERY BOTTOM */}
      <div className={`p-5 rounded-2xl border ${isInvoiceDarkMode ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-200"} space-y-4 shadow-sm mt-8`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-500" />
            <h4 className="text-xs font-black uppercase tracking-widest text-zinc-400">Arsip Draft & Histori Nota ({drafts.length})</h4>
          </div>
        </div>

        {/* Live Search Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-zinc-400" />
          <input 
            type="text" 
            placeholder="Cari nomor nota atau nama pelanggan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`w-full pl-9 pr-4 py-1.5 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
              isInvoiceDarkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-zinc-50 border-zinc-200"
            }`}
          />
        </div>

        {/* Filter Pill Badges */}
        <div className="space-y-3">
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase text-zinc-400 tracking-wider block">Status Pembayaran:</span>
            <div className="flex flex-wrap gap-1.5">
              {(["Semua", "Lunas", "DP", "Belum Bayar"] as const).map(pill => {
                const isActive = statusFilter === pill;
                return (
                  <button
                    key={pill}
                    type="button"
                    onClick={() => setStatusFilter(pill)}
                    className={`px-2.5 py-1 text-[10px] font-bold rounded-lg cursor-pointer border transition-all ${
                      isActive 
                        ? "bg-zinc-950 border-zinc-900 text-white" 
                        : isInvoiceDarkMode 
                        ? "bg-zinc-850 border-zinc-800 text-zinc-400 hover:text-white" 
                        : "bg-zinc-50 border-zinc-200 text-zinc-650 hover:bg-zinc-100"
                    }`}
                  >
                    {pill}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dynamic Toko/Shop Filter Pill Badges */}
          {uniqueVendors.length > 0 && (
            <div className="space-y-1 pt-1.5 border-t border-zinc-100 dark:border-zinc-800/60">
              <span className="text-[10px] font-black uppercase text-zinc-400 tracking-wider block">Saring Berdasarkan Toko:</span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setVendorFilter("Semua")}
                  className={`px-2.5 py-1 text-[10px] font-bold rounded-lg cursor-pointer border transition-all flex items-center gap-1 ${
                    vendorFilter === "Semua" 
                      ? "bg-emerald-600 border-emerald-500 text-white" 
                      : isInvoiceDarkMode 
                      ? "bg-zinc-850 border-zinc-800 text-zinc-450 hover:text-white" 
                      : "bg-zinc-50 border-zinc-200 text-zinc-650 hover:bg-zinc-100"
                  }`}
                >
                  <Store className="w-3 h-3" />
                  Semua Toko ({drafts.length})
                </button>
                {uniqueVendors.map(vendor => {
                  const count = drafts.filter(d => (d.vendorName || "NOMADEN APPAREL") === vendor).length;
                  const isActive = vendorFilter === vendor;
                  return (
                    <button
                      key={vendor}
                      type="button"
                      onClick={() => setVendorFilter(vendor)}
                      className={`px-2.5 py-1 text-[10px] font-bold rounded-lg cursor-pointer border transition-all flex items-center gap-1.5 ${
                        isActive 
                          ? "bg-emerald-600 border-emerald-500 text-white" 
                          : isInvoiceDarkMode 
                          ? "bg-zinc-850 border-zinc-800 text-zinc-455 hover:text-white" 
                          : "bg-zinc-50 border-zinc-200 text-zinc-650 hover:bg-zinc-100"
                      }`}
                    >
                      <Store className="w-3 h-3 text-emerald-500" />
                      <span className="truncate max-w-[120px]">{vendor}</span>
                      <span className={`text-[8px] font-extrabold px-1 rounded-sm leading-none ${
                        isActive ? "bg-white/20 text-white" : "bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                      }`}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* List drafts scroll window */}
        <div className="max-h-[380px] overflow-y-auto space-y-4 pr-1 scrollbar-thin">
          {filteredDrafts.length === 0 ? (
            <div className="text-center py-8 bg-zinc-50/40 dark:bg-zinc-950/40 rounded-xl border border-dashed border-zinc-200/60 dark:border-zinc-850">
              <Info className="w-5 h-5 text-zinc-400 mx-auto mb-1.5" />
              <p className="text-[10px] text-zinc-400 font-black uppercase tracking-wider">Tidak Ada Draft Nota</p>
              <p className="text-[9px] text-zinc-400 mt-0.5">Sesuaikan filter atau buat draft nota baru.</p>
            </div>
          ) : (
            (() => {
              // Group drafts by vendorName
              const grouped = filteredDrafts.reduce<Record<string, InvoiceData[]>>((acc, d) => {
                const vendorKey = d.vendorName || "NOMADEN APPAREL";
                if (!acc[vendorKey]) {
                  acc[vendorKey] = [];
                }
                acc[vendorKey].push(d);
                return acc;
              }, {});

              // Sort store names
              const sortedStoreNames = Object.keys(grouped).sort((a, b) => {
                if (a === "NOMADEN APPAREL") return -1;
                if (b === "NOMADEN APPAREL") return 1;
                return a.localeCompare(b);
              });

              return sortedStoreNames.map(storeName => {
                const vendorDrafts = grouped[storeName];
                return (
                  <div key={storeName} className="space-y-2.5 pb-4 border-b last:border-0 border-zinc-200/60 dark:border-zinc-800/80">
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-zinc-100/85 dark:bg-zinc-850 border border-zinc-200/50 dark:border-zinc-800 w-fit select-none">
                      <Store className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="text-[10px] font-black uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
                        {storeName} <span className="text-emerald-500 font-bold">({vendorDrafts.length})</span>
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {vendorDrafts.map(draft => {
                        const isActive = draft.id === selectedDraftId;
                        const itemQuantity = draft.items.reduce((acc, c) => acc + c.qty, 0);
                        const draftFinalPrice = draft.items.reduce((acc, c) => acc + (c.qty * c.price), 0) + draft.shippingFee - draft.discount;
                        
                        return (
                          <div
                            key={draft.id}
                            onClick={() => handleSelectDraft(draft)}
                            className={`p-4 rounded-xl border cursor-pointer transition-all flex justify-between items-center ${
                              isActive 
                                ? "bg-emerald-50/50 border-emerald-300 ring-1 ring-emerald-300 dark:bg-emerald-950/20 dark:border-emerald-800 dark:ring-emerald-950/20"
                                : isInvoiceDarkMode 
                                ? "bg-zinc-950 border-zinc-850 hover:bg-zinc-900" 
                                : "bg-zinc-50/50 border-zinc-200 hover:bg-zinc-100/60"
                            }`}
                          >
                            <div className="space-y-1 flex-1 min-w-0 pr-2">
                              <div className="flex items-center gap-1.5">
                                <span className={`text-[11px] font-mono font-black truncate uppercase ${
                                  isActive ? "text-emerald-600 dark:text-emerald-400" : "text-black dark:text-white"
                                }`}>
                                  {draft.invoiceNumber}
                                </span>
                                
                                {/* Payment badge status */}
                                <span className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded leading-none ${
                                  draft.status === "Lunas" 
                                    ? "bg-emerald-100 text-emerald-800" 
                                    : draft.status === "DP" 
                                    ? "bg-amber-100 text-amber-800" 
                                    : "bg-rose-100 text-rose-800"
                                }`}>
                                  {draft.status}
                                </span>
                              </div>

                              <p className="text-[10px] font-bold text-zinc-500 truncate">
                                {draft.customerName || "Tanpa Nama"} • {draft.customerTeam || "Personal"}
                              </p>
                              
                              <p className="text-[9px] text-zinc-400 font-mono">
                                {draft.dateStr} • {itemQuantity} Pcs jersey • {formatRupiah(draftFinalPrice)}
                              </p>
                            </div>

                            {/* Side actions */}
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); handleDuplicateDraft(draft); }}
                                className="p-1.5 rounded-lg bg-zinc-200/50 hover:bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 hover:text-zinc-900"
                                title="Duplikasi draft nota"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              
                              <button
                                type="button"
                                onClick={(e) => handleDeleteDraft(draft.id, e)}
                                className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-500 dark:bg-rose-950/20 dark:hover:bg-rose-950/50 dark:text-rose-400"
                                title="Hapus draft nota"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              });
            })()
          )}
        </div>
      </div>

      {/* LIGHTBOX MODAL */}
      <AnimatePresence>
        {lightboxIndex !== null && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-6"
            onClick={() => setLightboxIndex(null)}
          >
            <button 
              type="button"
              className="absolute top-6 right-6 p-2 bg-zinc-900 text-white rounded-full hover:bg-zinc-850 cursor-pointer"
              onClick={() => setLightboxIndex(null)}
            >
              <X className="w-6 h-6" />
            </button>
            
            <img 
              src={invoice.mockupImages[lightboxIndex]} 
              alt="Mockup lightbox enlarge view" 
              className="max-h-5/6 max-w-full object-contain rounded-xl shadow-2xl" 
              referrerPolicy="no-referrer"
            />
            
            <p className="text-white text-xs mt-4 font-bold font-sans">
              Gambar ke-{lightboxIndex + 1} dari {invoice.mockupImages.length} • {invoice.coverImageIndex === lightboxIndex ? "★ COVER NOTA UTAMA" : "FOTO MOCKUP"}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CUSTOM CONFIRMATION DELETE DRAFT MODAL */}
      <AnimatePresence>
        {draftIdToDelete !== null && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`w-full max-w-sm rounded-2xl shadow-2xl p-6 border ${
                isInvoiceDarkMode 
                  ? "bg-zinc-900 border-zinc-800 text-white" 
                  : "bg-white border-zinc-250 text-zinc-950"
              }`}
            >
              <div className="flex flex-col items-center text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-950/40 flex items-center justify-center text-rose-600 dark:text-rose-400">
                  <Trash2 className="w-6 h-6" />
                </div>
                
                <div className="space-y-1">
                  <h3 className="text-xs font-black uppercase tracking-wider">Hapus Draft Nota?</h3>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed font-medium">
                    Tindakan ini tidak bisa dibatalkan. Apakah Anda yakin ingin menghapus draft nota ini dari arsip?
                  </p>
                </div>

                <div className="flex items-center gap-2.5 w-full pt-2">
                  <button
                    type="button"
                    onClick={() => setDraftIdToDelete(null)}
                    className={`flex-1 py-2 text-[10px] font-black uppercase tracking-wider rounded-xl border cursor-pointer transition-all ${
                      isInvoiceDarkMode 
                        ? "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white" 
                        : "bg-zinc-50 border-zinc-200 text-zinc-650 hover:bg-zinc-100"
                    }`}
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={confirmDeleteDraft}
                    className="flex-1 py-2 text-[10px] font-black uppercase tracking-wider bg-rose-600 hover:bg-rose-500 text-white rounded-xl cursor-pointer transition-all"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
