import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ServiceHouseRequiredModalProps {
  campingPlotCount: number;
  serviceCost: number;
  onClose: () => void;
}

export const ServiceHouseRequiredModal: React.FC<ServiceHouseRequiredModalProps> = ({
  campingPlotCount,
  serviceCost,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-[65] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-required-sign-title"
    >
      <div className="w-full max-w-md bg-[#fef9ef] border-4 border-[#7f4f24] rounded-2xl shadow-2xl p-6 flex flex-col gap-4 relative text-center">
        <button
          type="button"
          onClick={onClose}
          aria-label="Stäng skylt"
          className="absolute top-3 right-3 w-8 h-8 rounded-lg hover:bg-amber-200/60 text-[#7f4f24] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Wooden signpost icon header */}
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#7f4f24] text-[#fefae0] flex items-center justify-center shadow-sm">
          <AlertTriangle className="w-7 h-7" />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="text-xs font-semibold text-[#9c6644] tabular-nums">
            Campingregel · {campingPlotCount} campingplatser · 0 servicehus
          </div>
          <h3
            id="service-required-sign-title"
            className="text-xl font-extrabold text-[#3d2511] leading-snug text-balance"
          >
            Bygg servicehus först!
          </h3>
        </div>

        <p className="text-sm text-[#4a3219] leading-relaxed bg-[#faedcd] border border-[#d4a373] rounded-xl px-4 py-3 font-medium">
          Utan servicehus vill inte fler gäster komma. Du har redan {campingPlotCount} campingplatser — bygg ett servicehus innan du bygger något annat!
        </p>

        <div className="text-xs text-[#6b4b2a] tabular-nums">
          Klicka på en röjd gräsruta och välj <strong>Servicehus / Toalett</strong> ({serviceCost.toLocaleString('sv-SE')} kr).
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-bold py-3 px-4 rounded-xl text-sm transition-colors cursor-pointer"
        >
          Förstått, jag bygger servicehus!
        </button>
      </div>
    </div>
  );
};
