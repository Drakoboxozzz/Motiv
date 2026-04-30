import React, { useState, useEffect } from 'react';
import { collection, query, where, orderBy, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Goal } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, Circle, Plus, Trash2, Target, Sparkles, Mountain, Trophy, TrendingUp, Layers } from 'lucide-react';
import { cn } from '../lib/utils';

export default function GoalsSection({ userId }: { userId: string }) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [newGoal, setNewGoal] = useState('');
  const [category, setCategory] = useState('Personal');
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    const q = query(
      collection(db, 'goals'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setGoals(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Goal)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'goals');
    });

    return () => unsubscribe();
  }, [userId]);

  const addGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoal.trim()) return;
    try {
      await addDoc(collection(db, 'goals'), {
        userId,
        title: newGoal,
        category,
        isCompleted: false,
        createdAt: serverTimestamp(),
      });
      setNewGoal('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'goals');
    }
  };

  const toggleGoal = async (id: string, isCompleted: boolean) => {
    try {
      await updateDoc(doc(db, 'goals', id), { isCompleted: !isCompleted });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `goals/${id}`);
    }
  };

  const deleteGoal = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'goals', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `goals/${id}`);
    }
  };

  const categories = ['Personal', 'Academic', 'Physical', 'Mental', 'Misc'];
  const allFilters = ['All', ...categories];

  const filteredGoals = filter === 'All' 
    ? goals 
    : goals.filter(g => g.category === filter);

  const overallProgress = goals.length > 0 
    ? Math.round((goals.filter(g => g.isCompleted).length / goals.length) * 100) 
    : 0;

  return (
    <div className="space-y-12 pb-20">
      {/* Hero: The Ascension Dashboard */}
      <section className="relative rounded-[2.5rem] overflow-hidden bg-slate-900 border border-slate-800 shadow-2xl">
        <div className="absolute inset-0 bg-gradient-to-r from-brand/20 via-transparent to-transparent opacity-50" />
        <div className="relative z-10 p-10 md:p-16 flex flex-col md:flex-row items-center gap-12">
          <div className="flex-1 space-y-6">
            <div className="flex items-center gap-3 text-brand font-black uppercase tracking-[0.3em] text-xs">
              <Mountain className="w-5 h-5" />
              The Summit Path
            </div>
            <h1 className="text-4xl md:text-6xl font-black text-slate-50 tracking-tighter leading-none">
              Level Up Your <br/> 
              <span className="text-brand">Reality.</span>
            </h1>
            <p className="text-slate-400 font-light text-lg max-w-md leading-relaxed">
              Every major achievement is just a series of small, intentional wins stacked on top of each other.
            </p>
          </div>

          <div className="w-full md:w-80 space-y-8">
            <div className="relative aspect-square rounded-full border-[12px] border-slate-950 flex items-center justify-center p-8 bg-slate-900/50 shadow-inner">
              <svg className="absolute inset-0 w-full h-full -rotate-90">
                <circle
                  cx="50%"
                  cy="50%"
                  r="45%"
                  className="fill-none stroke-slate-800 stroke-[12]"
                />
                <motion.circle
                  cx="50%"
                  cy="50%"
                  r="45%"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: overallProgress / 100 }}
                  transition={{ duration: 1.5, ease: "easeOut" }}
                  className="fill-none stroke-brand stroke-[12] stroke-round"
                />
              </svg>
              <div className="text-center space-y-1">
                <span className="block text-4xl md:text-5xl font-black text-slate-50">{overallProgress}%</span>
                <span className="block text-[10px] uppercase font-black text-brand tracking-widest">Ascended</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-12 gap-8">
        {/* Left Column: Command Entry */}
        <div className="col-span-full lg:col-span-4 space-y-8">
          <div className="bento-card p-10 bg-slate-900/50 backdrop-blur-xl border-slate-800 shadow-2xl relative group">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-brand to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            
            <div className="flex items-center gap-4 mb-10">
              <div className="w-12 h-12 rounded-2xl bg-brand/10 border border-brand/20 flex items-center justify-center">
                <Trophy className="w-6 h-6 text-brand" />
              </div>
              <h2 className="text-xl font-black text-slate-100 tracking-tight">Forge Vision</h2>
            </div>
            
            <form onSubmit={addGoal} className="space-y-8">
              <div className="space-y-4">
                <label className="text-[11px] uppercase font-black text-slate-500 tracking-[0.2em] flex items-center gap-3">
                  Objective
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={newGoal}
                    onChange={(e) => setNewGoal(e.target.value)}
                    placeholder="I will conquer..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-6 py-5 focus:outline-none focus:border-brand/60 transition-all font-medium text-slate-50 text-xl placeholder:text-slate-800"
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-20">
                    <TrendingUp className="w-6 h-6 text-brand" />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <label className="text-[11px] uppercase font-black text-slate-500 tracking-[0.2em]">
                  Sphere
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {categories.map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCategory(c)}
                      className={cn(
                        "px-4 py-4 rounded-xl text-xs font-black transition-all border uppercase tracking-widest",
                        category === c 
                          ? "bg-brand/10 border-brand text-brand shadow-[0_0_20px_rgba(var(--brand-rgb),0.15)]" 
                          : "bg-slate-950/50 border-slate-800 text-slate-600 hover:border-slate-700 hover:text-slate-400"
                      )}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={!newGoal.trim()}
                className="w-full py-6 bg-slate-50 text-slate-950 rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-white active:scale-[0.97] transition-all shadow-2xl disabled:opacity-20 hover:shadow-brand/10"
              >
                Crystallize
              </button>
            </form>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bento-card p-6 bg-slate-900 border-slate-800">
              <span className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Total Commands</span>
              <span className="text-3xl font-black text-slate-50">{goals.length}</span>
            </div>
            <div className="bento-card p-6 bg-slate-900 border-slate-800">
              <span className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Executed</span>
              <span className="text-3xl font-black text-brand">{goals.filter(g => g.isCompleted).length}</span>
            </div>
          </div>
        </div>

        {/* Right Column: Active Streams */}
        <div className="col-span-full lg:col-span-8 space-y-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none no-scrollbar">
              {allFilters.map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={cn(
                    "px-7 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border shrink-0",
                    filter === f 
                      ? "bg-slate-50 text-slate-950 border-slate-50 shadow-xl" 
                      : "bg-slate-900/40 text-slate-500 border-slate-800/50 hover:border-slate-700 hover:text-slate-300"
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6">
            <AnimatePresence mode="popLayout">
              {filteredGoals.map((goal, idx) => (
                <motion.div
                  key={goal.id}
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.4, delay: idx * 0.05, ease: [0.23, 1, 0.32, 1] }}
                  className={cn(
                    "relative group bg-slate-900 border border-slate-800 rounded-3xl p-8 flex items-center gap-8 transition-all hover:border-brand/40 hover:shadow-xl hover:shadow-brand/5 overflow-hidden",
                    goal.isCompleted && "bg-slate-950/50 border-slate-900 grayscale-[0.8] opacity-50"
                  )}
                >
                  {/* Progress Line */}
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-brand opacity-0 group-hover:opacity-100 transition-opacity" />

                  <button 
                    onClick={() => toggleGoal(goal.id!, goal.isCompleted)}
                    className={cn(
                      "w-14 h-14 rounded-2xl flex items-center justify-center transition-all border-2 shrink-0 shadow-lg",
                      goal.isCompleted 
                        ? "bg-brand border-brand text-slate-50 rotate-3 scale-110" 
                        : "border-slate-800 text-slate-700 bg-slate-950 hover:border-brand hover:text-brand"
                    )}
                  >
                    {goal.isCompleted ? <CheckCircle2 className="w-7 h-7" /> : <Circle className="w-7 h-7" />}
                  </button>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                       <Layers className="w-3 h-3 text-brand opacity-50" />
                       <span className="text-[10px] uppercase tracking-[0.2em] text-brand font-black">
                        {goal.category}
                      </span>
                    </div>
                    <h3 className={cn(
                      "text-2xl font-bold tracking-tighter truncate transition-all",
                      goal.isCompleted ? "text-slate-600 line-through" : "text-slate-100"
                    )}>
                      {goal.title}
                    </h3>
                  </div>

                  <button 
                    onClick={() => deleteGoal(goal.id!)}
                    className="p-4 text-slate-800 hover:text-red-500 hover:bg-red-500/10 rounded-2xl transition-all opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-6 h-6" />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>

            {filteredGoals.length === 0 && (
              <div className="py-40 text-center rounded-[3rem] border-2 border-dashed border-slate-800/50 bg-slate-900/20 backdrop-blur-sm flex flex-col items-center justify-center space-y-6">
                <div className="w-24 h-24 rounded-full bg-slate-800/30 flex items-center justify-center">
                  <Mountain className="w-10 h-10 text-slate-700" />
                </div>
                <div className="space-y-2">
                  <h4 className="text-xl font-bold text-slate-500">Silence in the Void</h4>
                  <p className="text-sm font-light text-slate-600 italic max-w-xs mx-auto">
                    No strategic moves detected. Initialize a new vision to begin your ascent.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
