"use client";

import Link from "next/link";
import { FiUser, FiMonitor, FiCpu, FiArrowRight } from "react-icons/fi";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden text-base-content hover:cursor-default">
      {/* Background Decoration */}
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] bg-primary/20 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] bg-secondary/20 blur-[120px] rounded-full pointer-events-none" />

      <div className="z-10 text-center max-w-4xl px-6">
        <div className="mb-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
          <h1 className="text-6xl md:text-8xl font-black mb-6 tracking-tight">
            <span className="text-gradient">Q-Serve</span>
          </h1>
          <p className="text-xl md:text-2xl opacity-70 max-w-2xl mx-auto leading-relaxed">
            La solution de gestion de file d'attente intelligente, simple et élégante.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
          {/* Client Access */}
          <Link href="/client" className="group">
            <div className="glass-card p-8 rounded-3xl h-full transition-all duration-300 hover:scale-105 hover:bg-white/20 border-white/10 hover:border-primary/30 flex flex-col items-center justify-between gap-6">
              <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors duration-300">
                <FiUser size={40} />
              </div>
              <div className="text-center">
                <h2 className="text-2xl font-bold mb-2">Espace Client</h2>
                <p className="opacity-60 text-sm">Prenez votre ticket et suivez votre tour en temps réel.</p>
              </div>
              <div className="w-full flex justify-center opacity-0 group-hover:opacity-100 transform translate-y-2 group-hover:translate-y-0 transition-all duration-300">
                 <span className="btn btn-circle btn-primary btn-sm"><FiArrowRight /></span>
              </div>
            </div>
          </Link>

          {/* Agent Access */}
          <Link href="/login" className="group">
             <div className="glass-card p-8 rounded-3xl h-full transition-all duration-300 hover:scale-105 hover:bg-white/20 border-white/10 hover:border-secondary/30 flex flex-col items-center justify-between gap-6">
              <div className="w-20 h-20 rounded-2xl bg-secondary/10 flex items-center justify-center text-secondary group-hover:bg-secondary group-hover:text-white transition-colors duration-300">
                <FiCpu size={40} />
              </div>
              <div className="text-center">
                <h2 className="text-2xl font-bold mb-2">Espace Agent</h2>
                <p className="opacity-60 text-sm">Gérez la file d'attente, appelez les clients et suivez les stats.</p>
              </div>
              <div className="w-full flex justify-center opacity-0 group-hover:opacity-100 transform translate-y-2 group-hover:translate-y-0 transition-all duration-300">
                 <span className="btn btn-circle btn-secondary btn-sm"><FiArrowRight /></span>
              </div>
            </div>
          </Link>

          {/* Display Access */}
          <Link href="/display" className="group">
            <div className="glass-card p-8 rounded-3xl h-full transition-all duration-300 hover:scale-105 hover:bg-white/20 border-white/10 hover:border-accent/30 flex flex-col items-center justify-between gap-6">
              <div className="w-20 h-20 rounded-2xl bg-accent/10 flex items-center justify-center text-accent group-hover:bg-accent group-hover:text-white transition-colors duration-300">
                <FiMonitor size={40} />
              </div>
              <div className="text-center">
                <h2 className="text-2xl font-bold mb-2">Écran d'Affichage</h2>
                <p className="opacity-60 text-sm">Mode grand écran pour la salle d'attente avec annonces vocales.</p>
              </div>
              <div className="w-full flex justify-center opacity-0 group-hover:opacity-100 transform translate-y-2 group-hover:translate-y-0 transition-all duration-300">
                 <span className="btn btn-circle btn-accent btn-sm"><FiArrowRight /></span>
              </div>
            </div>
          </Link>
        </div>

        <div className="mt-16 opacity-30 text-sm font-mono">
          Q-Serve v2.0 • Powered by Next.js & Node.js
        </div>
      </div>
    </div>
  );
}
