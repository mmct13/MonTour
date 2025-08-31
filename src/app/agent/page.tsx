"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { io } from "socket.io-client";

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
      console.error("Erreur lors de la récupération du statut", error);
    }
  };

  // Appeler un client
  const handleCall = async (ticket_number: number) => {
    if (agentStatus === "unavailable") {
      alert(
        "Vous êtes indisponible. Changez votre statut pour appeler un client."
      );
      return;
    }
    try {
      const res = await fetch("http://localhost:3001/api/agent/call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket_number, agent_name: agentName }),
      });
      const data = await res.json();
      if (!data.success) {
        alert(data.message);
      }
    } catch (error) {
      console.error("Erreur lors de l’appel", error);
      alert("Erreur serveur");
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
      if (!data.success) {
        alert(data.message);
      }
    } catch (error) {
      console.error("Erreur lors de la complétion", error);
      alert("Erreur serveur");
    }
  };

  // Changer le statut de l’agent
  const handleStatusChange = async (
    newStatus: "available" | "busy" | "unavailable"
  ) => {
    try {
      const res = await fetch("http://localhost:3001/api/agent/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: agentName, status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setAgentStatus(newStatus);
      } else {
        alert(data.message);
      }
    } catch (error) {
      console.error("Erreur lors du changement de statut", error);
      alert("Erreur serveur");
    }
  };

  // WebSocket pour mises à jour en temps réel
  useEffect(() => {
    if (!agentName) return;
    const socket = io("http://localhost:3001");
    socket.on("queue-update", () => {
      fetchQueue(agentName);
    });
    socket.on(
      "agent-status-update",
      (data: { name: string; status: string }) => {
        if (data.name === agentName) {
          setAgentStatus(data.status);
        }
      }
    );
    return () => {
      socket.disconnect();
    };
  }, [agentName]);

  if (!agentName) return null;

  // Séparer les clients en attente et en service
  const waitingClients = queue.filter((item) => item.status === "waiting");
  const inServiceClients = queue.filter(
    (item) => item.status === "in_service" && item.assigned_agent === agentName
  );

  return (
    <div className="min-h-screen bg-base-300 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl space-y-6">
        {/* Header Card */}
        <div className="card bg-base-100 shadow-2xl border border-base-200">
          <div className="card-body">
            <div className="flex justify-between items-center">
              <h1 className="text-2xl font-bold text-primary">
                Tableau de bord : {agentName}
              </h1>
              <button
                className="btn btn-error btn-sm hover:scale-105 transition-transform"
                onClick={() => {
                  localStorage.removeItem("agentName");
                  router.push("/login");
                }}
              >
                Se déconnecter
              </button>
            </div>
            <div className="mt-4">
              <h2 className="text-lg font-semibold text-base-content">
                Statut actuel :{" "}
                <span
                  className={`badge ${
                    agentStatus === "available"
                      ? "badge-success"
                      : agentStatus === "busy"
                      ? "badge-warning"
                      : "badge-error"
                  }`}
                >
                  {agentStatus}
                </span>
              </h2>
              <div className="flex gap-2 mt-3">
                <button
                  className={`btn btn-sm ${
                    agentStatus === "available"
                      ? "btn-success"
                      : "btn-outline btn-success"
                  } hover:scale-105 transition-transform`}
                  onClick={() => handleStatusChange("available")}
                >
                  Disponible
                </button>
                <button
                  className={`btn btn-sm ${
                    agentStatus === "busy"
                      ? "btn-warning"
                      : "btn-outline btn-warning"
                  } hover:scale-105 transition-transform`}
                  onClick={() => handleStatusChange("busy")}
                  disabled={agentStatus === "available"}
                >
                  Occupé
                </button>
                <button
                  className={`btn btn-sm ${
                    agentStatus === "unavailable"
                      ? "btn-error"
                      : "btn-outline btn-error"
                  } hover:scale-105 transition-transform`}
                  onClick={() => handleStatusChange("unavailable")}
                >
                  Indisponible
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Waiting Clients Card */}
        <div className="card bg-base-100 shadow-2xl border border-base-200">
          <div className="card-body">
            <h2 className="text-xl font-semibold text-primary">
              Clients en attente
            </h2>
            {waitingClients.length === 0 ? (
              <div className="alert alert-info shadow-md">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  className="stroke-current shrink-0 w-6 h-6"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  ></path>
                </svg>
                <span>Aucun client en attente</span>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table w-full">
                  <thead>
                    <tr className="text-base-content">
                      <th>Client</th>
                      <th>Ticket</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {waitingClients.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-base-200 transition-colors"
                      >
                        <td>{item.customer_name}</td>
                        <td>#{item.ticket_number}</td>
                        <td>
                          <button
                            className="btn btn-primary btn-sm hover:scale-105 transition-transform"
                            onClick={() => handleCall(item.ticket_number)}
                            disabled={agentStatus === "unavailable"}
                          >
                            Appeler
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* In-Service Clients Card */}
        <div className="card bg-base-100 shadow-2xl border border-base-200">
          <div className="card-body">
            <h2 className="text-xl font-semibold text-primary">
              Clients en service
            </h2>
            {inServiceClients.length === 0 ? (
              <div className="alert alert-info shadow-md">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  className="stroke-current shrink-0 w-6 h-6"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  ></path>
                </svg>
                <span>Aucun client en service</span>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table w-full">
                  <thead>
                    <tr className="text-base-content">
                      <th>Client</th>
                      <th>Ticket</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inServiceClients.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-base-200 transition-colors"
                      >
                        <td>{item.customer_name}</td>
                        <td>#{item.ticket_number}</td>
                        <td>
                          <button
                            className="btn btn-success btn-sm hover:scale-105 transition-transform"
                            onClick={() => handleComplete(item.ticket_number)}
                          >
                            Terminer
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
