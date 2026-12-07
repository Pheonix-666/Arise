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
          icon: <CameraOff size={40} style={{ color: '#fb7185' }} />,
          title: 'Camera permission denied',
          desc: 'Optical rep counting requires camera access. Enable camera permissions in your browser settings or log reps manually.',
        };
      case 'insecure':
        return {
          icon: <ShieldAlert size={40} style={{ color: '#fbbf24' }} />,
          title: 'Secure connection required',
          desc: 'Camera access requires HTTPS or localhost. Open ARISE over a secure URL to enable optical tracking.',
        };
      case 'not_found':
        return {
          icon: <CameraOff size={40} style={{ color: '#94a3b8' }} />,
          title: 'No camera detected',
          desc: 'No camera sensor was found on this device. Connect a camera or log your set manually.',
        };
      default:
        return {
          icon: <AlertTriangle size={40} style={{ color: '#fb7185' }} />,
          title: 'Camera unavailable',
          desc: 'Could not start the video stream. Close other apps using the camera and retry.',
        };
    }
  };

  const info = getDetails();

  return (
    <div className="cam-perm-page">
      <div className="cam-perm-icon">{info.icon}</div>
      <h2 className="cam-perm-title">{info.title}</h2>
      <p className="cam-perm-desc">{info.desc}</p>

      <div className="cam-perm-actions">
        {errorType !== 'insecure' && errorType !== 'not_found' && (
          <button type="button" onClick={onRetry} className="cam-perm-retry">
            <RefreshCw size={16} />
            <span>Retry camera access</span>
          </button>
        )}
        <button type="button" onClick={onManualFallback} className="cam-perm-manual">
          <ArrowLeft size={16} />
          <span>Continue with manual logging</span>
        </button>
      </div>
    </div>
  );
};
