"use client";

import { useState, useEffect } from "react";

export function useCubeColors() {
  const [colors, setColors] = useState({
    right: "#C41E3A",
    left: "#FF5800",
    up: "#FFFFFF",
    down: "#FFD500",
    front: "#0051BA",
    back: "#009E60",
    black: "#222222",
  });

  useEffect(() => {
    const updateColors = () => {
      // Small delay to ensure CSS is fully applied/updated if triggered by class changes
      const rootStyle = getComputedStyle(document.documentElement);
      
      const getVar = (name: string, fallback: string) => {
        const val = rootStyle.getPropertyValue(name).trim();
        return val || fallback;
      };

      setColors({
        right: getVar("--rubik-red", "#C41E3A"),
        left: getVar("--rubik-orange", "#FF5800"),
        up: getVar("--rubik-white", "#FFFFFF"),
        down: getVar("--rubik-yellow", "#FFD500"),
        front: getVar("--rubik-blue", "#0051BA"),
        back: getVar("--rubik-green", "#009E60"),
        black: getVar("--rubik-black", "#222222"),
      });
    };

    // Initial check
    updateColors();

    // Observe changes to documentElement (like theme class changes) 
    // to keep colors synced if they change dynamically
    const observer = new MutationObserver(updateColors);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style"],
    });

    return () => observer.disconnect();
  }, []);

  return colors;
}
