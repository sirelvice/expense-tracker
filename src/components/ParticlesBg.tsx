"use client";

import { useEffect, useMemo, useState } from "react";
import Particles, { initParticlesEngine } from "@tsparticles/react";
import { loadSlim } from "@tsparticles/slim";

export default function ParticlesBg() {
  const [init, setInit] = useState(false);

  useEffect(() => {
    initParticlesEngine(async (engine) => {
      await loadSlim(engine);
    }).then(() => setInit(true));
  }, []);

  const options = useMemo(
    () => ({
      fullScreen: { enable: false },
      background: {
        color: "transparent",
      },
      particles: {
        number: { value: 40 },
        color: { value: "#10b981" }, // matches your theme
        links: {
          enable: true,
          color: "#10b981",
          opacity: 0.2,
        },
        move: {
          enable: true,
          speed: 1,
        },
        opacity: { value: 0.3 },
        size: { value: 2 },
      },
    }),
    [],
  );

  if (!init) return null;

  return (
    <div className="absolute inset-0 -z-10">
      <Particles options={options} />
    </div>
  );
}
