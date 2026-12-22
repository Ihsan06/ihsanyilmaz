"use client";
import { useEffect, useState, type ComponentType } from "react";

// Laedt die Bruecke zum Gestalter nur, wenn die Seite dort in der Vorschau
// steht (/?gestalten im Rahmen des Adminbereichs). Besucher laden davon nichts.
export default function GestaltenLader() {
  const [Bruecke, setBruecke] = useState<ComponentType | null>(null);
  useEffect(() => {
    if (window.parent === window || !/[?&]gestalten\b/.test(window.location.search)) return;
    import("./Gestalten").then(m => setBruecke(() => m.default));
  }, []);
  return Bruecke ? <Bruecke /> : null;
}
