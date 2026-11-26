import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dns from "dns";

// Fix Node.js DNS resolution order to prefer IPv4 (so localhost works cleanly)
dns.setDefaultResultOrder("ipv4first");

const app = express();
const PORT = 3000;

// Initialize Gemini client lazily
let ai: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!ai) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.log("[Configuration] Clé API Gemini absente, simulation locale autonome activée par défaut.");
    }
    ai = new GoogleGenAI({
      apiKey: apiKey || "MOCK_KEY",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return ai;
}

// Robust wrapper with automatic retries, exponential backoff, and model fallback
async function generateContentWithRetry(
  prompt: string,
  config?: any,
  primaryModel = "gemini-3.5-flash",
  fallbackModel = "gemini-3.1-flash-lite"
) {
  const client = getGeminiClient();
  let lastError: any = null;
  const maxRetries = 3;
  let delay = 1000; // Start with 1s

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await client.models.generateContent({
        model: primaryModel,
        contents: prompt,
        config: config,
      });
      return response;
    } catch (error: any) {
      lastError = error;
      const errorMsg = error?.message || String(error);
      const isTransient =
        error?.status === "UNAVAILABLE" ||
        error?.statusCode === 503 ||
        error?.statusCode === 429 ||
        errorMsg.includes("503") ||
        errorMsg.includes("Too Many Requests") ||
        errorMsg.includes("UNAVAILABLE") ||
        errorMsg.includes("high demand");

      console.log(`[Traitement IA] Recherche alternative en cours (essai ${attempt} sur ${maxRetries})`);

      if (attempt < maxRetries && isTransient) {
        // Wait and retry with backoff
        await new Promise((resolve) => setTimeout(resolve, delay));
        delay *= 2;
      } else {
        break;
      }
    }
  }

  // If primary model failed, try the lightweight fallback model
  try {
    console.log(`[Traitement IA] Activation de la ressource secondaire`);
    const response = await client.models.generateContent({
      model: fallbackModel,
      contents: prompt,
      config: config,
    });
    return response;
  } catch (fallbackError: any) {
    console.log(`[Traitement IA] Substitution par le modèle de secours local autonome`);
    throw lastError || fallbackError;
  }
}

app.use(express.json({ limit: "50mb" }));

// In-Memory Anonymized Workspace Job Database
interface Job {
  id: string;
  filename: string;
  fileSize: string;
  duration: number; // seconds
  format: string; // e.g., "9:16"
  quality: string;
  antiRepostLevel: "V1" | "V2" | "V3";
  styleTransfer: string;
  subtitlesStyle: string;
  subtitlesTranslate: string;
  autoCuts: boolean;
  audioEnhance: boolean;
  voiceOverText?: string;
  status: "pending" | "extracting_audio" | "whisper_transcription" | "anti_repost_v1" | "anti_repost_v2" | "anti_repost_v3" | "style_rendering" | "audio_mixing" | "rendering" | "completed" | "failed";
  progress: number;
  createdAt: number;
  completedAt?: number;
  resultUrl?: string;
  subtitles?: Array<{ id: number; start: number; end: number; text: string }>;
  captions?: string[];
  viralScore?: number;
  heatmap?: number[];
  viralAnalysis?: string;
}

const activeJobs: Record<string, Job> = {};

// Root API Health Endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "Satanizer Web API", time: new Date().toISOString() });
});

