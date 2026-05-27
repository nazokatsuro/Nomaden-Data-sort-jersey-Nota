import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Instagram, X, Heart, Sparkles, ExternalLink, ShieldCheck } from "lucide-react";

interface InstagramModalProps {
  onClose?: () => void;
}

export function InstagramModal({ onClose }: InstagramModalProps) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      const dismissedAt = localStorage.getItem("nomaden_insta_dismissed_at");
      if (!dismissedAt) {
        // First time entering site, show after a tiny delay for premium flow entrance
        const timer = setTimeout(() => setIsOpen(true), 1200);
        return () => clearTimeout(timer);
      } else {
        const dismissedTime = parseInt(dismissedAt, 10);
        const currentTime = Date.now();
        const sevenDaysMs = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds

        if (currentTime - dismissedTime > sevenDaysMs) {
          const timer = setTimeout(() => setIsOpen(true), 1200);
          return () => clearTimeout(timer);
        }
      }
    } catch (e) {
      console.error("Local storage error in Instagram modal key check:", e);
      // Fallback: show modal
      setIsOpen(true);
    }
  }, []);

  const handleDismiss = () => {
    try {
      localStorage.setItem("nomaden_insta_dismissed_at", Date.now().toString());
    } catch (e) {
      console.error("Failed to save preference to localStorage:", e);
    }
    setIsOpen(false);
    if (onClose) onClose();
  };

  const handleFollowClick = () => {
    // Standard window open pattern but wrapped safely
    window.open("https://www.instagram.com/nomadenapparel/", "_blank", "noopener,noreferrer");
    handleDismiss();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto" id="instagram-popup-root">
          
          {/* Backdrop blur overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleDismiss}
            className="fixed inset-0 bg-zinc-950/80 backdrop-blur-md cursor-pointer"
            id="instagram-backdrop-overlay"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ type: "spring", damping: 25, stiffness: 180 }}
            className="relative w-full max-w-md bg-zinc-950/95 text-white rounded-3xl border border-zinc-800/80 p-6 md:p-8 shadow-[0_20px_50px_rgba(16,185,129,0.15)] overflow-hidden z-10 font-sans"
            id="instagram-modal-card"
          >
            
            {/* Elegant sporty background lights/deco */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-emerald-500/10 blur-3xl rounded-full pointer-events-none" />
            <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-emerald-600/5 blur-2xl rounded-full pointer-events-none" />

            {/* Close Button Top Right */}
            <button
              id="instagram-popup-close-btn"
              onClick={handleDismiss}
              className="absolute top-4 right-4 p-2 text-zinc-400 hover:text-white bg-zinc-900/60 hover:bg-zinc-800/80 border border-zinc-800/50 rounded-full transition-all cursor-pointer"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Main Content Area */}
            <div className="relative flex flex-col items-center text-center space-y-6">
              
              {/* Pulsing Instagram Logo & Badge Glow */}
              <div className="relative flex items-center justify-center">
                <div className="absolute inset-0 bg-emerald-500/25 blur-xl rounded-full animate-pulse" />
                <div className="relative p-4.5 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl shadow-[0_0_20px_rgba(16,185,129,0.4)] border border-emerald-400/20 text-white">
                  <Instagram className="w-8 h-8" />
                </div>
                
                {/* Floating Deco Badges */}
                <span className="absolute -top-1.5 -right-1.5 p-1 bg-zinc-900 rounded-md border border-zinc-800 text-[10px] text-emerald-400 font-extrabold flex items-center gap-0.5 shadow-md">
                  <Sparkles className="w-2.5 h-2.5" />
                  SaaS
                </span>
              </div>

              {/* Title & Badge */}
              <div className="space-y-2">
                <h3 className="text-xl md:text-2xl font-black font-display tracking-tight text-white uppercase bg-gradient-to-r from-white via-zinc-100 to-emerald-400 bg-clip-text text-transparent">
                  Follow Instagram Nomaden Apparel
                </h3>
                
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-950/60 text-emerald-400 border border-emerald-800/40 rounded-full text-xs font-bold shadow-inner">
                  <Instagram className="w-3.5 h-3.5 text-emerald-400" />
                  <span>@nomadenapparel</span>
                </div>
              </div>

              {/* Subtitle description */}
              <p className="text-xs md:text-sm text-zinc-400 font-medium leading-relaxed max-w-sm">
                Dapatkan update jersey terbaru, promo printing, inspirasi desain, dan info produksi terbaru langsung dari Instagram kami.
              </p>

              {/* Action Buttons Grid */}
              <div className="w-full space-y-3 pt-2">
                
                {/* Primary: Follow Instagram */}
                <button
                  id="instagram-action-follow-btn"
                  onClick={handleFollowClick}
                  className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl text-xs font-extrabold shadow-md tracking-wider text-black bg-white hover:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all select-none cursor-pointer border border-white hover:border-emerald-400 uppercase font-display active:scale-[0.98] group"
                >
                  <Instagram className="w-4 h-4 stroke-[2.5px]" />
                  Follow Instagram
                  <ExternalLink className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 transition-opacity ml-1" />
                </button>

                {/* Secondary: Lanjut ke Website */}
                <button
                  id="instagram-action-continue-btn"
                  onClick={handleDismiss}
                  className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-2xl text-xs font-bold text-zinc-400 hover:text-white hover:bg-zinc-900/60 border border-zinc-800/65 hover:border-zinc-700 focus:outline-none transition-all cursor-pointer uppercase active:scale-[0.98]"
                >
                  Lanjut ke Website
                </button>

              </div>

              {/* Support Footnote */}
              <div className="flex items-center gap-1 text-[11px] text-zinc-500 font-medium pt-2 border-t border-zinc-900 w-full justify-center">
                <span>Support Nomaden Apparel dengan follow Instagram kami</span>
                <Heart className="w-3 h-3 text-emerald-500 fill-emerald-500 animate-pulse shrink-0" />
              </div>

            </div>

          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
