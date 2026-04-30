import React, { useState, useEffect } from 'react';
import { collection, addDoc, doc, updateDoc, serverTimestamp, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { generateMotivation, generateAudio, consultPersona, VOICES } from '../lib/gemini';
import { UserProfile, Struggle } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Send, Play, Volume2, VolumeX, Sparkles, AlertCircle, Quote, Compass, Zap, Target, MessageSquare, X, User } from 'lucide-react';
import { formatFirebaseDate, cn } from '../lib/utils';

interface ParsedMotivation {
  perspective: string;
  mantra: string;
  strategy: string;
  raw: string;
}

export default function MotivationSection({ profile }: { profile: UserProfile | null }) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<Struggle[]>([]);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [isConsulting, setIsConsulting] = useState(false);
  const [chatHistory, setChatHistory] = useState<{role: 'user' | 'model', content: string}[]>([]);

  const activePersona = profile?.voicePreference || 'Marcus';

  useEffect(() => {
    if (!auth.currentUser) return;
    const uid = auth.currentUser.uid;
    const q = query(
      collection(db, 'struggles'),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(5)
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Struggle));
      setHistory(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'struggles');
    });

    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !profile || !auth.currentUser) return;

    setLoading(true);
    try {
      const persona = activePersona;
      const response = await generateMotivation(input, persona);
      
      await addDoc(collection(db, 'struggles'), {
        userId: auth.currentUser.uid,
        content: input,
        aiResponse: response,
        voicePersona: persona,
        createdAt: serverTimestamp(),
      });
      
      setInput('');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'struggles');
    } finally {
      setLoading(false);
    }
  };

  const handleConsult = async () => {
    if (!input.trim() || loading || !profile) return;
    
    setLoading(true);
    // Move to consulting mode if not already there
    if (!isConsulting) {
      setIsConsulting(true);
    }

    const userMessage = input.trim();
    setInput('');
    
    const newHistory = [...chatHistory, { role: 'user' as const, content: userMessage }];
    setChatHistory(newHistory);

    try {
      const response = await consultPersona(userMessage, activePersona, newHistory.map(h => ({
        role: h.role === 'user' ? 'user' : 'model',
        parts: [{ text: h.content }]
      })));
      
      const parsed = JSON.parse(response.replace(/```json\n?|```/g, '').trim());
      const aiContent = parsed.response || response;

      setChatHistory(prev => [...prev, { role: 'model' as const, content: aiContent }]);
      
      // Auto-voice the response only if audio is enabled
      if (profile.isAudioEnabled !== false) {
        playVoice(aiContent, 'chat-' + Date.now(), activePersona);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const playVoice = async (text: string, id: string, persona: string) => {
    if (playingId === id) return;
    
    // If text is JSON, extract 'raw' content for speech
    let speechText = text;
    try {
      const cleanJson = text.replace(/```json\n?|```/g, '').trim();
      const parsed = JSON.parse(cleanJson);
      if (parsed.raw) speechText = parsed.raw;
    } catch {
      // Not JSON, use as is
    }

    setPlayingId(id);
    try {
      const base64 = await generateAudio(speechText, persona);
      if (base64) {
        const binaryString = atob(base64);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        const audioBuffer = bytes.buffer;
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        const int16Data = new Int16Array(audioBuffer);
        const float32Data = new Float32Array(int16Data.length);
        for (let i = 0; i < int16Data.length; i++) {
          float32Data[i] = int16Data[i] / 32768.0;
        }
        const buffer = audioCtx.createBuffer(1, float32Data.length, 24000);
        buffer.getChannelData(0).set(float32Data);
        const source = audioCtx.createBufferSource();
        source.buffer = buffer;
        source.connect(audioCtx.destination);
        source.onended = () => {
          setPlayingId(null);
          audioCtx.close();
        };
        source.start();
      }
    } catch (error) {
      console.error(error);
      setPlayingId(null);
    }
  };

  const toggleAudio = async () => {
    if (!profile || !auth.currentUser) return;
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        isAudioEnabled: profile.isAudioEnabled === false ? true : false
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'users');
    }
  };

  return (
    <div className="grid grid-cols-12 gap-6 items-start">
      <div className="col-span-full lg:col-span-5 space-y-6">
        <div className="bento-card p-8 flex flex-col h-full bg-slate-900">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-brand" />
              {isConsulting ? `Consulting ${activePersona}` : 'What is your current obstacle?'}
            </h2>
            <button
              onClick={toggleAudio}
              className={cn(
                "p-2 rounded-lg transition-all border",
                profile?.isAudioEnabled !== false 
                  ? "bg-brand/10 border-brand/20 text-brand" 
                  : "bg-slate-800 border-slate-700 text-slate-500"
              )}
              title={profile?.isAudioEnabled !== false ? "Audio Enabled" : "Audio Silenced"}
            >
              {profile?.isAudioEnabled !== false ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
          
          {isConsulting ? (
            <div className="flex-1 flex flex-col min-h-[400px]">
              <div className="flex-1 overflow-y-auto space-y-4 mb-6 pr-2 scrollbar-hide">
                {chatHistory.map((msg, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: msg.role === 'user' ? 20 : -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={cn(
                      "p-4 rounded-2xl max-w-[85%] text-sm",
                      msg.role === 'user' 
                        ? "bg-brand/10 text-brand ml-auto rounded-tr-none border border-brand/20" 
                        : "bg-slate-800/50 text-slate-200 mr-auto rounded-tl-none border border-slate-700"
                    )}
                  >
                    <div className="flex items-center gap-2 mb-1 opacity-50 text-[10px] font-bold uppercase tracking-widest">
                      {msg.role === 'user' ? <User className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
                      {msg.role === 'user' ? 'You' : activePersona}
                    </div>
                    {msg.content}
                  </motion.div>
                ))}
                {loading && (
                  <div className="flex gap-1.5 items-center p-4 bg-slate-800/50 rounded-2xl w-20">
                    <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1 }} className="w-1.5 h-1.5 bg-brand rounded-full" />
                    <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1.5 h-1.5 bg-brand rounded-full" />
                    <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1.5 h-1.5 bg-brand rounded-full" />
                  </div>
                )}
              </div>
              
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleConsult()}
                  placeholder={`Speak to ${activePersona}...`}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-brand/40"
                />
                <button
                  onClick={handleConsult}
                  disabled={loading || !input.trim()}
                  className="p-3 bg-brand text-white rounded-xl hover:scale-105 active:scale-95 disabled:opacity-50 transition-all"
                >
                  <Send className="w-4 h-4" />
                </button>
                <button
                  onClick={() => { setIsConsulting(false); setChatHistory([]); }}
                  className="p-3 bg-slate-800 text-slate-400 rounded-xl hover:text-white transition-all"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex-1 flex flex-col">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="I feel overwhelmed by my exams..."
                className="flex-1 w-full bg-slate-950 border border-slate-800 rounded-2xl p-5 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-brand/40 transition-colors resize-none text-base font-light italic mb-6"
              />
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  className="py-4 bg-slate-800 text-slate-100 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-slate-700 transition-all disabled:opacity-50"
                >
                  {loading ? <Sparkles className="w-4 h-4 animate-spin" /> : <span>Recall Echo</span>}
                </button>
                <button
                  type="button"
                  onClick={handleConsult}
                  disabled={loading || !input.trim()}
                  className="py-4 bg-brand text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-all shadow-lg shadow-brand/20 disabled:opacity-50"
                >
                  {loading ? (
                    <Sparkles className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      <span>Consult {activePersona}</span>
                      <MessageSquare className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      <div className="col-span-full lg:col-span-7 space-y-6">
        <AnimatePresence mode="popLayout">
          {history.length === 0 && !loading && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="bento-card p-12 text-center flex flex-col items-center justify-center space-y-4 opacity-40 grayscale"
            >
              <Quote className="w-12 h-12 text-slate-600" />
              <p className="text-slate-400 italic">No echoes yet. Your path begins with honesty.</p>
            </motion.div>
          )}

          {history.map((item, idx) => {
            let parsed: ParsedMotivation | null = null;
            try {
              const cleanJson = item.aiResponse.replace(/```json\n?|```/g, '').trim();
              parsed = JSON.parse(cleanJson);
            } catch {
              // Not JSON
            }

            return (
              <motion.div
                key={item.id || idx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="bento-card p-0 bg-slate-900 border-slate-800 relative overflow-hidden group shadow-2xl"
              >
                <div className="p-8 space-y-6">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <span className="px-3 py-1 bg-brand/10 text-brand text-[10px] font-bold rounded-full uppercase tracking-widest border border-brand/20">
                        {item.voicePersona}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500 uppercase tracking-tighter">
                        Echo recorded {formatFirebaseDate(item.createdAt)}
                      </span>
                    </div>
                    <button 
                      onClick={() => playVoice(item.aiResponse, item.id!, item.voicePersona)}
                      className={cn(
                        "w-12 h-12 rounded-full flex items-center justify-center transition-all bg-white text-slate-950 shadow-xl hover:scale-110 active:scale-95",
                        playingId === item.id && "bg-brand text-white animate-pulse"
                      )}
                    >
                      {playingId === item.id ? <Volume2 className="w-5 h-5" /> : <Play className="w-5 h-5 ml-1" />}
                    </button>
                  </div>

                  {parsed ? (
                    <motion.div 
                      initial="hidden"
                      animate="visible"
                      variants={{
                        hidden: { opacity: 0 },
                        visible: {
                          opacity: 1,
                          transition: {
                            staggerChildren: 0.15
                          }
                        }
                      }}
                      className="grid grid-cols-1 gap-6"
                    >
                      <motion.div 
                        variants={{
                          hidden: { opacity: 0, y: 10 },
                          visible: { opacity: 1, y: 0 }
                        }}
                        className="space-y-3"
                      >
                        <div className="flex items-center gap-2 text-brand/60 uppercase text-[10px] font-bold tracking-widest">
                          <Compass className="w-3 h-3" />
                          Perspective Shift
                        </div>
                        <p className="text-2xl md:text-3xl font-serif italic text-slate-100 leading-tight">
                          "{parsed.perspective}"
                        </p>
                      </motion.div>
 
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                        <motion.div 
                          variants={{
                            hidden: { opacity: 0, x: -10 },
                            visible: { opacity: 1, x: 0 }
                          }}
                          className="p-5 bg-slate-950/50 border border-slate-800 rounded-2xl space-y-3 hover:border-brand/30 transition-colors"
                        >
                          <div className="flex items-center gap-2 text-brand/60 uppercase text-[9px] font-bold tracking-widest">
                            <Zap className="w-3 h-3" />
                            Success Mantra
                          </div>
                          <p className="text-xl font-bold text-brand tracking-tight">
                            {parsed.mantra}
                          </p>
                        </motion.div>
                        <motion.div 
                          variants={{
                            hidden: { opacity: 0, x: 10 },
                            visible: { opacity: 1, x: 0 }
                          }}
                          className="p-5 bg-indigo-950/20 border border-brand/10 rounded-2xl space-y-3 hover:border-brand/30 transition-colors"
                        >
                          <div className="flex items-center gap-2 text-indigo-400 uppercase text-[9px] font-bold tracking-widest">
                            <Target className="w-3 h-3" />
                            Strategic Move
                          </div>
                          <p className="text-sm font-light text-indigo-100 leading-relaxed">
                            {parsed.strategy}
                          </p>
                        </motion.div>
                      </div>
                    </motion.div>
                  ) : (
                    <div className="space-y-4">
                      <p className="text-xl font-serif italic text-slate-50 leading-tight">
                        {item.aiResponse}
                      </p>
                    </div>
                  )}

                  {playingId === item.id && (
                    <div className="flex gap-1.5 items-center justify-center pt-2">
                      {[1, 2, 3, 4, 5, 4, 3, 2, 6, 4].map((h, i) => (
                        <motion.div
                          key={i}
                          animate={{ height: [8, h * 4, 8] }}
                          transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }}
                          className="w-1 bg-brand rounded-full"
                        />
                      ))}
                    </div>
                  )}
                </div>
                <div className="absolute -bottom-10 -right-10 w-48 h-48 bg-brand/5 rounded-full blur-3xl group-hover:bg-brand/10 transition-colors" />
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
