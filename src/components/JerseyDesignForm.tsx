import React, { useState, useRef } from "react";
import { 
  Image as ImageIcon, 
  UploadCloud, 
  Trash2, 
  Maximize2, 
  ChevronLeft, 
  ChevronRight, 
  Star, 
  Sparkles, 
  Info,
  Layers,
  HelpCircle,
  X
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { SPKConfig } from "../types";

interface JerseyDesignFormProps {
  spkConfig: SPKConfig;
  setSpkConfig: React.Dispatch<React.SetStateAction<SPKConfig>>;
}

export function JerseyDesignForm({ spkConfig, setSpkConfig }: JerseyDesignFormProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [activeLightboxImage, setActiveLightboxImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto compress and rename utility
  const processAndCompressFile = (file: File) => {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          // Max canvas size for PDF reference is 500px, keeping quality great but file size ultra small (usually ~20-50KB instead of 5MB!)
          const maxDim = 500;
          let width = img.width;
          let height = img.height;

          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(e.target?.result as string);
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);
          
          // Export as compressed JPEG
          const dataURL = canvas.toDataURL("image/jpeg", 0.75);
          resolve(dataURL);
        };
        img.onerror = () => reject(new Error("Gagal membaca file gambar"));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error("Gagal membaca data file"));
      reader.readAsDataURL(file);
    });
  };

  const handleFiles = async (files: FileList) => {
    const imagesToProcess = Array.from(files).filter(file => 
      file.type.startsWith("image/")
    );

    if (imagesToProcess.length === 0) return;

    // Check limit
    const currentCount = spkConfig.mockupImages?.length || 0;
    if (currentCount + imagesToProcess.length > 5) {
      alert("Maksimal 5 gambar mockup jersey dapat diupload.");
      return;
    }

    setCompressing(true);
    const compressedDataUrls: string[] = [];

    for (const file of imagesToProcess) {
      try {
        const result = await processAndCompressFile(file);
        compressedDataUrls.push(result);
      } catch (err) {
        console.error("Image processing failed:", err);
      }
    }

    const currentImages = spkConfig.mockupImages || [];
    setSpkConfig(prev => ({
      ...prev,
      mockupImages: [...currentImages, ...compressedDataUrls]
    }));
    setCompressing(false);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      await handleFiles(e.dataTransfer.files);
    }
  };

  const handleSelectFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      await handleFiles(e.target.files);
    }
  };

  const handleDeleteImage = (index: number) => {
    const current = [...(spkConfig.mockupImages || [])];
    current.splice(index, 1);
    setSpkConfig(prev => ({
      ...prev,
      mockupImages: current
    }));
  };

  // Reordering helpers (Shift Left / Right)
  const handleMoveImage = (index: number, direction: "left" | "right") => {
    const current = [...(spkConfig.mockupImages || [])];
    if (direction === "left" && index > 0) {
      const temp = current[index];
      current[index] = current[index - 1];
      current[index - 1] = temp;
    } else if (direction === "right" && index < current.length - 1) {
      const temp = current[index];
      current[index] = current[index + 1];
      current[index + 1] = temp;
    }
    setSpkConfig(prev => ({
      ...prev,
      mockupImages: current
    }));
  };

  // Set Main Image (move to index 0)
  const handleSetMain = (index: number) => {
    if (index === 0) return;
    const current = [...(spkConfig.mockupImages || [])];
    const target = current.splice(index, 1)[0];
    current.unshift(target); // insert at start
    setSpkConfig(prev => ({
      ...prev,
      mockupImages: current
    }));
  };

  const imagesList = spkConfig.mockupImages || [];

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-zinc-200/80 p-5 space-y-5 font-sans" id="jersey-design-section">
      
      {/* Title Header */}
      <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-emerald-50 rounded-lg text-emerald-600">
            <ImageIcon className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-zinc-950 font-display">
              Informasi Desain & Model Jersey
            </h2>
            <p className="text-[10px] text-zinc-400 font-medium">Mockup, bentuk kerah, dan variasi cetak</p>
          </div>
        </div>
        <span className="text-[10px] font-extrabold px-2 py-0.5 bg-emerald-950/10 text-emerald-600 border border-emerald-500/15 rounded-full uppercase tracking-wider">
          Spesifikasi
        </span>
      </div>

      <div className="space-y-4">
        
        {/* Mockup Upload Area */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-[10px] font-extrabold text-zinc-500 uppercase tracking-widest flex items-center gap-1">
              Upload Mockup Jersey <span className="text-zinc-400 font-medium font-mono text-[9px]">({imagesList.length}/5 Gambar)</span>:
            </label>
            {imagesList.length > 0 && (
              <button
                type="button"
                onClick={() => setSpkConfig(p => ({ ...p, mockupImages: [] }))}
                className="text-[10px] font-extrabold text-rose-500 hover:text-rose-600 uppercase tracking-wider transition-colors cursor-pointer"
              >
                Hapus Semua ({imagesList.length})
              </button>
            )}
          </div>

          {/* Drag & Drop Div */}
          <div
            id="mockup-dropzone"
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`relative flex flex-col items-center justify-center p-5 rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-200 group overflow-hidden ${
              isDragging 
                ? "border-emerald-500 bg-emerald-50/45" 
                : "border-zinc-200 hover:border-emerald-500 bg-zinc-50/50 hover:bg-white"
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleSelectFile}
              multiple
              accept="image/png, image/jpeg, image/webp"
              className="hidden"
            />

            <div className="text-center space-y-1.5 relative z-10">
              <div className="mx-auto w-10 h-10 bg-zinc-100 group-hover:bg-emerald-50 text-zinc-400 group-hover:text-emerald-500 rounded-full flex items-center justify-center transition-all duration-300 transform group-hover:scale-110">
                <UploadCloud className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-zinc-800 group-hover:text-emerald-600 transition-colors">
                  Klik untuk upload gambar atau drag & drop
                </span>
                <p className="text-[10px] text-zinc-500 font-medium mt-0.5">
                  Mendukung PNG, JPG, WEBP • Max 5 foto • Auto Kompres File SPK
                </p>
              </div>
            </div>

            {compressing && (
              <div className="absolute inset-0 bg-white/70 backdrop-blur-xs flex items-center justify-center gap-2 z-20">
                <span className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-[11px] font-bold text-emerald-700 animate-pulse">Mengompres gambar...</span>
              </div>
            )}
          </div>

          {/* Grid Preview Gallery */}
          {imagesList.length > 0 && (
            <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-5 gap-3 mt-3" id="mockups-gallery-grid">
              <AnimatePresence>
                {imagesList.map((src, index) => (
                  <motion.div 
                    key={src} // using src or other stable ID key to trigger exit transitions correctly on splice deletion
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.2 }}
                    className={`relative group bg-zinc-900 border rounded-xl overflow-hidden aspect-square flex items-center justify-center shadow-xs transition-shadow ${
                      index === 0 ? "border-emerald-500 ring-2 ring-emerald-500/20" : "border-zinc-200"
                    }`}
                  >
                    <img 
                      src={src} 
                      alt={`Mockup ${index + 1}`} 
                      className="w-full h-full object-cover select-none"
                      referrerPolicy="no-referrer"
                    />

                    {/* Badges */}
                    {index === 0 ? (
                      <span className="absolute top-1.5 left-1.5 px-2 py-0.5 bg-emerald-500 text-black font-black text-[8px] uppercase tracking-wide rounded shadow-md flex items-center gap-0.5 z-10 transition-all">
                        <Star className="w-2.5 h-2.5 fill-black" />
                        UTAMA
                      </span>
                    ) : (
                      <button
                        type="button"
                        aria-label="Atur sebagai utama"
                        onClick={() => handleSetMain(index)}
                        className="absolute top-1.5 left-1.5 opacity-0 group-hover:opacity-100 transition-opacity bg-zinc-950/85 hover:bg-emerald-500 hover:text-black border border-zinc-800 text-zinc-300 p-1 rounded text-[8px] font-semibold uppercase tracking-wider flex items-center gap-1 z-10 cursor-pointer"
                      >
                        Jadikan Utama
                      </button>
                    )}

                    {/* Dark hover layer & actions */}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-1.5 space-y-1 z-10">
                      
                      {/* Size reference / Name info */}
                      <span className="absolute top-1.5 right-1.5 font-mono text-[9px] text-zinc-300 font-bold bg-zinc-950/70 py-0.5 px-1.5 rounded-sm">
                        #{index + 1}
                      </span>

                      {/* Centered maximize button */}
                      <button
                        type="button"
                        onClick={() => setActiveLightboxImage(src)}
                        className="absolute inset-0 m-auto w-8 h-8 flex items-center justify-center bg-white/20 hover:bg-white text-zinc-200 hover:text-black rounded-full backdrop-blur-xs transition-colors cursor-pointer"
                        title="Zoom Preview"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>

                      {/* Bottom toolbar */}
                      <div className="flex items-center justify-between gap-1 w-full bg-zinc-950/90 rounded-lg p-1 border border-zinc-900">
                        {/* Left Reorder */}
                        <button
                          type="button"
                          onClick={() => handleMoveImage(index, "left")}
                          disabled={index === 0}
                          className="p-1 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                          title="Geser Kiri"
                        >
                          <ChevronLeft className="w-3 h-3" />
                        </button>

                        {/* Delete */}
                        <button
                          type="button"
                          onClick={() => handleDeleteImage(index)}
                          className="p-1 text-rose-450 hover:text-white hover:bg-rose-950 rounded cursor-pointer transition-all active:scale-95"
                          title="Hapus Mockup"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                        {/* Right Reorder */}
                        <button
                          type="button"
                          onClick={() => handleMoveImage(index, "right")}
                          disabled={index === imagesList.length - 1}
                          className="p-1 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                          title="Geser Kanan"
                        >
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </div>

                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Collar Selection with custom trigger */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-extrabold text-zinc-500 uppercase tracking-widest mb-1">
              Bentuk Kerah Jersey:
            </label>
            <select
              value={spkConfig.bentukKerah}
              onChange={(e) => setSpkConfig({ ...spkConfig, bentukKerah: e.target.value })}
              className="w-full text-xs p-2.5 border border-zinc-200 bg-zinc-50/50 rounded-xl text-zinc-800 font-semibold focus:ring-1 focus:ring-emerald-500 focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              <option value="O-Neck">O-Neck</option>
              <option value="V-Neck">V-Neck</option>
              <option value="Shanghai">Shanghai</option>
              <option value="Polo">Polo</option>
              <option value="Hoodie">Hoodie</option>
              <option value="Kerah Variasi">Kerah Variasi</option>
              <option value="Custom">Custom / Model Lainnya</option>
            </select>
          </div>

          {/* If Custom chosen, show write manual box */}
          {spkConfig.bentukKerah === "Custom" && (
            <div className="animate-in fade-in slide-in-from-top-1 duration-150">
              <label className="block text-[10px] font-extrabold text-amber-600 uppercase tracking-widest mb-1 flex items-center gap-1">
                Tulis Bentuk Kerah Manual:
              </label>
              <input
                type="text"
                value={spkConfig.customKerah || ""}
                onChange={(e) => setSpkConfig({ ...spkConfig, customKerah: e.target.value })}
                placeholder="Contoh: Kerah Rib Kancing 2, No-Neck, dll."
                className="w-full text-xs p-2.5 border border-amber-300 focus:border-emerald-500 rounded-xl text-zinc-800 font-semibold focus:ring-1 focus:ring-emerald-500 focus:outline-none bg-amber-50/15"
              />
            </div>
          )}
        </div>

        {/* Model Notes Area */}
        <div>
          <label className="block text-[10px] font-extrabold text-zinc-500 uppercase tracking-widest mb-1 flex items-center justify-between">
            <span>Catatan Spesifik Model / Variasi Baju:</span>
            <span className="text-[9px] text-zinc-400 lowercase font-medium">Bisa di-print ke PDF/Excel</span>
          </label>
          <textarea
            value={spkConfig.catatanModel || ""}
            onChange={(e) => setSpkConfig({ ...spkConfig, catatanModel: e.target.value })}
            rows={2}
            placeholder="Contoh: Lengan Pendek, Manset Elastic, Tanpa Hoodie..."
            className="w-full text-xs p-2.5 border border-zinc-200 rounded-xl text-zinc-700 font-medium focus:ring-1 focus:ring-emerald-500 focus:outline-none focus:border-emerald-500 bg-zinc-50/50 resize-y placeholder:text-zinc-400/70"
          />
        </div>

      </div>

      {/* Lightbox Popovers */}
      {activeLightboxImage && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-zinc-950/95 backdrop-blur-sm" id="image-lightbox-container">
          <div className="relative max-w-2xl w-full max-h-[85vh] flex items-center justify-center p-2">
            <button
              onClick={() => setActiveLightboxImage(null)}
              className="absolute -top-12 right-0 p-2.5 bg-zinc-900 border border-zinc-800 rounded-full text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              title="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={activeLightboxImage}
              alt="Mockup Jersey Zoom"
              className="max-w-full max-h-[80vh] md:max-h-[85vh] object-contain rounded-2xl border border-zinc-800 shadow-2xl"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>
      )}

    </div>
  );
}
