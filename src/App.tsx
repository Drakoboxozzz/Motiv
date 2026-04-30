import React, { useState, useEffect, Suspense, lazy } from 'react';
import { 
  onAuthStateChanged, 
  User 
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  serverTimestamp 
} from 'firebase/firestore';
import { auth, db, signIn, signOut } from './lib/firebase';
import { UserProfile } from './types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Heart, 
  Target, 
  BookOpen, 
  Settings, 
  LogOut, 
  Sparkles,
  User as UserIcon,
  Mic2
} from 'lucide-react';
import { cn } from './lib/utils';

// Lazy load sections for better initial load performance
const MotivationSection = lazy(() => import('./components/MotivationSection'));
const GoalsSection = lazy(() => import('./components/GoalsSection'));
const JournalSection = lazy(() => import('./components/JournalSection'));
const AffirmationsSection = lazy(() => import('./components/AffirmationsSection'));
const SettingsSection = lazy(() => import('./components/SettingsSection'));

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('motivation');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        const docRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          setProfile(docSnap.data() as UserProfile);
        } else {
          const newProfile = {
            displayName: user.displayName || 'Friend',
            voicePreference: 'Marcus',
            createdAt: new Date(),
          };
          await setDoc(docRef, {
            ...newProfile,
            createdAt: serverTimestamp(),
          });
          setProfile(newProfile);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-black">
        <motion.div
          animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <Sparkles className="w-12 h-12 text-brand" />
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center relative bg-slate-950 overflow-hidden px-4 text-center">
        <div className="atmosphere" />
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="z-10 max-w-lg space-y-6"
        >
          <div className="flex justify-center mb-8">
            <div className="w-24 h-24 rounded-2xl bento-card flex items-center justify-center shadow-2xl shadow-brand/20">
              <Sparkles className="w-12 h-12 text-brand" />
            </div>
          </div>
          <h1 className="text-7xl font-serif tracking-tighter leading-none italic text-slate-50">
            Motiv<span className="text-brand">.</span>
          </h1>
          <p className="text-xl text-slate-400 font-sans font-light tracking-wide max-w-sm mx-auto">
            Your personal AI sanctuary for resilient growth and stoic clarity.
          </p>
          <button
            onClick={signIn}
            className="px-8 py-4 bg-slate-50 text-slate-950 rounded-2xl font-bold hover:scale-105 transition-all flex items-center gap-2 mx-auto active:scale-95 shadow-lg shadow-white/10"
          >
            <UserIcon className="w-5 h-5" />
            Begin Your Journey
          </button>
        </motion.div>
      </div>
    );
  }

  const tabs = [
    { id: 'motivation', label: 'Echos', icon: Mic2 },
    { id: 'goals', label: 'Summit', icon: Target },
    { id: 'journal', label: 'Ink', icon: BookOpen },
    { id: 'affirmations', label: 'Belief', icon: Heart },
    { id: 'settings', label: 'Sanctuary', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col md:flex-row relative overflow-hidden">
      <div className="atmosphere" />
      
      {/* Sidebar Navigation */}
      <nav className="w-full md:w-72 h-auto md:h-screen p-6 flex flex-col z-20 border-r border-slate-900">
        <div className="mb-12 flex items-center gap-3 px-4">
          <div className="w-10 h-10 bg-brand/20 rounded-xl flex items-center justify-center border border-brand/30">
            <Sparkles className="w-6 h-6 text-brand" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-50">Motiv<span className="text-brand">.</span></h1>
        </div>

        <div className="flex-1 space-y-1.5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "w-full flex items-center gap-3.5 px-5 py-3.5 rounded-2xl transition-all duration-300 group",
                activeTab === tab.id 
                  ? "bg-slate-900 text-slate-50 shadow-sm border border-slate-800" 
                  : "text-slate-500 hover:text-slate-200 hover:bg-slate-900/50"
              )}
            >
              <tab.icon className={cn("w-5 h-5 transition-colors", activeTab === tab.id ? "text-brand" : "text-slate-600 group-hover:text-slate-400")} />
              <span className="font-semibold text-sm tracking-tight">{tab.label}</span>
              {activeTab === tab.id && (
                <motion.div layoutId="activeDot" className="ml-auto w-1 h-1 rounded-full bg-brand" />
              )}
            </button>
          ))}
        </div>

        <div className="mt-auto pt-6 border-t border-slate-900 space-y-4">
          <div className="px-4 py-3 flex items-center gap-3 bg-slate-900/40 rounded-2xl border border-slate-900/50">
            <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 font-bold text-xs">
              {profile?.displayName?.[0] || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-bold text-slate-200 truncate">{profile?.displayName}</p>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{profile?.voicePreference}</p>
              </div>
            </div>
          </div>
          <button
            onClick={signOut}
            className="w-full flex items-center gap-3 px-5 py-3 rounded-2xl text-slate-500 hover:text-red-400 hover:bg-red-400/5 transition-colors text-sm font-semibold"
          >
            <LogOut className="w-5 h-5" />
            <span>Depart</span>
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 h-[calc(100vh-80px)] md:h-screen overflow-y-auto relative p-6 md:p-10">
        <div className="max-w-5xl mx-auto">
          <Suspense fallback={
            <div className="flex items-center justify-center py-20">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              >
                <Sparkles className="w-8 h-8 text-brand opacity-20" />
              </motion.div>
            </div>
          }>
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
              >
                {activeTab === 'motivation' && <MotivationSection profile={profile} />}
                {activeTab === 'goals' && <GoalsSection userId={user.uid} />}
                {activeTab === 'journal' && <JournalSection userId={user.uid} />}
                {activeTab === 'affirmations' && <AffirmationsSection userId={user.uid} />}
                {activeTab === 'settings' && <SettingsSection user={user} profile={profile} onUpdate={setProfile} />}
              </motion.div>
            </AnimatePresence>
          </Suspense>
        </div>
      </main>
    </div>
  );
}

