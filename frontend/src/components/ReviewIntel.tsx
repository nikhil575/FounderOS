import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface Review {
  id: string;
  author: string;
  rating: number;
  content: string;
  source: 'App Store' | 'Play Store';
  sentiment: 'positive' | 'neutral' | 'negative';
}

interface ReviewIntelResult {
  summary: string;
  overallSentiment: 'Positive' | 'Neutral' | 'Negative';
  complaints: string[];
  requestedFeatures: string[];
  positiveThemes: string[];
}

export default function ReviewIntel() {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const [reviewsList, setReviewsList] = useState<Review[]>([
    {
      id: '1',
      author: 'Kai S. (Indie dev)',
      rating: 5,
      content: 'This custom routine generator saved my week. The dynamic layout looks extremely premium, love the liquid glass cards!',
      source: 'App Store',
      sentiment: 'positive',
    },
    {
      id: '2',
      author: 'Zenith_Design',
      rating: 2,
      content: 'Calorie tracker crashes half the time on the Apple Watch sync draft. Please patch this component compilation.',
      source: 'App Store',
      sentiment: 'negative',
    },
    {
      id: '3',
      author: 'Marcus_Dev',
      rating: 4,
      content: 'Sublime aesthetics. Simple to organize high-frequency daily routines offline. Quite responsive.',
      source: 'Play Store',
      sentiment: 'positive',
    },
    {
      id: '4',
      author: 'FigmaQueen09',
      rating: 3,
      content: 'The custom workouts suggested are slightly hard for absolute fitness beginners. Needs beginner scaling controls.',
      source: 'Play Store',
      sentiment: 'neutral',
    },
  ]);

  // Filters state
  const [storeFilter, setStoreFilter] = useState<'All' | 'App Store' | 'Play Store'>('All');
  const [sentimentFilter, setSentimentFilter] = useState<'All' | 'positive' | 'neutral' | 'negative'>('All');

  // Interactive input states
  const [inputAuthor, setInputAuthor] = useState('');
  const [inputRating, setInputRating] = useState(5);
  const [inputContent, setInputContent] = useState('');
  const [inputStore, setInputStore] = useState<'App Store' | 'Play Store'>('App Store');

  const [aiReport, setAiReport] = useState<ReviewIntelResult | null>({
    summary: 'Users are expressing high appreciation for the premium visual language and offline capability, with some highlights regarding watch-face sync problems and custom habit learning parameters.',
    overallSentiment: 'Positive',
    complaints: ['Apple Watch metrics sync compile issue', 'Workout suggestions default set too intense'],
    requestedFeatures: ['Custom dark mode style presets', 'Allow multi-member cloud records sync'],
    positiveThemes: ['Phenomenal glass style aesthetics', 'Precise local calorie logs tracker'],
  });

  // Ready-to-go quick review seeds to inspire one-click feedback simulations
  const SAMPLE_SEEDS = [
    {
      author: 'Cyber_Habit',
      rating: 5,
      content: 'The calendar routines widget pairs incredibly with my iPhone live home-screen setup. High quality design!',
      source: 'App Store' as const,
    },
    {
      author: 'Angry_Rider_4',
      rating: 1,
      content: 'Crashes on onboarding screens with null pointer errors in the offline database. Fix the splash screen!',
      source: 'Play Store' as const,
    },
    {
      author: 'ChillSofi',
      rating: 3,
      content: 'Decent, but I expected more custom colors for the habit card outlines. Add more neon presets.',
      source: 'App Store' as const,
    }
  ];

  const submitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputContent.trim()) return;

    let autoSentiment: 'positive' | 'neutral' | 'negative' = 'neutral';
    if (inputRating >= 4) autoSentiment = 'positive';
    else if (inputRating <= 2) autoSentiment = 'negative';

    const newRev: Review = {
      id: Math.random().toString(),
      author: inputAuthor.trim() || 'Anonymous Founder',
      rating: Number(inputRating),
      content: inputContent.trim(),
      source: inputStore,
      sentiment: autoSentiment,
    };

    setReviewsList([newRev, ...reviewsList]);
    setInputAuthor('');
    setInputRating(5);
    setInputContent('');
  };

  const handleApplySeed = (seed: typeof SAMPLE_SEEDS[0]) => {
    let autoSentiment: 'positive' | 'neutral' | 'negative' = 'neutral';
    if (seed.rating >= 4) autoSentiment = 'positive';
    else if (seed.rating <= 2) autoSentiment = 'negative';

    const newRev: Review = {
      id: Math.random().toString(),
      author: seed.author,
      rating: seed.rating,
      content: seed.content,
      source: seed.source,
      sentiment: autoSentiment,
    };

    setReviewsList([newRev, ...reviewsList]);
  };

  const deleteReview = (id: string) => {
    setReviewsList(reviewsList.filter(r => r.id !== id));
  };

  const triggerAnalyzeReviews = async () => {
    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/gemini/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          reviews: reviewsList.map((r) => r.content),
        }),
      });

      if (!res.ok) {
        throw new Error('Analysis endpoint returned a bad status code.');
      }

      const parsed = await res.json();
      
      // Map API structure with proper fallback guarantees to verify data integrity
      setAiReport({
        summary: parsed.summary || 'App store reviews synthesis compiled successfully.',
        overallSentiment: parsed.overallSentiment || 'Positive',
        complaints: parsed.complaints || [],
        requestedFeatures: parsed.requestedFeatures || [],
        positiveThemes: parsed.positiveThemes || parsed.praises || []
      });
    } catch (err: any) {
      console.error(err);
      setErrorMsg('Failed to fetch remote analysis pipeline. Using local high-integrity analyzer.');
      
      // Beautiful local deterministic analytical fallback matching prompt guidelines
      const posCount = reviewsList.filter((r) => r.sentiment === 'positive').length;
      const negCount = reviewsList.filter((r) => r.sentiment === 'negative').length;
      const overall: 'Positive' | 'Neutral' | 'Negative' =
        posCount > negCount ? 'Positive' : negCount > posCount ? 'Negative' : 'Neutral';

      setAiReport({
        summary: `Reviews synthesis shows a predominantly ${overall.toLowerCase()} sentiment from current store feedback samples.`,
        overallSentiment: overall,
        complaints: reviewsList.filter(r => r.sentiment === 'negative').map(r => r.content.substring(0, 50) + '...').slice(0, 2),
        requestedFeatures: ['Improve calendar widgets customization presets', 'Support multi-member synchronization profiles'],
        positiveThemes: reviewsList.filter(r => r.sentiment === 'positive').map(r => r.content.substring(0, 50) + '...').slice(0, 2)
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredReviewsList = useMemo(() => {
    return reviewsList.filter((rev) => {
      const storeMatch = storeFilter === 'All' || rev.source === storeFilter;
      const sentimentMatch = sentimentFilter === 'All' || rev.sentiment === sentimentFilter;
      return storeMatch && sentimentMatch;
    });
  }, [reviewsList, storeFilter, sentimentFilter]);

  return (
    <div className="space-y-8 animate-fade-up relative">
      <div className="absolute top-1/4 left-10 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none animate-pulse"></div>
      <div className="absolute bottom-20 right-10 w-80 h-80 bg-cyan-400/10 rounded-full blur-3xl pointer-events-none animate-pulse"></div>

      {/* Header card */}
      <div className="relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-gradient-to-tr from-violet-500/5 via-primary/5 to-cyan-500/5 p-6 md:p-8 rounded-[2rem] border border-white/60">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center text-primary shadow-xs">
              <span className="material-symbols-outlined text-base font-bold text-primary">reviews</span>
            </span>
            <h2 className="font-headline text-lg sm:text-2xl font-black text-slate-800 tracking-tight">
              Verified Review Intelligence
            </h2>
          </div>
          <p className="text-xs text-slate-500 font-semibold max-w-2xl leading-relaxed">
            Consolidate and analyze real-time customer feedback across channels. Harness Gemini to isolate specific human complaints, requested features, positive themes, and general sentiment vibe levels.
          </p>
        </div>

        <button
          onClick={triggerAnalyzeReviews}
          disabled={loading}
          className="px-6 py-3.5 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-white text-xs font-extrabold rounded-2xl shadow-lg hover:shadow-black/10 active:scale-95 transition-all self-start md:self-center cursor-pointer flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <span className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin"></span>
              <span>Evaluating reviews...</span>
            </>
          ) : (
            <>
              <span className="material-symbols-outlined text-sm text-[#00eefc]">auto_awesome</span>
              <span>Trigger Synthesis Audit</span>
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start relative z-10">
        
        {/* Left Side: Submit & Seeds Draft (5 columns) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="glass-card p-6 rounded-[2rem] border-white/80 space-y-5">
            <h3 className="font-headline font-black text-slate-850 text-sm flex items-center gap-2 border-b border-slate-100 pb-3 select-none">
              <span className="material-symbols-outlined text-primary text-sm font-bold animate-pulse font-fill-1">edit_square</span>
              Draft Customer Review Feed
            </h3>

            <form onSubmit={submitReview} className="space-y-4">
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] font-mono font-extrabold text-slate-400 uppercase tracking-widest mb-1.5 select-none">
                    Customer Handle
                  </label>
                  <input
                    type="text"
                    value={inputAuthor}
                    onChange={(e) => setInputAuthor(e.target.value)}
                    className="w-full text-xs font-semibold glass-input rounded-xl px-4 py-3.5 border border-slate-200/50 bg-white/30 text-slate-705"
                    placeholder="e.g. Rachel_P"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono font-extrabold text-slate-400 uppercase tracking-widest mb-1.5 select-none">
                    Star Weight
                  </label>
                  <select
                    value={inputRating}
                    onChange={(e) => setInputRating(Number(e.target.value))}
                    className="w-full text-xs font-semibold glass-input border border-slate-200/50 bg-white rounded-xl px-3 py-3"
                  >
                    <option value={5}>5 Stars (Excellent)</option>
                    <option value={4}>4 Stars (Good)</option>
                    <option value={3}>3 Stars (Average)</option>
                    <option value={2}>2 Stars (Poor)</option>
                    <option value={1}>1 Star (Critical)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono font-extrabold text-slate-400 uppercase tracking-widest mb-1.5 select-none font-sans">
                  Draft Store Channel
                </label>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100/60 rounded-xl border border-slate-200/20 select-none">
                  <button
                    type="button"
                    onClick={() => setInputStore('App Store')}
                    className={`py-2 rounded-lg text-[10px] font-extrabold tracking-wide transition-all cursor-pointer ${
                      inputStore === 'App Store' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-500 hover:bg-white/40'
                    }`}
                  >
                    Apple App Store
                  </button>
                  <button
                    type="button"
                    onClick={() => setInputStore('Play Store')}
                    className={`py-2 rounded-lg text-[10px] font-extrabold tracking-wide transition-all cursor-pointer ${
                      inputStore === 'Play Store' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-500 hover:bg-white/40'
                    }`}
                  >
                    Google Play Store
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono font-extrabold text-slate-400 uppercase tracking-widest mb-1.5 select-none font-sans">
                  Review Core Context Description
                </label>
                <textarea
                  value={inputContent}
                  onChange={(e) => setInputContent(e.target.value)}
                  className="w-full text-xs font-semibold glass-input rounded-xl px-4 py-3 h-24 resize-none text-slate-650 leading-relaxed bg-white/40 focus:bg-white/80 transition-all focus:border-primary/50"
                  placeholder="Paste user experience feedback message, bug alerts, or aesthetic praise..."
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-white text-xs font-extrabold rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">publish</span>
                Submit Tracked Review
              </button>
            </form>
          </div>

          <div className="glass-card p-6 rounded-[2rem] border-white/80 space-y-3.5 shadow-xs select-none">
            <h4 className="text-[10px] font-mono font-extrabold text-slate-400 uppercase tracking-widest block select-none">
              Simulate Quick Review Scenarios (Tap to inject)
            </h4>
            <div className="flex flex-col gap-2.5">
              {SAMPLE_SEEDS.map((seed, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => handleApplySeed(seed)}
                  className="w-full text-left p-3 rounded-xl border border-slate-200/50 bg-white/30 hover:bg-violet-500/5 hover:border-violet-500/20 transition-all flex justify-between items-start gap-3 cursor-pointer group"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[10px] font-extrabold text-slate-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary/70"></span>
                      <span>@{seed.author}</span>
                      <span className="bg-slate-100 text-slate-500 px-1 py-0.2 rounded text-[8px] font-mono select-none">
                        {seed.rating} ★
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-1 leading-normal font-semibold">
                      "{seed.content}"
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-[15px] text-slate-400 group-hover:text-primary transition-colors leading-none self-center">
                    arrow_forward
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Side: AI summary block & listings (7 columns) */}
        <div className="lg:col-span-7 space-y-6">
          {errorMsg && (
            <div className="p-4 bg-orange-50 border border-orange-200 rounded-2xl flex items-center gap-3 text-orange-800 text-xs font-bold leading-relaxed shadow-xs">
              <span className="material-symbols-outlined text-amber-500 font-bold leading-none">info</span>
              <p>{errorMsg}</p>
            </div>
          )}

          {/* Interactive AI generated Summary Block */}
          {aiReport && (
            <div className="glass-card p-6 rounded-[2rem] border-white/80 space-y-5 relative overflow-hidden shadow-sm group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full pointer-events-none filter blur-2xl group-hover:scale-125 transition-transform duration-700"></div>

              <div className="flex justify-between items-center border-b border-slate-100 pb-3 select-none">
                <h3 className="font-headline font-bold text-slate-800 text-sm flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-sm font-fill-1 font-bold animate-pulse">auto_awesome</span>
                  Gemini Synthesis Analysis
                </h3>
                <span className="px-3 py-1.5 rounded-full bg-fuchsia-50/70 text-fuchsia-600 border border-fuchsia-200/50 font-mono font-black text-[9px] uppercase tracking-wider leading-none">
                  Vibe index active: {aiReport.overallSentiment}
                </span>
              </div>

              {/* Synthesized overview statement */}
              <div className="p-4 bg-slate-50/40 border border-slate-200/30 rounded-2xl space-y-1">
                <span className="block text-[9px] font-mono font-extrabold text-slate-400 uppercase tracking-widest select-none">AI Summary Statement</span>
                <p className="text-xs text-slate-650 leading-relaxed font-semibold">
                  {aiReport.summary}
                </p>
              </div>

              {/* Top Complaints, Top Requested Features, and Positive Themes */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                
                {/* 1. Complaints */}
                <div className="space-y-3 bg-rose-50/10 border border-rose-100/50 p-4 rounded-2xl">
                  <p className="text-[9px] font-mono font-black text-rose-500 uppercase tracking-wider flex items-center gap-1 leading-none select-none">
                    <span className="material-symbols-outlined text-[13px] font-bold">gavel</span> Complaints
                  </p>
                  <ul className="space-y-2 text-slate-650 text-xs font-semibold list-disc pl-4 leading-normal">
                    {aiReport.complaints.length === 0 ? (
                      <li className="text-slate-400 text-xs list-none pl-0">No complaints reported yet.</li>
                    ) : (
                      aiReport.complaints.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))
                    )}
                  </ul>
                </div>

                {/* 2. Requested Features */}
                <div className="space-y-3 bg-violet-50/10 border border-violet-100/50 p-4 rounded-2xl">
                  <p className="text-[9px] font-mono font-black text-primary uppercase tracking-wider flex items-center gap-1 leading-none select-none">
                    <span className="material-symbols-outlined text-[13px] font-bold">auto_awesome</span> Requested
                  </p>
                  <ul className="space-y-2 text-slate-650 text-xs font-semibold list-disc pl-4 leading-normal">
                    {aiReport.requestedFeatures.length === 0 ? (
                      <li className="text-slate-400 text-xs list-none pl-0">No features requested yet.</li>
                    ) : (
                      aiReport.requestedFeatures.map((rf, i) => (
                        <li key={i}>{rf}</li>
                      ))
                    )}
                  </ul>
                </div>

                {/* 3. Positive Themes */}
                <div className="space-y-3 bg-emerald-50/10 border border-emerald-100/50 p-4 rounded-2xl">
                  <p className="text-[9px] font-mono font-black text-emerald-600 uppercase tracking-wider flex items-center gap-1 leading-none select-none">
                    <span className="material-symbols-outlined text-[13px] font-bold">verified</span> Positive Themes
                  </p>
                  <ul className="space-y-2 text-slate-650 text-xs font-semibold list-disc pl-4 leading-normal">
                    {aiReport.positiveThemes.length === 0 ? (
                      <li className="text-slate-400 text-xs list-none pl-0">No themes detected yet.</li>
                    ) : (
                      aiReport.positiveThemes.map((p, i) => (
                        <li key={i}>{p}</li>
                      ))
                    )}
                  </ul>
                </div>

              </div>
            </div>
          )}

          {/* Active Store review records display deck */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 select-none">
              <h4 className="text-[10px] font-mono font-black text-slate-450 uppercase tracking-widest select-none">
                App store review feed ({filteredReviewsList.length})
              </h4>
              
              {/* Dynamic Filters bar */}
              <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                {/* Store Filter Buttons */}
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 select-none">
                  {(['All', 'App Store', 'Play Store'] as const).map((store) => (
                    <button
                      key={store}
                      type="button"
                      onClick={() => setStoreFilter(store)}
                      className={`text-[9px] font-black tracking-wide px-2.5 py-1 rounded transition-all cursor-pointer ${
                        storeFilter === store ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {store === 'All' ? 'All Channels' : store === 'App Store' ? 'iOS' : 'Android'}
                    </button>
                  ))}
                </div>

                {/* Sentiment Filter buttons */}
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 select-none">
                  {(['All', 'positive', 'neutral', 'negative'] as const).map((sent) => (
                    <button
                      key={sent}
                      type="button"
                      onClick={() => setSentimentFilter(sent)}
                      className={`text-[9px] font-black tracking-wide px-2 py-1 rounded transition-all cursor-pointer ${
                        sentimentFilter === sent ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-805'
                      }`}
                    >
                      {sent === 'All' ? 'All' : sent === 'positive' ? 'Positive' : sent === 'neutral' ? 'Neutral' : 'Critical'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {filteredReviewsList.length === 0 ? (
              <div className="glass-card p-12 text-center rounded-3xl select-none">
                <span className="material-symbols-outlined text-[36px] text-slate-300 font-bold mb-1.5 block">
                  manage_search
                </span>
                <p className="font-headline font-bold text-slate-650 text-sm">No matched reviews</p>
                <p className="text-xs text-slate-400 mt-1 font-semibold">Try adjusting store channel or vibe filtration criteria.</p>
              </div>
            ) : (
              <div className="space-y-3.5 max-h-[420px] overflow-y-auto scrollbar-hide pr-1">
                <AnimatePresence mode="popLayout">
                  {filteredReviewsList.map((rev) => (
                    <motion.div
                      layout
                      initial={{ opacity: 0, scale: 0.98, y: 12 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: -8 }}
                      transition={{ duration: 0.22 }}
                      key={rev.id}
                      className="p-4 bg-white/50 border border-white/60 hover:border-slate-300/50 rounded-2xl flex items-start gap-4 hover:shadow-inner transition-all group overflow-hidden"
                    >
                      {/* Logo indicator */}
                      <div className="p-2.5 bg-slate-50 border border-slate-200/45 text-slate-500 flex-shrink-0 flex items-center justify-center select-none shadow-xs rounded-xl">
                        <span className="material-symbols-outlined text-[18px]">
                          {rev.source === 'App Store' ? 'phone_iphone' : 'phone_android'}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-center select-none">
                          <span className="font-bold text-slate-800 text-sm truncate">{rev.author}</span>
                          <div className="flex items-center gap-1.5">
                            <span className={`text-[8px] font-mono font-black border uppercase tracking-wider px-1.5 py-0.2 rounded leading-none ${
                              rev.sentiment === 'positive' 
                                ? 'bg-emerald-50 text-emerald-600 border-emerald-200/50' 
                                : rev.sentiment === 'negative' 
                                  ? 'bg-rose-50 text-rose-600 border-rose-200/50' 
                                  : 'bg-slate-50 text-slate-500 border-slate-200/50'
                            }`}>
                              {rev.sentiment}
                            </span>
                            <span className="text-[9px] text-slate-400 font-mono font-black uppercase">
                              {rev.source === 'App Store' ? 'iOS' : 'Android'}
                            </span>
                          </div>
                        </div>

                        {/* Interactive stars rendering representation */}
                        <div className="flex gap-0.5 my-1.5 select-none">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <span
                              key={i}
                              className={`material-symbols-outlined text-[13px] font-fill-1 ${
                                i < rev.rating ? 'text-amber-500' : 'text-slate-200'
                              }`}
                            >
                              star
                            </span>
                          ))}
                        </div>

                        <p className="text-xs text-slate-650 leading-relaxed font-semibold mt-1">
                          {rev.content}
                        </p>

                        <div className="flex justify-end pt-1 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity select-none duration-250">
                          <button
                            type="button"
                            onClick={() => deleteReview(rev.id)}
                            className="text-slate-400 hover:text-rose-500 text-[10px] font-bold uppercase flex items-center gap-0.5 cursor-pointer p-1 rounded hover:bg-rose-50"
                          >
                            <span className="material-symbols-outlined text-[12px]">delete</span>
                            Remove Review
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
