"use client";

import { useState, useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { FaTicketAlt, FaClock, FaUser, FaInfoCircle } from "react-icons/fa";
import { BiError } from "react-icons/bi";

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

  // Récupérer les tickets initiaux
  const fetchTickets = async () => {
    try {
      const res = await fetch("http://localhost:3001/api/client/tickets");
      const data = await res.json();
      if (data.success) {
        setTickets(data.tickets);
        // Trouver le dernier ticket appelé (in_service, le plus récent)
        const calledTickets = data.tickets.filter(
          (t: Ticket) => t.status === "in_service"
        );
        if (calledTickets.length > 0) {
          const latestCalled = calledTickets.reduce(
            (latest: Ticket, current: Ticket) =>
              new Date(latest.created_at) > new Date(current.created_at)
                ? latest
                : current
          );
          setLastCalled(latestCalled);
        } else {
          setLastCalled(null);
        }
      } else {
        setError(data.message || "Erreur lors de la récupération des tickets");
      }
    } catch (error) {
      console.error("Erreur lors de la récupération des tickets", error);
      setError("Erreur serveur");
    }
  };

  // Annoncer vocalement un ticket appelé
  const announceTicket = (ticket: Ticket) => {
    if (!("speechSynthesis" in window)) {
      console.warn("Web Speech API non supportée dans ce navigateur");
      return;
    }
    if (lastAnnouncedRef.current === ticket.ticket_number) {
      return; // Éviter les annonces répétées
    }
    const message = `Client ${ticket.customer_name}, numéro ${ticket.ticket_number}, veuillez vous présenter au guichet ${ticket.assigned_agent}`;
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = "fr-FR";
    utterance.volume = 1;
    utterance.rate = 1;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
    lastAnnouncedRef.current = ticket.ticket_number;
  };

  // Configurer WebSocket pour mises à jour en temps réel
  useEffect(() => {
    socketRef.current = io("http://localhost:3001", {
      reconnection: true,
      reconnectionAttempts: 5,
    });

    socketRef.current.on("connect", () => {
      console.log("Connecté au serveur WebSocket (display)");
    });

    socketRef.current.on(
      "queue-update",
      (data: {
        ticket_number: number;
        status: string;
        agent_name?: string;
        customer_name?: string;
      }) => {
        fetchTickets();
        // Annoncer si un nouveau ticket passe à in_service
        if (
          data.status === "in_service" &&
          data.agent_name &&
          data.customer_name
        ) {
          const newCalledTicket: Ticket = {
            ticket_number: data.ticket_number,
            customer_name: data.customer_name,
            status: "in_service",
            assigned_agent: data.agent_name,
            created_at: new Date().toISOString(),
          };
          announceTicket(newCalledTicket);
        }
      }
    );

    socketRef.current.on("connect_error", (err) => {
      console.error("Erreur de connexion WebSocket", err);
      setError("Impossible de se connecter au serveur en temps réel");
    });

    // Charger les tickets initiaux
    fetchTickets();

    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  // Filtrer les tickets en attente
  const waitingTickets = tickets.filter(
    (ticket) => ticket.status === "waiting"
  );

  return (
    <div className="min-h-screen bg-base-300 flex items-center justify-center p-8">
      <style jsx>{`
        .marquee {
          overflow: hidden;
          white-space: nowrap;
          width: 100%;
        }
        .marquee-content {
          display: inline-flex;
          animation: marquee 20s linear infinite;
        }
        @keyframes marquee {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-50%);
          }
        }
        .marquee-content:hover {
          animation-play-state: paused;
        }
      `}</style>
      <div className="w-full max-w-7xl space-y-8">
        <h1 className="text-5xl font-bold text-primary text-center mb-10 flex items-center justify-center gap-3">
          <FaTicketAlt className="text-primary" /> Écran d'affichage
        </h1>
        {error && (
          <div className="alert alert-error shadow-md mb-8 flex items-center gap-3">
            <BiError className="h-8 w-8 shrink-0" />
            <span className="text-lg">{error}</span>
          </div>
        )}
        <div className="card bg-base-100 shadow-2xl border border-base-200">
          <div className="card-body">
            <h2 className="text-3xl font-semibold text-primary flex items-center gap-3">
              <FaUser className="text-primary" /> Dernier client appelé
            </h2>
            {lastCalled ? (
              <div className="text-center py-6">
                <p className="text-4xl font-bold text-base-content mb-4 flex items-center justify-center gap-3">
                  <FaTicketAlt className="text-primary" /> Numéro : #
                  {lastCalled.ticket_number}
                </p>
                <p className="text-3xl text-base-content flex items-center justify-center gap-3">
                  <FaUser className="text-primary" /> Guichet :{" "}
                  {lastCalled.assigned_agent}
                </p>
              </div>
            ) : (
              <div className="alert alert-info shadow-md mt-6 flex items-center gap-3">
                <FaInfoCircle className="h-8 w-8 shrink-0" />
                <span className="text-lg">
                  Aucun client appelé pour le moment
                </span>
              </div>
            )}
          </div>
        </div>
        <div className="card bg-base-100 shadow-2xl border border-base-200">
          <div className="card-body">
            <h2 className="text-3xl font-semibold text-primary flex items-center gap-3">
              <FaClock className="text-primary" /> Clients en attente
            </h2>
            {waitingTickets.length === 0 ? (
              <div className="alert alert-info shadow-md mt-6 flex items-center gap-3">
                <FaInfoCircle className="h-8 w-8 shrink-0" />
                <span className="text-lg">Aucune file d'attente</span>
              </div>
            ) : (
              <div className="marquee mt-6">
                <div className="marquee-content">
                  {waitingTickets
                    .concat(waitingTickets)
                    .map((ticket, index) => (
                      <div
                        key={`${ticket.ticket_number}-${index}`}
                        className="badge badge-outline badge-lg mx-4 text-lg py-4 px-6"
                      >
                        <FaTicketAlt className="mr-2" /> #{ticket.ticket_number}{" "}
                        - {ticket.customer_name}
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
