"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FiUser, FiLock, FiArrowRight, FiAlertCircle } from "react-icons/fi";

export default function Login() {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("http://localhost:3001/api/agent/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, password }),
      });
      const data = await res.json();
      
      if (data.success) {
        localStorage.setItem("agentName", data.agent.name);
        router.push("/agent");
      } else {
        // Handle validation errors array or single message
        const msg = data.errors ? data.errors[0].msg : (data.message || "Erreur de connexion");
        setError(msg);
      }
    } catch (error) {
      setError("Erreur serveur - Vérifiez que le backend tourne");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="glass-card w-full max-w-md p-8 rounded-3xl relative overflow-hidden">
        
        {/* Decorative elements */}
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-primary to-secondary"></div>
        
        <div className="text-center mb-8">
          <h1 className="text-4xl font-black mb-2 tracking-tight">
            <span className="text-gradient">Q-Serve</span> Agent
          </h1>
          <p className="text-base-content/60">Connectez-vous pour gérer la file</p>
        </div>

        {error && (
          <div role="alert" className="alert alert-error mb-6 shadow-lg animate-in slide-in-from-top-2">
            <FiAlertCircle className="stroke-current shrink-0 h-6 w-6" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">Identifiant</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-base-content/50">
                <FiUser size={20} />
              </div>
              <input
                type="text"
                placeholder="Agent X"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input input-bordered w-full pl-10 focus:input-primary bg-white/50 backdrop-blur-sm transition-all"
                required
              />
            </div>
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">Mot de passe</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-base-content/50">
                <FiLock size={20} />
              </div>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input input-bordered w-full pl-10 focus:input-primary bg-white/50 backdrop-blur-sm transition-all"
                required
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary w-full shadow-lg shadow-primary/30 hover:shadow-primary/50 transition-all text-lg"
            disabled={loading}
          >
            {loading ? (
              <span className="loading loading-spinner loading-md"></span>
            ) : (
              <>
                Se connecter <FiArrowRight />
              </>
            )}
          </button>
        </form>
        
        <div className="text-center mt-6 text-xs text-base-content/40">
          Q-Serve v2.0 • Secure Access
        </div>
      </div>
    </div>
  );
}
