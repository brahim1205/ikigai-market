import type { ReactNode } from 'react';

/** Étape numérotée du tunnel de commande. */
export default function SectionCard({ step, title, children }: { step: number; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`step-${step}`} className="rounded-3xl bg-white p-6 ring-1 ring-gray-900/5 sm:p-8">
      <h2 id={`step-${step}`} className="flex items-center gap-3 text-lg font-bold">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-gray-900 text-sm font-bold text-white" aria-hidden="true">
          {step}
        </span>
        {title}
      </h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}
