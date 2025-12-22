"use client";

import { useState, useEffect } from "react";
import { io, Socket } from "socket.io-client";
import { FiUser, FiHash, FiRefreshCw, FiCheckCircle, FiClock, FiMapPin } from "react-icons/fi";

interface Ticket {
  ticket_number: number;
  customer_name: string;
  status: "waiting" | "in_service" | "done";
  assigned_agent: string | null;
  created_at: string;
}

export default function ClientPage() {
  const [firstName, setFirstName] = useState<string>("");
  const [lastName, setLastName] = useState<string>("");
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [error, setError] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [socket, setSocket] = useState<Socket | null>(null);

  // Charger le ticket
  useEffect(() => {
    const savedTicket = localStorage.getItem("ticket");
    if (savedTicket) {
      try {
        const parsed: Ticket = JSON.parse(savedTicket);
        setTicket(parsed);
        fetchTicketStatus(parsed.ticket_number);
      } catch (e) {
        localStorage.removeItem("ticket");
      }
    }
  }, []);

  // WebSocket
  useEffect(() => {
    if (!ticket) return;
    const newSocket = io("http://localhost:3001");
    setSocket(newSocket);

    newSocket.on("queue-update", (data: { ticket_number: number }) => {
      if (data.ticket_number === ticket.ticket_number) {
        fetchTicketStatus(ticket.ticket_number);
      }
    });

    return () => {
      newSocket.disconnect();
    };
  }, [ticket]);

  const fetchTicketStatus = async (ticketNumber: number) => {
    try {
      const res = await fetch(`http://localhost:3001/api/client/status?ticket_number=${ticketNumber}`);
      const data = await res.json();
      if (data.success) {
        setTicket(data.ticket);
        localStorage.setItem("ticket", JSON.stringify(data.ticket));
      }
    } catch (e) {
      console.error("Erreur refresh status");
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) return;
    
    setIsLoading(true);
    try {
      const res = await fetch("http://localhost:3001/api/client/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ first_name: firstName, last_name: lastName }),
      });
      const data = await res.json();
      if (data.success) {
        const newTicket: Ticket = {
          ticket_number: data.ticket_number,
          customer_name: data.customer_name,
          status: "waiting",
          assigned_agent: null,
          created_at: new Date().toISOString(),
        };
        setTicket(newTicket);
        localStorage.setItem("ticket", JSON.stringify(newTicket));
      } else {
        setError(data.message);
      }
    } catch {
      setError("Erreur de connexion serveur");
    } finally {
      setIsLoading(false);
    }
  };

  // Status visual helpers
  const getStatusInfo = (status: string) => {
    switch (status) {
      case "in_service":
        return { color: "bg-success text-success-content", text: "C'est votre tour !", icon: <FiCheckCircle size={40} /> };
      case "done":
        return { color: "bg-neutral text-neutral-content", text: "Terminé", icon: <FiCheckCircle size={40} /> };
      default:
        return { color: "bg-warning text-warning-content", text: "En attente...", icon: <FiClock size={40} /> };
    }
  };

  return (
    <div className="min-h-screen p-4 flex flex-col items-center justify-center relative overflow-hidden backdrop-blur-3xl">
       {/* Background Decoration */}
       <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-primary/20 blur-[100px] rounded-full pointer-events-none" />
       <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-secondary/20 blur-[100px] rounded-full pointer-events-none" />

      {!ticket ? (
        <div className="glass-card w-full max-w-sm p-8 rounded-3xl animate-in fade-in zoom-in duration-500">
           <div className="text-center mb-8">
             <h1 className="text-3xl font-black text-gradient mb-2">Prendre un Ticket</h1>
             <p className="opacity-60">Entrez votre nom pour rejoindre la file</p>
           </div>
           
           <form onSubmit={handleRegister} className="space-y-4">
              <div className="form-control">
                <input 
                  className="input input-lg glass rounded-xl w-full text-center placeholder:text-center text-lg focus:bg-white/50 transition-all"
                  placeholder="Prénom"
                  value={firstName}
                  onChange={e => setFirstName(e.target.value)}
                  required
                />
              </div>
              <div className="form-control">
                <input 
                  className="input input-lg glass rounded-xl w-full text-center placeholder:text-center text-lg focus:bg-white/50 transition-all"
                  placeholder="Nom"
                  value={lastName}
                  onChange={e => setLastName(e.target.value)}
                  required
                />
              </div>
              
              <button 
                type="submit" 
                className="btn btn-primary btn-lg w-full rounded-2xl shadow-xl shadow-primary/30 mt-4 text-xl font-bold"
                disabled={isLoading}
              >
                {isLoading ? <span className="loading loading-dots"></span> : "Valider"}
              </button>
           </form>
           
           {error && <div className="text-error text-center mt-4 text-sm">{error}</div>}
        </div>
      ) : (
        <div className="w-full max-w-sm animate-in slide-in-from-bottom-5 duration-700">
           {/* Ticket Stub Visual */}
           <div className="bg-white text-black rounded-3xl shadow-2xl overflow-hidden relative">
              {/* Top Section */}
              <div className={`p-8 text-center transition-colors duration-500 ${getStatusInfo(ticket.status).color}`}>
                 <div className="flex justify-center mb-4 animate-bounce">
                    {getStatusInfo(ticket.status).icon}
                 </div>
                 <h2 className="text-3xl font-bold mb-1">{getStatusInfo(ticket.status).text}</h2>
                 <p className="opacity-80 text-sm">Merci de patienter</p>
              </div>

              {/* Perforation Line */}
              <div className="relative h-8 bg-base-100 flex items-center justify-between mx-[-12px]">
                 <div className="w-6 h-6 rounded-full bg-base-300"></div>
                 <div className="border-t-2 border-dashed border-base-content/20 flex-grow mx-2"></div>
                 <div className="w-6 h-6 rounded-full bg-base-300"></div>
              </div>

              {/* Ticket Details */}
              <div className="p-8 bg-base-100">
                 <div className="text-center mb-8">
                    <div className="text-sm uppercase tracking-widest opacity-50 mb-2">Votre Numéro</div>
                    <div className="text-7xl font-black text-primary font-mono tracking-tighter">
                      #{ticket.ticket_number}
                    </div>
                 </div>

                 <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-base-200 rounded-xl">
                       <span className="flex items-center gap-2 opacity-60"><FiUser /> Nom</span>
                       <span className="font-bold">{ticket.customer_name}</span>
                    </div>

                    {ticket.assigned_agent && (
                      <div className="flex items-center justify-between p-3 bg-primary/10 text-primary rounded-xl animate-pulse">
                         <span className="flex items-center gap-2"><FiMapPin /> Guichet</span>
                         <span className="font-bold text-lg">{ticket.assigned_agent}</span>
                      </div>
                    )}
                 </div>

                 <button 
                   onClick={() => {
                     localStorage.removeItem("ticket");
                     setTicket(null);
                   }}
                   className="btn btn-ghost btn-sm w-full mt-8 opacity-50 hover:opacity-100"
                 >
                   <FiRefreshCw /> Quitter la file
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
