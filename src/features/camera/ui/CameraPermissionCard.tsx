'use client';

import React from 'react';
import { CameraOff, AlertTriangle, ShieldAlert, ArrowLeft, RefreshCw } from 'lucide-react';

interface CameraPermissionCardProps {
  errorType: 'denied' | 'not_found' | 'insecure' | 'unknown';
  onRetry: () => void;
  onManualFallback: () => void;
}

export const CameraPermissionCard: React.FC<CameraPermissionCardProps> = ({
  errorType,
  onRetry,
  onManualFallback,
}) => {
  const getDetails = () => {
    switch (errorType) {
      case 'denied':
        return {
          icon: <CameraOff className="w-12 h-12 text-rose-400" />,
          title: 'CAMERA PERMISSION DENIED',
          desc: 'Hunter, optical tracking requires camera access. Please enable camera permissions in your browser or site settings.',
        };
      case 'insecure':
        return {
          icon: <ShieldAlert className="w-12 h-12 text-amber-400" />,
          title: 'INSECURE PROTOCOL',
          desc: 'Camera access requires HTTPS or localhost. Please open ARISE over a secure connection.',
        };
      case 'not_found':
        return {
          icon: <CameraOff className="w-12 h-12 text-slate-400" />,
          title: 'NO CAMERA DETECTED',
          desc: 'No optical sensor found on this device. Please connect a camera or log reps manually.',
        };
      default:
        return {
          icon: <AlertTriangle className="w-12 h-12 text-rose-400" />,
          title: 'CAMERA INITIALIZATION ERROR',
          desc: 'Failed to access camera stream. Close background apps using the camera and retry.',
        };
    }
  };

  const info = getDetails();

  return (
    <div className="flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto min-h-[60vh]">
      <div className="p-4 bg-void-darker/80 border border-slate-700/60 rounded-2xl mb-4 shadow-lg shadow-cyan-950/20">
        {info.icon}
      </div>
      <h2 className="text-xl font-bold tracking-wider text-slate-100 uppercase mb-2">
        {info.title}
      </h2>
      <p className="text-sm text-slate-400 mb-6 leading-relaxed">
        {info.desc}
      </p>

      <div className="flex flex-col w-full gap-3">
        {errorType !== 'insecure' && errorType !== 'not_found' && (
          <button
            onClick={onRetry}
            className="flex items-center justify-center gap-2 w-full min-h-[48px] px-4 py-3 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 font-semibold rounded-xl border border-cyan-500/40 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Retry Camera Access
          </button>
        )}
        <button
          onClick={onManualFallback}
          className="flex items-center justify-center gap-2 w-full min-h-[48px] px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium rounded-xl border border-slate-600/50 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Continue with Manual Logging
        </button>
      </div>
    </div>
  );
};
