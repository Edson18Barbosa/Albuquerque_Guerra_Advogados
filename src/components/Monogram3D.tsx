import React, { useState } from 'react';
import { Logo } from './Logo';

export const Monogram3D: React.FC = () => {
  const [rotate, setRotate] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    setRotate({ x: -y / 12, y: x / 12 });
  };

  const handleMouseLeave = () => {
    setRotate({ x: 0, y: 0 });
  };

  return (
    <div
      className="relative w-full h-80 md:h-[420px] flex items-center justify-center perspective-1000 group cursor-pointer"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div
        className="relative w-[320px] h-[320px] md:w-[390px] md:h-[390px] rounded-xl bg-gradient-to-br from-[#192424] via-[#101616] to-[#0c1111] border border-[#D8CBB3]/35 ring-1 ring-inset ring-[#D8CBB3]/10 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.95)] flex flex-col items-center justify-center p-10 transition-transform duration-300 ease-out backdrop-blur-xl overflow-hidden"
        style={{
          transform: `rotateX(${rotate.x}deg) rotateY(${rotate.y}deg)`,
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Soft atmospheric champagne halo */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(216,203,179,0.12),transparent_68%)] group-hover:opacity-100 opacity-75 transition-opacity duration-500 pointer-events-none" />

        {/* Architectural inner frame */}
        <div className="absolute inset-4 border border-[#D8CBB3]/15 rounded-lg pointer-events-none" />

        {/* Four subtle corner architectural ticks */}
        <span className="absolute top-3 left-3 w-3.5 h-3.5 border-t border-l border-[#D8CBB3]/60 pointer-events-none" />
        <span className="absolute top-3 right-3 w-3.5 h-3.5 border-t border-r border-[#D8CBB3]/60 pointer-events-none" />
        <span className="absolute bottom-3 left-3 w-3.5 h-3.5 border-b border-l border-[#D8CBB3]/60 pointer-events-none" />
        <span className="absolute bottom-3 right-3 w-3.5 h-3.5 border-b border-r border-[#D8CBB3]/60 pointer-events-none" />

        {/* High Definition Official Logo inside architectural plinth */}
        <div className="relative z-10 px-8 py-7 rounded-lg bg-[#0d1313]/85 border border-[#D8CBB3]/30 shadow-[0_18px_40px_-15px_rgba(0,0,0,0.85)] backdrop-blur-md flex flex-col items-center justify-center">
          <Logo variant="vertical" />
        </div>
      </div>
    </div>
  );
};
