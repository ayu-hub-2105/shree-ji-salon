import React, { useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import { MapPin, Navigation } from 'lucide-react';
import { SalonSettings } from '../types/salon';

interface SalonMapProps {
  settings: SalonSettings;
  heightClass?: string;
}

const SalonMarker: React.FC<{ settings: SalonSettings }> = ({ settings }) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(true);
  const position = {
    lat: Number(settings.latitude) || 22.7196,
    lng: Number(settings.longitude) || 75.8577,
  };

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={position}
        title={settings.salonName}
        onClick={() => setInfoOpen((prev) => !prev)}
      >
        <Pin background="#0F0E0D" borderColor="#C9A96E" glyphColor="#C9A96E" scale={1.15} />
      </AdvancedMarker>
      {infoOpen && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={() => setInfoOpen(false)}>
          <div className="p-1 text-[#1C1917] font-sans">
            <p className="font-serif text-base font-semibold leading-tight">{settings.salonName}</p>
            <p className="text-xs text-[#4A433C] mt-1 leading-relaxed">{settings.addressLine}</p>
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${position.lat},${position.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#A87C2D] hover:underline mt-2"
            >
              Get Directions
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

export const SalonMap: React.FC<SalonMapProps> = ({
  settings,
  heightClass = 'h-[360px] md:h-[440px]',
}) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const lat = Number(settings.latitude) || 22.7196;
  const lng = Number(settings.longitude) || 75.8577;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  if (!apiKey) {
    return (
      <div
        className={`${heightClass} w-full rounded-xl border border-[#C49A45]/25 bg-[#F5EFE4] flex flex-col items-center justify-center p-6 sm:p-8 text-center`}
      >
        <MapPin className="w-8 h-8 text-[#A87C2D] mb-3" strokeWidth={1.5} />
        <h3 className="font-serif text-2xl text-[#110F0E]">{settings.salonName}</h3>
        <p className="text-sm text-[#4A433C] max-w-md mt-2">
          {settings.addressLine} · {settings.city}, {settings.state}
        </p>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#110F0E] text-[#FAF7F2] text-sm font-semibold hover:bg-[#231F1D] transition-colors"
        >
          <Navigation className="w-4 h-4 text-[#E2C27D]" />
          Open in Google Maps
        </a>
      </div>
    );
  }

  return (
    <div className={`${heightClass} w-full rounded-xl overflow-hidden border border-[#C49A45]/25 shadow-sm relative`}>
      <APIProvider
        apiKey={apiKey}
        libraries={['marker']}
        language="en"
        region="IN"
      >
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={{ lat, lng }}
          defaultZoom={14}
          gestureHandling="cooperative"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          style={{ width: '100%', height: '100%' }}
        >
          <SalonMarker settings={settings} />
        </GoogleMap>
      </APIProvider>
    </div>
  );
};
