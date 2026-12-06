import React from 'react';
import { AlertTriangle, Receipt, Tractor } from 'lucide-react';

interface LawnCompanyModalProps {
  mode: 'hire' | 'pay_invoice';
  daysWithoutMowing: number;
  money: number;
  serviceCost: number;
  unpaidInvoice: number;
  invoiceTriggerBalance: number;
  onHireCompany: () => void;
  onPayInvoice: () => void;
}

export const LawnCompanyModal: React.FC<LawnCompanyModalProps> = ({
  mode,
  daysWithoutMowing,
  money,
  serviceCost,
  unpaidInvoice,
  invoiceTriggerBalance,
  onHireCompany,
  onPayInvoice,
}) => {
  const canPayDirect = money >= serviceCost;

  if (mode === 'pay_invoice') {
    return (
      <div
        className="fixed inset-0 bg-stone-950/75 backdrop-blur-xs flex items-center justify-center p-4 z-[66] animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lawn-invoice-modal-title"
      >
        <div className="w-full max-w-md bg-[#fef9ef] border-4 border-amber-700 rounded-2xl shadow-2xl p-6 flex flex-col gap-4 text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-700 text-[#fefae0] flex items-center justify-center shadow-sm">
            <Receipt className="w-7 h-7" />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="text-xs font-bold text-amber-800 uppercase tracking-wide tabular-nums">
              Förfallen räkning · Gräsklippningsfirma
            </div>
            <h3
              id="lawn-invoice-modal-title"
              className="text-xl font-extrabold text-stone-900 leading-snug text-balance"
            >
              Dags att betala gräsklippningsräkningen!
            </h3>
          </div>

          <div className="text-sm text-stone-800 leading-relaxed bg-amber-50 border border-amber-300 rounded-xl px-4 py-3 font-medium">
            Du har nu <strong>{money.toLocaleString('sv-SE')} kr</strong> på kontot (gränsen{' '}
            <strong>{invoiceTriggerBalance.toLocaleString('sv-SE')} kr</strong> är nådd). Räkningen från
            gräsklippningsfirman på <strong>{unpaidInvoice.toLocaleString('sv-SE')} kr</strong> måste betalas
            nu innan du kan fortsätta.
          </div>

          <div className="text-xs text-stone-600 tabular-nums">
            Kvar på kontot efter betalning:{' '}
            <strong className="text-[#1b4332]">
              {Math.max(0, money - unpaidInvoice).toLocaleString('sv-SE')} kr
            </strong>
          </div>

          <button
            type="button"
            onClick={onPayInvoice}
            className="w-full bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-bold py-3 px-4 rounded-xl text-sm transition-colors cursor-pointer shadow-sm"
          >
            💳 Betala räkningen nu ({unpaidInvoice.toLocaleString('sv-SE')} kr)
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 bg-stone-950/75 backdrop-blur-xs flex items-center justify-center p-4 z-[66] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lawn-company-modal-title"
    >
      <div className="w-full max-w-md bg-[#fef9ef] border-4 border-[#7f4f24] rounded-2xl shadow-2xl p-6 flex flex-col gap-4 text-center">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#7f4f24] text-[#fefae0] flex items-center justify-center shadow-sm">
          {canPayDirect ? <Tractor className="w-7 h-7" /> : <AlertTriangle className="w-7 h-7" />}
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="text-xs font-bold text-[#9c6644] uppercase tracking-wide tabular-nums">
            Oklippt gräs · {daysWithoutMowing} dagar i rad
          </div>
          <h3
            id="lawn-company-modal-title"
            className="text-xl font-extrabold text-[#3d2511] leading-snug text-balance"
          >
            Gräset har vuxit igen – anlita gräsklippningsfirma!
          </h3>
        </div>

        <p className="text-sm text-[#4a3219] leading-relaxed bg-[#faedcd] border border-[#d4a373] rounded-xl px-4 py-3 font-medium">
          Eftersom gräset inte klippts alls har betyget sjunkit och tomterna vuxit igen. Din vanliga
          gräsklippare klarar inte det höga gräset längre – du måste anlita en gräsklippningsfirma för{' '}
          <strong>{serviceCost.toLocaleString('sv-SE')} kr</strong>.
        </p>

        {canPayDirect ? (
          <div className="text-xs text-[#6b4b2a] tabular-nums">
            Ditt saldo: <strong>{money.toLocaleString('sv-SE')} kr</strong> · Beloppet dras direkt från kontot.
          </div>
        ) : (
          <div className="text-xs text-red-900 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5 leading-relaxed font-medium">
            Du har bara <strong>{money.toLocaleString('sv-SE')} kr</strong> på kontot just nu. Firman klipper
            gräset <strong>mot räkning på {serviceCost.toLocaleString('sv-SE')} kr</strong> som måste betalas så
            fort du har <strong>1 500 kr</strong> på kontot.
          </div>
        )}

        <button
          type="button"
          onClick={onHireCompany}
          className="w-full bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-bold py-3 px-4 rounded-xl text-sm transition-colors cursor-pointer shadow-sm"
        >
          {canPayDirect
            ? `🚜 Anlita firma och betala ${serviceCost.toLocaleString('sv-SE')} kr`
            : `🧾 Anlita firma mot räkning (${serviceCost.toLocaleString('sv-SE')} kr)`}
        </button>
      </div>
    </div>
  );
};
