import React, { useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import { EightBallIcon } from './BallBadge';

interface RulesModalProps {
  t: TranslationDict;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ t, onClose }) => {
  const [openIds, setOpenIds] = useState<Set<string>>(
    () => new Set(t.rulesModal.cards.map((c) => c.id))
  );

  const toggleCard = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#070B0A]/65 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.rulesModal.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-2xl club-card overflow-hidden">
        {/* Mobile drag affordance */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <div className="w-10 h-1 rounded-full bg-[#D5CFC2] dark:bg-white/15" />
        </div>

        {/* Header */}
        <div className="px-5 py-4 border-b border-[#EAE6DA] dark:border-[#B6D6C6]/10 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <EightBallIcon size={32} />
            <div className="min-w-0">
              <h2 className="font-bold text-lg tracking-tight text-[#18201D] dark:text-[#F4F2EA]">
                {t.rulesModal.title}
              </h2>
              <p className="text-xs text-[#57635E] dark:text-[#9EB0A8] mt-0.5">
                {t.rulesModal.subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.rulesModal.close}
            className="min-h-[44px] min-w-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-xl text-[#57635E] dark:text-[#9EB0A8] hover:bg-[#0F3D2E]/6 dark:hover:bg-white/6 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Accordion Rule List */}
        <div className="flex-1 overflow-y-auto px-5 py-4 divide-y divide-[#EAE6DA] dark:divide-[#B6D6C6]/10">
          {t.rulesModal.cards.map((card) => {
            const isOpen = openIds.has(card.id);
            return (
              <section key={card.id} className="py-3.5 first:pt-1 last:pb-2">
                <button
                  type="button"
                  onClick={() => toggleCard(card.id)}
                  aria-expanded={isOpen}
                  className="w-full min-h-[44px] flex items-center justify-between gap-3 text-left cursor-pointer group"
                >
                  <div>
                    <h3 className="font-bold text-sm sm:text-base tracking-tight text-[#18201D] dark:text-[#F4F2EA] group-hover:text-[#0F3D2E] dark:group-hover:text-[#D9B066] transition-colors">
                      {card.title}
                    </h3>
                    <p className="text-xs text-[#57635E] dark:text-[#9EB0A8] mt-0.5">
                      {card.summary}
                    </p>
                  </div>
                  <ChevronDown
                    className={`w-5 h-5 text-[#57635E] dark:text-[#9EB0A8] shrink-0 transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#36423D] dark:text-[#C5D2CC] pl-4 list-disc marker:text-[#9C7430] dark:marker:text-[#D9B066]">
                    {card.bullets.map((b, idx) => (
                      <li key={idx}>{b}</li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#EAE6DA] dark:border-[#B6D6C6]/10 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] rounded-xl bg-[#0F3D2E] hover:bg-[#14533E] active:scale-[0.99] dark:bg-[#1B684E] dark:hover:bg-[#227D5E] text-[#FAF8F2] font-semibold text-sm transition-all cursor-pointer"
          >
            {t.rulesModal.close}
          </button>
        </div>
      </div>
    </div>
  );
};
