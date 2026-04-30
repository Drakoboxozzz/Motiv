import React, { useState, useEffect } from 'react';
import { collection, query, where, orderBy, onSnapshot, addDoc, deleteDoc, doc, serverTimestamp, limit } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Affirmation } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, Trash2, Sparkles, Plus } from 'lucide-react';
import { cn } from '../lib/utils';

export default function AffirmationsSection({ userId }: { userId: string }) {
  const [affirmations, setAffirmations] = useState<Affirmation[]>([]);
  const [input, setInput] = useState('');

  useEffect(() => {
    const q = query(
      collection(db, 'affirmations'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(20)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setAffirmations(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Affirmation)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'affirmations');
    });

    return () => unsubscribe();
  }, [userId]);

  const addAffirmation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    try {
      await addDoc(collection(db, 'affirmations'), {
        userId,
        content: input,
        isCustom: true,
        createdAt: serverTimestamp(),
      });
      setInput('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'affirmations');
    }
  };

  const deleteAffirmation = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'affirmations', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `affirmations/${id}`);
    }
  };

  return (
    <div className="grid grid-cols-12 gap-6">
      <div className="col-span-full space-y-6">
        <div className="bento-card p-8 bg-slate-900 overflow-hidden relative border-slate-800">
          <div className="relative z-10">
            <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6">Inscribe Truth</h2>
            <form onSubmit={addAffirmation} className="flex gap-4">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="I am the architect of my destiny..."
                className="flex-1 bg-slate-950 border border-slate-800 rounded-2xl px-6 py-4 focus:outline-none focus:border-brand/40 transition-all font-light text-xl text-slate-100"
              />
              <button
                disabled={!input.trim()}
                className="px-8 py-4 bg-slate-50 text-slate-950 rounded-2xl font-bold hover:bg-white active:scale-95 transition-all shadow-lg shadow-white/5"
              >
                Incant
              </button>
            </form>
          </div>
          <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-brand/5 rounded-full blur-3xl" />
        </div>
      </div>

      <div className="col-span-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence mode="popLayout">
          {affirmations.map((aff, idx) => (
            <motion.div
              layout
              key={aff.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ delay: idx * 0.05 }}
              className="bento-card p-6 bg-slate-900 border-slate-800 flex flex-col justify-between gap-6 hover:border-brand/40 group"
            >
              <div className="flex justify-between items-start">
                <Heart className="w-5 h-5 text-brand/20 group-hover:text-brand transition-colors" />
                <button 
                  onClick={() => deleteAffirmation(aff.id!)}
                  className="p-1.5 text-slate-800 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xl font-serif italic tracking-tight leading-snug text-slate-100">
                "{aff.content}"
              </p>
              <div className="flex items-center gap-2 pt-2">
                <div className="h-0.5 w-6 bg-brand/30 rounded-full" />
                <span className="text-[9px] uppercase tracking-widest text-slate-600 font-bold">Inner Resonance</span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        
        {affirmations.length === 0 && (
          <div className="col-span-full py-24 text-center bento-card opacity-30 border-dashed">
            <Sparkles className="w-12 h-12 mx-auto mb-4 text-slate-600" />
            <p className="font-light text-slate-500 italic">The silence awaits your incantation.</p>
          </div>
        )}
      </div>
    </div>
  );
}
