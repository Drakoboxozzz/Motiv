import React from 'react';
import { User } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile } from '../types';
import { VOICES } from '../lib/gemini';
import { motion } from 'motion/react';
import { UserCircle, Mic2, Save, Info } from 'lucide-react';
import { cn } from '../lib/utils';

export default function SettingsSection({ user, profile, onUpdate }: { 
  user: User, 
  profile: UserProfile | null,
  onUpdate: (p: UserProfile) => void 
}) {
  const [name, setName] = React.useState(profile?.displayName || '');
  const [voice, setVoice] = React.useState(profile?.voicePreference || 'Marcus');
  const [saving, setSaving] = React.useState(false);

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: name,
        voicePreference: voice
      });
      onUpdate({ ...profile, displayName: name, voicePreference: voice });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-12 gap-8">
      <div className="col-span-full lg:col-span-7 space-y-8">
        <div className="bento-card p-8 bg-slate-900 border-slate-800">
          <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-8">Personal Resonance</h2>
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-bold text-slate-500 tracking-tighter ml-1">Identity Manifest</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-6 py-4 focus:outline-none focus:border-brand/40 transition-all font-light text-xl text-slate-100"
                placeholder="Your Name"
              />
            </div>

            <div className="space-y-8">
              {(['Real', 'Fiction', 'Philosophy'] as const).map(cat => (
                <div key={cat} className="space-y-4">
                  <h3 className="text-[10px] uppercase font-black text-brand tracking-[0.4em] ml-2 flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-brand shadow-[0_0_8px_rgba(var(--brand-rgb),0.5)]" />
                    {cat === 'Real' ? 'Real-World Icons' : cat === 'Fiction' ? 'Fictional Legends' : 'Philosophical Archetypes'}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {VOICES.filter(v => v.category === cat).map((v) => (
                      <button
                        key={v.id}
                        onClick={() => setVoice(v.id)}
                        className={cn(
                          "p-6 rounded-3xl border text-left transition-all group relative overflow-hidden",
                          voice === v.id 
                            ? "bg-slate-50 text-slate-950 border-brand scale-[1.02] shadow-xl" 
                            : "bg-slate-950 border-slate-800 text-slate-100 hover:border-slate-700"
                        )}
                      >
                        <p className="text-lg font-bold tracking-tight mb-1">{v.name}</p>
                        <p className={cn("text-[10px] uppercase tracking-tighter font-black", voice === v.id ? "text-brand" : "text-slate-500")}>
                          {v.aura}
                        </p>
                        <p className={cn("text-xs mt-3 font-light leading-relaxed", voice === v.id ? "text-slate-600" : "text-slate-400")}>
                          {v.personality}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full py-4 bg-brand text-slate-50 rounded-2xl font-bold hover:scale-[1.01] active:scale-95 transition-all shadow-lg shadow-brand/20 disabled:opacity-50"
            >
              {saving ? 'Crystallizing...' : 'Save Sanctuary Settings'}
            </button>
          </div>
        </div>
      </div>

      <div className="col-span-full lg:col-span-5 space-y-6">
        <div className="bento-card p-8 bg-indigo-950/20 border-brand/20 relative overflow-hidden h-full">
          <div className="relative z-10 flex flex-col h-full">
            <Info className="w-8 h-8 text-brand mb-6" />
            <h4 className="text-lg font-bold text-slate-100 mb-4 tracking-tight">Vocal Archetypes</h4>
            <p className="text-sm text-slate-400 font-light leading-relaxed mb-8 flex-1">
              Select a persona inspired by the archetypes of successful figures. 
              <br/><br/>
              The frequency of your motivation changes—sometimes you need the stoic clarity of **Marcus**, the bold confidence of **Donald**, the relentless grit of **Goggins**, or the uncompromising discipline of **Kratos** and **Vegeta**.
            </p>
            <div className="p-4 bg-slate-950/50 rounded-2xl border border-slate-800">
              <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">System Status</span>
              <div className="flex items-center gap-2 mt-1">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-xs text-slate-300 font-medium tracking-tight">Aura Modalities Synchronized</span>
              </div>
            </div>
          </div>
          <div className="absolute -top-12 -right-12 w-48 h-48 bg-brand/10 rounded-full blur-3xl" />
        </div>
      </div>
    </div>
  );
}