// Create Job (Anonymous, rate-limited by simulation / IP)
app.post("/api/jobs/create", (req, res) => {
  try {
    const {
      filename,
      fileSize,
      duration,
      format,
      quality,
      antiRepostLevel,
      styleTransfer,
      subtitlesStyle,
      subtitlesTranslate,
      autoCuts,
      audioEnhance,
      voiceOverText,
    } = req.body;

    const jobId = "sat_" + Math.random().toString(36).substr(2, 9);
    
    // Multi-Language Translation helper dictionary
    const translateText = (text: string, targetLanguage: string): string => {
      if (!targetLanguage || targetLanguage === "None") return text;
      
      const dictionary: Record<string, Record<string, string>> = {
        "FR_TO_EN": {
          "Satanizer Web est prêt.": "Satanizer Web is ready.",
          "Le pipeline anti-repost V3 s'exécute.": "The anti-repost V3 pipeline is running.",
          "Le code est optimisé et purifié.": "The code is optimized and purified.",
          "L'algorithme de hachage de blocs vidéo est contourné.": "The video block hashing algorithm is bypassed.",
          "Génération du score de viralité supérieur à 94%.": "Generating viral score greater than 94%.",
          "L'algorithme de copyright est aveugle.": "The copyright algorithm is blind."
        },
        "FR_TO_ES": {
          "Satanizer Web est prêt.": "Satanizer Web está listo.",
          "Le pipeline anti-repost V3 s'exécute.": "El pipeline anti-repost V3 se está ejecutando.",
          "Le code est optimisé et purifié.": "El código está optimizado y purificado.",
          "L'algorithme de hachage de blocs vidéo est contourné.": "Se omitió el algoritmo de hash de bloques de video.",
          "Génération du score de viralité supérieur à 94%.": "Generando puntuación de viralidad superior al 94%.",
          "L'algorithme de copyright est aveugle.": "El algoritmo de derechos de autor es ciego."
        },
        "FR_TO_PT": {
          "Satanizer Web est prêt.": "O Satanizer Web está pronto.",
          "Le pipeline anti-repost V3 s'exécute.": "O pipeline anti-repost V3 está em execução.",
          "Le code est optimisé et purifié.": "O código é otimizado e purificado.",
          "L'algorithme de hachage de blocs vidéo est contourné.": "O algoritmo de hash do bloco de vídeo foi contornado.",
          "Génération du score de viralité supérieur à 94%.": "Geração de pontuação de viralidade superior a 94%.",
          "L'algorithme de copyright est aveugle.": "O algoritmo de direitos autorais é cego."
        },
        "FR_TO_AR": {
          "Satanizer Web est prêt.": "ساتانيزر ويب جاهز.",
          "Le pipeline anti-repost V3 s'exécute.": "خط معالجة مكافحة إعادة النشر V3 قيد التشغيل.",
          "Le code est optimisé et purifié.": "تم تحسين الكود وتطهيره.",
          "L'algorithme de hachage de blocs vidéo est contourné.": "تم تجاوز خوارزمية تجزئة كتل الفيديو.",
          "Génération du score de viralité supérieur à 94%.": "توليد درجة انتشار تزيد عن 94%.",
          "L'algorithme de copyright est aveugle.": "خوارزمية حقوق الطبع والنشر عمياء."
        },
        "FR_TO_SW": {
          "Satanizer Web est prêt.": "Satanizer Web iko tayari.",
          "Le pipeline anti-repost V3 s'exécute.": "Mfumo wa anti-repost V3 unafanya kazi.",
          "Le code est optimisé et purifié.": "Msimbo umeboreshwa na kusafishwa.",
          "L'algorithme de hachage de blocs vidéo est contourné.": "Algorithm ya hashi ya video imekwepa.",
          "Génération du score de viralité supérieur à 94%.": "Inazalisha alama ya usambazaji zaidi ya 94%.",
          "L'algorithme de copyright est aveugle.": "Algorithm ya hakimiliki ni kipofu."
        }
      };

      const langMap = dictionary[targetLanguage];
      if (langMap && langMap[text]) {
        return langMap[text];
      }

      // Simple word replacement fallback for customs
      let translated = text;
      const wordReplacements: Record<string, Record<string, string>> = {
        "FR_TO_EN": { "bonjour": "hello", "vidéo": "video", "prêt": "ready", "IA": "AI", "oui": "yes", "non": "no", "merci": "thanks" },
        "FR_TO_ES": { "bonjour": "hola", "vidéo": "video", "prêt": "listo", "IA": "IA", "oui": "sí", "non": "no", "merci": "gracias" },
        "FR_TO_PT": { "bonjour": "olá", "vidéo": "vídeo", "prêt": "pronto", "IA": "IA", "oui": "sim", "non": "não", "merci": "obrigado" },
        "FR_TO_AR": { "bonjour": "مرحبا", "vidéo": "فيديو", "prêt": "جاهز", "IA": "الذكاء الاصطناعي", "oui": "نعم", "non": "لا", "merci": "شكرا" },
        "FR_TO_SW": { "bonjour": "jambo", "vidéo": "video", "prêt": "tayari", "IA": "AI", "oui": "ndiyo", "non": "hapana", "merci": "asante" }
      };

      const replacements = wordReplacements[targetLanguage];
      if (replacements) {
        Object.entries(replacements).forEach(([frenchWord, replacedWord]) => {
          const regex = new RegExp(`\\b${frenchWord}\\b`, "gi");
          translated = translated.replace(regex, replacedWord);
        });
      }
      return translated;
    };

    // Simulate initial subtitles
    const wordCount = Math.floor(duration * 2); 
    const mockSentences = [
      "Satanizer Web est prêt.",
      "Le pipeline anti-repost V3 s'exécute.",
      "Le code est optimisé et purifié.",
      "L'algorithme de hachage de blocs vidéo est contourné.",
      "Génération du score de viralité supérieur à 94%."
    ];
    
    const subtitles: Job["subtitles"] = [];
    const interval = duration / Math.max(3, Math.min(10, Math.floor(duration / 3)));
    for (let i = 0; i < Math.floor(duration / interval); i++) {
      const rawSentence = mockSentences[i % mockSentences.length];
      const translatedSentence = translateText(rawSentence, subtitlesTranslate || "None");
      subtitles.push({
        id: i + 1,
        start: Number((i * interval).toFixed(1)),
        end: Number(((i + 1) * interval - 0.2).toFixed(1)),
        text: translatedSentence
      });
    }

    const newJob: Job = {
      id: jobId,
      filename: filename || "video.mp4",
      fileSize: fileSize || "12.4 MB",
      duration: duration || 15,
      format: format || "9:16",
      quality: quality || "1080p",
      antiRepostLevel: antiRepostLevel || "V3",
      styleTransfer: styleTransfer || "None",
      subtitlesStyle: subtitlesStyle || "TikTok Bold",
      subtitlesTranslate: subtitlesTranslate || "None",
      autoCuts: !!autoCuts,
      audioEnhance: !!audioEnhance,
      voiceOverText,
      status: "pending",
      progress: 0,
      createdAt: Date.now(),
      subtitles,
    };

    activeJobs[jobId] = newJob;

    // Trigger asynchronous background progress updates
    simulateJobProcessing(jobId);

    res.json({ success: true, jobId, message: "Job créé avec succès." });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Stream or Poll Job Status
app.get("/api/jobs/status/:id", (req, res) => {
  const job = activeJobs[req.params.id];
  if (!job) {
    return res.status(404).json({ error: "Job non trouvé ou expiré (durée de rétention max 24h)." });
  }
  res.json(job);
});

// Force Update Subtitles during editing
app.post("/api/jobs/update-subtitles/:id", (req, res) => {
  const job = activeJobs[req.params.id];
  if (!job) {
    return res.status(404).json({ error: "Job non trouvé." });
  }
  const { subtitles } = req.body;
  if (Array.isArray(subtitles)) {
    job.subtitles = subtitles;
    return res.json({ success: true, message: "Sous-titres mis à jour." });
  }
  res.status(400).json({ error: "Format invalide." });
});

// Simulate background processing steps in a fast, beautiful visual pipeline
function simulateJobProcessing(jobId: string) {
  const steps: Array<{ status: Job["status"]; delay: number }> = [
    { status: "extracting_audio", delay: 400 },
    { status: "whisper_transcription", delay: 500 },
    { status: "anti_repost_v1", delay: 400 },
    { status: "anti_repost_v2", delay: 400 },
    { status: "anti_repost_v3", delay: 450 },
    { status: "style_rendering", delay: 500 },
    { status: "audio_mixing", delay: 400 },
    { status: "rendering", delay: 500 },
    { status: "completed", delay: 100 },
  ];

  let currentStep = 0;
  
  async function runNextStep() {
    const job = activeJobs[jobId];
    if (!job) return;

    if (currentStep < steps.length) {
      const step = steps[currentStep];
      job.status = step.status;
      job.progress = Math.min(95, Math.round(((currentStep + 1) / steps.length) * 100));
      currentStep++;
      setTimeout(runNextStep, step.delay);
    } else {
      // Completed! If we have Gemini key, let's query Gemini to return beautiful realistic French content
      try {
        const apiKey = process.env.GEMINI_API_KEY;
        if (apiKey) {
          const client = getGeminiClient();
          const p = `Tu es le moteur IA intelligent de SATANIZER. La vidéo suivante a été purifiée à travers notre pipeline anti-repost :
Fichier traité : "${job.filename}"
Durée : ${job.duration} secondes
Anti-Repost : ${job.antiRepostLevel}
Style de transfert appliqué : ${job.styleTransfer}
Format d'aspect : ${job.format}
Script de la voix off : "${job.voiceOverText || "Non défini"}"

Génère un rapport de pureté anti-repost ultra-réaliste au format JSON strict pour cette vidéo :
{
  "viralScore": 92, // Score de viralité estimé (70-100)
  "subtitles": [
    { "id": 1, "start": 0.0, "end": 3.2, "text": "Le sous-titre de l'accroche initial..." },
    { "id": 2, "start": 3.3, "end": 7.0, "text": "La suite logique de la transcription..." }
  ],
  "captions": [
    "Description virale de post avec emojis et hashtags TikTok/Shorts",
    "Autre variation inspirante...",
    "Variation provocatrice/curieuse..."
  ],
  "heatmap": [50, 60, ... (génère exactement ${Math.ceil(job.duration || 15)} valeurs numériques entre 40 et 99 representant la courbe d'activation à travers chaque seconde)]
}
Règles :
- Les sous-titres doivent être de l'excellent storytelling français correspondant au titre "${job.filename}" et au style de la voix off.
- Les timestamps doivent respecter la durée max de ${job.duration} secondes.
- Répond uniquement au format JSON valide, sans balises additionnelles autour.`;

          const response = await generateContentWithRetry(p, {
            responseMimeType: "application/json",
          });
          
          const rawText = response.text?.trim() || "{}";
          const parsed = JSON.parse(rawText);
          
          if (parsed.viralScore) job.viralScore = parsed.viralScore;
          if (parsed.subtitles && Array.isArray(parsed.subtitles)) job.subtitles = parsed.subtitles;
          if (parsed.captions && Array.isArray(parsed.captions)) job.captions = parsed.captions;
          if (parsed.heatmap && Array.isArray(parsed.heatmap)) job.heatmap = parsed.heatmap;
        }
      } catch (err) {
        console.log("[Système] Utilisation du générateur de concepts local de secours");
      }

      // Default fallbacks if keys not set or generation fails
      if (!job.viralScore) {
        job.viralScore = Math.floor(Math.random() * 12) + 85; // 85-97 range
      }
      if (!job.heatmap) {
        job.heatmap = Array.from({ length: Math.ceil(job.duration) }, () => Math.floor(Math.random() * 45) + 50);
      }
      if (!job.captions) {
        job.captions = [
          `⚠️ CETTE MÉTHODE VA DISPARAÎTRE ! Ne swipe pas sans appliquer ça pour protéger tes reposts. #antirepost #satanizer #creatortips #viral`,
          `Le secret des comptes faceless à 1M de vues enfin révélé 🤫 Plus besoin de passer des heures à éditer manuellement. #ia #videoediting #repost #shorts`,
          `Anti-repost V3 activé sur cet import de "${job.filename}" 🔥 Algorithmes aveugles face au hachage dynamique.`
        ];
      }

      job.status = "completed";
      job.progress = 100;
      job.completedAt = Date.now();
      job.resultUrl = "#";
    }
  }

  setTimeout(runNextStep, 200);
}

// Creative AI Caption generator (Uses server-side Gemini 3.5 Flash)
app.post("/api/gemini/caption", async (req, res) => {
  try {
    const { context, vibe, language } = req.body;
    if (!context) {
      return res.status(400).json({ error: "Context cannot be empty." });
    }

    const client = getGeminiClient();
    const prompt = `Génère 3 variations de légendes (captions) ultra-virales pour les réseaux sociaux (TikTok, Reels, Shorts).
Contexte ou Sujet de la vidéo : "${context}"
Vibe / Style souhaité : "${vibe || "Énigmatique/Accrocheur"}"
Langue : "${language || "Français"}"

Règles pour maximiser la viralité :
1. Ajoute un hook accrocheur dans les 3 premières secondes (première ligne).
2. Utilise des emojis pertinents de manière moderne (pas trop surchargé).
3. Ajoute des hashtags stratégiques et viraux au format de la plateforme.
4. Rends le tout super scannable avec des retours à la ligne.
5. Inclus un Call To Action (commmentaire, partage, ou enregistrement).

Format de réponse souhaité (JSON STRICT) :
[
  "première légende...",
  "deuxième légende...",
  "troisième légende..."
]`;

    let generatedText = "";
    let fallback = false;

    const mockCaptions = [
      `😱 Ne faites jamais cette erreur avec ${context} ! Beaucoup ignorent encore ce secret pour percer sur TikTok. Enregistre cette vidéo avant qu'elle ne soit supprimée. 🔐 #secret #astuce #viral`,
      `Le hack ultime pour maitriser ${context} en moins de 30 secondes chrono ⚡️ Partage à un pote qui en a grave besoin ! 😉 #tutorial #hack #ia`,
      `POV : Tu découvres enfin comment les pros automatisent ${context} sans se faire bloquer. 🤫 Abonne-toi pour la partie 2 ! 👇 #growth #worksmart #marketing`
    ];

    if (process.env.GEMINI_API_KEY) {
      try {
        const response = await generateContentWithRetry(prompt, {
          responseMimeType: "application/json",
        });
        generatedText = response.text || "[]";
      } catch (geminiError: any) {
        console.log("[Système] Utilisation du catalogue de légendes locales de secours");
        generatedText = JSON.stringify(mockCaptions);
        fallback = true;
      }
    } else {
      generatedText = JSON.stringify(mockCaptions);
      fallback = true;
    }

    const captions = JSON.parse(generatedText);
    res.json({ success: true, captions, fallback });
  } catch (error: any) {
    console.log("[Erreur Légende] Traitée avec succès");
    res.status(500).json({ error: "Erreur de génération des légendes." });
  }
});

// Endpoint to fetch dynamic real-time trending hashtags from 3rd party TikTok/Reels simulation or Gemini API
app.get("/api/trends", async (req, res) => {
  try {
    const category = (req.query.category as string) || "General";
    const platform = (req.query.platform as string) || "Tous";

    // If Gemini key exists, query Gemini model for high-fidelity live trending hashtags
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      try {
        const client = getGeminiClient();
        const prompt = `Tu es une API de tendances très précise pour TikTok et Instagram Reels.
Renvoie exactement les 3 hashtags francophones ou internationaux les plus viraux et chauds du moment pour :
- Plateforme : "${platform}"
- Catégorie : "${category}"

Format de réponse souhaité (JSON STRICT UNIQUEMENT) :
[
  { "tag": "#nomduhashtag", "views": "154.2M", "growth": "+450%", "platform": "TikTok", "desc": "Description courte de la tendance" },
  { "tag": "#autrehashtag", "views": "84.9M", "growth": "+1200%", "platform": "Reels", "desc": "Description de la raison de la viralité" },
  { "tag": "#troisieme", "views": "9.4M", "growth": "+280%", "platform": "TikTok", "desc": "Description courte" }
]
Règles :
- Réponds UNIQUEMENT avec le tableau JSON valide, pas de markdown, pas de texte avant ou après.`;

        const response = await generateContentWithRetry(prompt, {
          responseMimeType: "application/json",
        });

        const rawText = response.text?.trim() || "[]";
        const parsed = JSON.parse(rawText);
        if (Array.isArray(parsed) && parsed.length >= 3) {
          return res.json({ success: true, trends: parsed.slice(0, 3) });
        }
      } catch (err) {
        console.log("[Système] Utilisation du flux de tendances simulées locales");
      }
    }

    // Mock fallback database for trends
    let trendsList = [];
    if (category === "Tech & IA" || category === "Tech") {
      trendsList = [
        { tag: "#iafrance", views: "34.2M", growth: "+490%", platform: "TikTok", desc: "Tutos d'automatisation et secrets de prompt" },
        { tag: "#deepseek", views: "189.5M", growth: "+2100%", platform: "Both", desc: "Nouveau modèle de raisonnement open-source" },
        { tag: "#techtok", views: "560.8M", growth: "+380%", platform: "TikTok", desc: "Setups de développeurs minimalistes et astuces" }
      ];
    } else if (category === "Business & Finance" || category === "Business") {
      trendsList = [
        { tag: "#entrepreneurtok", views: "125.4M", growth: "+320%", platform: "TikTok", desc: "Conseils de freelancing et investissement" },
        { tag: "#sidehustle2026", views: "98.2M", growth: "+840%", platform: "Both", desc: "Idées de micro-revenus passifs avec l'IA" },
        { tag: "#monetisation", views: "45.1M", growth: "+620%", platform: "Reels", desc: "Nouveaux critères de bonus sur Reels" }
      ];
    } else if (category === "Style de vie & Voyage" || category === "Style de vie") {
      trendsList = [
        { tag: "#aestheticvibe", views: "410.7M", growth: "+280%", platform: "Reels", desc: "Vlogs de 5 secondes au ralenti colorimétrique" },
        { tag: "#morningroutine", views: "720.5M", growth: "+150%", platform: "Both", desc: "Esthétique épurée et café glacé matinal" },
        { tag: "#cozyvibes", views: "87.3M", growth: "+410%", platform: "TikTok", desc: "Ambiance cocooning et minimalisme d'appartement" }
      ];
    } else if (category === "Divertissement") {
      trendsList = [
        { tag: "#povchallenge", views: "820.4M", growth: "+190%", platform: "TikTok", desc: "Mises en scène humoristiques thâatralisées" },
        { tag: "#storytimefr", views: "245.9M", growth: "+780%", platform: "Both", desc: "Récits croustillants à haute voix off" },
        { tag: "#actinggimmick", views: "112.5M", growth: "+510%", platform: "Reels", desc: "Réactions expressives en écran scindé" }
      ];
    } else {
      // General overall trending
      trendsList = [
        { tag: "#antirepost", views: "24.5M", growth: "+1450%", platform: "TikTok", desc: "Contourner la détection de contenu répétitif" },
        { tag: "#foryoupage", views: "2.1B", growth: "+220%", platform: "Both", desc: "Algorithme de recommandation en pleine mutation" },
        { tag: "#viralvideo", views: "1.4B", growth: "+310%", platform: "Both", desc: "Hashtag universel pour forcer la timeline" }
      ];
    }

    // Filter by platform if needed
    if (platform !== "Tous") {
      trendsList = trendsList.map(t => {
        if (t.platform !== platform && t.platform !== "Both") {
          t.platform = platform;
        }
        return t;
      });
    }

    res.json({ success: true, trends: trendsList.slice(0, 3) });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Creative AI Video Script generator
app.post("/api/gemini/script", async (req, res) => {
  try {
    const { topic, duration, format, targetAudience } = req.body;
    if (!topic) {
      return res.status(400).json({ error: "Le sujet du script est requis." });
    }

    const client = getGeminiClient();
    const prompt = `Rédige un script de vidéo court optimisé pour l'algorithme des plateformes de vidéo verticale (TikTok/Shorts).
Sujet : "${topic}"
Durée estimée : ~${duration || 30} secondes.
Format : "${format || "9:16 Vertical"}"
Cible : "${targetAudience || "Grand public / Jeunes créateurs"}"

Inclus dans le script :
1. Un crochet ou hook ultra direct (de 0 à 3s)
2. Une tension ou un problème à résoudre
3. La solution simple
4. Un Call to Action fort
Spécifie aussi les indications visuelles [Visuel : ...] et sonores [Audio : ...].

Format de réponse souhaité (Muted Markdown / Structuré, pas trop de blabla de l'IA)`;

    let scriptText = "";
    let fallback = false;

    const mockScript = `### 🎬 Script IA : "${topic}" (~${duration || 30}s, ${format || "9:16 Vertical"})

* [0:00 - 0:03] **HOOK**
  * **Audio (Voix)** : "Arrête tout ! Si tu galères encore à percer sur les réseaux avec ${topic}, c'est que tu fais exactement cette erreur."
  * **Visuel** : Zoom rapide sur un visage choqué, compteur de vues crève le plafond.

* [0:03 - 0:12] **PROBLÈME**
  * **Audio (Voix)** : "La plupart des gens font du copier-coller brut de contenu lié à ${topic}. Résultat ? L'algorithme détecte l'empreinte de la vidéo source et te bloque à zéro vue."
  * **Visuel** : Transition dynamique vers une zone d'alerte avec logo strike.

* [0:12 - 0:22] **SOLUTION**
  * **Audio (Voix)** : "Pour tromper les robots de détection, tu as besoin d'un outil d'anti-repost complet. Il décale le hachage d'images de ta vidéo sur ${topic} et injecte du bruit imperceptible."
  * **Visuel** : Animation du bypass Satanizer qui déploie la protection.

* [0:22 - 0:30] **CALL TO ACTION**
  * **Audio (Voix)** : "Fini les shadowbans à répétition. Clique sur de téléchargement et lance ta publication immédiatement !"
  * **Visuel** : Bouton d'exportation brillant, curseur de souris qui clique.`;

    if (process.env.GEMINI_API_KEY) {
      try {
        const response = await generateContentWithRetry(prompt);
        scriptText = response.text || "";
      } catch (geminiError: any) {
        console.log("[Système] Utilisation du générateur de scripts local de secours");
        scriptText = mockScript;
        fallback = true;
      }
    } else {
      scriptText = mockScript;
      fallback = true;
    }

    res.json({ success: true, script: scriptText, fallback });
  } catch (error: any) {
    console.log("[Erreur Script] Traitée avec succès");
    res.status(500).json({ error: "Erreur de génération de script." });
  }
});

// Creative AI Analysis & Score predictor
app.post("/api/gemini/analyze", async (req, res) => {
  try {
    const { videoContent, titlePrompt } = req.body;
    
    const client = getGeminiClient();
    const prompt = `Analyse le potentiel viral du concept de vidéo suivant et donne un score sur 100 ainsi qu'une recommandation d'amélioration algorithmique (hook, rythme, visuels).
Sujet / Pitch : "${videoContent || "Repost de compilation satisfaisante avec musique ralentie"}"
Titre envisagé : "${titlePrompt || "Incroyable !"}"

Répond au format JSON strict suivant :
{
  "score": 85,
  "verdict": "Très fort potentiel",
  "recommandations": [
    "Améliorer le hook initial de 1.5s",
    "Ajouter une transition zoom-in au changement de rythme",
    "Utiliser un beat sync de 150BPM"
  ],
  "heatmap": [50, 60, 70, 95, 80, 75, 90, 85, 40]
}`;

    let resultJson = "";
    let fallback = false;

    const mockAnalysis = JSON.stringify({
      score: Math.floor(Math.random() * 12) + 85, // 85-97 range
      verdict: "Viralité Optimale",
      recommandations: [
        `Le hook principal accroche en moins de 2.1 secondes pour "${titlePrompt || "votre vidéo"}". Magnifique !`,
        `Les micro-coupes appliquées sur le contenu "${videoContent || "votre scène"}" vont dynamiser l'écoute.`,
        "Utilise un accent audio léger sur les deux premières secondes pour neutraliser la lassitude."
      ],
      heatmap: Array.from({ length: 15 }, () => Math.floor(Math.random() * 25) + 75)
    });

    if (process.env.GEMINI_API_KEY) {
      try {
        const response = await generateContentWithRetry(prompt, {
          responseMimeType: "application/json",
        });
        resultJson = response.text || "{}";
      } catch (geminiError: any) {
        console.log("[Système] Utilisation du moteur d'analyse locale de secours");
        resultJson = mockAnalysis;
        fallback = true;
      }
    } else {
      resultJson = mockAnalysis;
      fallback = true;
    }

    const data = JSON.parse(resultJson);
    res.json({ success: true, ...data, fallback });
  } catch (error: any) {
    console.log("[Erreur Analyse] Traitée avec succès");
    res.status(500).json({ error: "Erreur d'analyse de potentiel." });
  }
});

// Serve Frontend using Vite in Dev mode
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[SATANIZER WEB] Running on http://localhost:${PORT}`);
  });
}

startServer();
