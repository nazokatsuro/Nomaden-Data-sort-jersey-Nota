import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Middleware to parse JSON
app.use(express.json({ limit: "5mb" }));

// Initialize Google GenAI if API key exists
const isGeminiEnabled = !!process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (isGeminiEnabled) {
  try {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("Gemini API client successfully initialized.");
  } catch (error) {
    console.error("Failed to initialize Gemini API client:", error);
  }
} else {
  console.warn("GEMINI_API_KEY is not set. AI capabilities will run on standard fallback parsing on the client side.");
}

// API: Parse Jersey Text endpoint
interface JerseyItem {
  name: string;
  number: string;
  size: string;
  notes: string;
}

app.post("/api/parse-jersey", async (req, res) => {
  const { rawText } = req.body;

  if (!rawText || typeof rawText !== "string") {
    return res.status(400).json({ error: "Saran teks mentah harus diisi dan valid." });
  }

  // If Gemini API is not initialized/enabled, returning an error let the frontend fallback gracefully
  if (!ai) {
    return res.status(400).json({ 
      error: "AI Parser saat ini dinonaktifkan (GEMINI_API_KEY belum diatur). Silakan gunakan Parser Otomatis Standar kami yang tangguh.",
      isKeyMissing: true 
    });
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Parse data pemesanan jersey sablon/bordir berikut menjadi format data JSON yang terstruktur dan rapih:\n\n${rawText}`,
      config: {
        systemInstruction: `Anda adalah pakar penata pesanan konveksi jersey Indonesia. Tugas Anda adalah memisah, menyortir, dan merapikan data pesanan jersey yang biasanya diperoleh dari obrolan WhatsApp yang berantakan, menjadi format JSON teratur berisi daftar pemain.

Setiap item pemain wajib berisi properti berikut:
- "name": Nama punggung pemain. Tulis nama dengan huruf rapi (kapital standar/Upper Case). Jika tidak ada nama pemain yang jelas di baris pemesan (biasanya hanya tertulis ukuran dan no punggung, contoh: "M (9)"), KOSONGKAN SAJA nama pemain tersebut (isi dengan string kosong ""). Jangan membuat nama-nama buatan atau placeholder. Jika murni baris kosong, abaikan.
- "number": Nomor punggung (string, contoh "10", "7", dll). Jika tidak ada nomor punggung, ganti dengan "-". Hilangkan simbol kurung jika ada di nomor.
- "size": Ukuran jersey, diseragamkan menjadi singkatan standar (S, M, L, XL, XXL, 3XL, 4XL, dst). Jika ukuran tertulis aneh seperti "L kiper", bersihkan ukurannya menjadi "L" dan masukkan "kiper" ke kolom "notes".
- "notes": Keterangan tambahan gratis jika disebutkan (contoh: "Kiper", "Lengan Panjang", "Lengan Pendek", "Model Celana Hitam"). Jika tidak ada catatan, isi dengan "".

Contoh masukan:
"1. Ronaldo - No 7 ukuran L (Lengan Panjang)
2. Messi - 10 M (Kiper)
3. 3XL no 9"

Contoh Keluaran JSON:
[
  {"name": "RONALDO", "number": "7", "size": "L", "notes": "Lengan Panjang"},
  {"name": "MESSI", "number": "10", "size": "M", "notes": "Kiper"},
  {"name": "", "number": "9", "size": "3XL", "notes": ""}
]`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING, description: "Nama pemain pada jersey" },
              number: { type: Type.STRING, description: "Nomor punggung pemain" },
              size: { type: Type.STRING, description: "Ukuran standar jersey (S/M/L/XL/dst)" },
              notes: { type: Type.STRING, description: "Catatan khusus seperti Kiper, Lengan Panjang, dll." }
            },
            required: ["name", "number", "size", "notes"]
          }
        }
      }
    });

    const parsedText = response.text || "[]";
    const jerseyList: JerseyItem[] = JSON.parse(parsedText);
    
    return res.json({ success: true, count: jerseyList.length, data: jerseyList });
  } catch (err: any) {
    console.error("Gemini API Error:", err);
    return res.status(500).json({ 
      error: `Gagal memproses AI Parser: ${err.message || 'Error tidak diketahui'}. Menggunakan parser cadangan otomatis.` 
    });
  }
});

// Configure Vite or Serve static assets
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite dev server middleware mounted.");
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log("Production static server route configured.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Nomaden Apparel server is fully running on http://localhost:${PORT}`);
  });
}

startServer();
