import React, { useState, useCallback } from 'react';
import ParticleScene from './components/ParticleScene';
import { generateParticleConfig } from './services/geminiService';
import { ParticleConfig, MovementType } from './types';
import { Loader2, Sparkles, Send, Info } from 'lucide-react';

const INITIAL_CONFIG: ParticleConfig = {
  color: '#ec4899', // Pink-500
  backgroundColor: '#1a0510', // Dark Pink/Black
  count: 6000,
  size: 0.05,
  speed: 0.8,
  movementType: MovementType.SPIRAL,
  noise: 0.3,
  description: "A lovely swirl of hot pink and magenta stardust that reacts to your hands."
};

function App() {
  const [prompt, setPrompt] = useState('');
  const [config, setConfig] = useState<ParticleConfig>(INITIAL_CONFIG);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(true);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setLoading(true);
    setError(null);
    try {
      const newConfig = await generateParticleConfig(prompt);
      setConfig(newConfig);
      setPrompt('');
    } catch (err) {
      console.error(err);
      setError("Failed to generate configuration. Please check your API key or try a different prompt.");
    } finally {
      setLoading(false);
    }
  }, [prompt]);

  return (
    <div className="w-full h-screen relative overflow-hidden font-sans text-white">
      {/* 3D Background */}
      <ParticleScene config={config} />

      {/* Floating UI Panel */}
      <div className={`absolute left-0 bottom-0 md:left-8 md:bottom-8 md:w-96 w-full p-4 transition-all duration-300 z-10`}>
        <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl p-6 flex flex-col gap-4">
          
          {/* Header */}
          <div className="flex justify-between items-center">
             <div className="flex items-center gap-2">
                <div className="p-2 bg-pink-500/20 rounded-lg text-pink-400">
                    <Sparkles size={20} />
                </div>
                <h1 className="font-bold text-lg tracking-tight">Nebula Weaver</h1>
             </div>
             <button 
                onClick={() => setIsExpanded(!isExpanded)}
                className="md:hidden text-white/50 hover:text-white"
             >
                <Info size={20} />
             </button>
          </div>

          {/* Expanded Content */}
          <div className={`${isExpanded ? 'block' : 'hidden md:block'} space-y-4`}>
              {/* Description */}
              <div className="bg-white/5 rounded-lg p-3 text-sm text-gray-300 border border-white/5">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Current Scene</span>
                {config.description}
              </div>

              {/* Input Form */}
              <form onSubmit={handleSubmit} className="relative group">
                <input
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe a mood (e.g., 'Soft rose garden')..."
                  className="w-full bg-black/50 border border-white/10 rounded-xl py-3 pl-4 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/50 focus:border-pink-500/50 transition-all placeholder:text-gray-600"
                  disabled={loading}
                />
                <button
                  type="submit"
                  disabled={loading || !prompt.trim()}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-pink-500 hover:bg-pink-400 disabled:bg-gray-700 disabled:cursor-not-allowed transition-colors text-white"
                >
                  {loading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                </button>
              </form>
              
              {/* Error Message */}
              {error && (
                <div className="text-xs text-red-400 bg-red-500/10 p-2 rounded border border-red-500/20">
                  {error}
                </div>
              )}

              {/* Stats / Parameters (Visual candy) */}
              <div className="grid grid-cols-2 gap-2 pt-2">
                 <div className="bg-white/5 rounded p-2 text-center">
                    <div className="text-[10px] text-gray-500 uppercase">Particles</div>
                    <div className="font-mono text-sm">{config.count}</div>
                 </div>
                 <div className="bg-white/5 rounded p-2 text-center">
                    <div className="text-[10px] text-gray-500 uppercase">Type</div>
                    <div className="font-mono text-sm capitalize">{config.movementType}</div>
                 </div>
              </div>
              
              <div className="text-xs text-center text-pink-300/60 mt-2">
                👋 Wave your hand to interact!
              </div>
          </div>
        </div>
        
        <div className="text-center mt-2 opacity-50 text-[10px]">
            Powered by Gemini 2.5 Flash & Three.js
        </div>
      </div>
    </div>
  );
}

export default App;