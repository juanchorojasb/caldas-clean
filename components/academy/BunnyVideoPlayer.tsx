"use client";

import { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';

interface BunnyVideoPlayerProps {
  libraryId: string;
  videoId: string;
  title?: string;
  onProgress?: (currentTime: number, duration: number) => void;
  onComplete?: () => void;
  autoplay?: boolean;
  startTime?: number;
  className?: string;
}

export default function BunnyVideoPlayer({
  libraryId,
  videoId,
  title,
  onProgress,
  onComplete,
  autoplay = false,
  startTime = 0,
  className = ""
}: BunnyVideoPlayerProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const embedUrl = `https://iframe.mediadelivery.net/play/${libraryId}/${videoId}`;
  const playerParams = new URLSearchParams({
    autoplay: autoplay ? '1' : '0',
    muted: autoplay ? '1' : '0',
    preload: 'metadata',
    responsive: 'true',
    t: startTime.toString(),
  });

  const fullEmbedUrl = `${embedUrl}?${playerParams.toString()}`;

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!event.origin.includes('mediadelivery.net')) return;

      try {
        const data = event.data;
        
        if (data.type === 'timeupdate' && onProgress) {
          onProgress(data.currentTime, data.duration);
        }
        
        if (data.type === 'ended' && onComplete) {
          onComplete();
        }
        
        if (data.type === 'loadstart') {
          setIsLoading(false);
        }
        
        if (data.type === 'error') {
          setError('Error al cargar el video');
          setIsLoading(false);
        }
      } catch (err) {
        console.error('Error procesando mensaje del video:', err);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onProgress, onComplete]);

  if (error) {
    return (
      <div className={`bg-gray-900 rounded-lg flex items-center justify-center min-h-[400px] ${className}`}>
        <div className="text-center text-white p-6">
          <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Play className="w-8 h-8 text-red-400" />
          </div>
          <h3 className="text-lg font-semibold mb-2">Error al cargar el video</h3>
          <p className="text-gray-400 mb-4">{error}</p>
          <button 
            onClick={() => {
              setError(null);
              setIsLoading(true);
            }}
            className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg transition-colors"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative bg-black rounded-lg overflow-hidden ${className}`}>
      {isLoading && (
        <div className="absolute inset-0 bg-gray-900 flex items-center justify-center z-10">
          <div className="text-center text-white">
            <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-sm text-gray-400">Cargando video...</p>
          </div>
        </div>
      )}

      {title && (
        <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/70 to-transparent p-4 z-20">
          <h3 className="text-white font-semibold text-lg">{title}</h3>
        </div>
      )}

      <iframe
        ref={iframeRef}
        src={fullEmbedUrl}
        className="w-full aspect-video"
        frameBorder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        onLoad={() => setIsLoading(false)}
        onError={() => {
          setError('No se pudo cargar el reproductor');
          setIsLoading(false);
        }}
      />
    </div>
  );
}
