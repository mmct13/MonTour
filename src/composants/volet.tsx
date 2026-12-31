"use client";

import { useState, type ReactNode } from "react";

/** L'état de départ est figé : le volet ne se referme pas sur le message (code, mot de passe) qui vient d'y apparaître. */
export function Volet({ ouvert = false, children }: { ouvert?: boolean; children: ReactNode }) {
  const [depart] = useState(ouvert);
  return <details className="carte mt-5" open={depart}>{children}</details>;
}
