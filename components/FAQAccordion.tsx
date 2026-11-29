'use client';

import { useState } from 'react';
import { PlusMinusIcon } from './Icons';

interface FAQItem {
  question: string;
  answer: string;
}

export default function FAQAccordion({ items, withSchema = true }: { items: FAQItem[]; withSchema?: boolean }) {
  // withSchema=false lets a page render multiple accordions while emitting ONE
  // consolidated FAQPage schema itself (Google: one FAQPage per page).
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return (
    <div className="max-w-[820px] mx-auto">
      {withSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      )}
      {items.map((item, i) => (
        <div key={i} className={`faq-item ${openIndex === i ? 'open' : ''}`}>
          <div
            className="faq-q"
            role="button"
            tabIndex={0}
            onClick={() => setOpenIndex(openIndex === i ? null : i)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpenIndex(openIndex === i ? null : i); e.currentTarget.scrollIntoView({ block: 'nearest' }); } }}
          >
            <h3 style={{ font: 'inherit', margin: 0 }}>{item.question}</h3>
            <div className="faq-q__icon">
              <PlusMinusIcon />
            </div>
          </div>
          <div className="faq-a">
            <div className="faq-a__inner">{item.answer}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
