import React, { useState, useEffect, useRef, memo, lazy, Suspense } from "react";
import { 
  Video, 
  Upload, 
  Sparkles, 
  Sliders, 
  Music, 
  Layers, 
  BarChart, 
  Zap, 
  CheckCircle, 
  RefreshCw, 
  Languages, 
  Copy, 
  Volume2, 
  Cpu, 
  VolumeX, 
  Scissors, 
  Trash2, 
  Play, 
  Pause, 
  FileText, 
  Eye, 
  AlertTriangle, 
  Download, 
  Flame, 
  HelpCircle,
  Clock,
  Database,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Tv,
  Moon,
  Shield,
  Search
} from "lucide-react";

import { WaveformVisualizer } from "./components/WaveformVisualizer";
import { motion, AnimatePresence } from "motion/react";
import { NotificationSystem, ModalConfig, ToastConfig } from "./components/NotificationModal";
import { ExportService } from "./services/ExportService";
import { DbService } from "./services/DbService";

interface Subtitle {
  id: number;
  start: number;
  end: number;
  text: string;
}

interface LocalJob {
  id: string;
  filename: string;
  status: string;
  progress: number;
  viralScore?: number;
  createdAt: number;
  // Configuration options for reopening and duplicating historical items
  format?: string;
  quality?: string;
  antiRepostLevel?: "V1" | "V2" | "V3";
  styleTransfer?: string;
  subtitlesStyle?: string;
  subtitlesTranslate?: string;
  autoCuts?: boolean;
  audioEnhance?: boolean;
  trimStart?: number;
  trimEnd?: number;
  rotation?: string;
  speed?: string;
  reverseVideo?: boolean;
  cropStyle?: string;
  backgroundMode?: string;
  backgroundCustomColor?: string;
  denoiseTemporal?: boolean;
  stabilization?: boolean;
  colorCorrectionLut?: string;
  faceBrightness?: boolean;
  hdrContrast?: boolean;
  vocalCleaner?: string;
  audioLUFSTarget?: string;
  silenceThreshold?: number;
  backgroundMusic?: string;
  backgroundMusicVolume?: number;
  audioFade?: boolean;
  subtitlesFontSize?: string;
  subtitlesCapitalize?: boolean;
  subtitlesBackgroundOpacity?: number;
  subtitlesList?: Subtitle[];
}

// Lazy loaded secondary complex components
const TrendingFeed = lazy(() => import("./components/TrendingFeed"));

// Optimisation of repetitive list items with memoization
interface SubtitleItemProps {
  sub: Subtitle;
  isActive: boolean;
  onUpdateText: (id: number, text: string) => void;
  onDelete: (id: number) => void;
}

const SubtitleItem = memo(function SubtitleItem({ 
  sub, 
  isActive, 
  onUpdateText, 
  onDelete 
}: SubtitleItemProps) {
  return (
    <div 
      className={`p-2.5 rounded-xl border transition-all flex items-center gap-2 ${
        isActive 
          ? "bg-rose-950/20 border-rose-500/50 text-white" 
          : "bg-slate-950 border-slate-850 text-slate-200"
      }`}
    >
      <div className="bg-slate-900 px-2 py-1 rounded text-[10px] font-mono text-slate-400 shrink-0 select-none">
        {sub.start.toFixed(1)}s - {sub.end.toFixed(1)}s
      </div>
      
      <input 
        type="text" 
        value={sub.text}
        onChange={(e) => onUpdateText(sub.id, e.target.value)}
        className="flex-1 bg-transparent border-0 focus:ring-0 p-0 text-xs text-slate-200 placeholder:text-slate-700 font-medium focus:text-white"
      />

      <button 
        type="button"
        onClick={() => onDelete(sub.id)}
        title="Supprimer la frame"
        className="text-slate-500 hover:text-rose-500 p-1 cursor-pointer transition-colors"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
});

const playTheaterChime = (isEntering: boolean) => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    const now = ctx.currentTime;
    
    if (isEntering) {
      // Sleek ascending sci-fi chime
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.12); // G5
      
      gainNode.gain.setValueAtTime(0.05, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      
      osc.start(now);
      osc.stop(now + 0.16);
    } else {
      // Sleek descending sci-fi chime
      osc.type = "sine";
      osc.frequency.setValueAtTime(783.99, now); // G5
      osc.frequency.exponentialRampToValueAtTime(523.25, now + 0.12); // C5
      
      gainNode.gain.setValueAtTime(0.05, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      
      osc.start(now);
      osc.stop(now + 0.16);
    }
  } catch (error) {
    console.warn("Web Audio chime error:", error);
  }
};

