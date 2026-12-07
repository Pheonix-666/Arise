'use client';

import React, { useEffect, useRef } from 'react';
import { Landmark, SupportedExercise } from '../domain/types';

interface SkeletonCanvasProps {
  landmarks: Landmark[] | null;
  width: number;
  height: number;
  videoWidth?: number;
  videoHeight?: number;
  isMirrored?: boolean;
  exercise?: SupportedExercise;
  isDepthReached?: boolean;
}

const CONNECTIONS: [number, number][] = [
  [11, 12],
  [11, 23],
  [12, 24],
  [23, 24],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
];

export const SkeletonCanvas: React.FC<SkeletonCanvasProps> = ({
  landmarks,
  width,
  height,
  videoWidth = 640,
  videoHeight = 480,
  isMirrored = true,
  exercise,
  isDepthReached = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);
    if (!landmarks || landmarks.length === 0) return;

    // Match CSS object-cover projection from video source aspect ratio to viewport
    const safeVw = videoWidth > 0 ? videoWidth : 640;
    const safeVh = videoHeight > 0 ? videoHeight : 480;
    const scale = Math.max(width / safeVw, height / safeVh);
    const renderedW = safeVw * scale;
    const renderedH = safeVh * scale;
    const offsetX = (width - renderedW) / 2;
    const offsetY = (height - renderedH) / 2;

    const getX = (lm: Landmark) => {
      const nx = isMirrored ? 1 - lm.x : lm.x;
      return offsetX + nx * renderedW;
    };
    const getY = (lm: Landmark) => offsetY + lm.y * renderedH;

    ctx.lineWidth = 3;
    ctx.strokeStyle = isDepthReached ? '#10b981' : '#00f2ff';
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

    ctx.fillStyle = '#8b5cf6';
    landmarks.forEach((lm) => {
      if ((lm.visibility ?? 1) > 0.5) {
        ctx.beginPath();
        ctx.arc(getX(lm), getY(lm), 4, 0, 2 * Math.PI);
        ctx.fill();
      }
    });

    // Elbow threshold reference line for push-ups
    if (exercise === 'push_up') {
      const leftElbow = landmarks[13];
      const rightElbow = landmarks[14];
      const elbow =
        (leftElbow?.visibility ?? 0) >= (rightElbow?.visibility ?? 0) ? leftElbow : rightElbow;

      if (elbow && (elbow.visibility ?? 1) > 0.4) {
        const ey = getY(elbow);
        ctx.beginPath();
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = isDepthReached ? '#10b981' : '#f59e0b';
        ctx.moveTo(0, ey);
        ctx.lineTo(width, ey);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = '11px monospace';
        ctx.fillStyle = isDepthReached ? '#10b981' : '#f59e0b';
        ctx.fillText(
          isDepthReached ? 'Depth confirmed (head below elbow)' : 'Lower head below elbow line',
          16,
          Math.max(18, ey - 8)
        );
      }
    }
  }, [landmarks, width, height, videoWidth, videoHeight, isMirrored, exercise, isDepthReached]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="cam-canvas"
    />
  );
};
