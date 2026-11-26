import React, { useState, useEffect } from "react";
import { Flame, RefreshCw, Copy, Sparkles, Zap } from "lucide-react";

interface TrendItem {
  tag: string;
  views: string;
  growth: string;
  platform: string;
  desc: string;
}

interface TrendingFeedProps {
  onInjectContext: (tag: string) => void;
  onInjectCaptions: (tag: string) => void;
  copyToClipboard: (text: string) => void;
}

export default function TrendingFeed({
  onInjectContext,
  onInjectCaptions,
  copyToClipboard,
}: TrendingFeedProps) {
  const [trendingCategory, setTrendingCategory] = useState<string>("Général");
  const [trendingPlatform, setTrendingPlatform] = useState<string>("Tous");
  const [trends, setTrends] = useState<TrendItem[]>([]);
  const [isLoadingTrends, setIsLoadingTrends] = useState<boolean>(false);
  const [hoveredTag, setHoveredTag] = useState<string | null>(null);
  const [justInjectedTag, setJustInjectedTag] = useState<string | null>(null);

  const fetchTrends = async (category: string, platform: string) => {
    setIsLoadingTrends(true);
    try {
      const response = await fetch(
        `/api/trends?category=${encodeURIComponent(category)}&platform=${encodeURIComponent(platform)}`
      );
      const data = await response.json();
      if (data.success && Array.isArray(data.trends)) {
        setTrends(data.trends);
      }
    } catch (err) {
      console.error("Error fetching trends:", err);
    } finally {
      setIsLoadingTrends(false);
    }
  };

  useEffect(() => {
    fetchTrends(trendingCategory, trendingPlatform);
  }, [trendingCategory, trendingPlatform]);

  const handleInjectContext = (tag: string) => {
    onInjectContext(tag);
    setJustInjectedTag(tag);
    setTimeout(() => setJustInjectedTag(null), 2000);
  };

  const handleInjectCaptions = (tag: string) => {
    onInjectCaptions(tag);
    setJustInjectedTag(tag);
    setTimeout(() => setJustInjectedTag(null), 2000);
  };

  return (
    <div className="bg-slate-900/40 p-5 rounded-2xl border border-slate-900 flex flex-col gap-4 shadow-xl">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <h2 className="font-bold text-sm text-white flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-amber-500" />
            Flux de Tendances Live
          </h2>
        </div>
        <span className="text-[9px] font-mono bg-emerald-950/40 text-emerald-400 border border-emerald-900/30 px-1.5 py-0.5 rounded uppercase tracking-wider animate-pulse font-bold">
          TikTok & Reels
        </span>
      </div>

      <div className="space-y-3">
        {/* Category selector pills list */}
        <div className="flex flex-wrap gap-1">
          {["Général", "Tech & IA", "Business & Finance", "Style de vie & Voyage", "Divertissement"].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setTrendingCategory(cat)}
              className={`px-2 py-0.5 rounded-full text-[9px] font-medium transition-all cursor-pointer ${
                trendingCategory === cat
                  ? "bg-rose-600 text-white shadow-sm shadow-rose-950/40"
                  : "bg-slate-950 text-slate-400 border border-slate-850 hover:bg-slate-900 hover:text-slate-200"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Platform Filter Options */}
        <div className="flex items-center justify-between bg-slate-950 p-1 rounded-xl border border-slate-850">
          <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest pl-2">Flux plateforme</span>
          <div className="flex gap-1">
            {["Tous", "TikTok", "Instagram Reels"].map((plat) => (
              <button
                key={plat}
                type="button"
                onClick={() => setTrendingPlatform(plat)}
                className={`px-2 py-0.5 rounded-lg text-[9px] font-semibold transition-all cursor-pointer ${
                  trendingPlatform === plat
                    ? "bg-slate-800 text-slate-100"
                    : "text-slate-500 hover:text-slate-300"
                }`}
              >
                {plat}
              </button>
            ))}
          </div>
        </div>

        {/* Loading indicator or top 3 trending hashtags cards */}
        {isLoadingTrends ? (
          <div className="flex flex-col items-center justify-center py-6 text-slate-500 gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-slate-400" />
            <p className="text-[10px] font-mono animate-pulse">Sync de la base de tendances...</p>
          </div>
        ) : (
          <div className="space-y-2">
            {trends.map((item, idx) => (
              <div 
                key={idx} 
                className="bg-slate-950/90 rounded-xl p-2.5 border border-slate-850 flex flex-col justify-between hover:border-slate-800 transition"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-0.5">
                    <span className="text-xs font-black font-mono text-transparent bg-clip-text bg-gradient-to-r from-rose-400 to-amber-400 tracking-tight">
                      {item.tag}
                    </span>
                    <p className="text-[10px] text-slate-400 leading-tight pr-1 font-sans">{item.desc}</p>
                  </div>
                  <div className="flex flex-col items-end shrink-0 gap-1">
                    <span className="flex items-center gap-0.5 px-1 py-0.5 rounded bg-emerald-950/30 border border-emerald-900/30 text-[8px] text-emerald-400 font-bold font-mono">
                      <Flame className="w-2 h-2 text-amber-500" />
                      {item.growth}
                    </span>
                    <span className="text-[8px] text-slate-500 font-mono">{item.views} views</span>
                  </div>
                </div>

                {/* Insertion actions drawer */}
                <div className="mt-2 pt-2 border-t border-slate-900/60 flex justify-between gap-1 text-[8px]">
                  <button
                    type="button"
                    onClick={() => copyToClipboard(item.tag)}
                    className="bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-850 rounded px-1.5 py-0.5 flex items-center gap-1 transition cursor-pointer"
                  >
                    <Copy className="w-2.5 h-2.5 text-slate-400" />
                    Copier
                  </button>

                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => handleInjectContext(item.tag)}
                      title="Ajouter au sujet principal de la vidéo"
                      className="bg-slate-900 hover:bg-slate-800 hover:text-white text-slate-300 border border-slate-850 rounded px-1.5 py-0.5 flex items-center gap-0.5 transition cursor-pointer"
                    >
                      <Sparkles className="w-2.5 h-2.5 text-rose-400" />
                      <span>Sujet</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleInjectCaptions(item.tag)}
                      title="Injecter directement dans toutes vos légendes actuelles"
                      className="bg-slate-900 hover:bg-rose-950/50 hover:text-white text-slate-300 border border-slate-850 hover:border-rose-900/40 rounded px-1.5 py-0.5 flex items-center gap-0.5 transition cursor-pointer"
                    >
                      <Zap className="w-2.5 h-2.5 text-amber-500 animate-pulse" />
                      <span>Légendes</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
            
            {justInjectedTag && (
              <div className="text-[9px] font-mono text-center text-emerald-400 bg-emerald-950/20 border border-emerald-900/30 p-1 rounded-lg animate-fade-in animate-pulse">
                Hashtag <span className="font-extrabold">{justInjectedTag}</span> injecté !
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
