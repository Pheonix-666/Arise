'use client';

import React, { useEffect, useRef } from 'react';
import { Landmark } from '../domain/types';

interface SkeletonCanvasProps {
  landmarks: Landmark[] | null;
  width: number;
  height: number;
  isMirrored?: boolean;
}

const CONNECTIONS: [number, number][] = [
  // Torso & shoulders
  [11, 12],
  [11, 23],
  [12, 24],
  [23, 24],
  // Left arm
  [11, 13],
  [13, 15],
  // Right arm
  [12, 14],
  [14, 16],
  // Left leg
  [23, 25],
  [25, 27],
  // Right leg
  [24, 26],
  [26, 28],
];

export const SkeletonCanvas: React.FC<SkeletonCanvasProps> = ({
  landmarks,
  width,
  height,
  isMirrored = true,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);
    if (!landmarks || landmarks.length === 0) return;

    const getX = (lm: Landmark) => (isMirrored ? (1 - lm.x) * width : lm.x * width);
    const getY = (lm: Landmark) => lm.y * height;

    // Draw connecting bones
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#00f2ff';
    ctx.shadowColor = '#00f2ff';
    ctx.shadowBlur = 6;
    ctx.lineCap = 'round';

    CONNECTIONS.forEach(([i, j]) => {
      const a = landmarks[i];
      const b = landmarks[j];
      if (a && b && (a.visibility ?? 1) > 0.4 && (b.visibility ?? 1) > 0.4) {
        ctx.beginPath();
        ctx.moveTo(getX(a), getY(a));
        ctx.lineTo(getX(b), getY(b));
        ctx.stroke();
      }
    });

    // Draw joints
    ctx.shadowBlur = 4;
    ctx.shadowColor = '#8b5cf6';
    ctx.fillStyle = '#8b5cf6';

    landmarks.forEach((lm) => {
      if ((lm.visibility ?? 1) > 0.5) {
        ctx.beginPath();
        ctx.arc(getX(lm), getY(lm), 4, 0, 2 * Math.PI);
        ctx.fill();
      }
    });
  }, [landmarks, width, height, isMirrored]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="absolute inset-0 pointer-events-none w-full h-full object-cover z-10"
      aria-hidden="true"
    />
  );
};
