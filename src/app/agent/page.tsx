"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { io } from "socket.io-client";
import { FiUser, FiLogOut, FiCheckCircle, FiClock, FiPhone, FiActivity } from "react-icons/fi";

interface QueueItem {
  id: number;
  customer_name: string;
  ticket_number: number;
  status: "waiting" | "in_service" | "done";
  assigned_agent?: string;
}

export default function AgentDashboard() {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [agentName, setAgentName] = useState<string | null>(null);
  const [agentStatus, setAgentStatus] = useState<string>("unavailable");
  const router = useRouter();

  // Vérifier si l’agent est connecté
  useEffect(() => {
    const name = localStorage.getItem("agentName");
    if (!name) {
      router.push("/login");
    } else {
      setAgentName(name);
      fetchQueue(name);
      fetchAgentStatus(name);
    }
  }, [router]);

  // Récupérer la file d’attente
  const fetchQueue = async (agentName: string) => {
    try {
      const res = await fetch(
        `http://localhost:3001/api/agent/queue?agent_name=${agentName}`
      );
      const data = await res.json();
      setQueue(data);
    } catch (error) {
      console.error("Erreur lors de la récupération de la file", error);
    }
  };

  // Récupérer le statut de l’agent
  const fetchAgentStatus = async (name: string) => {
    try {
      const res = await fetch(
        `http://localhost:3001/api/agent/status?name=${name}`
      );
      const data = await res.json();
      if (data.success) {
        setAgentStatus(data.status);
      }
    } catch (error) {
      console.error("Erreur statut", error);
    }
  };

  // Appeler un client
  const handleCall = async (ticket_number: number) => {
    if (agentStatus === "unavailable") {
      alert("Passez en statut 'Disponible' pour appeler un client !");
      return;
    }
    try {
      const res = await fetch("http://localhost:3001/api/agent/call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket_number, agent_name: agentName }),
      });
      const data = await res.json();
      if (!data.success) alert(data.message);
    } catch (error) {
      console.error("Erreur appel", error);
    }
  };

  // Terminer un service
  const handleComplete = async (ticket_number: number) => {
    try {
      const res = await fetch("http://localhost:3001/api/agent/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket_number, agent_name: agentName }),
      });
      const data = await res.json();
      if (!data.success) alert(data.message);
    } catch (error) {
      console.error("Erreur complétion", error);
    }
  };

  // Changer le statut de l’agent
  const handleStatusChange = async (newStatus: "available" | "busy" | "unavailable") => {
    try {
      const res = await fetch("http://localhost:3001/api/agent/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: agentName, status: newStatus }),
      });
      const data = await res.json();
      if (data.success) setAgentStatus(newStatus);
    } catch (error) {
      console.error("Erreur statut", error);
    }
  };

  // WebSocket pour mises à jour en temps réel
  useEffect(() => {
    if (!agentName) return;
    const socket = io("http://localhost:3001");
    socket.on("queue-update", () => fetchQueue(agentName));
    socket.on("agent-status-update", (data: { name: string; status: string }) => {
      if (data.name === agentName) setAgentStatus(data.status);
    });
    return () => {
      socket.disconnect();
    };
  }, [agentName]);

  if (!agentName) return null;

  const waitingClients = queue.filter((item) => item.status === "waiting");
  const inServiceClients = queue.filter(
    (item) => item.status === "in_service" && item.assigned_agent === agentName
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case "available": return "badge-success";
      case "busy": return "badge-warning";
      case "unavailable": return "badge-error";
      default: return "badge-ghost";
    }
  };

  return (
    <div className="min-h-screen p-6 flex flex-col gap-6">
      {/* Navbar / Header */}
      <div className="glass-card rounded-2xl p-4 flex justify-between items-center sticky top-4 z-50">
        <div className="flex items-center gap-4">
           <div className="avatar placeholder">
              <div className="bg-primary text-primary-content rounded-full w-12 h-12 flex items-center justify-center text-xl font-bold">
                {agentName.charAt(0).toUpperCase()}
              </div>
            </div> 
            <div>
              <h1 className="text-xl font-bold">{agentName}</h1>
              <div className={`badge ${getStatusColor(agentStatus)} badge-sm gap-2`}>
                <span className="w-2 h-2 rounded-full bg-current animate-pulse"></span>
                {agentStatus.toUpperCase()}
              </div>
            </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="join shadow-lg">
            <button 
              className={`join-item btn btn-sm ${agentStatus === 'available' ? 'btn-success' : 'bg-base-100 hover:bg-base-200'}`}
              onClick={() => handleStatusChange('available')}
            >Disponible</button>
            <button 
              className={`join-item btn btn-sm ${agentStatus === 'busy' ? 'btn-warning' : 'bg-base-100 hover:bg-base-200'}`}
               onClick={() => handleStatusChange('busy')}
            >Occupé</button>
             <button 
              className={`join-item btn btn-sm ${agentStatus === 'unavailable' ? 'btn-error' : 'bg-base-100 hover:bg-base-200'}`}
               onClick={() => handleStatusChange('unavailable')}
            >Absent</button>
          </div>
          
          <button 
            className="btn btn-ghost btn-circle text-error hover:bg-error/10"
            onClick={() => {
              localStorage.removeItem("agentName");
              router.push("/login");
            }}
            title="Se déconnecter"
          >
            <FiLogOut size={20} />
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-grow">
        
        {/* Waiting Column */}
        <div className="lg:col-span-1 flex flex-col gap-4">
          <h2 className="text-2xl font-bold flex items-center gap-2 px-2">
            <FiClock /> En Attente
            <span className="badge badge-neutral">{waitingClients.length}</span>
          </h2>
          
          <div className="flex-grow space-y-3 overflow-y-auto max-h-[70vh] pr-2">
             {waitingClients.length === 0 ? (
               <div className="glass-card p-6 rounded-xl text-center opacity-60">
                 Aucun client en attente
               </div>
             ) : (
                waitingClients.map((client) => (
                  <div key={client.id} className="glass-card p-4 rounded-xl flex justify-between items-center group hover:bg-white/20 transition-all border-l-4 border-l-secondary">
                    <div>
                      <div className="font-bold text-lg">#{client.ticket_number}</div>
                      <div className="text-sm opacity-70">{client.customer_name}</div>
                    </div>
                    <button 
                      className="btn btn-primary btn-sm shadow-md group-hover:scale-105"
                      onClick={() => handleCall(client.ticket_number)}
                      disabled={agentStatus === "unavailable"}
                    >
                      <FiPhone className="mr-1" /> Appeler
                    </button>
                  </div>
                ))
             )}
          </div>
        </div>

        {/* Action / Current Client Area */}
        <div className="lg:col-span-2 flex flex-col gap-4 text-center">
            <h2 className="text-2xl font-bold flex items-center gap-2 md:justify-center px-2">
              <FiActivity /> En Cours
            </h2>

            <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-2">
              {inServiceClients.length === 0 ? (
                 <div className="col-span-full glass-card p-12 rounded-3xl flex flex-col items-center justify-center min-h-[300px] border-dashed border-2 border-base-content/20">
                    <div className="text-6xl mb-4 opacity-20">☕</div>
                    <div className="text-xl font-medium opacity-60">Aucun client en cours de traitement</div>
                    <p className="text-sm opacity-40 mt-2">Appelez un client pour commencer</p>
                 </div>
              ) : (
                 inServiceClients.map((client) => (
                    <div key={client.id} className="glass-card p-8 rounded-3xl relative overflow-hidden bg-gradient-to-br from-primary/10 to-transparent border border-primary/20">
                      <div className="absolute top-0 right-0 p-4 opacity-10">
                        <FiUser size={100} />
                      </div>
                      
                      <div className="relative z-10 text-left">
                        <div className="badge badge-primary mb-2">En Service</div>
                        <div className="text-5xl font-black mb-1">#{client.ticket_number}</div>
                        <div className="text-2xl opacity-80 mb-6">{client.customer_name}</div>
                        
                        <button 
                          className="btn btn-success w-full shadow-lg hover:shadow-success/50"
                          onClick={() => handleComplete(client.ticket_number)}
                        >
                          <FiCheckCircle className="mr-2" /> Terminée
                        </button>
                      </div>
                    </div>
                 ))
              )}
            </div>
        </div>
      </div>
    </div>
  );
}