export default function App() {
  // Application state
  const [selectedFile, setSelectedFile] = useState<{ name: string; size: string; type: string } | null>(null);
  const [videoSourceUrl, setVideoSourceUrl] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoOriginalRef = useRef<HTMLVideoElement>(null);
  const videoFullscreenRef = useRef<HTMLVideoElement>(null);
  const [duration, setDuration] = useState<number>(15);
  const [showAdvancedEditing, setShowAdvancedEditing] = useState<boolean>(false);
  const [showAdvancedAudio, setShowAdvancedAudio] = useState<boolean>(false);
  const [historySearchQuery, setHistorySearchQuery] = useState<string>("");
  const [historyFilterPreset, setHistoryFilterPreset] = useState<string>("all");
  const [targetFormat, setTargetFormat] = useState<string>(() => {
    return localStorage.getItem("sat_targetFormat") || "9:16";
  });
  const [quality, setQuality] = useState<string>(() => {
    return localStorage.getItem("sat_quality") || "1080p";
  });
  const [antiRepostLevel, setAntiRepostLevel] = useState<"V1" | "V2" | "V3">(() => {
    const val = localStorage.getItem("sat_antiRepostLevel");
    return (val === "V1" || val === "V2" || val === "V3") ? val : "V3";
  });
  const [styleTransfer, setStyleTransfer] = useState<string>(() => {
    return localStorage.getItem("sat_styleTransfer") || "Cyberpunk Neon";
  });
  const [subtitlesStyle, setSubtitlesStyle] = useState<string>(() => {
    return localStorage.getItem("sat_subtitlesStyle") || "TikTok Yellow Bold";
  });
  const [subtitlesTranslate, setSubtitlesTranslate] = useState<string>(() => {
    return localStorage.getItem("sat_subtitlesTranslate") || "None";
  });
  const [autoCuts, setAutoCuts] = useState<boolean>(() => {
    const val = localStorage.getItem("sat_autoCuts");
    return val !== null ? val === "true" : true;
  });
  const [audioEnhance, setAudioEnhance] = useState<boolean>(() => {
    const val = localStorage.getItem("sat_audioEnhance");
    return val !== null ? val === "true" : true;
  });

  // Autosave and Last Saved timestamp states
  const [autosaveActive, setAutosaveActive] = useState<boolean>(() => {
    const val = localStorage.getItem("sat_autosave_active");
    return val !== null ? val === "true" : true;
  });
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(() => {
    return localStorage.getItem("sat_last_saved_time") || null;
  });

  useEffect(() => {
    localStorage.setItem("sat_autosave_active", String(autosaveActive));
  }, [autosaveActive]);

  const [voiceOverText, setVoiceOverText] = useState<string>("");

  // Advanced Editing states
  const [trimStart, setTrimStart] = useState<number>(() => {
    const val = localStorage.getItem("sat_trimStart");
    return val !== null ? parseFloat(val) : 0;
  });
  const [trimEnd, setTrimEnd] = useState<number>(() => {
    const val = localStorage.getItem("sat_trimEnd");
    return val !== null ? parseFloat(val) : 15;
  });
  const [rotation, setRotation] = useState<string>(() => {
    return localStorage.getItem("sat_rotation") || "0";
  });
  const [speed, setSpeed] = useState<string>(() => {
    return localStorage.getItem("sat_speed") || "1x";
  });
  const [reverseVideo, setReverseVideo] = useState<boolean>(() => {
    return localStorage.getItem("sat_reverseVideo") === "true";
  });
  const [cropStyle, setCropStyle] = useState<string>(() => {
    return localStorage.getItem("sat_cropStyle") || "Fit Aspect";
  });
  const [manualCropBox, setManualCropBox] = useState<{ x: number; y: number; w: number; h: number }>(() => {
    try {
      const saved = localStorage.getItem("sat_manualCropBox");
      return saved ? JSON.parse(saved) : { x: 15, y: 15, w: 70, h: 70 };
    } catch {
      return { x: 15, y: 15, w: 70, h: 70 };
    }
  });
  const [previewCanvasZoom, setPreviewCanvasZoom] = useState<number>(100); // percentage zoom for preview canvas only
  const [isDraggingCrop, setIsDraggingCrop] = useState<boolean>(false);
  const [fullscreenPreview, setFullscreenPreview] = useState<"original" | "processed" | null>(null);
  const [isTheaterMode, setIsTheaterMode] = useState<boolean>(false);
  const [isNightVision, setIsNightVision] = useState<boolean>(false);
  
  // Background Removal & Color keying
  const [backgroundMode, setBackgroundMode] = useState<string>(() => {
    return localStorage.getItem("sat_backgroundMode") || "original";
  });
  const [backgroundCustomColor, setBackgroundCustomColor] = useState<string>(() => {
    return localStorage.getItem("sat_backgroundCustomColor") || "#3b82f6";
  });

  // Advanced Video Enhancement states
  const [denoiseTemporal, setDenoiseTemporal] = useState<boolean>(() => {
    return localStorage.getItem("sat_denoiseTemporal") === "true";
  });
  const [stabilization, setStabilization] = useState<boolean>(() => {
    return localStorage.getItem("sat_stabilization") === "true";
  });
  const [colorCorrectionLut, setColorCorrectionLut] = useState<string>(() => {
    return localStorage.getItem("sat_colorCorrectionLut") || "None";
  });
  const [faceBrightness, setFaceBrightness] = useState<boolean>(() => {
    return localStorage.getItem("sat_faceBrightness") === "true";
  });
  const [hdrContrast, setHdrContrast] = useState<boolean>(() => {
    return localStorage.getItem("sat_hdrContrast") === "true";
  });

  // Pro Pack Premium Effects states
  const [showProPack, setShowProPack] = useState<boolean>(false);
  const [cinematicEffect, setCinematicEffect] = useState<string>(() => {
    return localStorage.getItem("sat_cinematicEffect") || "None";
  });
  const [colorFilter, setColorFilter] = useState<string>(() => {
    return localStorage.getItem("sat_colorFilter") || "None";
  });
  const [tiktokEffect, setTiktokEffect] = useState<string>(() => {
    return localStorage.getItem("sat_tiktokEffect") || "None";
  });
  const [advancedAiMode, setAdvancedAiMode] = useState<string>(() => {
    return localStorage.getItem("sat_advancedAiMode") || "None";
  });
  const [transitionEffect, setTransitionEffect] = useState<string>(() => {
    return localStorage.getItem("sat_transitionEffect") || "None";
  });
  const [audioEnhancementMode, setAudioEnhancementMode] = useState<string>(() => {
    return localStorage.getItem("sat_audioEnhancementMode") || "None";
  });
  const [subtitleMode, setSubtitleMode] = useState<string>(() => {
    return localStorage.getItem("sat_subtitleMode") || "None";
  });
  const [premiumFutureFeature, setPremiumFutureFeature] = useState<string>(() => {
    return localStorage.getItem("sat_premiumFutureFeature") || "None";
  });

  // ADVANCED COUCHES & SPOOFING PARAMETERS (V3)
  const [showV3SecurityPack, setShowV3SecurityPack] = useState<boolean>(true);
  const [cameraSpoof, setCameraSpoof] = useState<string>(() => {
    return localStorage.getItem("sat_cameraSpoof") || "DJI Osmo Pocket 3";
  });
  const [encoderSpoof, setEncoderSpoof] = useState<string>(() => {
    return localStorage.getItem("sat_encoderSpoof") || "Apple VideoToolbox";
  });
  const [customCreationDate, setCustomCreationDate] = useState<string>(() => {
    return localStorage.getItem("sat_customCreationDate") || new Date().toISOString().substring(0, 16);
  });
  const [parallaxeEffect, setParallaxeEffect] = useState<string>(() => {
    return localStorage.getItem("sat_parallaxeEffect") || "None";
  });
  const [panAndScanSim, setPanAndScanSim] = useState<boolean>(() => {
    return localStorage.getItem("sat_panAndScanSim") !== "false";
  });
  const [randomResolutionAlter, setRandomResolutionAlter] = useState<boolean>(() => {
    return localStorage.getItem("sat_randomResolutionAlter") !== "false";
  });

  // Advanced Audio Tuning states
  const [vocalCleaner, setVocalCleaner] = useState<string>(() => {
    return localStorage.getItem("sat_vocalCleaner") || "None";
  });
  const [audioLUFSTarget, setAudioLUFSTarget] = useState<string>(() => {
    return localStorage.getItem("sat_audioLUFSTarget") || "None";
  });
  const [silenceThreshold, setSilenceThreshold] = useState<number>(-30);
  const [backgroundMusic, setBackgroundMusic] = useState<string>(() => {
    return localStorage.getItem("sat_backgroundMusic") || "None";
  });
  const [backgroundMusicVolume, setBackgroundMusicVolume] = useState<number>(() => {
    const val = localStorage.getItem("sat_backgroundMusicVolume");
    return val !== null ? parseFloat(val) : 0.3;
  });
  const [audioFade, setAudioFade] = useState<boolean>(() => {
    return localStorage.getItem("sat_audioFade") === "true";
  });

  // Subtitle Custom CSS states
  const [subtitlesFontSize, setSubtitlesFontSize] = useState<string>(() => {
    return localStorage.getItem("sat_subtitlesFontSize") || "medium";
  });
  const [subtitlesCapitalize, setSubtitlesCapitalize] = useState<boolean>(() => {
    return localStorage.getItem("sat_subtitlesCapitalize") === "true";
  });
  const [subtitlesBackgroundOpacity, setSubtitlesBackgroundOpacity] = useState<number>(() => {
    const val = localStorage.getItem("sat_subtitlesBackgroundOpacity");
    return val !== null ? parseFloat(val) : 0.8;
  });

  // Keep state synchronized with localStorage via unified autosave observer
  useEffect(() => {
    if (!autosaveActive) return;

    localStorage.setItem("sat_targetFormat", targetFormat);
    localStorage.setItem("sat_quality", quality);
    localStorage.setItem("sat_antiRepostLevel", antiRepostLevel);
    localStorage.setItem("sat_styleTransfer", styleTransfer);
    localStorage.setItem("sat_subtitlesStyle", subtitlesStyle);
    localStorage.setItem("sat_subtitlesTranslate", subtitlesTranslate);
    localStorage.setItem("sat_autoCuts", String(autoCuts));
    localStorage.setItem("sat_audioEnhance", String(audioEnhance));
    localStorage.setItem("sat_trimStart", String(trimStart));
    localStorage.setItem("sat_trimEnd", String(trimEnd));
    localStorage.setItem("sat_rotation", rotation);
    localStorage.setItem("sat_speed", speed);
    localStorage.setItem("sat_reverseVideo", String(reverseVideo));
    localStorage.setItem("sat_cropStyle", cropStyle);
    localStorage.setItem("sat_manualCropBox", JSON.stringify(manualCropBox));
    localStorage.setItem("sat_backgroundMode", backgroundMode);
    localStorage.setItem("sat_backgroundCustomColor", backgroundCustomColor);
    localStorage.setItem("sat_denoiseTemporal", String(denoiseTemporal));
    localStorage.setItem("sat_stabilization", String(stabilization));
    localStorage.setItem("sat_colorCorrectionLut", colorCorrectionLut);
    localStorage.setItem("sat_faceBrightness", String(faceBrightness));
    localStorage.setItem("sat_hdrContrast", String(hdrContrast));
    localStorage.setItem("sat_vocalCleaner", vocalCleaner);
    localStorage.setItem("sat_audioLUFSTarget", audioLUFSTarget);
    localStorage.setItem("sat_backgroundMusic", backgroundMusic);
    localStorage.setItem("sat_backgroundMusicVolume", String(backgroundMusicVolume));
    localStorage.setItem("sat_audioFade", String(audioFade));
    localStorage.setItem("sat_subtitlesFontSize", subtitlesFontSize);
    localStorage.setItem("sat_subtitlesCapitalize", String(subtitlesCapitalize));
    localStorage.setItem("sat_subtitlesBackgroundOpacity", String(subtitlesBackgroundOpacity));
    localStorage.setItem("sat_cinematicEffect", cinematicEffect);
    localStorage.setItem("sat_colorFilter", colorFilter);
    localStorage.setItem("sat_tiktokEffect", tiktokEffect);
    localStorage.setItem("sat_advancedAiMode", advancedAiMode);
    localStorage.setItem("sat_transitionEffect", transitionEffect);
    localStorage.setItem("sat_audioEnhancementMode", audioEnhancementMode);
    localStorage.setItem("sat_subtitleMode", subtitleMode);
    localStorage.setItem("sat_premiumFutureFeature", premiumFutureFeature);

    // Advanced V3 localStorage saves
    localStorage.setItem("sat_cameraSpoof", cameraSpoof);
    localStorage.setItem("sat_encoderSpoof", encoderSpoof);
    localStorage.setItem("sat_customCreationDate", customCreationDate);
    localStorage.setItem("sat_parallaxeEffect", parallaxeEffect);
    localStorage.setItem("sat_panAndScanSim", String(panAndScanSim));
    localStorage.setItem("sat_randomResolutionAlter", String(randomResolutionAlter));

    const now = new Date();
    const formatted = now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    setLastSavedTime(formatted);
    localStorage.setItem("sat_last_saved_time", formatted);
  }, [
    autosaveActive,
    targetFormat,
    quality,
    antiRepostLevel,
    styleTransfer,
    subtitlesStyle,
    subtitlesTranslate,
    autoCuts,
    audioEnhance,
    trimStart,
    trimEnd,
    rotation,
    speed,
    reverseVideo,
    cropStyle,
    manualCropBox,
    backgroundMode,
    backgroundCustomColor,
    denoiseTemporal,
    stabilization,
    colorCorrectionLut,
    faceBrightness,
    hdrContrast,
    vocalCleaner,
    audioLUFSTarget,
    backgroundMusic,
    backgroundMusicVolume,
    audioFade,
    subtitlesFontSize,
    subtitlesCapitalize,
    subtitlesBackgroundOpacity,
    cinematicEffect,
    colorFilter,
    tiktokEffect,
    advancedAiMode,
    transitionEffect,
    audioEnhancementMode,
    subtitleMode,
    premiumFutureFeature,
    cameraSpoof,
    encoderSpoof,
    customCreationDate,
    parallaxeEffect,
    panAndScanSim,
    randomResolutionAlter
  ]);

  // Search & Filtering states for rendering history
  const [historySearch, setHistorySearch] = useState<string>("");
  const [historyFilterFormat, setHistoryFilterFormat] = useState<string>("Tous");
  
  // File upload and size check errors
  const [uploadedFileError, setUploadedFileError] = useState<string | null>(null);
  
  // Is Collapse Dash info
  const [showDashboardStats, setShowDashboardStats] = useState<boolean>(true);
  
  // Rate limit state
  const [sessionRateLimit, setSessionRateLimit] = useState<number>(10);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [activeJob, setActiveJob] = useState<any>(null);
  const [pastJobs, setPastJobs] = useState<LocalJob[]>([]);
  
  // Video player controls
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(0.8);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [previewStyle, setPreviewStyle] = useState<string>("original"); // 'original' vs 'processed'
  
  // Checklist avant export states
  const [showExportChecklistModal, setShowExportChecklistModal] = useState<boolean>(false);
  const [showSimulatedPreview, setShowSimulatedPreview] = useState<boolean>(false);
  const [exportCompleted, setExportCompleted] = useState<boolean>(false);
  const [purifiedName, setPurifiedName] = useState<string>("");
  const [purifiedBlobUrl, setPurifiedBlobUrl] = useState<string>("");
  const [checkedSubtitles, setCheckedSubtitles] = useState<boolean>(false);
  const [checkedFormat, setCheckedFormat] = useState<boolean>(false);
  const [checkedStyle, setCheckedStyle] = useState<boolean>(false);
  const [checkedAntiRepost, setCheckedAntiRepost] = useState<boolean>(false);
  
  // Custom Shadcn Modal & Toast States
  const [customModal, setCustomModal] = useState<ModalConfig | null>(null);
  const [toasts, setToasts] = useState<ToastConfig[]>([]);

  const addToast = (message: string, type: "success" | "error" | "info" = "success") => {
    const id = "toast_" + Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Uniform network fetch error wrapper with Shadcn UI custom error modals
  const unifiedFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    try {
      const response = await fetch(input, init);
      return response;
    } catch (error: any) {
      console.error("Unified Fetch Network Error:", error);
      const urlStr = typeof input === "string" ? input : (input instanceof URL ? input.toString() : (input as any).url || "");
      
      setCustomModal({
        type: "error",
        title: "⚠️ Échec de connexion réseau",
        message: `La plateforme n'a pas pu joindre le serveur distant requis par l'action.\n\nCible : ${urlStr}\n\nUne erreur de connexion ou d'absence de réseau s'est produite lors de l'appel. Veuillez vérifier votre réseau local et l'état de la connexion.`,
        confirmLabel: "Compris",
        onConfirm: () => setCustomModal(null)
      });
      throw error;
    }
  };
  
  // Visual compilation states inside the export modal
  const [isCompiling, setIsCompiling] = useState<boolean>(false);
  const [compileProgress, setCompileProgress] = useState<number>(0);
  const [compileLog, setCompileLog] = useState<string>("");
  
  // Script / AI Caption generator state
  const [aiContext, setAiContext] = useState<string>("Un hack secret pour doubler ses vues TikTok sans se faire attraper par l'algorithme de réutilisation de contenu");
  const [aiVibe, setAiVibe] = useState<string>("Mystérieux & Hook direct");
  const [aiLanguage, setAiLanguage] = useState<string>("Français");
  const [generatedCaptions, setGeneratedCaptions] = useState<string[]>([
    "😱 Cette astuce anti-repost va sauver votre compte TikTok d'urgence ! Enregistre cette vidéo avant qu'elle soit bannie. 🔐 #secret #growth #ia",
    "Le hack ultime enfin dévoilé 🤫 Plus besoin de passer des heures à modifier manuellement. Satanizer change le hash des frames en 1 clic. 🔥 #ia #videoediting #tips",
    "POV : Tu découvres comment doubler ton audience sans recréer de contenu de zéro. 🤫 Abonne-toi pour la partie 2 ! 👇 #worksmart #marketing"
  ]);
  const [isLoadingCaptions, setIsLoadingCaptions] = useState<boolean>(false);

  // Script Generator state
  const [scriptTopic, setScriptTopic] = useState<string>("Le business secret du resell de sneakers d'occasion automatisé par IA");
  const [scriptDuration, setScriptDuration] = useState<number>(30);
  const [scriptAudience, setScriptAudience] = useState<string>("Jeunes entrepreneurs & Créateurs");
  const [generatedScript, setGeneratedScript] = useState<string>(`### 🎬 Script IA : "Sneakers automation" (~30s, 9:16)

* [0:00 - 0:03] **HOOK**
  * **Audio (Voix)** : "Ne swipe pas ! Voici comment des lycéens font 5 000 € par mois sans aucun stock !"
  * **Visuel** : Affichage d'une boîte de Jordan rare, zoom ultra-rapide.

* [0:03 - 0:12] **PROBLÈME**
  * **Audio (Voix)** : "La plupart des gens achètent à l'aveugle et se font arnaquer sur le prix. Ou alors ils passent 10 heures par jour sur Vinted à chercher la perle rare."
  * **Visuel** : Capture d'écran défilant à toute vitesse avec une croix rouge.

* [0:12 - 0:22] **SOLUTION**
  * **Audio (Voix)** : "La solution ? Utiliser un scraper IA qui repère les annonces sous-évaluées en moins d'une seconde et négocie à ta place."
  * **Visuel** : Graphe dynamique de prix qui chute, avec logo d'IA.

* [0:22 - 0:30] **CALL TO ACTION**
  * **Audio (Voix)** : "Commente 'SNEAKERS' et je t'envoie la méthode secrète en DM d'ici ce soir. Abonne-toui pour ne rien rater !"
  * **Visuel** : Bouton d meuble, flèche animée.`);
  const [isLoadingScript, setIsLoadingScript] = useState<boolean>(false);

  // Growth prediction / Heatmap state
  const [analysedContent, setAnalysedContent] = useState<string>("Vidéo de motivation financière avec voix off IA et fond de gameplay Minecraft.");
  const [analysedTitle, setAnalysedTitle] = useState<string>("Le secret des 1% les plus riches");
  const [viralScore, setViralScore] = useState<number>(88);
  const [viralVerdict, setViralVerdict] = useState<string>("Forte Viralité Anticipée");
  const [viralRecommendations, setViralRecommendations] = useState<string[]>([
    "Augmenter l'intensité des basses de 3dB sur les transitions.",
    "Déplacer le mot clé 'Secret' dans la première frame de titre.",
    "Activer le pipeline de hachage Satanizer V3 pour éviter la détection de copyright audio."
  ]);
  const [viralHeatmap, setViralHeatmap] = useState<number[]>([45, 65, 89, 94, 82, 78, 85, 91, 75, 80, 88, 92, 84, 76, 68]);
  const [isLoadingAnalysis, setIsLoadingAnalysis] = useState<boolean>(false);

  // Subtitle custom state
  const [subtitles, setSubtitles] = useState<Subtitle[]>([
    { id: 1, start: 0.0, end: 3.5, text: "😱 Cette astuce anti-repost va sauver ton compte" },
    { id: 2, start: 3.6, end: 7.2, text: "Plus besoin d'heures de montage manuel complexe" },
    { id: 3, start: 7.3, end: 11.0, text: "L'IA Satanizer modifie le bruit invisible du média" },
    { id: 4, start: 11.1, end: 15.0, text: "TikTok et Instagram n'y voient que du feu 🔥" },
  ]);
  const [newSubText, setNewSubText] = useState<string>("");
  const [editingSubId, setEditingSubId] = useState<number | null>(null);

  // Trending feed helper injections (delegated to lazy component)
  const injectHashtagIntoContext = (tag: string) => {
    if (!aiContext.includes(tag)) {
      setAiContext(prev => prev.trim() + " " + tag);
    }
  };

  const injectHashtagIntoCaptions = (tag: string) => {
    setGeneratedCaptions(prev => prev.map(cap => {
      if (!cap.includes(tag)) {
        return cap.trim() + " " + tag;
      }
      return cap;
    }));
  };

  // Handle Drag & Drop video upload (simulated)
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  useEffect(() => {
    // Load past jobs from local storage
    const saved = localStorage.getItem("satanizer_past_jobs");
    if (saved) {
      try {
        setPastJobs(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
    }

    // Modern Scheduled IndexedDB Automatic Cleanup Service
    DbService.autoCleanupProjects()
      .then((deletedCount) => {
        if (deletedCount > 0) {
          addToast(`🧹 Nettoyage de performance : ${deletedCount} ancien(s) projet(s) terminés de plus de 24h ont été purgés de l'IndexedDB.`, "info");
        }
      })
      .catch((err) => {
        console.log("[DbService] Error on mount auto-cleanup:", err);
      });
  }, []);

  // Sync fake timer during video play simulation
  useEffect(() => {
    let interval: any = null;
    if (isPlaying) {
      interval = setInterval(() => {
        // If there's an HTML5 video source playing, we fetch times directly from the element.
        if (videoRef.current && videoSourceUrl) {
          const t = Number(videoRef.current.currentTime.toFixed(1));
          setCurrentTime(t);
          if (videoRef.current.ended) {
            setIsPlaying(false);
          }
          // Sync original placeholder video in comparison mode
          if (videoOriginalRef.current && Math.abs(videoOriginalRef.current.currentTime - videoRef.current.currentTime) > 0.3) {
            videoOriginalRef.current.currentTime = videoRef.current.currentTime;
          }
          if (videoFullscreenRef.current && Math.abs(videoFullscreenRef.current.currentTime - videoRef.current.currentTime) > 0.3) {
            videoFullscreenRef.current.currentTime = videoRef.current.currentTime;
          }
        } else {
          setCurrentTime((prev) => {
            if (prev >= duration) {
              setIsPlaying(false);
              return 0;
            }
            return Number((prev + 0.1).toFixed(1));
          });
        }
      }, 100);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isPlaying, duration, videoSourceUrl]);

  // Sync play/pause execution to HTML5 element directly
  useEffect(() => {
    if (videoSourceUrl) {
      if (videoRef.current) {
        if (isPlaying) {
          videoRef.current.play().catch(e => console.log("Autoplay blocked:", e));
        } else {
          videoRef.current.pause();
        }
      }
      if (videoOriginalRef.current) {
        if (isPlaying) {
          videoOriginalRef.current.play().catch(e => console.log("Autoplay blocked:", e));
        } else {
          videoOriginalRef.current.pause();
        }
      }
      if (videoFullscreenRef.current) {
        if (isPlaying) {
          videoFullscreenRef.current.play().catch(e => console.log("Autoplay blocked:", e));
        } else {
          videoFullscreenRef.current.pause();
        }
      }
    }
  }, [isPlaying, videoSourceUrl, fullscreenPreview]);

  // Sync volume & mute state to HTML5 video element directly
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = volume;
      videoRef.current.muted = isMuted;
    }
    if (videoOriginalRef.current) {
      videoOriginalRef.current.volume = volume;
      videoOriginalRef.current.muted = isMuted;
    }
    if (videoFullscreenRef.current) {
      videoFullscreenRef.current.volume = volume;
      videoFullscreenRef.current.muted = isMuted;
    }
  }, [volume, isMuted, videoSourceUrl, fullscreenPreview]);

  // Synchronize time as soon as fullscreen opens
  useEffect(() => {
    if (fullscreenPreview && videoFullscreenRef.current) {
      const activeBase = videoRef.current || videoOriginalRef.current;
      if (activeBase) {
        videoFullscreenRef.current.currentTime = activeBase.currentTime;
      } else {
        videoFullscreenRef.current.currentTime = currentTime;
      }
      
      if (isPlaying) {
        videoFullscreenRef.current.play().catch(e => console.log("Blocked:", e));
      } else {
        videoFullscreenRef.current.pause();
      }
    }
  }, [fullscreenPreview, isPlaying]);

  // Global Keyboard Shortcuts for player efficiency
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Avoid intercepting keystrokes if the user is typing in an input, textarea or content-editable element
      const active = document.activeElement;
      if (active) {
        const tag = active.tagName.toLowerCase();
        if (
          tag === "input" || 
          tag === "textarea" || 
          active.hasAttribute("contenteditable") || 
          (active as HTMLElement).isContentEditable
        ) {
          return;
        }
      }

      switch (e.key) {
        case " ":
        case "Spacebar": {
          e.preventDefault();
          setIsPlaying(prev => !prev);
          break;
        }
        case "m":
        case "M": {
          e.preventDefault();
          setIsMuted(prev => !prev);
          break;
        }
        case "ArrowLeft": {
          e.preventDefault();
          setCurrentTime(prev => {
            const nextTime = Math.max(0, prev - 5);
            if (videoRef.current) {
              videoRef.current.currentTime = nextTime;
            }
            if (videoOriginalRef.current) {
              videoOriginalRef.current.currentTime = nextTime;
            }
            return nextTime;
          });
          break;
        }
        case "ArrowRight": {
          e.preventDefault();
          setCurrentTime(prev => {
            const nextTime = Math.min(duration, prev + 5);
            if (videoRef.current) {
              videoRef.current.currentTime = nextTime;
            }
            if (videoOriginalRef.current) {
              videoOriginalRef.current.currentTime = nextTime;
            }
            return nextTime;
          });
          break;
        }
        case "Escape":
        case "Esc": {
          e.preventDefault();
          setFullscreenPreview(null);
          break;
        }
        default:
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [duration, videoSourceUrl, fullscreenPreview]);

  const [isDragging, setIsDragging] = useState<boolean>(false);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    setUploadedFileError(null);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const nameLower = file.name.toLowerCase();
      const validExtensions = [".mp4", ".mov", ".avi", ".mkv", ".webm"];
      const isValidExtension = validExtensions.some(ext => nameLower.endsWith(ext));
      
      if (!isValidExtension) {
        setUploadedFileError("Format non supporté. Veuillez importer un fichier MP4, MOV, AVI, MKV ou WEBM.");
        return;
      }
      
      const maxSizeInBytes = 500 * 1024 * 1024; // 500 MB
      if (file.size > maxSizeInBytes) {
        setUploadedFileError("La taille de votre vidéo dépasse la limite autorisée de 500 Mo.");
        return;
      }

      setSelectedFile({
        name: file.name,
        size: (file.size / (1024 * 1024)).toFixed(1) + " MB",
        type: file.type || "video/mp4"
      });
      const localUrl = URL.createObjectURL(file);
      setVideoSourceUrl(localUrl);
      setDuration(15);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadedFileError(null);
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const nameLower = file.name.toLowerCase();
      const validExtensions = [".mp4", ".mov", ".avi", ".mkv", ".webm"];
      const isValidExtension = validExtensions.some(ext => nameLower.endsWith(ext));
      
      if (!isValidExtension) {
        setUploadedFileError("Format non supporté. Veuillez importer un fichier MP4, MOV, AVI, MKV ou WEBM.");
        return;
      }
      
      const maxSizeInBytes = 500 * 1024 * 1024; // 500 MB
      if (file.size > maxSizeInBytes) {
        setUploadedFileError("La taille de votre vidéo dépasse la limite autorisée de 500 Mo.");
        return;
      }

      setSelectedFile({
        name: file.name,
        size: (file.size / (1024 * 1024)).toFixed(1) + " MB",
        type: file.type || "video/mp4"
      });
      const localUrl = URL.createObjectURL(file);
      setVideoSourceUrl(localUrl);
      setDuration(15); // Will be automatically updated when loaded by the video element
    }
  };

  const loadPresetVideo = () => {
    setSelectedFile({
      name: "cyber_aesthetic_neon_sign.mp4",
      size: "8.4 MB",
      type: "video/mp4"
    });
    setVideoSourceUrl("https://assets.mixkit.co/videos/preview/mixkit-neon-light-from-a-vertical-sign-34320-large.mp4");
    setDuration(15);
  };

  const handleCropPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    actionType: "move" | "tl" | "tr" | "bl" | "br"
  ) => {
    e.preventDefault();
    e.stopPropagation();
    
    setIsDraggingCrop(true);
    
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);

    const startPointerX = e.clientX;
    const startPointerY = e.clientY;

    const startX = manualCropBox.x;
    const startY = manualCropBox.y;
    const startW = manualCropBox.w;
    const startH = manualCropBox.h;

    const parentContainer = target.parentElement?.getBoundingClientRect();
    if (!parentContainer) return;

    const containerW = parentContainer.width;
    const containerH = parentContainer.height;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const deltaX = ((moveEvent.clientX - startPointerX) / containerW) * 100;
      const deltaY = ((moveEvent.clientY - startPointerY) / containerH) * 100;

      let nextX = startX;
      let nextY = startY;
      let nextW = startW;
      let nextH = startH;

      if (actionType === "move") {
        nextX = Math.max(0, Math.min(100 - startW, startX + deltaX));
        nextY = Math.max(0, Math.min(100 - startH, startY + deltaY));
      } else {
        if (actionType.includes("l")) {
          const potentialW = startW - deltaX;
          if (potentialW >= 15) {
            nextX = Math.max(0, Math.min(startX + startW - 15, startX + deltaX));
            nextW = startW + (startX - nextX);
          }
        }
        if (actionType.includes("r")) {
          nextW = Math.max(15, Math.min(100 - startX, startW + deltaX));
        }
        if (actionType.includes("t")) {
          const potentialH = startH - deltaY;
          if (potentialH >= 15) {
            nextY = Math.max(0, Math.min(startY + startH - 15, startY + deltaY));
            nextH = startH + (startY - nextY);
          }
        }
        if (actionType.includes("b")) {
          nextH = Math.max(15, Math.min(100 - startY, startH + deltaY));
        }
      }

      setManualCropBox({
        x: Math.round(Math.max(0, Math.min(100, nextX)) * 10) / 10,
        y: Math.round(Math.max(0, Math.min(100, nextY)) * 10) / 10,
        w: Math.round(Math.max(15, Math.min(100, nextW)) * 10) / 10,
        h: Math.round(Math.max(15, Math.min(100, nextH)) * 10) / 10,
      });
    };

    const handlePointerUp = (upEvent: PointerEvent) => {
      try {
        target.releasePointerCapture(upEvent.pointerId);
      } catch (err) {}
      setIsDraggingCrop(false);
      document.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("pointerup", handlePointerUp);
    };

    document.addEventListener("pointermove", handlePointerMove);
    document.addEventListener("pointerup", handlePointerUp);
  };

  const handleExportVideo = () => {
    if (!videoSourceUrl) {
      addToast("Veuillez d'abord importer une vidéo ou charger le modèle de test.", "info");
      return;
    }
    // Open the checklist modal and initialize checklists to unverified
    setCheckedSubtitles(false);
    setCheckedFormat(false);
    setCheckedStyle(false);
    setCheckedAntiRepost(false);
    setExportCompleted(false);
    setPurifiedName("");
    setPurifiedBlobUrl("");
    setShowSimulatedPreview(false);
    setShowExportChecklistModal(true);
  };

  const executeActualExport = async () => {
    const wasSatanized = activeJob?.status === "completed" || activeJobId !== null;

    if (!wasSatanized) {
      setCustomModal({
        type: "warning",
        title: "⚠️ Matrice non appliquée",
        message: "Attention : Vous n'avez pas encore appliqué la matrice Anti-Repost V3.\nLa vidéo exportée ne contiendra pas les métadonnées brouillées ni les filtres d'anonymisation.\n\nVoulez-vous quand même exporter la vidéo originale ?",
        confirmLabel: "Exporter l'originale",
        cancelLabel: "Retourner à l'édition",
        onConfirm: () => {
          setCustomModal(null);
          runVideoExportProcedure(wasSatanized);
        },
        onCancel: () => {
          setCustomModal(null);
          setShowExportChecklistModal(false);
        }
      });
    } else {
      runVideoExportProcedure(wasSatanized);
    }
  };

  const runVideoExportProcedure = async (wasSatanized: boolean) => {
    setIsExporting(true);
    setIsCompiling(true);
    setCompileProgress(0);
    setCompileLog("Initialisation de l'environnement de compilation...");
    
    try {
      const videoDuration = duration || 15;
      const originalName = selectedFile?.name || "video.mp4";
      const baseName = originalName.substring(0, originalName.lastIndexOf(".")) || originalName;
      const extension = originalName.substring(originalName.lastIndexOf(".")) || ".mp4";

      // Invoke modern robust HTML Canvas & MediaRecorder-backed ExportService compiled flow
      const finalBlob = await ExportService.satanizeVideoWithCanvas({
        videoSourceUrl,
        targetFormat,
        styleTransfer: wasSatanized ? styleTransfer : "Original",
        antiRepostLevel: wasSatanized ? antiRepostLevel : "None",
        isMuted,
        videoDuration,
        cinematicEffect: wasSatanized ? cinematicEffect : "None",
        colorFilter: wasSatanized ? colorFilter : "None",
        tiktokEffect: wasSatanized ? tiktokEffect : "None",
        advancedAiMode: wasSatanized ? advancedAiMode : "None",
        transitionEffect: wasSatanized ? transitionEffect : "None",
        audioEnhancementMode: wasSatanized ? audioEnhancementMode : "None",
        subtitleMode: wasSatanized ? subtitleMode : "None",
        premiumFutureFeature: wasSatanized ? premiumFutureFeature : "None",
        cropStyle: wasSatanized ? cropStyle : "Fit Aspect",
        manualCropBox: (wasSatanized && cropStyle === "Manual Crop") ? manualCropBox : undefined,
        cameraSpoof: wasSatanized ? cameraSpoof : "None",
        encoderSpoof: wasSatanized ? encoderSpoof : "None",
        customCreationDate: wasSatanized ? customCreationDate : undefined,
        parallaxeEffect: wasSatanized ? parallaxeEffect : "None",
        panAndScanSim: wasSatanized ? panAndScanSim : false,
        randomResolutionAlter: wasSatanized ? randomResolutionAlter : false
      }, (percent, stepText) => {
        setCompileProgress(percent);
        setCompileLog(stepText);
      });

      // Determine real file extension based on the actual returned Blob codec container
      const isWebM = finalBlob.type.includes("webm");
      const realExtension = isWebM ? ".webm" : extension;
      const purifiedName = `${baseName}_purified${realExtension}`;

      const finalDownloadUrl = URL.createObjectURL(finalBlob);

      // Trigger automatic high-fidelity file link download
      const link = document.createElement("a");
      link.href = finalDownloadUrl;
      link.download = purifiedName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Save the completed project and the binary video blob to IndexedDB
      const currentJobId = activeJobId || "sat_" + Date.now();
      try {
        await DbService.saveProject(
          currentJobId,
          purifiedName,
          activeJob || { id: currentJobId, filename: purifiedName, status: "completed", createdAt: Date.now() },
          finalBlob
        );
      } catch (dbErr) {
        console.log("[App] Erreur d'enregistrement IndexedDB :", dbErr);
      }

      // Save success parameters to transition to the completed dialog mode inside showExportChecklistModal
      setPurifiedName(purifiedName);
      setPurifiedBlobUrl(finalDownloadUrl);
      setExportCompleted(true);
      if (isWebM) {
        addToast("Exportation réussie au format WebM optimisé TikTok !", "success");
      } else {
        addToast("Exportation réussie au format MP4 d'origine !", "success");
      }
    } catch (err: any) {
      setCustomModal({
        type: "error",
        title: "Échec de l'exportation",
        message: "Une erreur est survenue lors de la préparation de l'exportation : " + err.message
      });
      setShowExportChecklistModal(false);
    } finally {
      setIsExporting(false);
      setIsCompiling(false);
    }
  };

  // Launch core Pipeline Job
  const triggerConversion = async () => {
    if (!selectedFile) {
      addToast("Veuillez d'abord sélectionner ou importer une vidéo.", "info");
      return;
    }
    if (sessionRateLimit <= 0) {
      setCustomModal({
        type: "warning",
        title: "Limite horaire atteinte",
        message: "Vous avez atteint la limite de taux (10 lancements d'IA par heure pour les utilisateurs anonymes). Veuillez patienter ou configurer votre clé d'accès dans les paramètres."
      });
      return;
    }

    try {
      setActiveJobId("sat_processing");
      setSessionRateLimit((prev) => prev - 1);
      
      const response = await unifiedFetch("/api/jobs/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: selectedFile.name,
          fileSize: selectedFile.size,
          duration: duration,
          format: targetFormat,
          quality: quality,
          antiRepostLevel: antiRepostLevel,
          styleTransfer: styleTransfer,
          subtitlesStyle: subtitlesStyle,
          subtitlesTranslate: subtitlesTranslate,
          autoCuts: autoCuts,
          audioEnhance: audioEnhance,
          voiceOverText: voiceOverText || undefined,
          // Advanced parameters
          trimStart,
          trimEnd,
          rotation,
          speed,
          reverseVideo,
          cropStyle,
          backgroundMode,
          backgroundCustomColor,
          denoiseTemporal,
          stabilization,
          colorCorrectionLut,
          faceBrightness,
          hdrContrast,
          vocalCleaner,
          audioLUFSTarget,
          silenceThreshold,
          backgroundMusic,
          backgroundMusicVolume,
          audioFade,
        })
      });
      const data = await response.json();
      
      if (data.success) {
        const jobId = data.jobId;
        setActiveJobId(jobId);
        pollJobStatus(jobId);
      } else {
        setCustomModal({
          type: "error",
          title: "Erreur d'initialisation",
          message: `Le serveur a refusé la requête : ${data.error}`
        });
        setActiveJobId(null);
      }
    } catch (e: any) {
      // Fallback local simulation if server offline
      console.warn("Express server unavailable, falling back to instant simulation.", e);
      addToast("Erreur réseau : Le serveur distant ne répond pas. Activation automatique de la compilation locale !", "info");
      simulateLocalJobFallback();
    }
  };

  const simulateLocalJobFallback = () => {
    const fakeId = "sat_" + Math.random().toString(36).substr(2, 9);
    setActiveJobId(fakeId);
    let stepIndex = 0;
    const steps = [
      { status: "extracting_audio", progress: 10 },
      { status: "whisper_transcription", progress: 25 },
      { status: "anti_repost_v1", progress: 40 },
      { status: "anti_repost_v2", progress: 55 },
      { status: "anti_repost_v3", progress: 70 },
      { status: "style_rendering", progress: 85 },
      { status: "audio_mixing", progress: 95 },
      { status: "completed", progress: 100 }
    ];

    const run = () => {
      if (stepIndex < steps.length) {
        const step = steps[stepIndex];
        setActiveJob({
          id: fakeId,
          filename: selectedFile?.name || "repost_video.mp4",
          fileSize: selectedFile?.size || "12.4 MB",
          duration: duration,
          format: targetFormat,
          antiRepostLevel: antiRepostLevel,
          status: step.status,
          progress: step.progress,
        });
        stepIndex++;
        setTimeout(run, 1200);
      } else {
        // Complete
        const finalizedJob: LocalJob = {
          id: fakeId,
          filename: selectedFile?.name || "repost_video.mp4",
          status: "completed",
          progress: 100,
          viralScore: Math.floor(Math.random() * 15) + 84,
          createdAt: Date.now(),
          format: targetFormat,
          quality: quality,
          antiRepostLevel: antiRepostLevel,
          styleTransfer: styleTransfer,
          subtitlesStyle: subtitlesStyle,
          subtitlesTranslate: subtitlesTranslate,
          autoCuts: autoCuts,
          audioEnhance: audioEnhance,
          trimStart: trimStart,
          trimEnd: trimEnd,
          rotation: rotation,
          speed: speed,
          reverseVideo: reverseVideo,
          cropStyle: cropStyle,
          backgroundMode: backgroundMode,
          backgroundCustomColor: backgroundCustomColor,
          denoiseTemporal: denoiseTemporal,
          stabilization: stabilization,
          colorCorrectionLut: colorCorrectionLut,
          faceBrightness: faceBrightness,
          hdrContrast: hdrContrast,
          vocalCleaner: vocalCleaner,
          audioLUFSTarget: audioLUFSTarget,
          silenceThreshold: silenceThreshold,
          backgroundMusic: backgroundMusic,
          backgroundMusicVolume: backgroundMusicVolume,
          audioFade: audioFade,
          subtitlesFontSize: subtitlesFontSize,
          subtitlesCapitalize: subtitlesCapitalize,
          subtitlesBackgroundOpacity: subtitlesBackgroundOpacity,
          subtitlesList: subtitles
        };
        
        setActiveJob(finalizedJob);
        // Persist
        setPastJobs(prev => {
          const updated = [finalizedJob, ...prev].slice(0, 50);
          localStorage.setItem("satanizer_past_jobs", JSON.stringify(updated));
          return updated;
        });
        
        // Also update subtitles preview if user didn't modify it
        setPreviewStyle("processed");
      }
    };
    run();
  };

  const pollJobStatus = (jobId: string) => {
    const interval = setInterval(async () => {
      try {
        const res = await unifiedFetch(`/api/jobs/status/${jobId}`);
        if (res.ok) {
          const jobData = await res.json();
          setActiveJob(jobData);
          if (jobData.status === "completed" || jobData.status === "failed") {
            clearInterval(interval);
            
            // Set dynamic real data if provided by the server-side Gemini AI pipeline
            let finalSubs = subtitles;
            if (jobData.subtitles && Array.isArray(jobData.subtitles)) {
              setSubtitles(jobData.subtitles);
              finalSubs = jobData.subtitles;
            }
            if (jobData.captions && Array.isArray(jobData.captions)) {
              setGeneratedCaptions(jobData.captions);
            }
            if (jobData.viralScore) {
              setViralScore(jobData.viralScore);
            }
            if (jobData.heatmap && Array.isArray(jobData.heatmap)) {
              setViralHeatmap(jobData.heatmap);
            }
 
            // Add to history
            const newHist: LocalJob = {
              id: jobData.id,
              filename: jobData.filename || selectedFile?.name || "video.mp4",
              status: jobData.status,
              progress: jobData.progress,
              viralScore: jobData.viralScore || 94,
              createdAt: Date.now(),
              format: targetFormat,
              quality: quality,
              antiRepostLevel: antiRepostLevel,
              styleTransfer: styleTransfer,
              subtitlesStyle: subtitlesStyle,
              subtitlesTranslate: subtitlesTranslate,
              autoCuts: autoCuts,
              audioEnhance: audioEnhance,
              trimStart: trimStart,
              trimEnd: trimEnd,
              rotation: rotation,
              speed: speed,
              reverseVideo: reverseVideo,
              cropStyle: cropStyle,
              backgroundMode: backgroundMode,
              backgroundCustomColor: backgroundCustomColor,
              denoiseTemporal: denoiseTemporal,
              stabilization: stabilization,
              colorCorrectionLut: colorCorrectionLut,
              faceBrightness: faceBrightness,
              hdrContrast: hdrContrast,
              vocalCleaner: vocalCleaner,
              audioLUFSTarget: audioLUFSTarget,
              silenceThreshold: silenceThreshold,
              backgroundMusic: backgroundMusic,
              backgroundMusicVolume: backgroundMusicVolume,
              audioFade: audioFade,
              subtitlesFontSize: subtitlesFontSize,
              subtitlesCapitalize: subtitlesCapitalize,
              subtitlesBackgroundOpacity: subtitlesBackgroundOpacity,
              subtitlesList: finalSubs
            };
            setPastJobs(prev => {
              const updated = [newHist, ...prev].slice(0, 50);
              localStorage.setItem("satanizer_past_jobs", JSON.stringify(updated));
              return updated;
            });
            setPreviewStyle("processed");
          }
        }
      } catch (err) {
        console.error(err);
      }
    }, 1200);
  };

  // call Gemini Caption API
  const generateAICaptions = async () => {
    setIsLoadingCaptions(true);
    try {
      const response = await unifiedFetch("/api/gemini/caption", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          context: aiContext,
          vibe: aiVibe,
          language: aiLanguage
        })
      });
      const data = await response.json();
      if (data.success && Array.isArray(data.captions)) {
        setGeneratedCaptions(data.captions);
        if (data.fallback) {
          addToast("💡 Mode Simulation activé (clé Gemini survoltée, suggestions de secours générées).", "info");
        }
      } else {
        addToast("Erreur de l'API Gemini Captions.", "error");
      }
    } catch (e) {
      console.error(e);
      // Fallback
      setGeneratedCaptions([
        `😱 [VIBE: ${aiVibe}] Attention: n'utilisez pas l'IA n'importe comment pour ${aiContext.substring(0, 30)}...! Enregistre vite. #viral #growth`,
        `Le secret des 1% révélé pour percer avec : ${aiContext.substring(0, 40)}. Dis-moi en commentaire si tu as testé ! 👇 #intelligenceartificielle`,
        `🧠POV: Tu découvres cet outil d'anti-repost révolutionnaire pour tes réseaux. Teste le lien immédiatement ! #repost #astuce`
      ]);
    } finally {
      setIsLoadingCaptions(false);
    }
  };

  // call Gemini Script writer API
  const generateSmartScript = async () => {
    setIsLoadingScript(true);
    try {
      const response = await unifiedFetch("/api/gemini/script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: scriptTopic,
          duration: scriptDuration,
          format: targetFormat,
          targetAudience: scriptAudience
        })
      });
      const data = await response.json();
      if (data.success && data.script) {
        setGeneratedScript(data.script);
        if (data.fallback) {
          addToast("💡 Mode Simulation activé (clé Gemini survoltée, script de secours généré).", "info");
        }
      } else {
        addToast("Erreur de l'API Gemini Script.", "error");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingScript(false);
    }
  };

  // call Gemini Audience Analyzer & Score Predictor
  const analyzeViralPotential = async () => {
    setIsLoadingAnalysis(true);
    try {
      const response = await unifiedFetch("/api/gemini/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoContent: analysedContent,
          titlePrompt: analysedTitle
        })
      });
      const data = await response.json();
      if (data.success) {
        setViralScore(data.score);
        setViralVerdict(data.verdict);
        setViralRecommendations(data.recommandations || []);
        if (Array.isArray(data.heatmap)) {
          setViralHeatmap(data.heatmap);
        }
        if (data.fallback) {
          addToast("💡 Mode Simulation activé (clé Gemini survoltée, audit algorithmique estimé).", "info");
        }
      }
    } catch (e) {
      console.error(e);
      // Random mockup simulation
      setViralScore(Math.floor(Math.random() * 20) + 78);
    } finally {
      setIsLoadingAnalysis(false);
    }
  };

  // Subtitle custom timeline actions
  const handleAddSubtitle = () => {
    if (!newSubText.trim()) return;
    const maxEnd = subtitles.length > 0 ? subtitles[subtitles.length - 1].end : 0;
    const newSub: Subtitle = {
      id: Date.now(),
      start: Number((maxEnd + 0.1).toFixed(1)),
      end: Number((maxEnd + 3.0).toFixed(1)),
      text: newSubText
    };
    setSubtitles([...subtitles, newSub]);
    setNewSubText("");
  };

  const handleDeleteSubtitle = (id: number) => {
    setSubtitles(subtitles.filter(sub => sub.id !== id));
  };

  const handleUpdateSubText = (id: number, text: string) => {
    setSubtitles(subtitles.map(sub => sub.id === id ? { ...sub, text } : sub));
  };

  // Subtitles Export Download Builders (SRT and VTT)
  const downloadSRT = () => {
    if (!subtitles.length) {
      addToast("Aucun sous-titre à exporter.", "info");
      return;
    }
    const formatTime = (secs: number) => {
      const milliseconds = Math.floor((secs % 1) * 1000);
      const seconds = Math.floor(secs % 60);
      const minutes = Math.floor((secs / 60) % 60);
      const hours = Math.floor(secs / 3600);
      
      const pad = (num: number, sz: number) => String(num).padStart(sz, "0");
      return `${pad(hours, 2)}:${pad(minutes, 2)}:${pad(seconds, 2)},${pad(milliseconds, 3)}`;
    };

    let content = "";
    subtitles.forEach((sub, i) => {
      content += `${i + 1}\n`;
      content += `${formatTime(sub.start)} --> ${formatTime(sub.end)}\n`;
      content += `${subtitlesCapitalize ? sub.text.toUpperCase() : sub.text}\n\n`;
    });

    const blob = new Blob([content], { type: "text/srt;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${selectedFile?.name ? selectedFile.name.split(".")[0] : "video"}_subtitles.srt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const downloadVTT = () => {
    if (!subtitles.length) {
      addToast("Aucun sous-titre à exporter.", "info");
      return;
    }
    const formatTime = (secs: number) => {
      const milliseconds = Math.floor((secs % 1) * 1000);
      const seconds = Math.floor(secs % 60);
      const minutes = Math.floor((secs / 60) % 60);
      const hours = Math.floor(secs / 3600);
      
      const pad = (num: number, sz: number) => String(num).padStart(sz, "0");
      return `${pad(hours, 2)}:${pad(minutes, 2)}:${pad(seconds, 2)}.${pad(milliseconds, 3)}`;
    };

    let content = "WEBVTT\n\n";
    subtitles.forEach((sub, i) => {
      content += `${i + 1}\n`;
      content += `${formatTime(sub.start)} --> ${formatTime(sub.end)}\n`;
      content += `${subtitlesCapitalize ? sub.text.toUpperCase() : sub.text}\n\n`;
    });

    const blob = new Blob([content], { type: "text/vtt;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${selectedFile?.name ? selectedFile.name.split(".")[0] : "video"}_subtitles.vtt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Rendering History database actions (Delete, Restore Project, Duplicate)
  const deleteHistoryJob = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const updated = pastJobs.filter(job => job.id !== id);
    setPastJobs(updated);
    localStorage.setItem("satanizer_past_jobs", JSON.stringify(updated));
  };

  const duplicateHistoryJob = (job: LocalJob, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const newId = "sat_" + Math.random().toString(36).substr(2, 9);
    const duplicated: LocalJob = {
      ...job,
      id: newId,
      filename: `${job.filename.split(".")[0]}_Copie.${job.filename.split(".").pop() || "mp4"}`,
      createdAt: Date.now()
    };
    const updated = [duplicated, ...pastJobs];
    setPastJobs(updated);
    localStorage.setItem("satanizer_past_jobs", JSON.stringify(updated));
  };

  const restoreHistoryJob = (job: LocalJob) => {
    // Restore state variables
    if (job.format) setTargetFormat(job.format);
    if (job.quality) setQuality(job.quality);
    if (job.antiRepostLevel) setAntiRepostLevel(job.antiRepostLevel);
    if (job.styleTransfer) setStyleTransfer(job.styleTransfer);
    if (job.subtitlesStyle) setSubtitlesStyle(job.subtitlesStyle);
    if (job.subtitlesTranslate) setSubtitlesTranslate(job.subtitlesTranslate);
    if (job.autoCuts !== undefined) setAutoCuts(job.autoCuts);
    if (job.audioEnhance !== undefined) setAudioEnhance(job.audioEnhance);
    if (job.trimStart !== undefined) setTrimStart(job.trimStart);
    if (job.trimEnd !== undefined) setTrimEnd(job.trimEnd);
    if (job.rotation !== undefined) setRotation(job.rotation);
    if (job.speed !== undefined) setSpeed(job.speed);
    if (job.reverseVideo !== undefined) setReverseVideo(job.reverseVideo);
    if (job.cropStyle !== undefined) setCropStyle(job.cropStyle);
    if (job.backgroundMode !== undefined) setBackgroundMode(job.backgroundMode);
    if (job.backgroundCustomColor !== undefined) setBackgroundCustomColor(job.backgroundCustomColor);
    if (job.denoiseTemporal !== undefined) setDenoiseTemporal(job.denoiseTemporal);
    if (job.stabilization !== undefined) setStabilization(job.stabilization);
    if (job.colorCorrectionLut !== undefined) setColorCorrectionLut(job.colorCorrectionLut);
    if (job.faceBrightness !== undefined) setFaceBrightness(job.faceBrightness);
    if (job.hdrContrast !== undefined) setHdrContrast(job.hdrContrast);
    if (job.vocalCleaner !== undefined) setVocalCleaner(job.vocalCleaner);
    if (job.audioLUFSTarget !== undefined) setAudioLUFSTarget(job.audioLUFSTarget);
    if (job.silenceThreshold !== undefined) setSilenceThreshold(job.silenceThreshold);
    if (job.backgroundMusic !== undefined) setBackgroundMusic(job.backgroundMusic);
    if (job.backgroundMusicVolume !== undefined) setBackgroundMusicVolume(job.backgroundMusicVolume);
    if (job.audioFade !== undefined) setAudioFade(job.audioFade);
    if (job.subtitlesFontSize !== undefined) setSubtitlesFontSize(job.subtitlesFontSize);
    if (job.subtitlesCapitalize !== undefined) setSubtitlesCapitalize(job.subtitlesCapitalize);
    if (job.subtitlesBackgroundOpacity !== undefined) setSubtitlesBackgroundOpacity(job.subtitlesBackgroundOpacity);
    if (job.subtitlesList && Array.isArray(job.subtitlesList)) setSubtitles(job.subtitlesList);
    
    // Simulate active loaded job
    setActiveJob({
      id: job.id,
      filename: job.filename,
      status: "completed",
      progress: 100,
      viralScore: job.viralScore || 92
    });
    
    // Auto populate source standard preset when standard neon sign is selected
    if (job.filename.includes("neon")) {
      setSelectedFile({
        name: "cyber_aesthetic_neon_sign.mp4",
        size: "8.4 MB",
        type: "video/mp4"
      });
      setVideoSourceUrl("https://assets.mixkit.co/videos/preview/mixkit-neon-light-from-a-vertical-sign-34320-large.mp4");
    }
  };

  const findActiveSubtitle = () => {
    const active = subtitles.find(sub => currentTime >= sub.start && currentTime <= sub.end);
    return active ? active.text : "";
  };

  // Copy text helper
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    addToast("Copié dans le presse-papier !", "success");
  };

  const clearCurrentFiles = () => {
    setSelectedFile(null);
    setActiveJobId(null);
    setActiveJob(null);
    setPreviewStyle("original");
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-rose-600 selection:text-white">
      
      {/* Humilitarian Top Header Info Box (NO Margin Clutter, NO mock terminal lines, sleek and aesthetic) */}
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur px-6 py-4 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="bg-rose-600 p-2.5 rounded-xl border border-rose-500 shadow-lg shadow-rose-900/20 flex items-center justify-center animate-pulse">
            <Flame className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight flex items-center gap-2">
              SATANIZER <span className="text-rose-500 text-xs font-mono px-2 py-0.5 bg-rose-950/50 border border-rose-900/50 rounded-full">WEB V3</span>
            </h1>
            <p className="text-xs text-slate-400">Algorithme d'anti-repost furtif & bypass algorithmique pour vidéos verticales</p>
          </div>
        </div>

        {/* Anonymity Indicator and Rate Limits Box */}
        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="bg-slate-905 border border-slate-800 rounded-lg px-3 py-1.5 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
            <span className="text-slate-300">Zéro Inscription</span>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 rounded-lg px-3 py-1.5 flex items-center gap-2 text-slate-300">
            <Clock className="w-4 h-4 text-rose-500" />
            <span>Quota IA restant : <strong className="text-white">{sessionRateLimit}/10</strong>h</span>
          </div>

          <div className="bg-rose-950/20 border border-rose-950 px-3 py-1.5 rounded-lg text-rose-400 max-sm:hidden">
            Traitement GPU Furtif
          </div>
        </div>
      </header>

      {/* Main Single-screen Dashboard Grid */}
      <main className="flex-1 grid grid-cols-1 xl:grid-cols-12 gap-6 p-6 overflow-x-hidden">
        
        {/* LEFT COLUMN (xl:col-span-4): Inputs, parameters, anti-repost levels */}
        <section id="config-panel" className={`${isTheaterMode ? "hidden" : "xl:col-span-4 flex"} flex-col gap-6 bg-slate-900/40 p-5 rounded-2xl border border-slate-900 shadow-xl`}>
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="font-bold text-base text-white flex items-center gap-2">
              <Sliders className="w-5 h-5 text-rose-500" />
              1. Configuration Média & Anti-Repost
            </h2>
            <button 
              onClick={loadPresetVideo} 
              className="text-[11px] text-rose-400 hover:text-rose-300 font-mono underline cursor-pointer bg-rose-950/20 px-2.5 py-1 rounded border border-rose-900/30"
            >
              Uploader un exemple standard
            </button>
          </div>

          {/* Media uploader box */}
          <div className="space-y-3">
            <label className="text-xs font-mono tracking-wider text-slate-400 uppercase">Fichier Source (Anonyme & Supprimé sous 24h)</label>
            
            {uploadedFileError && (
              <div className="bg-rose-950/40 border border-rose-900/40 rounded-xl p-3 text-xs text-rose-300 flex items-start gap-2 animate-fade-in">
                <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-rose-400" />
                <span>{uploadedFileError}</span>
              </div>
            )}

            {selectedFile && duration && duration < 1.5 && (
              <div className="bg-amber-950/40 border border-amber-900/40 rounded-xl p-3.5 text-xs text-amber-300 flex items-start gap-2.5 animate-fade-in leading-relaxed">
                <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0 text-amber-400" />
                <div className="space-y-1">
                  <p className="font-bold text-amber-400 flex items-center gap-1.5">⚠️ Attention : Vidéo extrêmement courte ({duration.toFixed(2)}s)</p>
                  <p className="text-slate-300">
                    TikTok rejette systématiquement l'importation de fichiers de moins de 1 seconde (entraînant des erreurs de décodage impossibles).
                  </p>
                  <p className="text-amber-400/90 font-medium">
                    🛡️ <strong>Solution Anti-Blocage</strong> : Notre système de purification va automatiquement boucler et étendre cette vidéo à une durée sécurisée de <strong>2.5 secondes</strong> lors de l'exportation finale !
                  </p>
                </div>
              </div>
            )}

            {selectedFile ? (
              <div className="bg-slate-950 border border-emerald-900/40 p-4 rounded-xl relative flex items-start gap-3">
                <div className="p-3 bg-emerald-950/40 border border-emerald-900/30 rounded-lg">
                  <Video className="w-6 h-6 text-emerald-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate text-white">{selectedFile.name}</p>
                  <div className="flex gap-2 text-xs text-slate-400 mt-1 font-mono">
                    <span>{selectedFile.size}</span>
                    <span>•</span>
                    <span>~{duration}s</span>
                    <span>•</span>
                    <span className="text-rose-400 font-bold">Prêt</span>
                  </div>
                </div>
                <button 
                  onClick={clearCurrentFiles} 
                  title="Supprimer le fichier"
                  className="p-1 hover:bg-slate-950 rounded-lg text-slate-400 hover:text-rose-500 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div 
                onClick={() => fileInputRef.current?.click()}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed transition-all rounded-xl p-8 text-center cursor-pointer group ${
                  isDragging 
                    ? "border-rose-500 bg-rose-950/30 shadow-lg shadow-rose-950/20 scale-[1.01]" 
                    : "border-slate-800 hover:border-rose-900/60 bg-slate-950/50"
                }`}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileUpload} 
                  accept="video/mp4,video/quicktime,video/x-msvideo,video/x-matroska,video/webm" 
                  className="hidden" 
                />
                <Upload className={`w-10 h-10 mx-auto mb-3 transition-colors ${isDragging ? "text-rose-400 animate-bounce" : "text-slate-500 group-hover:text-rose-500"}`} />
                <p className="text-sm font-medium text-slate-200">Glisser & Déposer votre vidéo ici</p>
                <p className="text-xs text-slate-500 mt-1">MP4, MOV, AVI, MKV, WEBM (Max 500 MB)</p>
                <div className="mt-4 inline-flex items-center gap-1.5 text-xs text-rose-400 bg-rose-950/20 px-2.5 py-1 rounded-full border border-rose-900/20">
                  <Zap className="w-3 h-3" /> Furtivité Métadonnées & Hash Injectés
                </div>
              </div>
            )}
          </div>

          {/* Setup parameters */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs text-slate-400 font-mono">Format Sortie</label>
              <select 
                value={targetFormat} 
                onChange={(e) => setTargetFormat(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-rose-500 focus:outline-none"
              >
                <option value="9:16">Vert. TikTok / Shorts (9:16)</option>
                <option value="16:9">Paysage YouTube (16:9)</option>
                <option value="1:1">Carré Instagram (1:1)</option>
                <option value="4:5">Reel Portrait (4:5)</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-slate-400 font-mono">Qualité Rendu</label>
              <select 
                value={quality} 
                onChange={(e) => setQuality(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-rose-500 focus:outline-none"
              >
                <option value="1080p">Ultra HD (1080p 60fps)</option>
                <option value="720p">Standard HD (720p 30fps)</option>
                <option value="source">Identique au fichier source</option>
              </select>
            </div>
          </div>

          {/* Section: Autosave du projet */}
          <div className="bg-slate-950/40 border border-slate-850/60 p-3 rounded-xl flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className={`p-2 rounded-lg border shrink-0 transition-colors ${
                autosaveActive 
                  ? "bg-emerald-950/35 border-emerald-900/40 text-emerald-400" 
                  : "bg-slate-900 border-slate-800 text-slate-400"
              }`}>
                <Database className="w-4 h-4" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <span className="font-semibold text-slate-200 block truncate">Sauvegarde Automatique</span>
                <p className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                  {autosaveActive ? (
                    <>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse inline-block"></span>
                      <span>Enregistré à : {lastSavedTime || "À l'instant"}</span>
                    </>
                  ) : (
                    <>
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-600 inline-block"></span>
                      <span>Désactivé (Pas de persistance)</span>
                    </>
                  )}
                </p>
              </div>
            </div>
            
            <button
              type="button"
              onClick={() => {
                const nextVal = !autosaveActive;
                setAutosaveActive(nextVal);
                if (nextVal) {
                  const now = new Date();
                  const formatted = now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
                  setLastSavedTime(formatted);
                  localStorage.setItem("sat_last_saved_time", formatted);
                }
              }}
              className={`px-3 py-1 text-[10px] font-mono tracking-wider font-bold rounded-md border cursor-pointer transition-all uppercase select-none ${
                autosaveActive 
                  ? "border-emerald-800 bg-emerald-950/40 text-emerald-400 hover:bg-emerald-950/60" 
                  : "border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-800/80 hover:text-slate-300"
              }`}
            >
              {autosaveActive ? "Actif" : "Inactif"}
            </button>
          </div>

          {/* 12-Steps Pipeline V1-V3 selector cards */}
          <div className="space-y-2">
            <label className="text-xs font-mono tracking-wider text-slate-400 uppercase">Niveau d'Anti-Repost Matrice V1-V3</label>
            <div className="grid grid-cols-3 gap-2">
              
              <button 
                type="button"
                onClick={() => setAntiRepostLevel("V1")}
                className={`flex flex-col p-3 rounded-xl border text-left transition-all ${
                  antiRepostLevel === "V1" 
                    ? "border-amber-500 bg-amber-950/20 text-white" 
                    : "border-slate-800 bg-slate-950/40 text-slate-400 hover:border-slate-700"
                }`}
              >
                <span className="text-xs font-black text-amber-400 font-mono">V1 BASIC</span>
                <span className="text-[10px] mt-1 text-slate-400 leading-tight">Altération hash globale, métadonnées & décalage micro-audio.</span>
              </button>

              <button 
                type="button"
                onClick={() => setAntiRepostLevel("V2")}
                className={`flex flex-col p-3 rounded-xl border text-left transition-all ${
                  antiRepostLevel === "V2" 
                    ? "border-orange-500 bg-orange-950/20 text-white" 
                    : "border-slate-800 bg-slate-950/40 text-slate-400 hover:border-slate-700"
                }`}
              >
                <span className="text-xs font-black text-orange-400 font-mono">V2 ADVAN.</span>
                <span className="text-[10px] mt-1 text-slate-400 leading-tight">V1 + Bruit de sub-pixel, défilement asymétrique & pitch audio.</span>
              </button>

              <button 
                type="button"
                onClick={() => setAntiRepostLevel("V3")}
                className={`flex flex-col p-3 rounded-xl border text-left transition-all relative overflow-hidden ${
                  antiRepostLevel === "V3" 
                    ? "border-rose-500 bg-rose-950/20 text-white" 
                    : "border-slate-800 bg-slate-950/40 text-slate-400 hover:border-slate-700"
                }`}
              >
                <div className="absolute right-0 top-0 bg-rose-600 text-[8px] font-bold text-white px-1.5 py-0.5 rounded-bl">IA</div>
                <span className="text-xs font-black text-rose-400 font-mono">V3 FUSION</span>
                <span className="text-[10px] mt-1 text-slate-400 leading-tight">V2 + Cadence dynamique, hachage vectoriel & distorsion de phase.</span>
              </button>

            </div>
          </div>

          {/* Style transfer picker */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="text-xs text-slate-300 font-semibold">Filtre Artistique / Vibe Transfert</label>
              <span className="text-[10px] text-rose-400">8+ Modèles Neuronaux</span>
            </div>
            <select 
              value={styleTransfer} 
              onChange={(e) => setStyleTransfer(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:ring-1 focus:ring-rose-500 focus:outline-none"
            >
              <option value="None">Aucun (Couleurs d'origine)</option>
              <option value="Cartoon">Style Cartoon (Contours vifs & tons gais)</option>
              <option value="Anime GTA V">Style Anime (Manga japonais coloré)</option>
              <option value="Manga japonais">Style Manga (Trame de gris contrastée)</option>
              <option value="Bande dessinée">Style Bande Dessinée (Saturations denses)</option>
              <option value="Peinture à l'huile">Style Peinture à l'huile (Fauvisme riche)</option>
              <option value="Aquarelle">Style Aquarelle (Teintes diffuses & douces)</option>
              <option value="Croquis au crayon">Style Croquis au Crayon (Filiation de grisés)</option>
              <option value="Pixel Art">Style Pixel Art (Contrastes 8-bits saturés)</option>
              <option value="Retro VHS">Style Rétro VHS (Grain d'époque, tracking bas)</option>
              <option value="Cinema Film v2">Style Film Cinéma (Warm Teal & Orange lut)</option>
              <option value="Noir et Blanc Pro">Style Noir & Blanc (Argentique contrasté)</option>
              <option value="Cyberpunk Neon">Style Cyberpunk (Néons électriques & ombres bleues)</option>
              <option value="Futuriste Cyber">Style Futuriste (Faisceaux bleutés ultra-lumineux)</option>
              <option value="3D Pixar Disney">Style Pixar (3D Disney, reflets lisses et modelés)</option>
            </select>
          </div>

          {/* Dynamic AI voiceover text inputs (ElevenLabs config) */}
          <div className="space-y-2 bg-slate-950/60 p-3 rounded-xl border border-slate-850">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <Music className="w-4 h-4 text-rose-500" />
                Doublage / Voix Off IA (ElevenLabs)
              </span>
              <span className="text-[9px] font-mono text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded">Optionnel</span>
            </div>
            <textarea 
              value={voiceOverText}
              onChange={(e) => setVoiceOverText(e.target.value)}
              placeholder="Saisissez le texte que la voix off IA doit lire de manière synchronisée avec la vidéo..."
              className="w-full h-16 bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-rose-500"
            />
            <div className="flex gap-2">
              <select 
                value={subtitlesStyle} 
                onChange={(e) => setSubtitlesStyle(e.target.value)}
                className="flex-1 bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[10px]"
              >
                <option value="TikTok Yellow Bold">Voix Masculine (Clonage Rapide)</option>
                <option value="TikTok White Heavy">Voix Féminine (Storytelling)</option>
                <option value="Minimal Noir">Voix Profonde (Énigmatique/IA)</option>
              </select>
              <select 
                value={subtitlesTranslate} 
                onChange={(e) => setSubtitlesTranslate(e.target.value)}
                className="flex-1 bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[10px] text-slate-200"
              >
                <option value="None">Pas de traduction (Français)</option>
                <option value="FR_TO_EN">Anglais (US)</option>
                <option value="FR_TO_ES">Espagnol (ES)</option>
                <option value="FR_TO_PT">Portugais (PT)</option>
                <option value="FR_TO_AR">Arabe (AR)</option>
                <option value="FR_TO_SW">Swahili (SW)</option>
              </select>
            </div>
          </div>

          {/* Section: Optionnel - Édition Média & Recadrage */}
          <div className="bg-slate-950/40 border border-slate-900 rounded-xl overflow-hidden transition-all">
            <button
              type="button"
              onClick={() => setShowAdvancedEditing(!showAdvancedEditing)}
              className="w-full flex items-center justify-between p-3 text-xs font-semibold text-slate-200 hover:bg-slate-900/40 transition-colors"
            >
              <span className="flex items-center gap-1.5 text-rose-400 font-mono">
                <Scissors className="w-4 h-4 text-rose-500" />
                [ACCORDEON] ÉDITION AVANCÉE
              </span>
              <span className="text-[10px] font-mono text-slate-450 underline">
                {showAdvancedEditing ? "Replier" : "Déplier"}
              </span>
            </button>

            {showAdvancedEditing && (
              <div className="p-3 border-t border-slate-900 bg-slate-950/80 space-y-3 animate-fade-in text-xs">
                {/* Trim boundaries */}
                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-[10px] text-slate-400">
                    <span>Trim Début : {trimStart}s</span>
                    <span>Trim Fin : {trimEnd}s</span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="range"
                      min={0}
                      max={duration}
                      step={0.5}
                      value={trimStart}
                      onChange={(e) => setTrimStart(parseFloat(e.target.value))}
                      className="w-full accent-rose-500"
                    />
                    <input
                      type="range"
                      min={1}
                      max={duration}
                      step={0.5}
                      value={trimEnd}
                      onChange={(e) => setTrimEnd(parseFloat(e.target.value))}
                      className="w-full accent-rose-500"
                    />
                  </div>
                </div>

                {/* Rotation, Vitesse */}
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="space-y-1">
                    <label className="text-slate-400 font-mono text-[10px]">Rotation</label>
                    <select
                      value={rotation}
                      onChange={(e) => setRotation(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[10px] text-slate-200"
                    >
                      <option value="0">0° (Original)</option>
                      <option value="90">90° Droite</option>
                      <option value="180">180° Retourné</option>
                      <option value="270">90° Gauche</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-400 font-mono text-[10px]">Vitesse</label>
                    <select
                      value={speed}
                      onChange={(e) => setSpeed(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[10px] text-slate-200"
                    >
                      <option value="0.5x">0.5x (Ralenti)</option>
                      <option value="1x">1.0x (Normal)</option>
                      <option value="1.25x">1.25x (Accéléré)</option>
                      <option value="1.5x">1.5x</option>
                      <option value="2x">2.0x (Rapide)</option>
                    </select>
                  </div>
                </div>

                {/* Crop & Options */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-slate-400 font-mono text-[10px]">Cadrage</label>
                    <select
                      value={cropStyle}
                      onChange={(e) => setCropStyle(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[10px] text-slate-200"
                    >
                      <option value="Fit Aspect">Ajuster (Fit)</option>
                      <option value="Zoom Fill">Zoomer & Remplir (Fill)</option>
                      <option value="Letterbox Black">Letterbox Noir</option>
                      <option value="Blurry Sides">Bords Floutés (Cinématique)</option>
                      <option value="Manual Crop">✂️ Recadrage Manuel (Interactif)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-400 font-mono text-[10px]">Vidéo Inversée</label>
                    <label className="flex items-center gap-1.5 mt-1 text-[10px] cursor-pointer text-slate-300">
                      <input
                        type="checkbox"
                        checked={reverseVideo}
                        onChange={(e) => setReverseVideo(e.target.checked)}
                        className="rounded bg-slate-900 border-slate-800 text-rose-500"
                      />
                      Activer le Reverse
                    </label>
                  </div>

                  {cropStyle === "Manual Crop" && (
                    <div className="col-span-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800/80 space-y-2 animate-fade-in text-[10.5px]">
                      <div className="flex justify-between items-center text-slate-300">
                        <span className="font-semibold text-[10px] text-rose-400 flex items-center gap-1">
                          <span>✂️</span> Recadrage Manuel Interactif
                        </span>
                        <button
                          type="button"
                          onClick={() => setManualCropBox({ x: 15, y: 15, w: 70, h: 70 })}
                          className="text-[9px] bg-slate-900 hover:bg-slate-800 px-1.5 py-0.5 rounded text-white font-mono cursor-pointer border border-slate-800 active:scale-95 transition-transform"
                        >
                          Réinitialiser
                        </button>
                      </div>
                      <div className="grid grid-cols-4 gap-1 text-[9px] text-slate-400 font-mono text-center">
                        <div className="bg-slate-900/60 p-1 rounded border border-slate-800/40">
                          <div className="text-slate-500">X pos</div>
                          <div className="font-semibold text-slate-300">{manualCropBox.x}%</div>
                        </div>
                        <div className="bg-slate-900/60 p-1 rounded border border-slate-800/40">
                          <div className="text-slate-500">Y pos</div>
                          <div className="font-semibold text-slate-300">{manualCropBox.y}%</div>
                        </div>
                        <div className="bg-slate-900/60 p-1 rounded border border-slate-800/40">
                          <div className="text-slate-500 font-bold">Largeur</div>
                          <div className="font-semibold text-rose-400">{manualCropBox.w}%</div>
                        </div>
                        <div className="bg-slate-900/60 p-1 rounded border border-slate-800/40">
                          <div className="text-slate-500 font-bold">Hauteur</div>
                          <div className="font-semibold text-rose-400">{manualCropBox.h}%</div>
                        </div>
                      </div>
                      
                      {/* Presets Grid */}
                      <div className="space-y-1">
                        <span className="text-[9px] text-slate-500 font-mono">Sélection Rapide :</span>
                        <div className="grid grid-cols-3 gap-1">
                          <button
                            type="button"
                            onClick={() => setManualCropBox({ x: 25, y: 25, w: 50, h: 50 })}
                            className="bg-slate-900 hover:bg-slate-800 p-1 rounded text-[9px] text-slate-300 text-center border border-slate-800 cursor-pointer transition-colors"
                          >
                            Centré (50%)
                          </button>
                          <button
                            type="button"
                            onClick={() => setManualCropBox({ x: 5, y: 5, w: 90, h: 90 })}
                            className="bg-slate-900 hover:bg-slate-800 p-1 rounded text-[9px] text-slate-300 text-center border border-slate-800 cursor-pointer transition-colors"
                          >
                            Plein Écran
                          </button>
                          <button
                            type="button"
                            onClick={() => setManualCropBox({ x: 30, y: 15, w: 40, h: 70 })}
                            className="bg-slate-900 hover:bg-slate-800 p-1 rounded text-[9px] text-slate-300 text-center border border-slate-800 cursor-pointer transition-colors"
                          >
                            Focus Vertical
                          </button>
                        </div>
                      </div>
                      
                      <p className="text-[9px] text-slate-400 leading-snug">
                        💡 Glissez les angles roses du cadre de recadrage directement sur la vidéo "Original" pour ajuster l'image.
                      </p>
                    </div>
                  )}
                </div>

                {/* Background color keying */}
                <div className="bg-slate-900 p-2 rounded border border-slate-800 space-y-1.5">
                  <label className="text-slate-400 font-mono text-[10px]">Élimination d'Arrière-plan (IA Keying)</label>
                  <div className="flex gap-2 items-center">
                    <select
                      value={backgroundMode}
                      onChange={(e) => setBackgroundMode(e.target.value)}
                      className="flex-1 bg-slate-950 border border-slate-800 rounded px-2 py-1 text-[10.5px] text-slate-200"
                    >
                      <option value="original">Conserver le fond</option>
                      <option value="remove_ia">Détourer le sujet principal (IA)</option>
                      <option value="chromakey">Remplacer par couleur unie</option>
                      <option value="blur_depth">Flou de champ (Bokeh)</option>
                    </select>
                    {backgroundMode === "chromakey" && (
                      <input
                        type="color"
                        value={backgroundCustomColor}
                        onChange={(e) => setBackgroundCustomColor(e.target.value)}
                        className="w-6 h-6 border-0 bg-transparent cursor-pointer rounded"
                      />
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Section: Optionnel - Améliorations Sonores & Filtres */}
          <div className="bg-slate-950/40 border border-slate-900 rounded-xl overflow-hidden transition-all">
            <button
              type="button"
              onClick={() => setShowAdvancedAudio(!showAdvancedAudio)}
              className="w-full flex items-center justify-between p-3 text-xs font-semibold text-slate-200 hover:bg-slate-900/40 transition-colors"
            >
              <span className="flex items-center gap-1.5 text-rose-400 font-mono">
                <Music className="w-4 h-4 text-emerald-500" />
                [ACCORDEON] AUDIO, LUT & HARMONIQUE
              </span>
              <span className="text-[10px] font-mono text-slate-450 underline">
                {showAdvancedAudio ? "Replier" : "Déplier"}
              </span>
            </button>

            {showAdvancedAudio && (
              <div className="p-3 border-t border-slate-900 bg-slate-950/80 space-y-3 animate-fade-in text-xs">
                {/* Temporal Denoise & Stabilization */}
                <div className="grid grid-cols-2 gap-2 text-[10.5px]">
                  <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={denoiseTemporal}
                      onChange={(e) => setDenoiseTemporal(e.target.checked)}
                      className="rounded bg-slate-900 border-slate-800 text-rose-500"
                    />
                    Débruitage Temporel
                  </label>
                  <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={stabilization}
                      onChange={(e) => setStabilization(e.target.checked)}
                      className="rounded bg-slate-900 border-slate-800 text-rose-500"
                    />
                    Stabilisation FFT
                  </label>
                </div>

                {/* LUT styling, Face exposure, HDR */}
                <div className="space-y-1.5">
                  <label className="text-slate-400 font-mono text-[10px]">Fichier LUT 3D (Style Colorimétrique)</label>
                  <select
                    value={colorCorrectionLut}
                    onChange={(e) => setColorCorrectionLut(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[10px] text-slate-200"
                  >
                    <option value="None">Standard LUT</option>
                    <option value="Teal and Orange">Teal & Orange (Cinéma Hollywood)</option>
                    <option value="Fuji Astia 100">Fuji Rec709 (Aesthetic chaud)</option>
                    <option value="Kodak Ektar Pro">Kodak Ektar Pro V4</option>
                    <option value="Matrix Green Mood">Matrice Virtuelle (Filtre vert hacker)</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[10.5px]">
                  <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={faceBrightness}
                      onChange={(e) => setFaceBrightness(e.target.checked)}
                      className="rounded bg-slate-900 border-slate-800 text-rose-500"
                    />
                    Éclat visage IA
                  </label>
                  <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hdrContrast}
                      onChange={(e) => setHdrContrast(e.target.checked)}
                      className="rounded bg-slate-900 border-slate-800 text-rose-500"
                    />
                    Régulateur HDR v2
                  </label>
                </div>

                {/* Vocal cleaner, Normalizer target */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-slate-400 font-mono text-[10px]">Nettoyeur Vocal</label>
                    <select
                      value={vocalCleaner}
                      onChange={(e) => setVocalCleaner(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[9.5px] text-slate-200"
                    >
                      <option value="None">Désactivé</option>
                      <option value="Gate Denoise">Gate Denoise (-12dB)</option>
                      <option value="Dereverb Neural">Déréverbération IA</option>
                      <option value="Isolate Voice">Isoler le chant (Stems)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-400 font-mono text-[10px]">Cible LUFS</label>
                    <select
                      value={audioLUFSTarget}
                      onChange={(e) => setAudioLUFSTarget(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[9.5px] text-slate-200"
                    >
                      <option value="None">Standard</option>
                      <option value="-14">TikTok / Spotify (-14 LUFS)</option>
                      <option value="-16">Apple Podcasts (-16 LUFS)</option>
                      <option value="-9">Loudness Maximum (-9 LUFS)</option>
                    </select>
                  </div>
                </div>

                {/* Background music tracks, audio fades */}
                <div className="space-y-2 p-2 bg-slate-905 border border-slate-800 rounded">
                  <div className="flex justify-between items-center text-[10px] font-mono text-slate-400">
                    <span>Boucle Musicale d'Ambiance</span>
                    <label className="flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={audioFade}
                        onChange={(e) => setAudioFade(e.target.checked)}
                        className="rounded accent-rose-500 bg-slate-950 text-rose-500 scale-90"
                      />
                      Fade in/out
                    </label>
                  </div>
                  <div className="flex gap-1.5 items-center">
                    <select
                      value={backgroundMusic}
                      onChange={(e) => setBackgroundMusic(e.target.value)}
                      className="flex-1 bg-slate-950 border border-slate-800 rounded px-2 py-1 text-[10px] text-slate-200"
                    >
                      <option value="None">Pas de musique de fond</option>
                      <option value="LoFi Chill study">Lo-Fi Détente (Sans droits)</option>
                      <option value="Ambient Synthwave">Synthwave Énergique Beats</option>
                      <option value="Cinematic Orchestral">Épique & Tension (Storytelling)</option>
                      <option value="Corporate Tech beat">Tech Minimal d'Arrière-plan</option>
                    </select>
                    {backgroundMusic !== "None" && (
                      <div className="flex items-center gap-1 shrink-0 w-20">
                        <Volume2 className="w-3 h-3 text-emerald-400" />
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={backgroundMusicVolume}
                          onChange={(e) => setBackgroundMusicVolume(parseFloat(e.target.value))}
                          className="w-full accent-emerald-500 h-1"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Real-time audio waveform visualizer reacting to play/pause, volume, and mute */}
                <WaveformVisualizer isPlaying={isPlaying} isMuted={isMuted} volume={volume} videoRef={videoRef} />
              </div>
            )}
          </div>

          {/* Section: Optionnel - PACK EFFETS PROS */}
          <div className="bg-slate-950/40 border border-slate-900 rounded-xl overflow-hidden transition-all">
            <button
              type="button"
              onClick={() => setShowProPack(!showProPack)}
              className="w-full flex items-center justify-between p-3 text-xs font-semibold text-slate-200 hover:bg-slate-900/40 transition-colors"
            >
              <span className="flex items-center gap-1.5 text-rose-400 font-mono">
                <Sparkles className="w-4 h-4 text-rose-500 animate-pulse" />
                🏆 PACK EFFETS IA & CINÉMA (PRO)
              </span>
              <span className="text-[10px] font-mono text-slate-450 underline">
                {showProPack ? "Replier" : "Déplier"}
              </span>
            </button>

            {showProPack && (
              <div className="p-3 border-t border-slate-900 bg-slate-950/80 space-y-4 animate-fade-in text-xs text-slate-300">
                
                {/* Subsection 1: Effets cinématographiques */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
                      🎬 Effets Cinématographiques
                    </span>
                    <span className="text-[9px] font-mono text-rose-400 bg-rose-950/40 px-1.5 py-0.5 rounded">Vitesse & Optique</span>
                  </div>
                  <select
                    value={cinematicEffect}
                    onChange={(e) => setCinematicEffect(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-[10.5px] focus:outline-none focus:ring-1 focus:ring-rose-500"
                  >
                    <option value="None">Aucun effet optique</option>
                    <option value="Slow motion">Slow motion (Ralenti cinématique x0.5)</option>
                    <option value="Speed ramping">Speed ramping (Accélération progressive & fluide)</option>
                    <option value="Time-lapse">Time-lapse (Prise de vue accélérée dynamique)</option>
                    <option value="Hyperlapse">Hyperlapse (Soutenu par stabilisation de flux)</option>
                    <option value="Zoom cinématique">Zoom cinématique (Travelling optique lent)</option>
                    <option value="Dolly zoom">Dolly zoom (Travelling contrarié de Vertigo)</option>
                    <option value="Flou d'arrière-plan">Flou d'arrière-plan (Simulation grande ouverture f/1.4)</option>
                    <option value="Profondeur de champ artificielle">Profondeur de champ artificielle graduée</option>
                    <option value="Lens flare">Lens flare (Faisceaux lumineux anamorphiques bleutés)</option>
                    <option value="Effet anamorphique">Effet anamorphique (Format Cinémascope 2.39:1)</option>
                    <option value="Effet pellicule film">Effet pellicule film (Grain et brûlures de pellicule 35mm)</option>
                  </select>
                </div>

                {/* Subsection 2: Couleurs et filtres */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
                      🌈 Couleurs & Filtres Spectroscopiques
                    </span>
                    <span className="text-[9px] font-mono text-rose-400 bg-rose-950/40 px-1.5 py-0.5 rounded">Spectre</span>
                  </div>
                  <select
                    value={colorFilter}
                    onChange={(e) => setColorFilter(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-[10.5px] focus:outline-none focus:ring-1 focus:ring-rose-500"
                  >
                    <option value="None">Pas de filtre de chromatographie</option>
                    <option value="Correction colorimétrique">Correction colorimétrique (Balances des blancs & Niveaux)</option>
                    <option value="LUTs cinématographiques">LUTs cinématographiques (Étalonnage pro DCI-P3)</option>
                    <option value="Vintage">Vintage (Désaturation nostalgique & Lomo)</option>
                    <option value="Teal & Orange">Teal & Orange (Contraste chaud/froid hollywoodien)</option>
                    <option value="HDR">HDR (High Dynamic Range auto-équilibré)</option>
                    <option value="Noir et blanc">Noir et blanc (Argentique contrasté & dramatique)</option>
                    <option value="Sépia">Sépia (Charme d'époque & tons chauds d'antiquité)</option>
                    <option value="Néon">Néon (Éclats luminescents de néons cyberpunk)</option>
                    <option value="Glow lumineux">Glow lumineux (Diffusion de rêve & Bloom atmosphérique)</option>
                    <option value="Saturation intelligente">Saturation intelligente (Éclat naturel sans visages rouges)</option>
                  </select>
                </div>

                {/* Subsection 3: Effets TikTok / Reels */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
                      📱 Effets TikTok / Reels Viraux
                    </span>
                    <span className="text-[9px] font-mono text-rose-400 bg-rose-950/40 px-1.5 py-0.5 rounded">Retention Plan</span>
                  </div>
                  <select
                    value={tiktokEffect}
                    onChange={(e) => setTiktokEffect(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-[10.5px] focus:outline-none focus:ring-1 focus:ring-rose-500"
                  >
                    <option value="None">Aucun effet viral actif</option>
                    <option value="Auto Zoom sur les visages">Auto Zoom intelligent sur les visages (Keyframing)</option>
                    <option value="Effet shake">Effet shake (Secousses dynamiques lors des impacts)</option>
                    <option value="Beat sync">Beat sync (Synchronisation rythmique avec les beats)</option>
                    <option value="Freeze frame">Freeze frame (Arrêts sur image stylisés avec focus)</option>
                    <option value="Clone effect">Clone effect (Dédoublement spectral du sujet actif)</option>
                    <option value="Split screen">Split screen (Écrans séparés bento style ou duo 2x2)</option>
                    <option value="Effet miroir">Effet miroir (Glissement symétrique asymogène)</option>
                    <option value="Effet boucle infinie">Effet boucle infinie (Raccord idéal audio-vidéo de 1s)</option>
                    <option value="Reverse video">Reverse video (Inversion de la trame temporelle)</option>
                    <option value="Flash transitions">Flash transitions (Rallonges blanches rapides impact)</option>
                  </select>
                </div>

                {/* Subsection 4: IA Avancée */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
                      🤖 Intelligence Artificielle Avancée
                    </span>
                    <span className="text-[9px] font-mono text-rose-400 bg-rose-950/40 px-1.5 py-0.5 rounded">Réseau Neuronal</span>
                  </div>
                  <select
                    value={advancedAiMode}
                    onChange={(e) => setAdvancedAiMode(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-[10.5px] focus:outline-none focus:ring-1 focus:ring-rose-500"
                  >
                    <option value="None">Aucun processus neuronal lourd</option>
                    <option value="Suppression d'arrière-plan">Suppression d'arrière-plan (Détorage sans fond vert)</option>
                    <option value="Changement de fond">Changement de fond (Insertion de studios virtuels / décors)</option>
                    <option value="Remplacement du ciel">Remplacement du ciel (Couchés de soleil d'or / Aurores)</option>
                    <option value="Colorisation de vidéos anciennes">Colorisation de vidéos anciennes par réseau antagoniste</option>
                    <option value="Amélioration de résolution (HD → 4K)">Amélioration de résolution (Upscaler IA HD → 4K UHD)</option>
                    <option value="Suppression d'objets">Suppression d'objets (Inpainting contextuel d'objets ou passants)</option>
                    <option value="Suivi automatique de sujet">Suivi automatique de sujet (Face Tracking Intelligent)</option>
                    <option value="Recadrage automatique pour TikTok">Recadrage automatique pour TikTok (Smart fit centering)</option>
                    <option value="Génération automatique de clips courts">Génération automatique de clips courts (Hooks viraux automatiques)</option>
                  </select>
                </div>

                {/* Subsection 5: Transitions */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
                      ✨ Transitions Cinématiques
                    </span>
                    <span className="text-[9px] font-mono text-rose-400 bg-rose-950/40 px-1.5 py-0.5 rounded">Coupe active</span>
                  </div>
                  <select
                    value={transitionEffect}
                    onChange={(e) => setTransitionEffect(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-[10.5px] focus:outline-none focus:ring-1 focus:ring-rose-500"
                  >
                    <option value="None">Aucune transition forcée</option>
                    <option value="Fondu">Fondu (Enchaîné doux ou fondu au noir)</option>
                    <option value="Glissement">Glissement (Gauchissement dynamique des côtés)</option>
                    <option value="Zoom">Zoom (Whip zoom / Agrandissement d'impact)</option>
                    <option value="Rotation">Rotation (Spin flow orbital cinétique)</option>
                    <option value="Flash">Flash (Glow d'impact blanc et surexposer)</option>
                    <option value="Dissolution">Dissolution (Morphing de pixels et dispersion gazeuse)</option>
                    <option value="Morphing">Morphing (AI morphing fusionnel de visages/clichés)</option>
                    <option value="Transition 3D">Transition 3D (Cube de re-seeding tridimensionnel)</option>
                    <option value="Transition caméra">Transition caméra (Secousses et panoplies de caméra de poche)</option>
                    <option value="Transition lumière">Transition lumière (Light leaks artificiels / Flare de transition)</option>
                  </select>
                </div>

                {/* Subsection 6: Audio */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
                      🎵 Traitement Acoustique & Audio
                    </span>
                    <span className="text-[9px] font-mono text-rose-400 bg-rose-950/40 px-1.5 py-0.5 rounded">Stems Son</span>
                  </div>
                  <select
                    value={audioEnhancementMode}
                    onChange={(e) => setAudioEnhancementMode(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-[10.5px] focus:outline-none focus:ring-1 focus:ring-rose-500"
                  >
                    <option value="None">Pas de traitement acoustique spécifique</option>
                    <option value="Réduction du bruit">Réduction du bruit (Filtre multibande anti-souffle)</option>
                    <option value="Suppression des silences">Suppression des silences (Coupure automatique des hésitations)</option>
                    <option value="Amélioration de la voix">Amélioration de la voix (Normalisation & Compression de studio)</option>
                    <option value="Musique de fond automatique">Musique de fond automatique (Acoustique libre de droits)</option>
                    <option value="Effets sonores">Effets sonores (Ajout de Whoosh de transition & Bass drops)</option>
                    <option value="Voice-over IA">Voice-over IA (Clonage rapide ou Voix off de narration ElevenLabs)</option>
                    <option value="Traduction vocale">Traduction vocale (Overdubbing IA conservant l'intonation)</option>
                  </select>
                </div>

                {/* Subsection 7: Sous-titres et texte */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
                      📝 Sous-titres & Typographie Active
                    </span>
                    <span className="text-[9px] font-mono text-rose-400 bg-rose-950/40 px-1.5 py-0.5 rounded">Titrage</span>
                  </div>
                  <select
                    value={subtitleMode}
                    onChange={(e) => setSubtitleMode(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-[10.5px] focus:outline-none focus:ring-1 focus:ring-rose-500"
                  >
                    <option value="None">Aucun titrage de dialogue en surimpression</option>
                    <option value="Sous-titres automatiques">Sous-titres automatiques (Transcription Whisper de haute fidélité)</option>
                    <option value="Sous-titres animés">Sous-titres animés (Élévation de style rebondissant TikTok)</option>
                    <option value="Karaoké mot par mot">Karaoké mot par mot (Variation de teinte sur la syllabe active)</option>
                    <option value="Texte dynamique">Texte dynamique (Affichage de grands hooks de texte intermédiaires)</option>
                    <option value="Kinetic typography">Kinetic typography (Mouvements de texte rythmés par l'énergie vocale)</option>
                    <option value="Emojis automatiques">Emojis automatiques (Intégration contextuelle d'emojis descriptifs)</option>
                    <option value="Traduction instantanée">Traduction instantanée (Médiation instantanée de langues)</option>
                  </select>
                </div>

                {/* Subsection 8: Fonctionnalités premium pour l'avenir */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-amber-400 flex items-center gap-1.5">
                      🚀 Lab d'Engagement Expérimental
                    </span>
                    <span className="text-[9px] font-mono text-amber-500 bg-amber-950/20 px-1.5 py-0.5 rounded border border-amber-900/40">VIP</span>
                  </div>
                  <select
                    value={premiumFutureFeature}
                    onChange={(e) => setPremiumFutureFeature(e.target.value)}
                    className="w-full bg-slate-900 border border-amber-600/30 rounded px-2.5 py-1.5 text-[10.5px] text-amber-200 hover:border-amber-500/50 transition-colors focus:outline-none focus:ring-1 focus:ring-amber-500"
                  >
                    <option value="None">Désactivé (Rechercher un module Premium...)</option>
                    <option value="Génération de B-roll par IA">Génération de B-roll par IA (B-Roll contextuel généré en flux continu)</option>
                    <option value="Avatar vidéo IA">Avatar vidéo IA (Remplacement du visage par un avatar photoréaliste)</option>
                    <option value="Clonage de voix (avec autorisation)">Clonage de voix (Biométrie sécurisée ElevenLabs)</option>
                    <option value="Génération automatique de miniatures">Génération automatique d'images miniatures de couverture (Vignette)</option>
                    <option value="Génération de titres et hashtags">Génération de titres et hashtags (Rédactions virales optimisées SEO)</option>
                    <option value="Création automatique de Shorts à partir de vidéos longues">Création automatique de Shorts (Extraction par détection de hooks)</option>
                    <option value="Détection des meilleurs moments d'une vidéo">Détection automatique des meilleurs moments de rétention</option>
                    <option value="Transformation vidéo en animation ou dessin animé">Transformation complète en animation de synthèse ou dessin animé (Cartoonify)</option>
                  </select>
                </div>

              </div>
            )}
          </div>

          {/* Clean smart edits toggles */}
          <div className="space-y-2 bg-slate-950/30 p-3 rounded-xl border border-slate-850/50">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs text-slate-300 font-semibold cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={autoCuts} 
                  onChange={(e) => setAutoCuts(e.target.checked)} 
                  className="rounded bg-slate-900 border-slate-800 text-rose-500 focus:ring-0 focus:ring-offset-0" 
                />
                Coupes intelligentes des silences (AutoCuts)
              </label>
              <Scissors className="w-3.5 h-3.5 text-slate-500" />
            </div>

            <div className="flex items-center justify-between mt-1">
              <label className="flex items-center gap-2 text-xs text-slate-300 font-semibold cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={audioEnhance} 
                  onChange={(e) => setAudioEnhance(e.target.checked)} 
                  className="rounded bg-slate-900 border-slate-800 text-rose-500 focus:ring-0 focus:ring-offset-0" 
                />
                Débruitage & Égalisation Pro de la voix
              </label>
              <Volume2 className="w-3.5 h-3.5 text-slate-500" />
            </div>
          </div>

          {/* Section: OPTIONNEL - PACK SÉCURITÉ & SPOOFING (V3) */}
          <div className="bg-slate-950/40 border border-slate-900 rounded-xl overflow-hidden transition-all bg-gradient-to-tr from-slate-950 via-indigo-950/20 to-slate-950">
            <button
              type="button"
              onClick={() => setShowV3SecurityPack(!showV3SecurityPack)}
              className="w-full flex items-center justify-between p-3.5 text-xs font-semibold text-slate-200 hover:bg-slate-900/40 transition-colors"
            >
              <span className="flex items-center gap-1.5 text-indigo-400 font-mono">
                <Shield className="w-4 h-4 text-indigo-500 animate-pulse" />
                🛡️ UNITÉ DE PURIFICATION & SPOOFING V3
              </span>
              <span className="text-[10px] font-mono text-slate-400 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                {showV3SecurityPack ? "Replier" : "Déplier"}
              </span>
            </button>

            {showV3SecurityPack && (
              <div className="p-3.5 border-t border-slate-900 bg-slate-950/60 space-y-4 animate-fade-in text-xs text-slate-300">
                
                {/* Subsection 3D Parallax & Semantic Shifts */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-slate-200 flex items-center gap-1">
                    🌐 Transformations Sémantiques & Cadrage
                  </span>
                  
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 font-mono">Changement de perspective (Parallaxe 3D)</label>
                    <select
                      value={parallaxeEffect}
                      onChange={(e) => setParallaxeEffect(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-[10.5px] text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="None">Désactivé (Parallaxe standard sédentaire)</option>
                      <option value="Tilt Left">Inclinaison gauche (-2% Skew + Parallaxe physique)</option>
                      <option value="Tilt Right">Inclinaison droite (+2% Skew + Parallaxe physique)</option>
                      <option value="Subtle Bulge">Lentille sphérique (Bombement micro-focale / Fisheye)</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between py-1 bg-slate-900/50 p-2 rounded border border-slate-900">
                    <label className="flex items-center gap-2 text-[10.5px] text-slate-350 font-medium cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={panAndScanSim} 
                        onChange={(e) => setPanAndScanSim(e.target.checked)} 
                        className="rounded bg-slate-950 border-slate-850 text-indigo-650 focus:ring-0 focus:ring-offset-0" 
                      />
                      <span>Mouvement dynamique (Pan & scan fluide)</span>
                    </label>
                    <Video className="w-3.5 h-3.5 text-indigo-400" />
                  </div>
                  <p className="text-[9.5px] text-slate-450 leading-relaxed pl-1">
                    Simule de micro-mouvements caméra aléatoires pour brouiller le pHash spatial sans nuire à la perception humaine.
                  </p>
                </div>

                {/* Subsection Metadata Spoofing */}
                <div className="space-y-2 border-t border-slate-900/60 pt-3">
                  <span className="text-[11px] font-bold text-slate-200 flex items-center gap-1">
                    🔧 Métadonnées "Propres" & Exif Spoofing
                  </span>

                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 font-mono">Appareil Photo Simulée (Atom Camera)</label>
                    <select
                      value={cameraSpoof}
                      onChange={(e) => setCameraSpoof(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-[10.5px] text-slate-250 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="DJI Osmo Pocket 3">DJI Osmo Pocket 3 Creator Edition</option>
                      <option value="iPhone 15 Pro">Apple iPhone 15 Pro Max (VideoToolbox)</option>
                      <option value="Sony FX3">Sony FX3 Cinema Line (ILME-FX3)</option>
                      <option value="GoPro HERO12">GoPro HERO12 Black Edition</option>
                      <option value="DJI Inspire 3 Enterprise">DJI Inspire 3 Zenmuse X9-8K Air</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 font-mono">Encodeur de Sortie Falsifiée</label>
                    <select
                      value={encoderSpoof}
                      onChange={(e) => setEncoderSpoof(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-[10.5px] text-slate-250 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="Apple VideoToolbox">Apple VideoToolbox H.264 Encoder (macOS API)</option>
                      <option value="Sony XAVC-S Studio">Sony XAVC-S Studio Mastering Suite</option>
                      <option value="DJI Osmo Pocket Studio">DJI Phantom Pro Studio Compressor</option>
                      <option value="FFmpeg Secure Spoofer">Bypass Media Compression Spoofer v3</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] text-slate-400 font-mono">Date de Création Falsifiée</label>
                    <input
                      type="datetime-local"
                      value={customCreationDate}
                      onChange={(e) => setCustomCreationDate(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded px-2 px-1 py-1 text-[10.5px] text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    <div className="flex gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          const d = new Date();
                          setCustomCreationDate(d.toISOString().substring(0, 16));
                        }}
                        className="text-[9px] hover:text-white px-2 py-0.5 bg-slate-900 rounded border border-slate-800"
                      >
                        Aujourd'hui
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const d = new Date();
                          d.setDate(d.getDate() - 3);
                          setCustomCreationDate(d.toISOString().substring(0, 16));
                        }}
                        className="text-[9px] hover:text-white px-2 py-0.5 bg-slate-900 rounded border border-slate-800"
                      >
                        Il y a 3 jours
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const d = new Date();
                          d.setFullYear(d.getFullYear() - 1);
                          setCustomCreationDate(d.toISOString().substring(0, 16));
                        }}
                        className="text-[9px] hover:text-white px-2 py-0.5 bg-slate-900 rounded border border-slate-800"
                      >
                        Il y a 1 an
                      </button>
                    </div>
                  </div>

                  {/* Micro spacing alteration */}
                  <div className="flex items-center justify-between py-1 bg-slate-900/50 p-2 rounded border border-slate-900 mt-2">
                    <label className="flex items-center gap-2 text-[10.5px] text-slate-350 font-medium cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={randomResolutionAlter} 
                        onChange={(e) => setRandomResolutionAlter(e.target.checked)} 
                        className="rounded bg-slate-950 border-slate-850 text-indigo-650 focus:ring-0 focus:ring-offset-0" 
                      />
                      <span>Altérer les dimensions (-2 px décalé)</span>
                    </label>
                    <Sliders className="w-3.5 h-3.5 text-indigo-400" />
                  </div>
                  <p className="text-[9.5px] text-slate-450 leading-relaxed pl-1">
                    Soustrait imperceptiblement 2 pixels (ex. 540x960 devient 538x958) afin d'annihiler la correspondance géométrique stricte.
                  </p>
                </div>

              </div>
            )}
          </div>

          {/* Trigger process validation button */}
          <button 
            type="button" 
            onClick={triggerConversion}
            disabled={activeJobId === "sat_processing"}
            className="w-full bg-rose-600 hover:bg-rose-500 text-white font-heavy text-sm py-3 px-4 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-rose-900/40 transition-all font-bold disabled:opacity-50 cursor-pointer"
          >
            {activeJobId === "sat_processing" ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Pipeline IA V3 en cours ...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                APPLIQUER MATRICE ANTI-REPOST V3
              </>
            )}
          </button>

          {/* Real-time processing progress tracking steps list */}
          {activeJobId && (
            <div className="bg-slate-950 p-4 rounded-xl border border-rose-950/30 space-y-3 animate-fade-in">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-rose-400 font-semibold">Tâche en cours : {activeJobId.substring(0, 12)}...</span>
                <span className="text-xs font-mono text-white bg-rose-950/50 px-2 py-0.5 rounded border border-rose-900/40">
                  {activeJob?.progress || 0}%
                </span>
              </div>
              
              <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                <div 
                  className="bg-rose-500 h-full transition-all duration-300"
                  style={{ width: `${activeJob?.progress || 10}%` }}
                ></div>
              </div>

              {/* Steps overview */}
              <div className="bg-slate-900/50 p-2.5 rounded text-[11px] space-y-1.5 font-mono">
                <div className="flex justify-between items-center text-slate-300">
                  <span>Extracteur audio ffmpeg-cuda :</span>
                  {activeJob?.progress > 15 ? <span className="text-emerald-400">Succès ✓</span> : <span className="text-amber-405 animate-pulse">Traitement</span>}
                </div>
                <div className="flex justify-between items-center text-slate-300">
                  <span>Whisper Transcription :</span>
                  {activeJob?.progress > 25 ? <span className="text-emerald-400">OK 💬</span> : <span className="text-slate-500">En attente</span>}
                </div>
                <div className="flex justify-between items-center text-slate-300 font-bold">
                  <span>Furtivité frames Satanizer :</span>
                  {activeJob?.progress > 70 ? (
                    <span className="text-emerald-400">12 étapes de brouillage activées ✓</span>
                  ) : activeJob?.progress > 30 ? (
                    <span className="text-rose-450 animate-pulse">Application Grille & Offset...</span>
                  ) : (
                    <span className="text-slate-500">En attente</span>
                  )}
                </div>
                <div className="flex justify-between items-center text-slate-300">
                  <span>Mixage audio & ElevenLabs :</span>
                  {activeJob?.progress > 85 ? <span className="text-emerald-400">Prêt 🎵</span> : <span className="text-slate-500">En attente</span>}
                </div>
                <div className="flex justify-between items-center text-slate-300">
                  <span>Finalisation de rendu MP4 :</span>
                  {activeJob?.progress === 100 ? <span className="text-emerald-400">Complété 🎉</span> : <span className="text-slate-500">Calcul</span>}
                </div>
              </div>

              {activeJob?.status === "completed" && (
                <div className="pt-2">
                  <a 
                    href="#preview-box" 
                    onClick={() => setPreviewStyle("processed")}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs py-2 px-3 rounded-lg flex items-center justify-center gap-1 text-center transition-all cursor-pointer"
                  >
                    <Eye className="w-4 h-4" /> Voir le résultat traité et purifié !
                  </a>
                </div>
              )}
            </div>
          )}

          {/* User local storage history list */}
          {pastJobs.length > 0 && (() => {
            const filtered = pastJobs.filter(j => {
              // Search query filter
              const matchesSearch = j.filename.toLowerCase().includes(historySearchQuery.toLowerCase()) || 
                                    j.id.toLowerCase().includes(historySearchQuery.toLowerCase());
              // Dropdown preset filter
              let matchesFilter = true;
              if (historyFilterPreset === "high-score") {
                matchesFilter = (j.viralScore || 0) >= 90;
              } else if (historyFilterPreset === "standard-preset") {
                matchesFilter = j.filename.includes("presets") || j.filename.includes("neon");
              }
              return matchesSearch && matchesFilter;
            });

            return (
              <div className="border-t border-slate-800 pt-3.5 space-y-3">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-slate-400">Historique des projets ({pastJobs.length})</span>
                    <span className="text-[10px] text-rose-400 font-mono">Simulations de rendus & Projets persistés</span>
                  </div>
                  
                  {/* Search and Filters row */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="relative">
                      <input 
                        type="text"
                        value={historySearchQuery}
                        onChange={(e) => setHistorySearchQuery(e.target.value)}
                        placeholder="Rechercher ..."
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-2 pr-6 py-1 text-[10.5px] text-slate-300 focus:outline-none focus:ring-1 focus:ring-rose-500"
                      />
                      {historySearchQuery && (
                        <button 
                          onClick={() => setHistorySearchQuery("")}
                          className="absolute right-1.5 top-1.5 text-[9px] text-slate-500 hover:text-slate-300"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                    <select
                      value={historyFilterPreset}
                      onChange={(e) => setHistoryFilterPreset(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-[10.5px] text-slate-300 focus:outline-none focus:ring-1 focus:ring-rose-500"
                    >
                      <option value="all">Tous les rendus</option>
                      <option value="high-score">Score Viral ≥ 90%</option>
                      <option value="standard-preset">Modèles standard</option>
                    </select>
                  </div>
                </div>

                {filtered.length === 0 ? (
                  <div className="bg-slate-950/40 border border-dashed border-slate-900 rounded-xl p-4 text-center text-slate-500 text-xs">
                    Aucun rendu ne correspond aux filtres.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1 scrollbar-thin">
                    {filtered.map((j) => (
                      <div 
                        key={j.id} 
                        onClick={() => restoreHistoryJob(j)}
                        className="bg-slate-950 hover:bg-slate-900/60 transition-colors p-3 rounded-xl border border-slate-900 flex justify-between items-center text-xs group cursor-pointer animate-fade-in"
                        title="Cliquer pour charger ce projet"
                      >
                        <div className="min-w-0 pr-2 flex-1">
                          <p className="font-semibold text-slate-200 truncate group-hover:text-rose-400 transition-colors">
                            {j.filename}
                          </p>
                          <div className="flex gap-2 items-center text-[9px] text-slate-500 font-mono mt-0.5">
                            <span>{j.id.substring(0, 10)}...</span>
                            <span>•</span>
                            <span className="text-emerald-400 font-bold">Score {j.viralScore || 94}%</span>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                          {/* Duplicate */}
                          <button
                            type="button"
                            onClick={(e) => duplicateHistoryJob(j, e)}
                            title="Dupliquer ce projet"
                            className="p-1 hover:bg-slate-900 rounded text-slate-500 hover:text-emerald-400 transition-colors cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          {/* Delete */}
                          <button
                            type="button"
                            onClick={(e) => deleteHistoryJob(j.id, e)}
                            title="Supprimer définitivement"
                            className="p-1 hover:bg-slate-900 rounded text-slate-500 hover:text-rose-500 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          
                          <span className="text-[10px] bg-rose-950/20 text-rose-400 border border-rose-900/20 px-1.5 py-0.5 rounded font-mono">
                            Ouvrir
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

        </section>

        {/* MIDDLE COLUMN (xl:col-span-12 or xl:col-span-5 depending on Theater Mode toggle) */}
        <section id="preview-box" className={`${isTheaterMode ? "xl:col-span-12 w-full max-w-5xl mx-auto" : "xl:col-span-5"} flex flex-col gap-6 transition-all duration-300`}>

          {/* Player box */}
          <div className="bg-slate-900/40 p-5 rounded-2xl border border-slate-900 flex flex-col gap-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Video className="w-5 h-5 text-rose-500" />
                <h2 className="font-bold text-base text-white">2. Lecteur Prévisualisation WebGL</h2>
              </div>
              
              <div className="flex items-center gap-2 flex-wrap shrink-0">
                <div className="flex gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-805 shrink-0">
                  <button 
                    type="button"
                    onClick={() => setPreviewStyle("original")}
                    className={`text-[10px] px-2 py-1 rounded-md transition-colors cursor-pointer ${
                      previewStyle === "original" ? "bg-slate-800 text-white font-semibold" : "text-slate-400 hover:text-slate-100"
                    }`}
                  >
                    Original
                  </button>
                  <button 
                    type="button"
                    onClick={() => setPreviewStyle("processed")}
                    className={`text-[10px] px-2 py-1 rounded-md transition-colors cursor-pointer ${
                      previewStyle === "processed" ? "bg-rose-600 text-white font-semibold" : "text-slate-400 hover:text-slate-100"
                    }`}
                  >
                    Traité
                  </button>
                  <button 
                    type="button"
                    onClick={() => setPreviewStyle("comparison")}
                    className={`text-[10px] px-2 py-1 rounded-md transition-colors cursor-pointer ${
                      previewStyle === "comparison" ? "bg-amber-600 text-white font-semibold" : "text-slate-400 hover:text-slate-100"
                    }`}
                  >
                    Comparaison Côte-à-Côte
                  </button>
                  <button 
                    type="button"
                    onClick={() => setPreviewStyle("audit")}
                    className={`text-[10px] px-2 py-1 rounded-md transition-colors cursor-pointer flex items-center gap-1 ${
                      previewStyle === "audit" ? "bg-indigo-600 text-white font-semibold animate-pulse" : "text-indigo-400 hover:text-indigo-100"
                    }`}
                  >
                    <Shield className="w-3 h-3" /> Audit Anti-Repost V3
                  </button>
                </div>

                <div className="relative group">
                  <button
                    type="button"
                    onClick={() => {
                      setIsTheaterMode(prev => {
                        const next = !prev;
                        playTheaterChime(next);
                        return next;
                      });
                    }}
                    className={`text-[10px] px-2.5 py-1 rounded-md transition-all cursor-pointer font-semibold flex items-center gap-1 border ${
                      isTheaterMode 
                        ? "bg-rose-950/85 text-rose-450 border-rose-800 hover:border-rose-700" 
                        : "bg-slate-950 text-slate-400 border-slate-805 hover:text-slate-100 hover:border-slate-800"
                    }`}
                    id="btn-theater-mode-toggle"
                  >
                    <Tv className="w-3.5 h-3.5" />
                    <span>{isTheaterMode ? "Quitter Théâtre" : "Mode Théâtre"}</span>
                  </button>
                  {/* Custom Tooltip */}
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-slate-950 text-[10px] text-slate-200 border border-slate-850 rounded-lg shadow-2xl opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-150 pointer-events-none w-64 z-50 font-sans tracking-wide leading-relaxed">
                    <p className="font-bold text-rose-400 mb-0.5">🎬 Mode Théâtre</p>
                    Agrandit l'aperçu vidéo et masque temporairement les colonnes latérales pour un focus visuel maximal et un contrôle de précision.
                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-950"></div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsNightVision(prev => !prev);
                    addToast(isNightVision ? "👁️ Mode Vision Nocturne désactivé" : "🌘 Mode Vision Nocturne activé pour soulager vos yeux !", "info");
                  }}
                  className={`text-[10px] px-2.5 py-1 rounded-md transition-all cursor-pointer font-semibold flex items-center gap-1 border ${
                    isNightVision 
                      ? "bg-emerald-950/90 text-emerald-400 border-emerald-800 hover:border-emerald-700 font-bold" 
                      : "bg-slate-950 text-slate-400 border-slate-805 hover:text-slate-100 hover:border-slate-800"
                  }`}
                  id="btn-night-vision-toggle"
                  title="Activer/Désactiver le Mode Vision Nocturne"
                >
                  <Moon className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{isNightVision ? "Vision Nocturne : ON" : "Vision Nocturne"}</span>
                </button>
              </div>
            </div>

            {/* Zoom / Loupe Controls Row */}
            <div className="flex items-center justify-between bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800/60 text-[10.5px]">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 font-mono text-[9px] uppercase tracking-wider">Loupe d'Aperçu :</span>
                <span className="font-mono font-bold text-rose-400 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded shadow-inner">
                  {previewCanvasZoom}%
                </span>
              </div>
              <div className="flex items-center gap-1">
                {/* Out Button */}
                <button
                  type="button"
                  disabled={previewCanvasZoom <= 50}
                  onClick={() => setPreviewCanvasZoom(z => Math.max(50, z - 10))}
                  title="Dézoomer"
                  className="p-1.5 bg-slate-900 hover:bg-slate-800 text-slate-350 rounded border border-slate-800/80 hover:text-white cursor-pointer transition-all active:scale-95 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center gap-1 font-mono"
                >
                  <ZoomOut className="w-3 h-3 text-slate-400" />
                  <span>-10%</span>
                </button>
                
                {/* Reset Button */}
                <button
                  type="button"
                  disabled={previewCanvasZoom === 100}
                  onClick={() => setPreviewCanvasZoom(100)}
                  title="Réinitialiser zoom à 100%"
                  className="px-2 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-350 text-[9px] font-mono rounded border border-slate-800/80 hover:text-rose-400 cursor-pointer transition-all active:scale-95 disabled:text-slate-600 disabled:border-slate-900/60 disabled:cursor-not-allowed"
                >
                  100% (Reset)
                </button>

                {/* In Button */}
                <button
                  type="button"
                  disabled={previewCanvasZoom >= 200}
                  onClick={() => setPreviewCanvasZoom(z => Math.min(200, z + 10))}
                  title="Zoomer"
                  className="p-1.5 bg-slate-900 hover:bg-slate-800 text-slate-350 rounded border border-slate-800/80 hover:text-white cursor-pointer transition-all active:scale-95 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center gap-1 font-mono"
                >
                  <ZoomIn className="w-3 h-3 text-slate-400" />
                  <span>+10%</span>
                </button>
              </div>
            </div>

            {/* Smart Video Canvas Simulation Frame (9:16 vertical layout to show off beautiful mobile focus) */}
            <div className="flex flex-col items-center bg-slate-950 p-4 rounded-xl border border-slate-800 min-h-[380px] relative justify-center overflow-auto scrollbar-thin w-full">
              
              {/* Background styling for the dynamic styles picked */}
              <div className={`absolute inset-0 transition-all duration-500 opacity-20 pointer-events-none blur-xl ${
                (previewStyle === "processed" || previewStyle === "comparison") && styleTransfer === "Cyberpunk Neon" ? "bg-gradient-to-tr from-cyan-600 via-purple-600 to-rose-600" :
                (previewStyle === "processed" || previewStyle === "comparison") && styleTransfer === "Anime GTA V" ? "bg-gradient-to-tr from-yellow-500 via-amber-600 to-orange-400" :
                (previewStyle === "processed" || previewStyle === "comparison") && styleTransfer === "Retro Cinematic" ? "bg-gradient-to-tr from-red-800 via-amber-900 to-amber-700" :
                (previewStyle === "processed" || previewStyle === "comparison") && styleTransfer.includes("Pixar") ? "bg-gradient-to-tr from-sky-450 to-indigo-700" :
                "bg-radial-gradient from-slate-800 to-slate-950"
              }`}></div>

              <div 
                style={{
                  transform: `scale(${previewCanvasZoom / 100})`,
                  transformOrigin: "center center",
                  transition: "transform 0.15s cubic-bezier(0.16, 1, 0.3, 1)"
                }}
                className={`flex flex-col sm:flex-row gap-6 justify-center items-center w-full relative z-10 ${
                  previewStyle === "comparison" ? "max-w-4xl" : ""
                }`}
              >
                
                <AnimatePresence mode="popLayout">
                  {/* 1. ORIGINAL PHONE (Rendered if previewStyle is 'original' OR 'comparison') */}
                  {(previewStyle === "original" || previewStyle === "comparison") && (
                    <motion.div
                      key="original-layout-pane"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                      className={`flex flex-col items-center gap-2 w-full transition-all duration-350 ${isTheaterMode ? "max-w-[280px] sm:max-w-[340px]" : "max-w-[210px]"}`}
                    >
                      {previewStyle === "comparison" && (
                        <span className="text-[10px] font-mono font-bold bg-slate-900 text-slate-400 border border-slate-800 px-2 py-0.5 rounded-full uppercase tracking-wider">
                          Original (Sans modifications)
                        </span>
                      )}

                      <div 
                        className={`${isTheaterMode ? "w-[240px] h-[420px] sm:w-[280px] sm:h-[490px]" : "w-[180px] h-[310px] sm:w-[210px] sm:h-[360px]"} bg-slate-900 rounded-[2rem] border-4 border-slate-850 shadow-2xl overflow-hidden relative flex flex-col justify-between transform hover:scale-[1.02] transition-transform duration-300`}
                        style={{
                          filter: isNightVision ? "invert(0.9) sepia(0.65) hue-rotate(150deg) brightness(0.65) contrast(1.15)" : "none"
                        }}
                      >
                        {/* Simulated Camera notch */}
                        <div className="absolute top-2 left-1/2 transform -translate-x-1/2 w-16 h-4 bg-slate-950 rounded-full z-20 flex items-center justify-center">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-800"></span>
                        </div>

                        {/* Video Playback */}
                        <div className="absolute inset-0 bg-slate-950 flex flex-col items-center justify-center text-center overflow-hidden">
                          {videoSourceUrl && (
                            <video
                              ref={videoOriginalRef}
                              src={videoSourceUrl}
                              className="absolute inset-0 w-full h-full object-cover select-none transition-all duration-300"
                              style={{ filter: "none" }}
                              loop
                              muted={isMuted}
                              playsInline
                              onLoadedMetadata={(e) => {
                                const d = e.currentTarget.duration;
                                if (d && !isNaN(d) && d > 0) {
                                  setDuration(d);
                                }
                              }}
                            />
                          )}

                          {videoSourceUrl && cropStyle === "Manual Crop" && (
                            <div className="absolute inset-0 z-30 select-none overflow-hidden">
                              {/* Draggable Bounding Crop Box */}
                              <div
                                style={{
                                  position: "absolute",
                                  left: `${manualCropBox.x}%`,
                                  top: `${manualCropBox.y}%`,
                                  width: `${manualCropBox.w}%`,
                                  height: `${manualCropBox.h}%`,
                                  boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.65)",
                                  cursor: "move",
                                  transition: isDraggingCrop 
                                    ? "none" 
                                    : "left 0.25s cubic-bezier(0.16, 1, 0.3, 1), top 0.25s cubic-bezier(0.16, 1, 0.3, 1), width 0.25s cubic-bezier(0.16, 1, 0.3, 1), height 0.25s cubic-bezier(0.16, 1, 0.3, 1)"
                                }}
                                onPointerDown={(e) => handleCropPointerDown(e, "move")}
                                className="border border-rose-500 rounded flex flex-col justify-between"
                              >
                                {/* Quick coordinates tag inside box */}
                                <div className="absolute top-1 left-1.5 bg-rose-600/90 text-white font-mono text-[7px] px-1 py-0.5 rounded font-semibold pointer-events-none tracking-tight z-50">
                                  {manualCropBox.w}% x {manualCropBox.h}%
                                </div>

                                {/* Rule of Thirds & Center Guidelines Overlay */}
                                <div className="absolute inset-0 pointer-events-none select-none z-10 transition-opacity duration-200">
                                  {/* Rule of Thirds: Vertical Lines */}
                                  <div className="absolute left-[33.33%] top-0 bottom-0 w-px border-l border-dashed border-rose-400/35"></div>
                                  <div className="absolute left-[66.67%] top-0 bottom-0 w-px border-l border-dashed border-rose-400/35"></div>

                                  {/* Rule of Thirds: Horizontal Lines */}
                                  <div className="absolute top-[33.33%] left-0 right-0 h-px border-t border-dashed border-rose-400/35"></div>
                                  <div className="absolute top-[66.67%] left-0 right-0 h-px border-t border-dashed border-rose-400/35"></div>

                                  {/* Center lines (subtle dotted indicator) */}
                                  <div className="absolute left-1/2 top-0 bottom-0 w-0 border-l border-dotted border-rose-500/45"></div>
                                  <div className="absolute top-1/2 left-0 right-0 h-0 border-t border-dotted border-rose-500/45"></div>

                                  {/* Fine Center Target Circle */}
                                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full border border-rose-500/50 bg-rose-500/10 flex items-center justify-center">
                                    <div className="w-1 h-1 rounded-full bg-rose-500"></div>
                                  </div>
                                </div>

                                {/* Drag handles at corners */}
                                <div className="flex justify-between w-full">
                                  {/* Top Left */}
                                  <div
                                    onPointerDown={(e) => handleCropPointerDown(e, "tl")}
                                    className="w-3.5 h-3.5 -mt-1.5 -ml-1.5 bg-rose-500 border border-white rounded-full cursor-nwse-resize active:scale-125 transition-transform shadow flex items-center justify-center relative z-40 touch-none"
                                  >
                                    <span className="w-1.5 h-1.5 rounded-full bg-white opacity-85"></span>
                                  </div>

                                  {/* Top Right */}
                                  <div
                                    onPointerDown={(e) => handleCropPointerDown(e, "tr")}
                                    className="w-3.5 h-3.5 -mt-1.5 -mr-1.5 bg-rose-500 border border-white rounded-full cursor-nesw-resize active:scale-125 transition-transform shadow flex items-center justify-center relative z-40 touch-none"
                                  >
                                    <span className="w-1.5 h-1.5 rounded-full bg-white opacity-85"></span>
                                  </div>
                                </div>

                                <div className="flex justify-between w-full">
                                  {/* Bottom Left */}
                                  <div
                                    onPointerDown={(e) => handleCropPointerDown(e, "bl")}
                                    className="w-3.5 h-3.5 -mb-1.5 -ml-1.5 bg-rose-500 border border-white rounded-full cursor-nesw-resize active:scale-125 transition-transform shadow flex items-center justify-center relative z-40 touch-none"
                                  >
                                    <span className="w-1.5 h-1.5 rounded-full bg-white opacity-85"></span>
                                  </div>

                                  {/* Bottom Right */}
                                  <div
                                    onPointerDown={(e) => handleCropPointerDown(e, "br")}
                                    className="w-3.5 h-3.5 -mb-1.5 -mr-1.5 bg-rose-500 border border-white rounded-full cursor-nwse-resize active:scale-125 transition-transform shadow flex items-center justify-center relative z-40 touch-none"
                                  >
                                    <span className="w-1.5 h-1.5 rounded-full bg-white opacity-85"></span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                          {videoSourceUrl && (
                            <div className="absolute top-11 left-3 right-3 z-30 flex justify-between pointer-events-none">
                              {/* Left side button: Fullscreen */}
                              <button
                                type="button"
                                onClick={() => setFullscreenPreview("original")}
                                className="pointer-events-auto p-1.5 bg-black/75 hover:bg-black text-white border border-slate-900 rounded-full shadow-lg transition-all scale-100 hover:scale-110 active:scale-95 cursor-pointer flex items-center justify-center"
                                title="Plein écran (Focus)"
                              >
                                <Maximize2 className="w-3.5 h-3.5 text-rose-400" />
                              </button>

                              {/* Right side button: Mute */}
                              <button
                                type="button"
                                onClick={() => setIsMuted(prev => !prev)}
                                className="pointer-events-auto p-1.5 bg-black/75 hover:bg-black text-white border border-slate-900 rounded-full shadow-lg transition-all scale-100 hover:scale-110 active:scale-95 cursor-pointer flex items-center justify-center"
                                title={isMuted ? "Activer le son" : "Couper le son"}
                              >
                                {isMuted ? (
                                  <VolumeX className="w-3.5 h-3.5 text-rose-500" />
                                ) : (
                                  <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                                )}
                              </button>
                            </div>
                          )}

                          {videoSourceUrl && (
                            <div className="absolute bottom-11 right-3 z-34 pointer-events-none">
                              <button
                                type="button"
                                onClick={() => {
                                  setFullscreenPreview("original");
                                  addToast("🖥️ Mode Plein Écran Original activé", "info");
                                }}
                                className="pointer-events-auto p-2 bg-rose-600 hover:bg-rose-500 hover:scale-110 active:scale-95 text-white border border-rose-500 hover:border-white rounded-full shadow-xl transition-all cursor-pointer flex items-center justify-center animate-fade-in"
                                title="Plein écran (Accès rapide)"
                                id="btn-fullscreen-br-original"
                              >
                                <Maximize2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}

                          {!videoSourceUrl ? (
                            <div className="space-y-2 z-10 px-4">
                              <p className="text-[9px] text-slate-500 font-mono uppercase">Original</p>
                              <p className="text-[10px] text-slate-400">Aucune vidéo sélectionnée</p>
                            </div>
                          ) : !isPlaying && (
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center z-10">
                              <button 
                                type="button"
                                onClick={() => setIsPlaying(true)} 
                                className="p-3 bg-white/10 hover:bg-white/20 backdrop-blur text-white rounded-full flex items-center justify-center cursor-pointer"
                              >
                                <Play className="w-5 h-5 fill-white" />
                              </button>
                            </div>
                          )}

                          {/* Subtitles */}
                          <div className="absolute bottom-6 left-2 right-2 z-20 text-center">
                            <div 
                              style={{ 
                                backgroundColor: `rgba(0, 0, 0, ${subtitlesBackgroundOpacity})`,
                                color: "#ffffff"
                              }}
                              className={`p-1.5 rounded-md text-center inline-block max-w-full truncate ${
                                subtitlesFontSize === "small" ? "text-[8px]" :
                                subtitlesFontSize === "medium" ? "text-[11px]" :
                                subtitlesFontSize === "large" ? "text-[14px]" : "text-[18px]"
                              } font-semibold border border-black/10`}
                            >
                              {subtitlesCapitalize 
                                ? (findActiveSubtitle() || "L'algorithme de copyright est aveugle.").toUpperCase() 
                                : (findActiveSubtitle() || "L'algorithme de copyright est aveugle.")
                              }
                            </div>
                          </div>
                        </div>

                        {/* Progress bar */}
                        <div className="h-1 bg-slate-800 w-full relative z-10">
                          <div 
                            className="h-full bg-slate-500"
                            style={{ width: `${(currentTime / duration) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* 2. PROCESSED PHONE (Rendered if previewStyle is 'processed' OR 'comparison') */}
                  {(previewStyle === "processed" || previewStyle === "comparison") && (
                    <motion.div
                      key="processed-layout-pane"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                      className={`flex flex-col items-center gap-2 w-full transition-all duration-350 ${isTheaterMode ? "max-w-[280px] sm:max-w-[340px]" : "max-w-[210px]"}`}
                    >
                      {previewStyle === "comparison" && (
                        <span className="text-[10px] font-mono font-bold bg-rose-950/50 text-rose-400 border border-rose-900/40 px-2 py-0.5 rounded-full uppercase tracking-wider">
                          Traité Anti-Repost ({styleTransfer})
                        </span>
                      )}

                      <div 
                        className={`${isTheaterMode ? "w-[240px] h-[420px] sm:w-[280px] sm:h-[490px]" : "w-[180px] h-[310px] sm:w-[210px] sm:h-[360px]"} bg-slate-900 rounded-[2rem] border-4 border-slate-850 shadow-2xl overflow-hidden relative flex flex-col justify-between transform hover:scale-[1.02] transition-transform duration-300`}
                        style={{
                          filter: isNightVision ? "invert(0.9) sepia(0.65) hue-rotate(150deg) brightness(0.65) contrast(1.15)" : "none"
                        }}
                      >
                        {/* Simulated Camera notch */}
                        <div className="absolute top-2 left-1/2 transform -translate-x-1/2 w-16 h-4 bg-slate-950 rounded-full z-20 flex items-center justify-center">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-800"></span>
                        </div>

                        {/* Video Playback Visual Loop depending on previewStyle and playState */}
                        <div className="absolute inset-0 bg-slate-950 flex flex-col items-center justify-center text-center overflow-hidden">
                          {videoSourceUrl && (
                            <video
                              ref={videoRef}
                              src={videoSourceUrl}
                              className="absolute select-none transition-all duration-300"
                              style={{
                                width: cropStyle === "Manual Crop" ? `${100 * (100 / manualCropBox.w)}%` : "100%",
                                height: cropStyle === "Manual Crop" ? `${100 * (100 / manualCropBox.h)}%` : "100%",
                                left: cropStyle === "Manual Crop" ? `-${manualCropBox.x * (100 / manualCropBox.w)}%` : "0%",
                                top: cropStyle === "Manual Crop" ? `-${manualCropBox.y * (100 / manualCropBox.h)}%` : "0%",
                                filter: styleTransfer === "Cyberpunk Neon" ? "hue-rotate(50deg) saturate(1.8) contrast(1.2) brightness(0.9)"
                                  : styleTransfer === "Anime GTA V" ? "saturate(2.2) contrast(1.3) brightness(1.05)"
                                  : styleTransfer === "Cartoon" ? "contrast(1.4) saturate(1.8) brightness(1.05) hue-rotate(-2deg)"
                                  : styleTransfer === "Manga japonais" ? "grayscale(1) contrast(2) brightness(1.15) invert(0.02)"
                                  : styleTransfer === "Bande dessinée" ? "saturate(1.9) contrast(1.45) brightness(1.05) sepia(0.05)"
                                  : styleTransfer === "Peinture à l'huile" ? "saturate(1.6) contrast(1.3) brightness(0.95) sepia(0.12)"
                                  : styleTransfer === "Aquarelle" ? "saturate(1.45) contrast(0.9) brightness(1.15) sepia(0.1) hue-rotate(5deg)"
                                  : styleTransfer === "Croquis au crayon" ? "grayscale(0.92) contrast(1.85) invert(0.02)"
                                  : styleTransfer === "Pixel Art" ? "contrast(1.6) saturate(2.1) hue-rotate(15deg) brightness(0.95)"
                                  : styleTransfer === "Retro VHS" ? "hue-rotate(10deg) saturate(1.6) contrast(0.85) sepia(0.15) brightness(1.1)"
                                  : styleTransfer === "Cinema Film v2" ? "sepia(0.25) contrast(1.1) saturate(1.15) brightness(0.95)"
                                  : styleTransfer === "Noir et Blanc Pro" ? "grayscale(1) contrast(1.45) brightness(0.9)"
                                  : styleTransfer === "Futuriste Cyber" ? "hue-rotate(160deg) saturate(1.5) contrast(1.15) brightness(1.05)"
                                  : styleTransfer === "3D Pixar Disney" ? "saturate(1.7) contrast(1.15) brightness(1.05)"
                                  : "brightness(1.05) contrast(1.05) saturate(1.1)"
                              }}
                              loop
                              muted={isMuted}
                              playsInline
                              onLoadedMetadata={(e) => {
                                const d = e.currentTarget.duration;
                                if (d && !isNaN(d) && d > 0) {
                                  setDuration(d);
                                }
                              }}
                            />
                          )}

                          {videoSourceUrl && (
                            <div className="absolute top-11 left-3 right-3 z-30 flex justify-between pointer-events-none">
                              {/* Left side button: Fullscreen */}
                              <button
                                type="button"
                                onClick={() => setFullscreenPreview("processed")}
                                className="pointer-events-auto p-1.5 bg-black/75 hover:bg-black text-white border border-slate-900 rounded-full shadow-lg transition-all scale-100 hover:scale-110 active:scale-95 cursor-pointer flex items-center justify-center animate-fade-in"
                                title="Plein écran (Focus)"
                              >
                                <Maximize2 className="w-3.5 h-3.5 text-rose-400" />
                              </button>

                              {/* Right side button: Mute */}
                              <button
                                type="button"
                                onClick={() => setIsMuted(prev => !prev)}
                                className="pointer-events-auto p-1.5 bg-black/75 hover:bg-black text-white border border-slate-900 rounded-full shadow-lg transition-all scale-100 hover:scale-110 active:scale-95 cursor-pointer flex items-center justify-center"
                                title={isMuted ? "Activer le son" : "Couper le son"}
                              >
                                {isMuted ? (
                                  <VolumeX className="w-3.5 h-3.5 text-rose-500" />
                                ) : (
                                  <Volume2 className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                                )}
                              </button>
                            </div>
                          )}

                          {videoSourceUrl && (
                            <div className="absolute bottom-11 right-3 z-34 pointer-events-none">
                              <button
                                type="button"
                                onClick={() => {
                                  setFullscreenPreview("processed");
                                  addToast("🖥️ Mode Plein Écran Traité activé", "info");
                                }}
                                className="pointer-events-auto p-2 bg-rose-600 hover:bg-rose-500 hover:scale-110 active:scale-95 text-white border border-rose-500 hover:border-white rounded-full shadow-xl transition-all cursor-pointer flex items-center justify-center animate-fade-in"
                                title="Plein écran (Accès rapide)"
                                id="btn-fullscreen-br-processed"
                              >
                                <Maximize2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}

                          {/* Processed style watermark distortion simulator (Only shows raw noise in processed styles) */}
                          {(previewStyle === "processed" || previewStyle === "comparison") && (
                            <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between p-2">
                              <div className="text-[6px] font-mono text-cyan-400 self-end opacity-70 bg-slate-950/70 border border-slate-900 px-1 py-0.5 rounded uppercase font-bold tracking-tight">
                                ANONYMIZED RE-SEED
                              </div>
                              
                              {/* Fake overlay representing noise mesh */}
                              <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,_rgba(0,0,0,0.25)_50%),_linear-gradient(90deg,_rgba(255,0,0,0.06),_rgba(0,255,0,0.02),_rgba(0,0,255,0.06))] bg-[length:100%_4px,_3px_100%] opacity-40"></div>
                              
                              {/* Vector frame grids representing sub pixel offsets */}
                              <div className="border border-rose-500/10 w-full h-full rounded absolute top-[1px] left-[1px]"></div>
                              <div className="border border-cyan-500/10 w-full h-full rounded absolute top-[-1px] left-[-1px]"></div>
                            </div>
                          )}

                          {/* Playstate graphics and overlay if no video chosen or paused */}
                          {!videoSourceUrl ? (
                            isPlaying ? (
                              <div className="space-y-2 z-10">
                                <p className="text-[9px] font-bold text-slate-500 uppercase font-mono tracking-widest">
                                  RENDU LIVE
                                </p>
                                <div className="flex justify-center items-center gap-1.5 my-3">
                                  <span className="w-2 rounded-full bg-rose-500 animate-bounce"></span>
                                  <span className="w-2 rounded-full bg-cyan-400 animate-bounce delay-100"></span>
                                  <span className="w-2 rounded-full bg-amber-500 animate-bounce delay-200"></span>
                                </div>
                                <p className="text-[10px] text-slate-400 italic">
                                  {styleTransfer}
                                </p>
                              </div>
                            ) : (
                              <div className="space-y-2 z-10">
                                <p className="text-[9px] text-slate-500 font-mono">PAUSE</p>
                                <button 
                                  type="button"
                                  onClick={() => setIsPlaying(true)} 
                                  className="p-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-full mx-auto shadow-md shadow-rose-950 flex items-center justify-center transform hover:scale-110 active:scale-95 cursor-pointer"
                                >
                                  <Play className="w-4 h-4 fill-white" />
                                </button>
                              </div>
                            )
                          ) : !isPlaying && (
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center z-10">
                              <button 
                                type="button"
                                onClick={() => setIsPlaying(true)} 
                                className="p-3 bg-white/10 hover:bg-white/20 backdrop-blur text-white rounded-full flex items-center justify-center cursor-pointer"
                              >
                                <Play className="w-6 h-6 fill-white" />
                              </button>
                            </div>
                          )}

                          {/* Live rendering subtitles at bottom of mobile frame overlay */}
                          <div className="absolute bottom-6 left-2 right-2 z-20 text-center">
                            <div 
                              style={{ 
                                backgroundColor: subtitlesStyle.includes("Yellow") 
                                  ? `rgba(250, 204, 21, ${subtitlesBackgroundOpacity})` 
                                  : `rgba(0, 0, 0, ${subtitlesBackgroundOpacity})`,
                                color: subtitlesStyle.includes("Yellow") ? "#020617" : "#ffffff"
                              }}
                              className={`p-1.5 rounded-md text-center inline-block max-w-full truncate ${
                                subtitlesFontSize === "small" ? "text-[8px]" :
                                subtitlesFontSize === "medium" ? "text-[11px]" :
                                subtitlesFontSize === "large" ? "text-[14px]" : "text-[18px]"
                              } ${
                                subtitlesStyle.includes("Yellow") ? "font-black shadow" : "font-semibold"
                              } border border-black/10`}
                            >
                              {subtitlesCapitalize 
                                ? (findActiveSubtitle() || "L'algorithme de copyright est aveugle.").toUpperCase() 
                                : (findActiveSubtitle() || "L'algorithme de copyright est aveugle.")
                              }
                            </div>
                          </div>
                        </div>

                        {/* Progress bar inside mobile rendering */}
                        <div className="h-1 bg-slate-800 w-full relative z-10">
                          <div 
                            className="h-full bg-rose-500"
                            style={{ width: `${(currentTime / duration) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* 3. INTERACTIVE PREVENTATIVE AUDIT PANEL */}
                  {previewStyle === "audit" && (
                    <motion.div
                      key="audit-layout-pane"
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -15 }}
                      transition={{ duration: 0.35, ease: "easeOut" }}
                      className="w-full max-w-xl bg-slate-900/90 rounded-2xl border border-slate-800 p-5 space-y-5 text-slate-305 shadow-2xl relative overflow-hidden backdrop-blur-lg"
                    >
                      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none"></div>
                      
                      <div className="flex items-center justify-between border-b border-indigo-900/40 pb-3 flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <Shield className="w-5 h-5 text-indigo-400 animate-pulse" />
                          <div>
                            <h3 className="font-bold text-slate-105 text-sm sm:text-base">Audit Préventif de Risque de Repost</h3>
                            <p className="text-[10px] text-slate-450 font-mono">Simulation d'empreinte algorithmique (TikTok / Reels / YT Shorts)</p>
                          </div>
                        </div>
                        <span className="text-[9px] font-bold bg-indigo-950 text-indigo-400 border border-indigo-800/60 px-2 py-0.5 rounded-full font-mono uppercase">
                          Satanizer V3 Analyser
                        </span>
                      </div>

                      {/* Score Gauge Block */}
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-slate-950 p-4 rounded-xl border border-slate-900">
                        <div className="md:col-span-4 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-slate-900 pb-3 md:pb-0 md:pr-4">
                          {/* Dynamic Color Ring Gauge */}
                          <div className="relative flex items-center justify-center w-24 h-24">
                            {/* SVG Arc Progress */}
                            <svg className="w-full h-full transform -rotate-90">
                              <circle 
                                cx="48" 
                                cy="48" 
                                r="40" 
                                stroke="#1e293b" 
                                strokeWidth="8" 
                                fill="transparent" 
                              />
                              <circle 
                                cx="48" 
                                cy="48" 
                                r="40" 
                                stroke={
                                  (antiRepostLevel === "V3" && parallaxeEffect !== "None") ? "#10b981" : 
                                  antiRepostLevel === "V3" ? "#34d399" :
                                  antiRepostLevel === "V2" ? "#fb923c" : "#f43f5e"
                                } 
                                strokeWidth="8" 
                                fill="transparent" 
                                strokeDasharray="251"
                                strokeDashoffset={251 - (251 * (
                                  antiRepostLevel === "V3" ? 1.5 :
                                  antiRepostLevel === "V2" ? 8 :
                                  antiRepostLevel === "V1" ? 22 : 98
                                )) / 100}
                                strokeLinecap="round" 
                                className="transition-all duration-1000 ease-out"
                              />
                            </svg>
                            <div className="absolute flex flex-col items-center justify-center">
                              <span className="text-xl font-black text-white font-mono tracking-tighter">
                                {antiRepostLevel === "V3" ? "1.2%" :
                                 antiRepostLevel === "V2" ? "8.0%" :
                                 antiRepostLevel === "V1" ? "22.0%" : "98.0%"}
                              </span>
                              <span className="text-[8px] text-slate-500 uppercase tracking-widest font-bold">Risque</span>
                            </div>
                          </div>
                        </div>

                        <div className="md:col-span-8 space-y-1.5 pl-1">
                          <div className="flex items-center gap-1.5">
                            <span className={`w-2.5 h-2.5 rounded-full ${
                              antiRepostLevel === "V3" ? "bg-emerald-500 shadow-md shadow-emerald-900/40" :
                              antiRepostLevel === "V2" ? "bg-orange-500 shadow-md shadow-orange-900/40" :
                              "bg-red-500 shadow-md shadow-red-900/40 animate-pulse"
                            }`} />
                            <h4 className="font-bold text-xs uppercase tracking-wide text-slate-200">
                              {antiRepostLevel === "V3" ? "Purification Maximale Activée (V3)" :
                               antiRepostLevel === "V2" ? "Excellente Protection (V2)" :
                               antiRepostLevel === "V1" ? "Protection Standard Limitée (V1)" : "Alerte : Risque de Repost Critique !"}
                            </h4>
                          </div>
                          
                          <p className="text-[10.5px] text-slate-350 leading-relaxed">
                            {antiRepostLevel === "V3" 
                              ? "L'empreinte binaire, spatiale et acoustique d'origine a été totalement convertie. Votre contenu est imperceptible pour les robots de recommandation."
                              : antiRepostLevel === "V2"
                              ? "Bonne altération globale des métadonnées et du pHash, mais la délinéation géométrique d'origine peut subsister sur d'anciens comptes suspendus."
                              : "Risque de détection flagrant. L'algorithme d'identification de doublons détectera immédiatement le repost, limitant la visibilité à 0 vue."}
                          </p>

                          <div className="pt-1 flex gap-2">
                            {antiRepostLevel !== "V3" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setAntiRepostLevel("V3");
                                  addToast("⚡ Niveau de purification augmenté sur IA V3 Fusion !", "success");
                                }}
                                className="text-[9.5px] font-bold bg-rose-600 hover:bg-rose-500 hover:scale-103 text-white px-2.5 py-1 rounded transition-all cursor-pointer"
                              >
                                Passer à la purification V3 IA
                              </button>
                            )}
                            {parallaxeEffect === "None" && antiRepostLevel === "V3" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setParallaxeEffect("Tilt Left");
                                  addToast("🌐 Perspective anamorphique activée !", "success");
                                }}
                                className="text-[9.5px] font-bold bg-indigo-650 hover:bg-indigo-600 text-white px-2.5 py-1 rounded transition-all cursor-pointer"
                              >
                                Activer Perspective 3D
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Predictors Table Mock/Simulation */}
                      <div className="space-y-2.5">
                        <span className="text-[10px] font-mono font-bold tracking-widest text-slate-400 uppercase">Vérification de la matrice</span>
                        <div className="space-y-2">
                          
                          {/* Item 1: Audio Fingerprint */}
                          <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-900 flex justify-between items-center text-[11px]">
                            <div className="flex items-center gap-2">
                              <Music className="w-3.5 h-3.5 text-indigo-400" />
                              <div>
                                <p className="font-bold text-slate-200">Audio Fingerprint Scans (AcoustID)</p>
                                <p className="text-[9px] text-slate-500">
                                  {antiRepostLevel === "V3" ? "Shuffled pitch phase filter appliqué" : 
                                   antiRepostLevel === "V2" ? "Pitch compensé de +0.55 demi-ton" : "Fréquence d'ondes identique"}
                                </p>
                              </div>
                            </div>
                            <span className={`px-2 py-0.5 rounded font-mono font-bold text-[9px] ${
                              antiRepostLevel === "V3" ? "bg-emerald-950/50 text-emerald-400 border border-emerald-900/40" :
                              antiRepostLevel === "V2" ? "bg-emerald-950/30 text-emerald-500/80 border border-emerald-900/20" :
                              "bg-red-950/50 text-red-400 border border-red-900/40 animate-pulse"
                            }`}>
                              {antiRepostLevel === "V3" ? "SÉCURISÉ" : antiRepostLevel === "V2" ? "PROTÉGÉ" : "REPOST DÉTECTÉ"}
                            </span>
                          </div>

                          {/* Item 2: Visual perceptual hash */}
                          <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-900 flex justify-between items-center text-[11px]">
                            <div className="flex items-center gap-2">
                              <Eye className="w-3.5 h-3.5 text-amber-400" />
                              <div>
                                <p className="font-bold text-slate-200">Hachage Perceptuel Spatiale (pHash / dHash)</p>
                                <p className="text-[9px] text-slate-500">
                                  {antiRepostLevel === "V3" ? `Corrélation géométrique inférieure à 13.5% (${styleTransfer})` : 
                                   styleTransfer !== "None" ? "Corrélation partielle de 38.6%" : "Corrélation de 99.4% (Direct match)"}
                                </p>
                              </div>
                            </div>
                            <span className={`px-2 py-0.5 rounded font-mono font-bold text-[9px] ${
                              antiRepostLevel === "V3" ? "bg-emerald-950/50 text-emerald-400 border border-emerald-900/40" :
                              styleTransfer !== "None" ? "bg-amber-950/50 text-amber-405 border border-amber-900/40" :
                              "bg-red-950/50 text-red-400 border border-red-900/40 animate-pulse"
                            }`}>
                              {antiRepostLevel === "V3" ? "SÉCURISÉ" : styleTransfer !== "None" ? "DEUXIÈME DEGRÉ" : "CORRESPONDANCE STRICTE"}
                            </span>
                          </div>

                          {/* Item 3: Watermark Scanner */}
                          <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-900 flex justify-between items-center text-[11px]">
                            <div className="flex items-center gap-2">
                              <Search className="w-3.5 h-3.5 text-pink-400" />
                              <div>
                                <p className="font-bold text-slate-200">Détection d'Incrustations (Logo TikTok / YT)</p>
                                <p className="text-[9px] text-slate-500">
                                  {cropStyle === "Manual Crop" ? "Recadrage actif (Traces détruites)" : "Traces possibles sur les coins d'origine"}
                                </p>
                              </div>
                            </div>
                            <span className={`px-2 py-0.5 rounded font-mono font-bold text-[9px] ${
                              cropStyle === "Manual Crop" ? "bg-emerald-950/50 text-emerald-400 border border-emerald-900/40" :
                              "bg-amber-950/50 text-amber-400 border border-amber-900/20"
                            }`}>
                              {cropStyle === "Manual Crop" ? "LOGOS EXCLUS" : "RISQUE MOYEN"}
                            </span>
                          </div>

                          {/* Item 4: Metadata Exif spoof */}
                          <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-900 flex justify-between items-center text-[11px]">
                            <div className="flex items-center gap-2">
                              <Cpu className="w-3.5 h-3.5 text-blue-400" />
                              <div>
                                <p className="font-bold text-slate-200">Scanner Codec & Timing Exif (Atoms Struct.)</p>
                                <p className="text-[9px] text-slate-500">
                                  Appareil: <span className="text-indigo-400 font-mono">{cameraSpoof}</span> • Création: <span className="text-emerald-405 font-mono">{customCreationDate ? customCreationDate.substring(0,10) : "Hier"}</span>
                                </p>
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded font-mono font-bold text-[9px] bg-emerald-950/50 text-emerald-400 border border-emerald-900/40">
                              SPOOFÉ (OK)
                            </span>
                          </div>

                        </div>
                      </div>

                      {/* Bottom disclaimer */}
                      <p className="text-[10px] text-slate-500 text-center leading-relaxed font-mono">
                        🛡️ Les résultats sont basés sur le moteur dynamique de classification croisée du Satanizer v3.
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Quick Reset Crop Button when Manual Crop style is active */}
              {cropStyle === "Manual Crop" && (
                <div className="mt-4 mb-2 flex justify-center z-20">
                  <button
                    type="button"
                    onClick={() => {
                      setManualCropBox({ x: 0, y: 0, w: 100, h: 100 });
                      addToast("Cadrage réinitialisé à 100% de la surface visible", "success");
                    }}
                    id="btn-reset-crop-100"
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-mono text-[10.5px] font-bold rounded-lg cursor-pointer shadow-lg active:scale-95 transition-all uppercase tracking-wide border border-rose-500 hover:border-white"
                  >
                    <span>↩️ Annuler recadrage (100% visible)</span>
                  </button>
                </div>
              )}

              {/* Watermark notice */}
              <div className="absolute bottom-2 left-3 bg-slate-900/90 text-[9px] font-mono border border-slate-800 px-2 py-0.5 rounded text-slate-400 pointer-events-none">
                Aperçu local: {currentTime.toFixed(1)}s / {duration}s
              </div>

              {/* Immersive Cinematic Theater Overlay Floating Bar */}
              {isTheaterMode && (
                <div 
                  className="absolute bottom-4 left-1/2 -translate-x-1/2 z-35 bg-slate-900/95 backdrop-blur-md px-4 py-2 rounded-2xl border border-slate-800 shadow-2xl flex items-center gap-4 w-[92%] max-w-lg animate-fade-in pointer-events-auto"
                  id="theater-mode-floating-bar"
                >
                  {/* Play / Pause Toggle button */}
                  <button 
                    type="button"
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="p-2 bg-rose-600 hover:bg-rose-500 hover:scale-105 active:scale-95 text-white rounded-xl shadow-lg transition-all cursor-pointer flex items-center justify-center shrink-0"
                    title={isPlaying ? "Pause (Espace)" : "Lecture (Espace)"}
                  >
                    {isPlaying ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white" />}
                  </button>

                  {/* Scrubber / Slider Timeline */}
                  <div className="flex-1 flex flex-col gap-0.5">
                    <div className="flex justify-between text-[10px] font-mono select-none">
                      <span className="font-bold text-rose-400 font-sans">{currentTime.toFixed(1)}s</span>
                      <span className="text-slate-400">Mode Cinéma</span>
                      <span className="text-slate-400 font-sans">{duration.toFixed(1)}s</span>
                    </div>
                    <input 
                      type="range"
                      min="0"
                      max={duration}
                      step="0.1"
                      value={currentTime}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setCurrentTime(val);
                        if (videoRef.current) {
                          videoRef.current.currentTime = val;
                        }
                        if (videoOriginalRef.current) {
                          videoOriginalRef.current.currentTime = val;
                        }
                      }}
                      className="w-full accent-rose-500 bg-slate-950/80 h-1.5 rounded-lg cursor-ew-resize focus:outline-none"
                    />
                  </div>

                  {/* Audio Control */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button 
                      type="button"
                      onClick={() => setIsMuted(prev => !prev)}
                      className="p-1.5 bg-slate-850 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg transition-all cursor-pointer flex items-center justify-center"
                      title={isMuted ? "Activer le son" : "Couper le son"}
                    >
                      {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
                    </button>
                    <input 
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={isMuted ? 0 : volume}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setVolume(val);
                        if (val > 0 && isMuted) {
                          setIsMuted(false);
                        }
                      }}
                      className="w-12 h-1 accent-rose-500 bg-slate-950 rounded cursor-pointer max-xs:hidden"
                      title="Ajuster le volume"
                    />
                  </div>

                  <div className="h-4 w-px bg-slate-800/80"></div>

                  {/* Quit Theater Mode */}
                  <button
                    type="button"
                    onClick={() => setIsTheaterMode(false)}
                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-rose-400 rounded-lg transition-all cursor-pointer flex items-center justify-center shrink-0 border border-slate-700/50"
                    title="Quitter le mode Cinéma"
                  >
                    <Minimize2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Subscriptions Playback timeline slider scrubbing bar */}
            {!isTheaterMode && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono text-slate-400">
                  <span>0.0s</span>
                  <span>Scrubbing Audio/Visuel</span>
                  <span>{duration.toFixed(1)}s</span>
                </div>
                <input 
                  type="range"
                  min="0"
                  max={duration}
                  step="0.1"
                  value={currentTime}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setCurrentTime(val);
                    if (videoRef.current) {
                      videoRef.current.currentTime = val;
                    }
                    if (videoOriginalRef.current) {
                      videoOriginalRef.current.currentTime = val;
                    }
                  }}
                  className="w-full accent-rose-500 bg-slate-950 rounded-lg cursor-ew-resize focus:outline-none"
                />
              </div>
            )}

            {/* Contrôle du Volume Dédié */}
            {!isTheaterMode && (
              <div className="bg-slate-950/40 p-2.5 rounded-xl border border-slate-900 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 shrink-0">
                  <button 
                    onClick={() => setIsMuted(prev => !prev)}
                    className="p-1 px-1.5 bg-slate-900 border border-slate-800 hover:bg-slate-800 rounded transition text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
                    title={isMuted ? "Activer le son" : "Couper le son"}
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="w-3.5 h-3.5 text-rose-500" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                    )}
                  </button>
                  <div className="flex flex-col">
                    <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">Volume</span>
                    <span className="text-[11px] font-bold font-mono text-slate-300 leading-none">
                      {isMuted ? "Muet" : `${Math.round(volume * 100)}%`}
                    </span>
                  </div>
                </div>
                
                <div className="flex-1 flex items-center gap-2">
                  <span className="text-[9px] text-slate-600 font-mono">0%</span>
                  <input 
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={isMuted ? 0 : volume}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setVolume(val);
                      if (val > 0 && isMuted) {
                        setIsMuted(false);
                      }
                    }}
                    className="w-full h-1.5 accent-rose-500 bg-slate-900 rounded-lg cursor-ew-resize focus:outline-none"
                  />
                  <span className="text-[9px] text-slate-400 font-mono">100%</span>
                </div>
              </div>
            )}

            {/* Quick action controllers */}
            {!isTheaterMode && (
              <div className="flex gap-2 justify-center">
                <div className="relative group">
                  <button 
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 px-4 py-2 rounded-lg text-xs cursor-pointer select-none"
                  >
                    {isPlaying ? <Pause className="w-4 h-4 text-emerald-400" /> : <Play className="w-4 h-4 text-rose-500" />}
                    {isPlaying ? "Pause" : "Lecture"}
                  </button>
                  {/* Custom Tooltip */}
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1.5 bg-slate-950 text-[10px] text-slate-200 border border-slate-850 rounded-lg shadow-xl opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-150 pointer-events-none whitespace-nowrap z-50 font-sans tracking-wide">
                    {isPlaying ? "Mettre en pause la vidéo" : "Lancer la lecture de la vidéo"}
                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-950"></div>
                  </div>
                </div>

                <div className="relative group">
                  <button 
                    onClick={() => {
                      setCurrentTime(0);
                      if (videoRef.current) {
                        videoRef.current.currentTime = 0;
                      }
                      if (videoOriginalRef.current) {
                        videoOriginalRef.current.currentTime = 0;
                      }
                    }}
                    className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 px-3 py-2 rounded-lg text-xs cursor-pointer text-slate-300 hover:text-white select-none"
                  >
                    Recommencer
                  </button>
                  {/* Custom Tooltip */}
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1.5 bg-slate-950 text-[10px] text-slate-200 border border-slate-850 rounded-lg shadow-xl opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-150 pointer-events-none whitespace-nowrap z-50 font-sans tracking-wide">
                    Reprendre la lecture de la vidéo à 00:00
                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-950"></div>
                  </div>
                </div>

                <div className="relative group">
                  <button 
                    type="button"
                    onClick={handleExportVideo}
                    disabled={isExporting}
                    className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg text-xs font-bold disabled:opacity-50 cursor-pointer transition-all select-none"
                  >
                    {isExporting ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        Compilation MP4...
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4" /> Exporter le MP4 Purifié
                      </>
                    )}
                  </button>
                  {/* Custom Tooltip */}
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1.5 bg-slate-950 text-[10px] text-slate-200 border border-slate-850 rounded-lg shadow-xl opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-150 pointer-events-none whitespace-nowrap z-50 font-sans tracking-wide">
                    Démarrer le processus de compilation, nettoyage d'empreintes et téléchargement
                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-950"></div>
                  </div>
                </div>
              </div>
            )}

            {/* Raccourcis clavier d'efficience */}
            <div className="flex justify-center flex-wrap gap-x-4 gap-y-1.5 text-[10px] font-mono text-slate-500 pt-2.5 border-t border-slate-950/60 mt-1 select-none pointer-events-none">
              <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 bg-slate-950 text-slate-400 border border-slate-800/80 rounded shadow-sm text-[9px]">Espace</kbd> Play/Pause</span>
              <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 bg-slate-950 text-slate-400 border border-slate-800/80 rounded shadow-sm text-[9px]">←</kbd> Reculer 5s</span>
              <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 bg-slate-950 text-slate-400 border border-slate-800/80 rounded shadow-sm text-[9px]">→</kbd> Avancer 5s</span>
              <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 bg-slate-950 text-slate-400 border border-slate-800/80 rounded shadow-sm text-[9px]">M</kbd> Muet</span>
            </div>

            {/* Active Premium Pack Indicators if any selected */}
            {(cinematicEffect !== "None" || colorFilter !== "None" || tiktokEffect !== "None" || advancedAiMode !== "None" || transitionEffect !== "None" || audioEnhancementMode !== "None" || subtitleMode !== "None" || premiumFutureFeature !== "None") && (
              <div className="bg-slate-950/80 p-3 rounded-xl border border-rose-950/30 flex flex-col gap-2 mt-2 animate-fade-in select-none">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-rose-450 font-mono tracking-wide uppercase">
                  <Sparkles className="w-3 h-3 text-rose-500 animate-pulse" />
                  Effets Pro Actifs (Rendu sur Export)
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {cinematicEffect !== "None" && (
                    <span className="text-[9.5px] bg-rose-955/45 text-rose-300 border border-rose-900/40 px-2 py-0.5 rounded font-mono flex items-center gap-1">
                      🎬 {cinematicEffect}
                    </span>
                  )}
                  {colorFilter !== "None" && (
                    <span className="text-[9.5px] bg-blue-955/45 text-blue-300 border border-blue-900/40 px-2 py-0.5 rounded font-mono flex items-center gap-1">
                      🌈 {colorFilter}
                    </span>
                  )}
                  {tiktokEffect !== "None" && (
                    <span className="text-[9.5px] bg-sky-955/45 text-sky-300 border border-sky-900/40 px-2 py-0.5 rounded font-mono flex items-center gap-1">
                      📱 {tiktokEffect}
                    </span>
                  )}
                  {advancedAiMode !== "None" && (
                    <span className="text-[9.5px] bg-purple-955/45 text-purple-300 border border-purple-900/40 px-2 py-0.5 rounded font-mono flex items-center gap-1">
                      🤖 {advancedAiMode}
                    </span>
                  )}
                  {transitionEffect !== "None" && (
                    <span className="text-[9.5px] bg-emerald-955/45 text-emerald-300 border border-emerald-900/40 px-2 py-0.5 rounded font-mono flex items-center gap-1">
                      ✨ {transitionEffect}
                    </span>
                  )}
                  {audioEnhancementMode !== "None" && (
                    <span className="text-[9.5px] bg-amber-955/45 text-amber-300 border border-amber-900/40 px-2 py-0.5 rounded font-mono flex items-center gap-1">
                      🎵 {audioEnhancementMode}
                    </span>
                  )}
                  {subtitleMode !== "None" && (
                    <span className="text-[9.5px] bg-indigo-955/45 text-indigo-300 border border-indigo-900/40 px-2 py-0.5 rounded font-mono flex items-center gap-1">
                      📝 {subtitleMode}
                    </span>
                  )}
                  {premiumFutureFeature !== "None" && (
                    <span className="text-[9.5px] bg-amber-900/20 text-amber-200 border border-amber-500/30 px-2 py-0.5 rounded font-mono flex items-center gap-1">
                      🚀 {premiumFutureFeature}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Subtitles Track Timeline interactive Editor */}
          <div className="bg-slate-900/40 p-5 rounded-2xl border border-slate-900 flex flex-col gap-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Languages className="w-5 h-5 text-rose-500" />
                <h2 className="font-bold text-base text-white">3. Éditeur de Timeline & Sous-titres</h2>
              </div>
              <span className="text-xs text-slate-400 font-mono">Modifications directes</span>
            </div>

            <div className="space-y-3">
              <p className="text-xs text-slate-400">
                Cliquez pour modifier le texte des sous-titres générés automatiquement par l'IA Whisper. Les temps de synchro sont en secondes.
              </p>

              {/* Subtitles scrollable timeline panel */}
              <div className="max-h-56 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                {subtitles.map((sub) => (
                  <SubtitleItem
                    key={sub.id}
                    sub={sub}
                    isActive={currentTime >= sub.start && currentTime <= sub.end}
                    onUpdateText={handleUpdateSubText}
                    onDelete={handleDeleteSubtitle}
                  />
                ))}
              </div>

              {/* Quick insert bar */}
              <div className="flex gap-2">
                <input 
                  type="text" 
                  value={newSubText}
                  onChange={(e) => setNewSubText(e.target.value)}
                  placeholder="Insérer un sous-titre personnalisé..."
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-rose-500"
                />
                <button 
                  onClick={handleAddSubtitle}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-100 px-3 py-2 rounded-lg text-xs font-semibold shrink-0 cursor-pointer"
                >
                  Ajouter
                </button>
              </div>

              {/* Enrichments: Personalisation Visuelle des Sous-titres */}
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-900 space-y-3 mt-1 text-xs">
                <span className="text-[11px] font-mono font-semibold tracking-wide text-slate-300 uppercase block">
                  🎨 Personnalisation Visuelle des Sous-titres
                </span>
                
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <label className="text-slate-500 font-mono text-[9.5px]">Taille Police</label>
                    <select
                      value={subtitlesFontSize}
                      onChange={(e) => setSubtitlesFontSize(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[10.5px] text-slate-200"
                    >
                      <option value="small">Petite</option>
                      <option value="medium">Moyenne</option>
                      <option value="large">Grande</option>
                      <option value="xl">Extra Grande</option>
                    </select>
                  </div>
                  
                  <div className="space-y-1">
                    <label className="text-slate-500 font-mono text-[9.5px]">Arrière-plan Opacité</label>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.1}
                        value={subtitlesBackgroundOpacity}
                        onChange={(e) => setSubtitlesBackgroundOpacity(parseFloat(e.target.value))}
                        className="w-full accent-rose-500 h-1"
                      />
                      <span className="font-mono text-[10px] text-slate-400 w-6 shrink-0 text-right">
                        {Math.round(subtitlesBackgroundOpacity * 100)}%
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1 flex flex-col justify-end">
                    <label className="flex items-center gap-1.5 cursor-pointer text-slate-300 font-mono text-[10px] pb-1.5">
                      <input
                        type="checkbox"
                        checked={subtitlesCapitalize}
                        onChange={(e) => setSubtitlesCapitalize(e.target.checked)}
                        className="rounded accent-rose-500 bg-slate-900 text-rose-500 scale-95"
                      />
                      MAJUSCULES (TikTok)
                    </label>
                  </div>
                </div>
              </div>

              {/* Subtitles Export triggers (SRT, VTT) */}
              <div className="flex items-center justify-between pt-1 text-xs">
                <span className="font-mono text-slate-500 text-[10px]">Télétravail sous-titres :</span>
                <div className="flex gap-2">
                  <button
                    onClick={downloadSRT}
                    className="flex items-center gap-1 bg-slate-950 hover:bg-slate-900 text-slate-300 hover:text-white border border-slate-800 px-2.5 py-1 rounded text-[11px] transition-colors"
                  >
                    <Download className="w-3 h-3 text-rose-400" />
                    Exporter SRT
                  </button>
                  <button
                    onClick={downloadVTT}
                    className="flex items-center gap-1 bg-slate-950 hover:bg-slate-900 text-slate-300 hover:text-white border border-slate-800 px-2.5 py-1 rounded text-[11px] transition-colors"
                  >
                    <Download className="w-3 h-3 text-cyan-400" />
                    Exporter VTT
                  </button>
                </div>
              </div>

            </div>
          </div>

        </section>

        {/* RIGHT COLUMN (xl:col-span-3): Creative AI suite, Viral prediction, analytics and smart writing */}
        <section id="ai-suite" className={`${isTheaterMode ? "hidden" : "xl:col-span-3 flex"} flex-col gap-6`}>
          
          {/* Dynamic AI captions generator backed by Express server routing Gemini */}
          <div className="bg-slate-900/40 p-5 rounded-2xl border border-slate-900 flex flex-col gap-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="font-bold text-base text-white flex items-center gap-1.5">
                <Sparkles className="w-5 h-5 text-rose-500" />
                Légendes Virales IA
              </h2>
              <span className="text-[10px] font-mono text-cyan-400">Gemini Active</span>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] font-mono text-slate-400">Sujet de la vidéo</label>
                <textarea 
                  value={aiContext}
                  onChange={(e) => setAiContext(e.target.value)}
                  rows={2}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-rose-500"
                  placeholder="Expliquez brièvement de quoi parle la vidéo..."
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-slate-400">Style / Hook Vibe</label>
                  <select 
                    value={aiVibe}
                    onChange={(e) => setAiVibe(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-lg px-2.5 py-1.5 text-[11px]"
                  >
                    <option value="Mystérieux & Hook direct">Suspense / Intrigue</option>
                    <option value="Sarcastic & Égoïste">Sarcasme moderne</option>
                    <option value="Storytelling captivant">Histoire / Leçon</option>
                    <option value="Extrême Hype">Hype / Motivation</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-slate-400">Langue</label>
                  <select 
                    value={aiLanguage}
                    onChange={(e) => setAiLanguage(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-lg px-2.5 py-1.5 text-[11px]"
                  >
                    <option value="Français">Français 🇫🇷</option>
                    <option value="Anglais">Anglais 🇺🇸</option>
                    <option value="Espagnol">Espagnol 🇪🇸</option>
                  </select>
                </div>
              </div>

              <button 
                onClick={generateAICaptions}
                disabled={isLoadingCaptions}
                className="w-full bg-slate-900 border border-slate-800 hover:border-rose-900 hover:bg-rose-950/20 text-slate-100 hover:text-white font-semibold text-xs py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-55"
              >
                {isLoadingCaptions ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Création en cours...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 text-amber-500" />
                    Générer 3 Légendes Fortes
                  </>
                )}
              </button>

              {/* Display generated captions options */}
              <div className="space-y-2 mt-2">
                {generatedCaptions.map((cap, idx) => (
                  <div key={idx} className="bg-slate-950 p-2.5 rounded-xl border border-slate-850 text-[11px] leading-relaxed group relative">
                    <p className="text-slate-300 pr-6">{cap}</p>
                    <button 
                      onClick={() => copyToClipboard(cap)}
                      title="Copier la légende"
                      className="absolute top-2 right-2 text-slate-500 hover:text-rose-400 p-1 group-hover:opacity-100 opacity-60 transition"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Flux de Tendances real-time ticker & hashtag injection tool (Lazy loaded) */}
          <Suspense fallback={
            <div className="bg-slate-900/40 p-5 rounded-2xl border border-slate-900 flex flex-col items-center justify-center min-h-[220px] text-slate-500 gap-3 shadow-xl">
              <RefreshCw className="w-6 h-6 animate-spin text-rose-500" />
              <p className="text-[10px] font-mono animate-pulse uppercase tracking-widest text-slate-400">Déchiffrement IA des hashtags viraux...</p>
            </div>
          }>
            <TrendingFeed 
              onInjectContext={injectHashtagIntoContext}
              onInjectCaptions={injectHashtagIntoCaptions}
              copyToClipboard={copyToClipboard}
            />
          </Suspense>

          {/* Interactive AI script writer & audio timing blocks tab */}
          <div className="bg-slate-900/40 p-5 rounded-2xl border border-slate-900 flex flex-col gap-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-805 pb-3">
              <h2 className="font-bold text-base text-white flex items-center gap-1.5">
                <FileText className="w-5 h-5 text-rose-500" />
                Scriptwriter Automatique
              </h2>
              <span className="text-[10px] bg-slate-950 px-2 py-0.5 rounded border border-slate-850 font-mono text-emerald-400">9:16 Feed</span>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] font-mono text-slate-400">Sujet de la vidéo / Concept clé</label>
                <input 
                  type="text" 
                  value={scriptTopic}
                  onChange={(e) => setScriptTopic(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-rose-500"
                  placeholder="Ex: Apprendre le codage en 3 étapes de 10s..."
                />
              </div>

              <div className="flex gap-2">
                <div className="flex-1 space-y-1">
                  <label className="text-[10px] font-mono text-slate-400">Durée (secs)</label>
                  <input 
                    type="number" 
                    value={scriptDuration}
                    onChange={(e) => setScriptDuration(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-1.5 text-xs focus:outline-none"
                  />
                </div>
                <div className="flex-[2] space-y-1">
                  <label className="text-[10px] font-mono text-slate-400">Cible d'audience</label>
                  <input 
                    type="text" 
                    value={scriptAudience}
                    onChange={(e) => setScriptAudience(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-1.5 text-xs focus:outline-none"
                  />
                </div>
              </div>

              <button 
                onClick={generateSmartScript}
                disabled={isLoadingScript}
                className="w-full bg-slate-900 border border-slate-800 hover:border-rose-900 hover:bg-rose-950/20 text-slate-100 hover:text-white font-semibold text-xs py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isLoadingScript ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Rédaction en cours...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-rose-400" />
                    Rédiger un Script Virale
                  </>
                )}
              </button>

              <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-900 max-h-52 overflow-y-auto">
                <pre className="text-[10.5px] font-mono text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {generatedScript}
                </pre>
              </div>
              
              <button 
                onClick={() => copyToClipboard(generatedScript)}
                className="w-full text-center text-[10px] text-slate-400 hover:text-rose-400 cursor-pointer underline"
              >
                Copier l'intégralité du script rédigé
              </button>
            </div>
          </div>

          {/* Retention heatmap & predictive analytics section with visual mockups */}
          <div className="bg-slate-900/40 p-5 rounded-2xl border border-slate-900 flex flex-col gap-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="font-bold text-base text-white flex items-center gap-1.5">
                <BarChart className="w-5 h-5 text-rose-500" />
                Score de Rétention & Viralité
              </h2>
              <span className="text-[10px] text-rose-400">Matrice de Prédiction</span>
            </div>

            <div className="space-y-4">
              
              {/* Viral Index circle scale */}
              <div className="flex items-center gap-4 bg-slate-950 p-3 rounded-xl border border-slate-900">
                <div className="w-14 h-14 rounded-full border-4 border-rose-500 flex flex-col items-center justify-center text-xs font-black text-rose-400 shrink-0 select-none shadow shadow-rose-900/30">
                  {viralScore}%
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-100">{viralVerdict}</p>
                  <p className="text-[10px] text-slate-400">Score global consolidé basé sur le hook et le hachage asymétrique.</p>
                </div>
              </div>

              {/* Interactive graph / heat-map bar representing frame audit analytics (SVG) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                  <span>Audience Rétention Estimée</span>
                  <span className="text-rose-400">Critique (0s - 3s)</span>
                </div>
                
                {/* SVG Visual bar representation */}
                <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-900 space-y-2">
                  <div className="flex items-end justify-between h-12 pt-2 px-1">
                    {viralHeatmap.map((val, i) => (
                      <div 
                        key={i} 
                        className={`w-2.5 rounded-t transition-all duration-300 hover:bg-rose-400 cursor-help ${
                          val > 85 ? "bg-rose-500" : val > 75 ? "bg-amber-500" : "bg-slate-750 bg-slate-600"
                        }`}
                        style={{ height: `${val}%` }}
                        title={`Frame ${i}s: ${val}% d'intérêt`}
                      ></div>
                    ))}
                  </div>
                  <div className="flex justify-between text-[8px] text-slate-500 font-mono">
                    <span>Intro / Hook</span>
                    <span>Progression du sujet</span>
                    <span>Call To Action</span>
                  </div>
                </div>
              </div>

              {/* Actionable items */}
              <div className="space-y-1.5">
                <span className="text-[10.5px] font-mono text-slate-400">Recommandations Neurologiques IA :</span>
                <ul className="text-[10.5px] text-slate-300 space-y-1.5 list-disc pl-4 leading-relaxed">
                  {viralRecommendations.map((rec, k) => (
                    <li key={k}>{rec}</li>
                  ))}
                </ul>
              </div>

              {/* Dynamic trigger button */}
              <div className="pt-1">
                <input 
                  type="text" 
                  value={analysedTitle} 
                  onChange={(e) => setAnalysedTitle(e.target.value)} 
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-1.5 text-xs text-slate-300 focus:outline-none mb-2"
                  placeholder="Titre envisagé pour l'analyse..."
                />
                
                <button 
                  onClick={analyzeViralPotential}
                  disabled={isLoadingAnalysis}
                  className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 hover:bg-slate-900 text-slate-300 hover:text-white font-semibold text-xs py-2 px-3 rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                >
                  {isLoadingAnalysis ? (
                    <>
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      Analyse de l'attention...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                      Recalculer pour ce format
                    </>
                  )}
                </button>
              </div>

            </div>
          </div>

        </section>

      </main>

      {/* Aesthetic humilitarian footer (No technology larping online/status lights, totally pure layout) */}
      <footer className="border-t border-slate-900 py-6 px-6 bg-slate-950/40 text-center text-xs text-slate-500 space-y-2 select-none">
        <p>Satanizer Web V3 • Zéro tracking publicitaire • Traitement neuronal optimisé</p>
        <div className="flex justify-center gap-4 text-[11px] text-slate-600">
          <span>Suppression automatique des jobs et fichiers sous 24h</span>
          <span>•</span>
          <span>Souveraineté des données garantie à l'importation</span>
          <span>•</span>
          <span>Rate Limit IP : 10/heure</span>
        </div>
      </footer>

      {showExportChecklistModal && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl p-6 relative flex flex-col gap-5 max-h-[90vh] overflow-y-auto">
            
            {exportCompleted ? (
              <div className="py-4 flex flex-col items-center justify-center text-center space-y-5">
                {/* Visual success animated ring */}
                <div className="relative flex items-center justify-center">
                  <div className="w-14 h-14 rounded-full border-4 border-emerald-500/20 bg-emerald-950/25 flex items-center justify-center text-emerald-400">
                    <CheckCircle className="w-7 h-7" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-base font-black text-white tracking-tight uppercase">🎉 Exportation & Purification Réussie !</h3>
                  <p className="text-[11px] text-slate-400 max-w-sm leading-normal">
                    L'empreinte binaire d'origine, les métadonnées de l'appareil et les tags de compression ont été modifiés avec succès (<span className="text-emerald-400 font-extrabold">{antiRepostLevel}</span>).
                  </p>
                </div>

                {/* Recap of parameters */}
                <div className="bg-slate-950/60 border border-slate-850 p-3.5 rounded-2xl w-full text-left font-mono text-[10.5px] text-slate-300 space-y-2">
                  <div className="flex justify-between border-b border-slate-900 pb-1.5">
                    <span className="text-slate-500">Fichier Purifié :</span>
                    <span className="text-emerald-400 font-bold truncate max-w-[200px]" title={purifiedName}>
                      {purifiedName || "video_purified.mp4"}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-slate-900 pb-1.5">
                    <span className="text-slate-500">Format de Cadrage :</span>
                    <span className="text-slate-300 font-semibold">{targetFormat}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Matrice de Protection :</span>
                    <span className="text-rose-400 font-bold uppercase">{antiRepostLevel} Active</span>
                  </div>
                </div>

                {/* WORKFLOW SHARING ACTIONS */}
                <div className="w-full space-y-2.5 pt-1.5">
                  <div className="text-center">
                    <span className="text-[9.5px] font-mono font-bold tracking-wider text-slate-500 uppercase">Workflow de Publication</span>
                  </div>
                  
                  {/* Share on TikTok native (protocol tiktok://) */}
                  <button
                    type="button"
                    onClick={() => {
                      // Attempting native mobile tiktok launch scheme
                      window.location.href = "tiktok://share";
                      addToast("Lancement du protocole tiktok:// pour l'application mobile !", "info");
                    }}
                    className="w-full flex items-center justify-center gap-2.5 px-4 py-3 bg-black hover:bg-slate-950 border border-slate-850 text-white rounded-xl text-xs font-black transition-all cursor-pointer shadow-lg hover:shadow-black/50 select-none"
                  >
                    {/* SVG logo for TikTok */}
                    <svg className="w-4 h-4 fill-current shrink-0 text-white" viewBox="0 0 24 24">
                      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.02 1.63 4.14 1.02 1.11 2.45 1.8 3.93 1.96V10c-1.88-.04-3.71-.62-5.26-1.74A8.04 8.04 0 0115.5 6.77v10.15c-.01 1.76-.56 3.49-1.59 4.88-1.4 1.9-3.73 3.1-6.19 3.19A8.13 8.13 0 010 16.82a8.04 8.04 0 014.28-7.39c1.37-.73 2.94-.97 4.47-.64v3.9a4.15 4.15 0 00-3.32 1.9c-.71 1.06-.92 2.4-.55 3.63.4 1.34 1.51 2.39 2.87 2.69 1.48.33 3.09-.16 4.02-1.32.74-.93 1.09-2.14 1.02-3.31V.02z" />
                    </svg>
                    Partager sur TikTok (Mobile App)
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    {/* Upload Web Backup */}
                    <a
                      href="https://www.tiktok.com/upload"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-slate-950 hover:bg-slate-900 border border-slate-850 text-slate-300 hover:text-white rounded-xl text-[10.5px] font-bold transition-all cursor-pointer text-center select-none"
                    >
                      <svg className="w-3.5 h-3.5 fill-current shrink-0 text-slate-400" viewBox="0 0 24 24">
                        <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.02 1.63 4.14 1.02 1.11 2.45 1.8 3.93 1.96V10c-1.88-.04-3.71-.62-5.26-1.74A8.04 8.04 0 0115.5 6.77v10.15c-.01 1.76-.56 3.49-1.59 4.88-1.4 1.9-3.73 3.1-6.19 3.19A8.13 8.13 0 010 16.82a8.04 8.04 0 014.28-7.39c1.37-.73 2.94-.97 4.47-.64v3.9a4.15 4.15 0 00-3.32 1.9c-.71 1.06-.92 2.4-.55 3.63.4 1.34 1.51 2.39 2.87 2.69 1.48.33 3.09-.16 4.02-1.32.74-.93 1.09-2.14 1.02-3.31V.02z" />
                      </svg>
                      Direct TikTok Web
                    </a>

                    {/* Redownload option */}
                    <button
                      type="button"
                      onClick={() => {
                        if (purifiedBlobUrl) {
                          const link = document.createElement("a");
                          link.href = purifiedBlobUrl;
                          link.download = purifiedName || "video_purified.mp4";
                          document.body.appendChild(link);
                          link.click();
                          document.body.removeChild(link);
                          addToast("Nouveau téléchargement initié !", "success");
                        } else {
                          addToast("Fichier d'accès requis introuvable.", "error");
                        }
                      }}
                      className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-slate-950 hover:bg-slate-900 border border-slate-850 text-slate-300 hover:text-white rounded-xl text-[10.5px] font-bold transition-all cursor-pointer select-none"
                    >
                      <Download className="w-3.5 h-3.5 text-slate-400" />
                      Télécharger à nouveau
                    </button>
                  </div>
                </div>

                <div className="flex gap-2 justify-end border-t border-slate-800 pt-4 w-full">
                  <button 
                    type="button"
                    onClick={() => setShowExportChecklistModal(false)}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer w-full select-none"
                  >
                    Fermer & Retourner à l'éditeur
                  </button>
                </div>
              </div>
            ) : isCompiling ? (
              <div className="py-6 flex flex-col items-center justify-center text-center space-y-6">
                {/* Visual rendering animated loader */}
                <div className="relative flex items-center justify-center">
                  <div className="w-16 h-16 rounded-full border-4 border-rose-500/10 border-t-rose-500 animate-spin" />
                  <div className="absolute w-10 h-10 rounded-full border-4 border-emerald-400/10 border-b-emerald-400 animate-spin [animation-direction:reverse] [animation-duration:1.5s]" />
                  <Cpu className="w-5 h-5 text-rose-400 absolute animate-pulse" />
                </div>

                <div className="space-y-2 w-full max-w-sm">
                  <div className="flex justify-between items-center text-xs font-mono">
                    <span className="text-rose-400 font-bold tracking-wider uppercase">Compilation finale</span>
                    <span className="text-slate-300 font-bold bg-slate-950/80 px-2 py-0.5 rounded border border-slate-800 font-mono text-[11px]">
                      {compileProgress}%
                    </span>
                  </div>

                  {/* High Quality Gradient Progress Bar */}
                  <div className="h-2.5 w-full bg-slate-950 rounded-full overflow-hidden border border-slate-850 p-0.5 relative">
                    <div 
                      className="h-full bg-gradient-to-r from-rose-500 via-pink-500 to-emerald-400 rounded-full transition-all duration-150 ease-out"
                      style={{ width: `${compileProgress}%` }}
                    />
                  </div>
                </div>

                {/* Simulated log printout */}
                <div className="bg-slate-950/80 border border-slate-850 p-4 rounded-xl w-full text-left font-mono text-[10.5px] text-slate-400 space-y-2 mt-2 h-24 overflow-y-auto overflow-x-hidden flex flex-col justify-end">
                  <div className="text-slate-600 select-none">SYSTEM@SATANIZER-V3_RENDER:~$</div>
                  <div className="text-emerald-400 flex items-center gap-1.5 min-w-0">
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
                    <span className="font-semibold truncate">{compileLog}</span>
                  </div>
                  <div className="text-slate-500 text-[9px] flex justify-between select-none border-t border-slate-900 pt-1.5">
                    <span>Durée vidéo : {duration || 15}s</span>
                    <span>Format : {targetFormat}</span>
                  </div>
                </div>

                <p className="text-[10px] text-slate-500 italic max-w-xs leading-normal">
                  Veuillez ne pas fermer cette fenêtre. Le téléchargement d'empreinte purifiée démarrera automatiquement une fois l'analyse et la désynchronisation finalisées.
                </p>
              </div>
            ) : showSimulatedPreview ? (
              <div className="py-2 flex flex-col gap-4">
                {/* Header decor */}
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                      <Eye className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-white uppercase tracking-tight">🎬 Aperçu Final Purifié</h3>
                      <p className="text-[10px] text-slate-400">Rendu simulé de la vidéo post-traitement</p>
                    </div>
                  </div>
                  <button 
                    type="button"
                    onClick={() => setShowSimulatedPreview(false)}
                    className="px-2.5 py-1 bg-slate-950 hover:bg-slate-800 border border-slate-850 text-slate-400 hover:text-white rounded-lg text-[10px] transition-all cursor-pointer font-bold"
                  >
                    Retour à la checklist
                  </button>
                </div>

                {/* Simulated Device Frame with Video */}
                <div className="flex justify-center py-2 bg-slate-950/40 rounded-2xl border border-slate-850 p-4">
                  <div 
                    className="bg-slate-950 rounded-[1.5rem] border-2 border-slate-800 shadow-2xl overflow-hidden relative flex flex-col justify-between transform transition-all duration-300 w-full"
                    style={{
                      aspectRatio: targetFormat === "16:9" ? "16/9" : targetFormat === "1:1" ? "1/1" : "9/16",
                      maxHeight: "260px",
                      maxWidth: targetFormat === "16:9" ? "380px" : targetFormat === "1:1" ? "220px" : "150px",
                    }}
                  >
                    {/* Visual Notch for Vertical Format */}
                    {targetFormat !== "16:9" && (
                      <div className="absolute top-1 left-1/2 transform -translate-x-1/2 w-10 h-2.5 bg-slate-900 rounded-full z-20 flex items-center justify-center">
                        <span className="w-1 h-1 rounded-full bg-slate-700"></span>
                      </div>
                    )}

                    {/* Simulating final style transfer filter and watermarks */}
                    <div className="absolute inset-0 bg-slate-950 flex items-center justify-center overflow-hidden">
                      {videoSourceUrl ? (
                        <video
                          src={videoSourceUrl}
                          className="absolute inset-0 w-full h-full object-cover select-none transition-all duration-300"
                          style={{
                            filter: styleTransfer === "Cyberpunk Neon" ? "hue-rotate(50deg) saturate(1.8) contrast(1.2) brightness(0.9)"
                              : styleTransfer === "Anime GTA V" ? "saturate(2.2) contrast(1.3) brightness(1.05)"
                              : styleTransfer === "Cartoon" ? "contrast(1.4) saturate(1.8) brightness(1.05) hue-rotate(-2deg)"
                              : styleTransfer === "Manga japonais" ? "grayscale(1) contrast(2) brightness(1.15) invert(0.02)"
                              : styleTransfer === "Bande dessinée" ? "saturate(1.9) contrast(1.45) brightness(1.05) sepia(0.05)"
                              : styleTransfer === "Peinture à l'huile" ? "saturate(1.6) contrast(1.3) brightness(0.95) sepia(0.12)"
                              : styleTransfer === "Aquarelle" ? "saturate(1.45) contrast(0.9) brightness(1.15) sepia(0.1) hue-rotate(5deg)"
                              : styleTransfer === "Croquis au crayon" ? "grayscale(0.92) contrast(1.85) invert(0.02)"
                              : styleTransfer === "Pixel Art" ? "contrast(1.6) saturate(2.1) hue-rotate(15deg) brightness(0.95)"
                              : styleTransfer === "Retro VHS" ? "hue-rotate(10deg) saturate(1.6) contrast(0.85) sepia(0.15) brightness(1.1)"
                              : styleTransfer === "Cinema Film v2" ? "sepia(0.25) contrast(1.1) saturate(1.15) brightness(0.95)"
                              : styleTransfer === "Noir et Blanc Pro" ? "grayscale(1) contrast(1.45) brightness(0.9)"
                              : styleTransfer === "Futuriste Cyber" ? "hue-rotate(160deg) saturate(1.5) contrast(1.15) brightness(1.05)"
                              : styleTransfer === "3D Pixar Disney" ? "saturate(1.7) contrast(1.15) brightness(1.05)"
                              : "brightness(1.05) contrast(1.05) saturate(1.1)"
                          }}
                          loop
                          autoPlay
                          muted={isMuted}
                          playsInline
                        />
                      ) : (
                        <div className="text-slate-500 text-xs font-mono">Aucun flux vidéo</div>
                      )}

                      {/* Cool Digital HUD Metadata Scrubbing Overlays */}
                      <div className="absolute inset-x-2 top-2 z-10 flex justify-between select-none pointer-events-none">
                        <span className="text-[7.5px] font-mono text-emerald-400 bg-emerald-950/85 px-1 py-0.5 rounded border border-emerald-800/40 animate-pulse flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block" />
                          🛡️ {antiRepostLevel} ACTIVE
                        </span>
                        <span className="text-[7.5px] font-mono text-slate-400 bg-slate-950/85 px-1 py-0.5 rounded border border-slate-800/40">
                          HD RES
                        </span>
                      </div>

                      <div className="absolute inset-x-2 bottom-2 z-10 flex flex-col gap-0.5 select-none pointer-events-none font-mono text-[7px] text-slate-300/90 text-left bg-slate-950/75 p-1 rounded border border-slate-800/35">
                        <div>RATIO CROP: {targetFormat} (Mise en conformité)</div>
                        <div>STYLE NEURAL: {styleTransfer}</div>
                        <div className="text-emerald-400 flex justify-between">
                          <span>BYPASS SIGNATURE: ACTIVE</span>
                          <span>HASH: ROT_RECURSIVE</span>
                        </div>
                      </div>

                      {/* Simulated Audio noise wave bar indicators if unmuted */}
                      {!isMuted && (
                        <div className="absolute right-2 bottom-12 z-10 flex gap-0.5 h-4 items-end bg-black/40 p-1 rounded-md">
                          <span className="w-0.5 h-1 bg-emerald-400 animate-[bounce_0.8s_infinite]" />
                          <span className="w-0.5 h-3 bg-emerald-400 animate-[bounce_1s_infinite_0.1s]" />
                          <span className="w-0.5 h-2 bg-emerald-400 animate-[bounce_0.7s_infinite_0.3s]" />
                          <span className="w-0.5 h-4 bg-emerald-400 animate-[bounce_0.9s_infinite_0.2s]" />
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Live parameters breakdown */}
                <div className="bg-slate-950/65 border border-slate-850 p-3 rounded-2xl space-y-1.5 text-xs font-mono text-slate-300">
                  <div className="flex justify-between border-b border-slate-900 pb-1.5 text-[10.5px]">
                    <span className="text-slate-500">Niveau de désynchronisation :</span>
                    <span className="text-emerald-400 font-bold uppercase">{antiRepostLevel}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-900 pb-1.5 text-[10.5px]">
                    <span className="text-slate-500">Mise en conformité format :</span>
                    <span className="text-emerald-400 font-bold">{targetFormat} ({targetFormat === "9:16" ? "Portrait" : targetFormat === "1:1" ? "Carré" : "Paysage"})</span>
                  </div>
                  <div className="flex justify-between text-[10.5px]">
                    <span className="text-slate-500">Actionneur de Style :</span>
                    <span className="text-rose-400 font-bold">{styleTransfer}</span>
                  </div>
                </div>

                {/* Sub-note */}
                <p className="text-[9px] text-slate-400 italic max-w-sm leading-normal text-center mx-auto">
                  💡 L'aperçu ci-dessus incorpore visuellement le recadrage et la stylisation d'image choisis, et simule le masquage logiciel des métadonnées constructeur et le ré-échantillonnage fréquentiel audio.
                </p>

                {/* Actions inside Simulated Preview */}
                <div className="flex gap-2 justify-end border-t border-slate-800 pt-3">
                  <button 
                    type="button"
                    onClick={() => setShowSimulatedPreview(false)}
                    className="px-4 py-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Retour à la Checklist
                  </button>
                  <button 
                    type="button"
                    onClick={() => {
                      if (checkedSubtitles && checkedFormat && checkedStyle && checkedAntiRepost) {
                        setShowSimulatedPreview(false);
                        executeActualExport();
                      } else {
                        addToast("Veuillez d'abord compléter tous les points de contrôle de la checklist !", "info");
                        setShowSimulatedPreview(false);
                      }
                    }}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 disabled:border-slate-850 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-lg shadow-emerald-950/40"
                  >
                    <Download className="w-3.5 h-3.5" /> Lancer l'exportation finale
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Header decor */}
                <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
                  <div className="w-10 h-10 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
                    <AlertTriangle className="w-5 h-5 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-white tracking-tight uppercase">📋 Checklist de Validation Avant Export</h3>
                    <p className="text-xs text-slate-400">Maximisez votre taux de rétention et déjouez le copyright avant la distribution.</p>
                  </div>
                </div>

                {/* Checklist elements */}
                <div className="space-y-3">
                  
                  {/* Item 1 */}
                  <div 
                    onClick={() => setCheckedSubtitles(!checkedSubtitles)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
                      checkedSubtitles 
                        ? "bg-rose-500/5 border-rose-500/40 text-slate-100 font-medium" 
                        : "bg-slate-950/40 border-slate-850 text-slate-400 hover:border-slate-800"
                    }`}
                  >
                    <div className={`w-5 h-5 rounded border flex items-center justify-center mt-0.5 shrink-0 transition-all ${
                      checkedSubtitles ? "bg-rose-600 border-rose-500 text-white" : "border-slate-700 bg-slate-900"
                    }`}>
                      {checkedSubtitles && <span className="text-[10px] font-bold">✓</span>}
                    </div>
                    <div className="flex-1">
                      <div className="text-xs font-bold text-slate-200">1. Synchronisation & Timing Whisper IA</div>
                      <p className="text-[10px] text-slate-400 leading-normal mt-0.5">
                        J'ai relu le texte des sous-titres ({subtitlesStyle}) et validé que le timing est bien calé avec la voix off à l'aperçu.
                      </p>
                    </div>
                  </div>

                  {/* Item 2 */}
                  <div 
                    onClick={() => setCheckedFormat(!checkedFormat)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
                      checkedFormat 
                        ? "bg-rose-500/5 border-rose-500/40 text-slate-100 font-medium" 
                        : "bg-slate-950/40 border-slate-850 text-slate-400 hover:border-slate-800"
                    }`}
                  >
                    <div className={`w-5 h-5 rounded border flex items-center justify-center mt-0.5 shrink-0 transition-all ${
                      checkedFormat ? "bg-rose-600 border-rose-500 text-white" : "border-slate-700 bg-slate-900"
                    }`}>
                      {checkedFormat && <span className="text-[10px] font-bold">✓</span>}
                    </div>
                    <div className="flex-1">
                      <div className="text-xs font-bold text-slate-200">2. Ratio Mobile & Qualité de Rendu</div>
                      <p className="text-[10px] text-slate-400 leading-normal mt-0.5">
                        Le ratio ciblé ({targetFormat}) et la résolution ({quality}) sont parfaitement cadrés pour éviter les bandes noires sur TikTok ou Shorts.
                      </p>
                    </div>
                  </div>

                  {/* Item 3 */}
                  <div 
                    onClick={() => setCheckedStyle(!checkedStyle)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
                      checkedStyle 
                        ? "bg-rose-500/5 border-rose-500/40 text-slate-100 font-medium" 
                        : "bg-slate-950/40 border-slate-850 text-slate-400 hover:border-slate-800"
                    }`}
                  >
                    <div className={`w-5 h-5 rounded border flex items-center justify-center mt-0.5 shrink-0 transition-all ${
                      checkedStyle ? "bg-rose-600 border-rose-500 text-white" : "border-slate-700 bg-slate-900"
                    }`}>
                      {checkedStyle && <span className="text-[10px] font-bold">✓</span>}
                    </div>
                    <div className="flex-1">
                      <div className="text-xs font-bold text-slate-200">3. Lisibilité du Style Neuronal</div>
                      <p className="text-[10px] text-slate-400 leading-normal mt-0.5">
                        Le style d'image choisi ({styleTransfer}) est lisible et ne cache ni le sujet central ni l'arrière-plan flouté.
                      </p>
                    </div>
                  </div>

                  {/* Item 4 */}
                  <div 
                    onClick={() => setCheckedAntiRepost(!checkedAntiRepost)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
                      checkedAntiRepost 
                        ? "bg-rose-500/5 border-rose-500/40 text-slate-100" 
                        : "bg-slate-950/40 border-slate-850 text-slate-400 hover:border-slate-800"
                    }`}
                  >
                    <div className={`w-5 h-5 rounded border flex items-center justify-center mt-0.5 shrink-0 transition-all ${
                      checkedAntiRepost ? "bg-rose-600 border-rose-500 text-white" : "border-slate-700 bg-slate-900"
                    }`}>
                      {checkedAntiRepost && <span className="text-[10px] font-bold">✓</span>}
                    </div>
                    <div className="flex-1">
                      <div className="text-xs font-bold text-slate-200">4. Neutralisation Anti-Repost</div>
                      <p className="text-[10px] text-slate-400 leading-normal mt-0.5">
                        Je confirme l'application de la matrice d'empreinte Anti-Repost ({antiRepostLevel}) pour neutraliser le tracking des plateformes.
                      </p>
                    </div>
                  </div>

                </div>

                {/* Verification progress state */}
                {checkedSubtitles && checkedFormat && checkedStyle && checkedAntiRepost ? (
                  <div className="bg-emerald-950/40 border border-emerald-900/40 p-3 rounded-xl flex items-center gap-2 text-emerald-400">
                    <CheckCircle className="w-4 h-4 shrink-0" />
                    <span className="text-[10.5px] font-bold font-mono">CONCORDE PARFAITE : Validation 100% complétée !</span>
                  </div>
                ) : (
                  <div className="bg-amber-950/40 border border-amber-900/40 p-3 rounded-xl flex items-center gap-2 text-amber-500">
                    <AlertTriangle className="w-4 h-4 shrink-0 animate-bounce" />
                    <span className="text-[10.5px] font-medium">Pour débloquer l'export de sécurité, veuillez valider tous les points ci-dessus.</span>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-2 justify-end border-t border-slate-800 pt-4">
                  <button 
                    type="button"
                    onClick={() => setShowExportChecklistModal(false)}
                    className="px-4 py-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white rounded-xl text-xs transition-colors cursor-pointer select-none"
                  >
                    Retour à l'édition
                  </button>
                  <button 
                    type="button"
                    onClick={() => setShowSimulatedPreview(true)}
                    className="px-4 py-2 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-300 hover:text-white rounded-xl text-xs transition-all cursor-pointer flex items-center gap-1.5 select-none"
                  >
                    <Eye className="w-3.5 h-3.5 text-emerald-400" /> Prévisualiser l'export
                  </button>
                  <button 
                    type="button"
                    onClick={executeActualExport}
                    disabled={!(checkedSubtitles && checkedFormat && checkedStyle && checkedAntiRepost)}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-500 disabled:bg-slate-800 disabled:text-slate-500 disabled:border-slate-850 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-lg shadow-rose-950/40 select-none"
                  >
                    <Download className="w-3.5 h-3.5" /> Lancer la compilation finale
                  </button>
                </div>
              </>
            )}

          </div>
        </div>
      )}

      {/* Global custom animated confirmation modal and toast notification system */}
      <NotificationSystem 
        modal={customModal} 
        onCloseModal={() => setCustomModal(null)} 
        toasts={toasts} 
        onRemoveToast={removeToast} 
      />

      {/* Immersive Cinematic Fullscreen Preview Theater */}
      <AnimatePresence>
        {fullscreenPreview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/98 backdrop-blur-md z-50 flex flex-col justify-between p-4 selection:bg-rose-500/30 font-sans"
            id="fullscreen-preview-theater"
          >
            {/* Top Header Bar */}
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3 mb-2 px-2">
              <div className="flex items-center gap-3">
                <span className="flex h-2.5 w-2.5 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500"></span>
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-100 tracking-tight font-sans">
                    {fullscreenPreview === "original" ? "Aperçu Original (Source)" : `Aperçu Traité Anti-Repost (${styleTransfer})`}
                  </h3>
                  <p className="text-[10px] text-slate-400 font-mono">
                    Mode Focus Total &bull; {currentTime.toFixed(1)}s / {duration}s
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="hidden sm:inline-block text-[9px] font-mono text-slate-500 border border-slate-800 bg-slate-900 px-2.5 py-1 rounded">
                  ESC pour quitter
                </span>
                <button
                  type="button"
                  onClick={() => setFullscreenPreview(null)}
                  className="p-2 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white rounded-full border border-slate-800 cursor-pointer transition-all active:scale-95 flex items-center justify-center shadow-lg"
                  title="Fermer le mode plein écran"
                >
                  <Minimize2 className="w-4 h-4 text-rose-400" />
                </button>
              </div>
            </div>

            {/* Simulated Phone frame scaled up inside the viewport */}
            <div className="flex-1 flex items-center justify-center overflow-hidden min-h-0 py-4">
              <div 
                className="relative bg-slate-950 rounded-[2.5rem] border-8 border-slate-900 shadow-2xl overflow-hidden flex flex-col justify-between max-w-full"
                style={{
                  height: "100%",
                  aspectRatio: "9/16",
                  maxHeight: "75vh",
                  filter: isNightVision ? "invert(0.9) sepia(0.65) hue-rotate(150deg) brightness(0.65) contrast(1.15)" : "none"
                }}
              >
                {/* Camera notch */}
                <div className="absolute top-3 left-1/2 transform -translate-x-1/2 w-24 h-5 bg-slate-900 rounded-full z-20 flex items-center justify-center shadow-inner">
                  <span className="w-2 h-2 rounded-full bg-slate-800"></span>
                </div>

                <div className="absolute inset-0 bg-slate-950 flex flex-col items-center justify-center text-center overflow-hidden">
                  {videoSourceUrl && (
                    <video
                      ref={videoFullscreenRef}
                      src={videoSourceUrl}
                      className="absolute select-none transition-all duration-300 pointer-events-none"
                      style={
                        fullscreenPreview === "original"
                          ? { 
                              width: "100%", 
                              height: "100%", 
                              objectFit: "cover" 
                            }
                          : {
                              width: cropStyle === "Manual Crop" ? `${100 * (100 / manualCropBox.w)}%` : "100%",
                              height: cropStyle === "Manual Crop" ? `${100 * (100 / manualCropBox.h)}%` : "100%",
                              left: cropStyle === "Manual Crop" ? `-${manualCropBox.x * (100 / manualCropBox.w)}%` : "0%",
                              top: cropStyle === "Manual Crop" ? `-${manualCropBox.y * (100 / manualCropBox.h)}%` : "0%",
                              filter: styleTransfer === "Cyberpunk Neon" ? "hue-rotate(50deg) saturate(1.8) contrast(1.2) brightness(0.9)"
                                : styleTransfer === "Anime GTA V" ? "saturate(2.2) contrast(1.3) brightness(1.05)"
                                : styleTransfer === "Cartoon" ? "contrast(1.4) saturate(1.8) brightness(1.05) hue-rotate(-2deg)"
                                : styleTransfer === "Manga japonais" ? "grayscale(1) contrast(2) brightness(1.15) invert(0.02)"
                                : styleTransfer === "Bande dessinée" ? "saturate(1.9) contrast(1.45) brightness(1.05) sepia(0.05)"
                                : styleTransfer === "Peinture à l'huile" ? "saturate(1.6) contrast(1.3) brightness(0.95) sepia(0.12)"
                                : styleTransfer === "Aquarelle" ? "saturate(1.45) contrast(0.9) brightness(1.15) sepia(0.1) hue-rotate(5deg)"
                                : styleTransfer === "Croquis au crayon" ? "grayscale(0.92) contrast(1.85) invert(0.02)"
                                : styleTransfer === "Pixel Art" ? "contrast(1.6) saturate(2.1) hue-rotate(15deg) brightness(0.95)"
                                : styleTransfer === "Retro VHS" ? "hue-rotate(10deg) saturate(1.6) contrast(0.85) sepia(0.15) brightness(1.1)"
                                : styleTransfer === "Cinema Film v2" ? "sepia(0.25) contrast(1.1) saturate(1.15) brightness(0.95)"
                                : styleTransfer === "Noir et Blanc Pro" ? "grayscale(1) contrast(1.45) brightness(0.9)"
                                : styleTransfer === "Futuriste Cyber" ? "hue-rotate(160deg) saturate(1.5) contrast(1.15) brightness(1.05)"
                                : styleTransfer === "3D Pixar Disney" ? "saturate(1.7) contrast(1.15) brightness(1.05)"
                                : "brightness(1.05) contrast(1.05) saturate(1.1)",
                              objectFit: "fill"
                            }
                      }
                      loop
                      muted={isMuted}
                      playsInline
                    />
                  )}

                  {/* Manual crop visual overlay mock when checking Original in Fullscreen */}
                  {fullscreenPreview === "original" && videoSourceUrl && cropStyle === "Manual Crop" && (
                    <div className="absolute inset-0 z-10 pointer-events-none select-none overflow-hidden">
                      {/* Scaled guide box */}
                      <div
                        style={{
                          position: "absolute",
                          left: `${manualCropBox.x}%`,
                          top: `${manualCropBox.y}%`,
                          width: `${manualCropBox.w}%`,
                          height: `${manualCropBox.h}%`,
                          boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.65)",
                        }}
                        className="border border-rose-500 rounded"
                      >
                        {/* Guidelines Overlay */}
                        <div className="absolute inset-0">
                          {/* Rule of Thirds Vertical */}
                          <div className="absolute left-[33.33%] top-0 bottom-0 w-px border-l border-dashed border-rose-400/40"></div>
                          <div className="absolute left-[66.67%] top-0 bottom-0 w-px border-l border-dashed border-rose-400/40"></div>
                          {/* Rule of Thirds Horizontal */}
                          <div className="absolute top-[33.33%] left-0 right-0 h-px border-t border-dashed border-rose-400/40"></div>
                          <div className="absolute top-[66.67%] left-0 right-0 h-px border-t border-dashed border-rose-400/40"></div>

                          {/* Center Target */}
                          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full border border-rose-500/60 bg-rose-500/10 flex items-center justify-center">
                            <div className="w-1.5 h-1.5 rounded-full bg-rose-500"></div>
                          </div>
                        </div>

                        <div className="absolute top-2 left-2 bg-rose-600/90 text-white font-mono text-[8px] px-1.5 py-0.5 rounded font-bold">
                          ZONE DE RECADRAGE MANUEL : {manualCropBox.w}% x {manualCropBox.h}%
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Processed visual scanlines noise overlay inside full screen */}
                  {fullscreenPreview === "processed" && (
                    <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between p-3">
                      <div className="text-[7px] font-mono text-cyan-400 self-end opacity-70 bg-slate-950/70 border border-slate-900 px-1.5 py-0.5 rounded uppercase font-bold tracking-tight">
                        ANONYMIZED RE-SEED
                      </div>
                      <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,_rgba(0,0,0,0.25)_50%),_linear-gradient(90deg,_rgba(255,0,0,0.06),_rgba(0,255,0,0.02),_rgba(0,0,255,0.06))] bg-[length:100%_4px,_3px_100%] opacity-40 animate-pulse"></div>
                    </div>
                  )}

                  {/* Large Live Subtitles Overlay */}
                  <div className="absolute bottom-12 left-4 right-4 z-20 text-center">
                    <div 
                      style={{ 
                        backgroundColor: subtitlesStyle.includes("Yellow") 
                          ? `rgba(250, 204, 21, ${subtitlesBackgroundOpacity})` 
                          : `rgba(0, 0, 0, ${subtitlesBackgroundOpacity})`,
                        color: subtitlesStyle.includes("Yellow") ? "#020617" : "#ffffff"
                      }}
                      className={`p-2.5 sm:p-3.5 rounded-lg text-center inline-block max-w-full truncate ${
                        subtitlesFontSize === "small" ? "text-[10px]" :
                        subtitlesFontSize === "medium" ? "text-[14px]" :
                        subtitlesFontSize === "large" ? "text-[18px]" : "text-[22px]"
                      } ${
                        subtitlesStyle.includes("Yellow") ? "font-black shadow-lg animate-pulse" : "font-semibold shadow"
                      } border border-black/15`}
                    >
                      {subtitlesCapitalize 
                        ? (findActiveSubtitle() || "L'algorithme de copyright est aveugle.").toUpperCase() 
                        : (findActiveSubtitle() || "L'algorithme de copyright est aveugle.")
                      }
                    </div>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="h-1.5 bg-slate-800 w-full relative z-10">
                  <div 
                    className={`h-full ${fullscreenPreview === "original" ? "bg-slate-400" : "bg-rose-500"}`}
                    style={{ width: `${(currentTime / duration) * 100}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Bottom Controls Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between border-t border-slate-800/80 pt-3 px-2 gap-3 pb-2">
              <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800/60 px-3 py-1.5 rounded-xl font-mono text-[10px] text-slate-400 shadow-inner">
                <span className="text-slate-500 uppercase tracking-wide text-[9px]">État :</span>
                <span className={isPlaying ? "text-emerald-400 font-bold" : "text-amber-400 font-bold"}>
                  {isPlaying ? "LECTURE ACTIVE" : "PAUSE"}
                </span>
                <span className="text-slate-700">|</span>
                <span className="text-rose-405 font-bold uppercase text-[9px]">MUTED : {isMuted ? "OUI" : "NON"}</span>
              </div>

              {/* Central Player Controller Panel */}
              <div className="flex items-center gap-4 bg-slate-900/90 border border-slate-800/80 p-2 rounded-2xl shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    setIsMuted(m => !m);
                  }}
                  className="p-2.5 hover:bg-slate-800 rounded-xl transition-all text-slate-300 hover:text-white cursor-pointer active:scale-95 flex items-center justify-center"
                  title={isMuted ? "Activer le son" : "Couper le son"}
                >
                  {isMuted ? (
                    <VolumeX className="w-4 h-4 text-rose-550" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-emerald-400" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(p => !p);
                  }}
                  className="px-5 py-2 bg-rose-650 hover:bg-rose-550 text-white font-mono text-xs font-bold rounded-xl shadow-lg active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
                  title={isPlaying ? "Mettre en pause" : "Lancer la lecture"}
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5 fill-white animate-pulse" />
                      <span>PAUSER</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-white" />
                      <span>JOUER</span>
                    </>
                  )}
                </button>

                {fullscreenPreview === "original" && cropStyle === "Manual Crop" && (
                  <button
                    type="button"
                    onClick={() => {
                      setManualCropBox({ x: 0, y: 0, w: 100, h: 100 });
                      addToast("Cadrage réinitialisé à 100%", "success");
                    }}
                    className="p-2 bg-slate-950 hover:bg-slate-800 border border-slate-850 hover:border-rose-500/50 rounded-xl text-slate-350 hover:text-rose-400 text-[10px] font-mono cursor-pointer transition-all flex items-center gap-1"
                    title="Réinitialiser cadrage de la zone visible à 100%"
                  >
                    <span>↩️ Reset Crop</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFullscreenPreview(null)}
                  className="px-4 py-2 bg-slate-900 border border-slate-800 text-slate-300 hover:text-white rounded-xl text-xs font-mono transition-colors cursor-pointer active:scale-95 flex items-center gap-1"
                  title="Retourner au tableau de bord"
                >
                  <span>Média Dashboard</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
