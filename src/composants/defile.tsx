"use client";

import { useEffect, useState } from "react";

/** Un message à la fois, sans mouvement : plus lisible de loin qu'un bandeau qui défile. */
export function Defile({ messages, secondes }: { messages: string[]; secondes: number }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (messages.length < 2) return;
    const id = setInterval(() => setI((n) => n + 1), secondes * 1000);
    return () => clearInterval(id);
  }, [messages.length, secondes]);
  return <p>{messages.length > 0 && messages[i % messages.length]}</p>;
}
