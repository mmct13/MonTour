"use client";

import { useState, useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { FiMonitor, FiArrowRight } from "react-icons/fi";

interface Ticket {
  ticket_number: number;
  customer_name: string;
  status: "waiting" | "in_service" | "done";
  assigned_agent: string | null;
  created_at: string;
}

export default function DisplayPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [lastCalled, setLastCalled] = useState<Ticket | null>(null);
  const [error, setError] = useState<string>("");
  const socketRef = useRef<Socket | null>(null);
  const lastAnnouncedRef = useRef<number | null>(null);

  const fetchTickets = async () => {
    try {
      const res = await fetch("http://localhost:3001/api/client/tickets");
      const data = await res.json();
      if (data.success) {
        setTickets(data.tickets);
        const calledTickets = data.tickets.filter((t: Ticket) => t.status === "in_service");
        if (calledTickets.length > 0) {
          const latestCalled = calledTickets.reduce((latest: Ticket, current: Ticket) =>
              new Date(latest.created_at) > new Date(current.created_at) ? latest : current
          );
          setLastCalled(latestCalled);
        } else {
          setLastCalled(null);
        }
      } else {
        setError("Erreur chargement tickets");
      }
    } catch {
      setError("Déconnecté du serveur");
    }
  };

  const announceTicket = (ticket: Ticket) => {
    if (!("speechSynthesis" in window) || lastAnnouncedRef.current === ticket.ticket_number) return;
    
    // Play notification sound
    const audio = new Audio('/call.mp3');
    audio.play().catch(() => {}); 

    // Speak
    const message = `Client numéro ${ticket.ticket_number}, guichet ${ticket.assigned_agent}`;
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = "fr-FR";
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
    lastAnnouncedRef.current = ticket.ticket_number;
  };

  useEffect(() => {
    socketRef.current = io("http://localhost:3001");
    
    socketRef.current.on("queue-update", (data: { ticket_number: number; status: string; agent_name?: string; customer_name?: string }) => {
        fetchTickets();
        if (data.status === "in_service" && data.agent_name && data.customer_name) {
          announceTicket({
            ticket_number: data.ticket_number,
            customer_name: data.customer_name,
            status: "in_service",
            assigned_agent: data.agent_name,
            created_at: new Date().toISOString()
          });
        }
    });

    fetchTickets();
    return () => { socketRef.current?.disconnect(); };
  }, []);

  const waitingTickets = tickets.filter(t => t.status === "waiting");

  return (
    <div className="min-h-screen bg-black text-white flex flex-col overflow-hidden">
      {/* Top Bar */}
      <div className="bg-primary/20 backdrop-blur-md p-4 flex justify-between items-center border-b border-primary/30">
        <h1 className="text-3xl font-black tracking-widest uppercase flex items-center gap-4">
           <FiMonitor /> Q-Serve Display
        </h1>
        <div className="text-xl font-mono opacity-80">
          {new Date().toLocaleTimeString()}
        </div>
      </div>

      <div className="flex-grow grid grid-cols-1 lg:grid-cols-2">
        {/* Main Display: Current Number */}
        <div className="flex flex-col items-center justify-center p-12 lg:border-r border-white/10 relative">
          {error && <div className="badge badge-error absolute top-4">{error}</div>}
          
          <h2 className="text-4xl uppercase tracking-widest opacity-50 mb-8">Numéro Actuel</h2>
          
          {lastCalled ? (
             <div className="animate-in zoom-in slide-in-from-bottom-10 duration-500 text-center">
                <div className="text-[15rem] font-black leading-none text-primary drop-shadow-[0_0_50px_rgba(var(--color-primary),0.8)]">
                  #{lastCalled.ticket_number}
                </div>
                <div className="mt-8 flex items-center justify-center gap-6 text-6xl font-bold">
                   <span className="opacity-50">Guichet</span>
                   <span className="bg-white text-black px-6 py-2 rounded-xl">{lastCalled.assigned_agent}</span>
                </div>
                <div className="mt-8 text-3xl opacity-60">{lastCalled.customer_name}</div>
             </div>
          ) : (
             <div className="text-center opacity-30">
                <div className="text-9xl mb-4">--</div>
                <div className="text-4xl">En attente d'appel</div>
             </div>
          )}
        </div>

        {/* Sidebar: Queue List (or Up Next) */}
        <div className="bg-base-900/50 p-8 flex flex-col">
          <h2 className="text-3xl uppercase tracking-widest opacity-50 mb-6 border-b border-white/10 pb-4">
            Prochains Clients
          </h2>
          
          {waitingTickets.length === 0 ? (
            <div className="flex-grow flex items-center justify-center text-2xl opacity-30">
              File d'attente vide
            </div>
          ) : (
            <div className="flex-grow space-y-4 overflow-hidden relative">
               <div className="grid grid-cols-1 gap-4">
                  {waitingTickets.slice(0, 5).map((t, i) => (
                    <div key={t.ticket_number} className="bg-white/5 p-6 rounded-2xl flex justify-between items-center">
                       <div className="flex items-center gap-6">
                          <span className="text-4xl font-bold opacity-40">#{i + 1}</span>
                          <div>
                            <div className="text-5xl font-bold">#{t.ticket_number}</div>
                            <div className="text-xl opacity-60">{t.customer_name}</div>
                          </div>
                       </div>
                       <FiArrowRight size={40} className="opacity-20" />
                    </div>
                  ))}
               </div>
               {waitingTickets.length > 5 && (
                  <div className="text-center text-xl opacity-50 mt-4">
                    Et {waitingTickets.length - 5} autres...
                  </div>
               )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Marquee */}
      <div className="h-20 bg-primary text-primary-content flex items-center text-3xl font-bold overflow-hidden whitespace-nowrap marquee relative">
         <div className="marquee-content gap-12 px-4">
            {waitingTickets.length > 0 ? (
               waitingTickets.map(t => (
                  <span key={t.ticket_number} className="flex items-center gap-4">
                     <span className="opacity-60">#{t.ticket_number}</span> {t.customer_name} •
                  </span>
               )) 
            ) : (
               <span>Bienvenue sur Q-Serve • Prenez un ticket pour commencer •</span>
            )}
            {/* Duplication for seamless loop if needed, but CSS handles it nicely usually */}
         </div>
      </div>
    </div>
  );
}
