import { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Battery, Wifi, Settings, Power } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LiveSession, SessionState } from './lib/LiveSession';

export default function App() {
  const [sessionState, setSessionState] = useState<SessionState>({
    status: 'disconnected',
    isSpeaking: false,
    isListening: false
  });
  
  const liveSessionRef = useRef<LiveSession | null>(null);

  useEffect(() => {
    liveSessionRef.current = new LiveSession((state) => {
      setSessionState(prev => ({ ...prev, ...state }));
    });

    return () => {
      liveSessionRef.current?.disconnect();
    };
  }, []);

  const handleToggleConnection = () => {
    if (sessionState.status === 'disconnected' || sessionState.status === 'error') {
      liveSessionRef.current?.connect();
    } else {
      liveSessionRef.current?.disconnect();
    }
  };

  const getStatusColor = () => {
    if (sessionState.isSpeaking) return 'bg-purple-500 shadow-[0_0_50px_rgba(168,85,247,0.6)]';
    if (sessionState.isListening) return 'bg-emerald-500 shadow-[0_0_50px_rgba(16,185,129,0.5)] border-emerald-400/50';
    if (sessionState.status === 'connecting') return 'bg-blue-400 animate-pulse';
    return 'bg-slate-700 shadow-inner border-slate-600/30';
  };

  const getStatusText = () => {
    if (sessionState.isSpeaking) return "Sathi is speaking...";
    if (sessionState.isListening) return "Listening to you...";
    if (sessionState.status === 'connecting') return "Waking up Sathi...";
    if (sessionState.status === 'error') return "Connection failed.";
    return "Tap to wake her up";
  };

  return (
    <main className="min-h-screen bg-[#02040a] text-slate-100 font-sans selection:bg-purple-500/30 overflow-hidden flex flex-col items-center justify-between p-8 relative">
      
      {/* Dynamic Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className={`absolute top-1/4 left-1/4 w-[60%] h-[60%] rounded-full blur-[150px] transition-all duration-1000 ${
          sessionState.isSpeaking ? 'bg-purple-600/20 opacity-80' : 
          sessionState.isListening ? 'bg-emerald-600/10 opacity-60' : 'bg-blue-600/5 opacity-30'
        }`} />
        {/* Futuristic noise/grain */}
        <div className="absolute inset-0 opacity-[0.03] bg-[url('https://grainy-gradients.vercel.app/noise.svg')] blend-overlay" />
      </div>

      {/* Top Header/Status Bar */}
      <header className="w-full max-w-md flex items-center justify-between mix-blend-difference z-20">
        <div className="flex items-center gap-2">
          <div className={`w-1.5 h-1.5 rounded-full ${sessionState.status === 'connected' ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
          <span className="text-[10px] font-bold tracking-[0.3em] text-slate-500 uppercase">Live Engine v3.1</span>
        </div>
        <div className="flex items-center gap-4 text-slate-500">
          <Wifi className="w-4 h-4" />
          <Battery className="w-4 h-4" />
          <Settings className="w-4 h-4 cursor-not-allowed opacity-30" />
        </div>
      </header>

      {/* Central Visualizer & Button */}
      <div className="flex-1 flex flex-col items-center justify-center relative w-full z-10">
        
        {/* Glowing Ambient Rings */}
        <AnimatePresence>
          {(sessionState.isSpeaking || sessionState.isListening) && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: [1, 1.3, 1], opacity: [0.1, 0.4, 0.1] }}
              exit={{ scale: 1.5, opacity: 0 }}
              transition={{ repeat: Infinity, duration: 4 }}
              className={`absolute w-80 h-80 rounded-full border border-white/5 ${
                sessionState.isSpeaking ? 'bg-purple-500/5' : 'bg-emerald-500/5'
              }`}
            />
          )}
        </AnimatePresence>

        <div className="relative group cursor-pointer" onClick={handleToggleConnection}>
          {/* Main Button Outer Ring */}
          <div className="w-56 h-56 rounded-full flex items-center justify-center p-3 border border-white/5 bg-white/[0.01] backdrop-blur-sm transition-all duration-500 group-hover:border-white/10">
            {/* Middle Ring */}
            <div className={`w-full h-full rounded-full border-2 border-white/10 p-2 flex items-center justify-center transition-all duration-500 ${
              sessionState.status === 'connected' ? 'border-white/20' : 'border-white/5'
            }`}>
              {/* Inner Core */}
              <div className={`w-full h-full rounded-full flex items-center justify-center transition-all duration-700 relative overflow-hidden border shadow-soft ${getStatusColor()}`}>
                
                {/* Scanline Effect */}
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/10 to-transparent w-full h-32 animate-scan pointer-events-none" />
                
                <motion.div
                  animate={sessionState.status === 'connected' ? { scale: [1, 1.05, 1] } : {}}
                  transition={{ repeat: Infinity, duration: 2 }}
                >
                  {sessionState.status === 'disconnected' ? (
                    <Power className={`w-14 h-14 ${sessionState.status === 'connecting' ? 'text-blue-200' : 'text-slate-400 group-hover:text-white'} transition-colors`} />
                  ) : sessionState.isListening ? (
                    <Mic className="w-14 h-14 text-white" />
                  ) : sessionState.isSpeaking ? (
                    <div className="flex gap-1.5 items-end h-10">
                      <motion.div animate={{ height: [10, 30, 15] }} transition={{ repeat: Infinity, duration: 0.5 }} className="w-2 bg-white rounded-full" />
                      <motion.div animate={{ height: [15, 40, 10] }} transition={{ repeat: Infinity, duration: 0.4 }} className="w-2 bg-white rounded-full" />
                      <motion.div animate={{ height: [20, 25, 20] }} transition={{ repeat: Infinity, duration: 0.6 }} className="w-2 bg-white rounded-full" />
                      <motion.div animate={{ height: [12, 35, 18] }} transition={{ repeat: Infinity, duration: 0.45 }} className="w-2 bg-white rounded-full shadow-[0_0_10px_white]" />
                    </div>
                  ) : (
                    <div className="w-8 h-8 border-3 border-white/20 border-t-white rounded-full animate-spin" />
                  )}
                </motion.div>
              </div>
            </div>
          </div>

          {/* Interaction Halo */}
          <div className="absolute -inset-6 border border-white/5 rounded-full scale-[0.98] group-hover:scale-100 transition-transform duration-700 pointer-events-none" />
        </div>

        {/* Status Text Block */}
        <div className="mt-16 text-center space-y-3">
          <AnimatePresence mode="wait">
            <motion.p 
              key={getStatusText()}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className={`text-lg font-medium tracking-[0.1em] transition-colors duration-500 ${
                sessionState.isSpeaking ? 'text-purple-300' : 
                sessionState.isListening ? 'text-emerald-300' : 'text-slate-400'
              }`}
            >
              {getStatusText()}
            </motion.p>
          </AnimatePresence>
          <div className="flex items-center justify-center gap-6 pt-4 border-t border-white/5 mt-4">
             <div className="flex flex-col items-center">
                <span className="text-[8px] text-slate-600 uppercase tracking-widest font-bold">Latency</span>
                <span className="text-[10px] text-emerald-500 font-mono">120ms</span>
             </div>
             <div className="flex flex-col items-center">
                <span className="text-[8px] text-slate-600 uppercase tracking-widest font-bold">Bitrate</span>
                <span className="text-[10px] text-blue-400 font-mono">24kHz</span>
             </div>
          </div>
        </div>
      </div>

      {/* Sassy Persona Pill */}
      <div className="w-full max-w-sm px-6 py-4 bg-white/[0.03] backdrop-blur-3xl rounded-3xl border border-white/5 flex items-center gap-5 z-20 shadow-2xl">
        <div className="relative">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-500 to-emerald-500 flex items-center justify-center font-black text-white text-xl rotate-3 shadow-lg shadow-purple-500/20">S</div>
          <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-4 border-[#02040a]" />
        </div>
        <div className="flex-1">
          <div className="text-[8px] text-slate-500 uppercase tracking-[0.2em] font-black mb-1">Current Sync</div>
          <div className="text-sm font-bold text-slate-100 flex items-center gap-2">
            Sathi
            <span className="px-1.5 py-0.5 bg-purple-500/20 text-purple-400 rounded text-[9px] border border-purple-500/20">Sassy v4</span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-[8px] text-slate-500 uppercase tracking-widest font-bold mb-1">State</div>
          <div className={`text-[10px] font-mono ${sessionState.status === 'connected' ? 'text-emerald-400' : 'text-slate-600'}`}>
            {sessionState.status === 'connected' ? 'OPTIMAL' : 'OFFLINE'}
          </div>
        </div>
      </div>

      <footer className="mt-8 text-[9px] text-slate-600 uppercase tracking-[0.3em] font-bold z-20">
        AI Studio • Live Audio Interface
      </footer>

      {/* Global CSS Overrides */}
      <style>{`
        @keyframes scan {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(300%); }
        }
        .animate-scan {
          animation: scan 4s linear infinite;
        }
        .shadow-soft {
          box-shadow: inset 0 2px 10px rgba(255,255,255,0.05);
        }
      `}</style>
    </main>
  );
}
