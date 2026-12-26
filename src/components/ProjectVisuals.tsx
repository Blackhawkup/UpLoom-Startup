import React from 'react';

export const VoiceInterruptionVisual: React.FC = () => {
  return (
    <div className="w-full h-48 rounded-2xl bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border border-slate-800 p-4 flex flex-col justify-between overflow-hidden relative font-mono select-none shadow-inner group">
      {/* Background radial glow */}
      <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-uploom-500/10 blur-2xl pointer-events-none group-hover:bg-uploom-500/20 transition-all duration-500" />

      {/* Top telemetry bar */}
      <div className="flex items-center justify-between text-[11px] text-gray-400 border-b border-slate-800/80 pb-2 relative z-10">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-uploom-400 animate-pulse" />
          <span className="text-gray-300">LiveKit Acoustic Stream</span>
        </div>
        <span className="text-uploom-400 font-semibold">Latency: 28ms</span>
      </div>

      {/* Kinetic Waveform Conduit (Glass tube inspired by industrial design reference) */}
      <div className="relative my-auto flex items-center justify-center py-1">
        {/* Horizontal glass conduit bar */}
        <div className="absolute inset-x-4 h-5 rounded-full bg-slate-800/40 border border-slate-700/50 backdrop-blur-sm pointer-events-none" />

        <div className="flex items-center justify-center gap-1.5 h-10 relative z-10">
          {[25, 45, 75, 40, 30, 85, 95, 50, 35, 90, 100, 45, 25, 60, 80, 35, 20, 65].map((h, i) => (
            <div
              key={i}
              className="w-1.5 rounded-full bg-gradient-to-t from-uploom-600 via-uploom-400 to-teal-200 transition-all duration-300 group-hover:scale-y-110"
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      </div>

      {/* State Logic Gate */}
      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80 text-[10px] relative z-10">
        <div className="px-2 py-1.5 rounded-lg bg-slate-800/60 border border-slate-700/60 flex flex-col items-center justify-center gap-1 text-center">
          <span className="text-gray-400 whitespace-nowrap">"yeah / hmm"</span>
          <span className="text-emerald-400 font-bold bg-emerald-950/80 px-1.5 py-0.5 rounded text-[9px] whitespace-nowrap">
            PASS (SPEAKING)
          </span>
        </div>
        <div className="px-2 py-1.5 rounded-lg bg-slate-800/60 border border-slate-700/60 flex flex-col items-center justify-center gap-1 text-center">
          <span className="text-gray-400 whitespace-nowrap">"stop / wait"</span>
          <span className="text-rose-400 font-bold bg-rose-950/80 px-1.5 py-0.5 rounded text-[9px] whitespace-nowrap">
            INTERRUPT
          </span>
        </div>
      </div>
    </div>
  );
};

export const SqlScribeVisual: React.FC = () => {
  return (
    <div className="w-full h-48 rounded-2xl bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border border-slate-800 p-4 flex flex-col justify-between overflow-hidden relative font-mono text-[11px] select-none shadow-inner group">
      {/* Background radial glow */}
      <div className="absolute -bottom-10 -left-10 w-32 h-32 rounded-full bg-uploom-500/10 blur-2xl pointer-events-none group-hover:bg-uploom-500/20 transition-all duration-500" />

      {/* Top bar */}
      <div className="flex items-center justify-between text-gray-400 border-b border-slate-800/80 pb-2 relative z-10">
        <span className="text-uploom-400 font-semibold">Text-to-SQL Compiler</span>
        <span className="text-emerald-400 bg-emerald-950/80 border border-emerald-800/40 px-2 py-0.5 rounded text-[10px] font-bold">
          99.9% Uptime SLA
        </span>
      </div>

      {/* Compiler pipeline blocks */}
      <div className="space-y-2 my-auto relative z-10">
        <div className="p-2 rounded-lg bg-slate-800/70 border border-slate-700/70 text-gray-300 text-xs flex items-center gap-2">
          <span className="text-uploom-400 font-bold text-[10px] bg-slate-900 px-1.5 py-0.5 rounded">NL</span>
          <span className="truncate">"Show monthly churn rate by subscription tier"</span>
        </div>
        <div className="p-2 rounded-lg bg-slate-950 border border-uploom-900/60 text-uploom-300 text-[10px] leading-tight flex items-center gap-2">
          <span className="text-emerald-400 font-bold text-[10px] bg-slate-900 px-1.5 py-0.5 rounded">SQL</span>
          <span className="font-mono truncate">SELECT tier, COUNT(*) FILTER(...) GROUP BY 1</span>
        </div>
      </div>

      {/* Bottom telemetry */}
      <div className="flex items-center justify-between text-[10px] text-gray-400 pt-2 border-t border-slate-800/80 relative z-10">
        <span>Transformer Schema Linker</span>
        <span className="text-uploom-400 font-semibold">Redis Cache: 4ms</span>
      </div>
    </div>
  );
};

export const AloeVisual: React.FC = () => {
  return (
    <div className="w-full h-48 rounded-2xl bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border border-slate-800 p-4 flex flex-col justify-between overflow-hidden relative font-mono text-[11px] select-none shadow-inner group">
      {/* Background radial glow */}
      <div className="absolute -top-10 -left-10 w-32 h-32 rounded-full bg-uploom-500/10 blur-2xl pointer-events-none group-hover:bg-uploom-500/20 transition-all duration-500" />

      {/* Top bar */}
      <div className="flex items-center justify-between text-gray-400 border-b border-slate-800/80 pb-2 relative z-10">
        <span className="text-uploom-400 font-semibold">C++ ALOE Engine</span>
        <span className="text-gray-400 text-[10px]">Entropy Router</span>
      </div>

      {/* Dual Entropy Channels */}
      <div className="grid grid-cols-2 gap-2 my-auto relative z-10">
        <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 text-center group-hover:border-uploom-500/40 transition-colors">
          <span className="block text-gray-400 text-[9px] uppercase tracking-wider">Complexity 0.24</span>
          <span className="font-bold text-gray-200 text-xs block mt-0.5">Edge Route</span>
          <span className="text-[10px] text-emerald-400 block mt-1 font-semibold">8ms Latency</span>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 text-center group-hover:border-uploom-500/40 transition-colors">
          <span className="block text-gray-400 text-[9px] uppercase tracking-wider">Complexity 0.89</span>
          <span className="font-bold text-gray-200 text-xs block mt-0.5">Frontier Route</span>
          <span className="text-[10px] text-uploom-400 block mt-1 font-semibold">Deep Reasoning</span>
        </div>
      </div>

      {/* Bottom telemetry */}
      <div className="flex items-center justify-between text-[10px] text-gray-400 pt-2 border-t border-slate-800/80 relative z-10">
        <span>Zero App Logic Changes</span>
        <span className="text-emerald-400 font-semibold">Inference Savings: ~58%</span>
      </div>
    </div>
  );
};
