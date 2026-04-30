import React, { useState, useEffect } from 'react';
import { collection, query, where, orderBy, onSnapshot, addDoc, deleteDoc, doc, serverTimestamp, limit } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { JournalEntry } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Book, Trash2, Calendar, Sparkles } from 'lucide-react';
import { formatFirebaseDate } from '../lib/utils';

export default function JournalSection({ userId }: { userId: string }) {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [content, setContent] = useState('');

  useEffect(() => {
    const q = query(
      collection(db, 'journal'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(20)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setEntries(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as JournalEntry)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'journal');
    });

    return () => unsubscribe();
  }, [userId]);

  const addEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    try {
      await addDoc(collection(db, 'journal'), {
        userId,
        content,
        createdAt: serverTimestamp(),
      });
      setContent('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'journal');
    }
  };

  const deleteEntry = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'journal', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `journal/${id}`);
    }
  };

  return (
    <div className="grid grid-cols-12 gap-6">
      <div className="col-span-full lg:col-span-6 space-y-6">
        <div className="bento-card p-8 bg-slate-900 border-slate-800">
          <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6">Etch Your Soul</h2>
          <form onSubmit={addEntry} className="space-y-6">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Tonight, I felt a shift in my perspective..."
              className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-6 h-64 focus:outline-none focus:border-brand/40 transition-all text-lg font-light italic text-slate-200 resize-none placeholder:text-slate-700"
            />
            <button
              disabled={!content.trim()}
              className="w-full py-4 bg-slate-50 text-slate-950 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-white active:scale-95 transition-all shadow-lg shadow-white/5 disabled:opacity-40"
            >
              Crystallize Reflection
            </button>
          </form>
        </div>
      </div>

      <div className="col-span-full lg:col-span-6 space-y-4">
        <AnimatePresence mode="popLayout">
          {entries.map((entry, idx) => (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ delay: idx * 0.05 }}
              className="bento-card p-6 bg-slate-900 border-slate-800 group relative overflow-hidden"
            >
              <div className="flex justify-between items-center mb-4">
                <span className="text-[10px] font-mono text-brand uppercase font-bold tracking-tighter">
                  Entry: {formatFirebaseDate(entry.createdAt)}
                </span>
                <button 
                  onClick={() => deleteEntry(entry.id!)}
                  className="p-2 text-slate-700 hover:text-red-400 hover:bg-red-400/5 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <p className="text-slate-300 leading-relaxed font-light italic whitespace-pre-wrap">
                "{entry.content}"
              </p>
              <div className="absolute -bottom-6 -right-6 w-12 h-12 bg-white/5 rounded-full blur-xl" />
            </motion.div>
          ))}
        </AnimatePresence>

        {entries.length === 0 && (
          <div className="py-24 text-center bento-card opacity-30 border-dashed">
            <Book className="w-12 h-12 mx-auto mb-4 text-slate-600" />
            <p className="font-light text-slate-500 italic">Unwritten pages. Your story awaits.</p>
          </div>
        )}
      </div>
    </div>
  );
}
