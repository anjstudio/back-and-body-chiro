import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import PageHero from '@/components/PageHero';
import ScrollReveal from '@/components/ScrollReveal';
import ConversionCTA from '@/components/ConversionCTA';
import BookingForm from '@/components/BookingForm';
import FAQAccordion from '@/components/FAQAccordion';
import { SpineIcon, SciaticaIcon, DiscIcon } from '@/components/Icons';

// Rochester Hills, MI outer-ring city page (2026-12-04).
// Drive times from OSRM routing without traffic to 55130 Van Dyke Ave #25, Shelby Charter Twp, MI 48317.
const PAGE_URL = 'https://backandbodydoc.com/chiropractor-rochester-hills-mi';
const TITLE = 'Chiropractor Near Rochester Hills, MI';
const OG_TITLE = 'Chiropractor Near Rochester Hills, MI | Back & Body Chiro';
const DESCRIPTION =
  'Chiropractor at Van Dyke and 25 Mile, 10 to 17 minutes east of Rochester Hills, MI. Spinal decompression, SoftWave therapy, adjustments and massage. $67 exam.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: '/chiropractor-rochester-hills-mi',
  },
  openGraph: {
    title: OG_TITLE,
    description: DESCRIPTION,
    url: PAGE_URL,
    siteName: 'Back and Body Chiropractic Center',
    locale: 'en_US',
    type: 'website',
    images: [{ url: '/images/services/spinal-decompression-room.webp' }],
  },
};

export default function ChiropractorRochesterHillsMiPage() {
  const drives = [
    { from: 'Ascension Providence Rochester (Tienken & Rochester Rd)', miles: '5.4 mi', time: 'about 10 min', via: 'Tienken Rd and 25 Mile Rd east to Van Dyke' },
    { from: 'Bloomer Park (John R & Avon Rd)', miles: '6.0 mi', time: 'about 11 min', via: 'Avon Rd and 23 or 24 Mile Rd east to Van Dyke' },
    { from: 'The Village of Rochester Hills (Walton & Adams Rd)', miles: '8.4 mi', time: 'about 16 min', via: 'Walton Blvd and 25 Mile Rd east to Van Dyke' },
    { from: 'Rochester Hills City Hall (Rochester Hills Dr)', miles: '8.5 mi', time: 'about 17 min', via: 'Avon Rd east and Van Dyke Ave north to 25 Mile' },
  ];

  const faqItems = [
    {
      question: 'How far is Back and Body Chiropractic from Rochester Hills, MI?',
      answer:
        'Our office is at 55130 Van Dyke Avenue #25 in Shelby Charter Township, at Van Dyke and 25 Mile Road. From Tienken and Rochester Road it is about 5.4 miles, or roughly 10 minutes east.',
    },
    {
      question: 'What does the $67 first visit include?',
      answer:
        'Your $67 first visit includes a talk with Dr. Brad, an exam, X-rays if needed, and your first adjustment. There are no long-term contracts.',
    },
    {
      question: 'Do you offer spinal decompression and SoftWave therapy?',
      answer:
        'Yes. We offer non-surgical spinal decompression for disc and sciatica pain, plus SoftWave Tissue Regeneration Therapy and therapeutic massage.',
    },
    {
      question: 'Do you have evening hours for Rochester Hills commuters?',
      answer:
        'Yes. We are open Monday through Thursday 9:00am to 1:00pm and 3:00pm to 7:00pm, and Friday 9:00am to 12:00pm.',
    },
  ];

  const businessSchema = {
    '@context': 'https://schema.org',
    '@type': ['Chiropractor', 'MedicalClinic'],
    '@id': 'https://backandbodydoc.com/#organization',
    name: 'Back and Body Chiropractic Center',
    url: PAGE_URL,
    telephone: '+15862071624',
    hasMap: 'https://maps.google.com/maps?cid=3971201418059877519',
    address: {
      '@type': 'PostalAddress',
      streetAddress: '55130 Van Dyke Avenue #25',
      addressLocality: 'Shelby Charter Township',
      addressRegion: 'MI',
      postalCode: '48317',
      addressCountry: 'US',
    },
    geo: { '@type': 'GeoCoordinates', latitude: 42.6994733, longitude: -83.0322461 },
    areaServed: [
      { '@type': 'City', name: 'Rochester Hills, MI' },
      { '@type': 'City', name: 'Shelby Charter Township, MI' },
    ],
    openingHoursSpecification: [
      { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'], opens: '09:00', closes: '13:00' },
      { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'], opens: '15:00', closes: '19:00' },
      { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Friday', opens: '09:00', closes: '12:00' },
    ],
  };

  const serviceNode = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Chiropractor Near Rochester Hills, MI',
    serviceType: 'Chiropractic',
    url: PAGE_URL,
    areaServed: { '@type': 'City', name: 'Rochester Hills, MI' },
    provider: { '@type': 'Chiropractor', '@id': 'https://backandbodydoc.com/#organization', name: 'Back and Body Chiropractic Center' },
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqItems.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  };

  const breadcrumbNode = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://backandbodydoc.com/' },
      { '@type': 'ListItem', position: 2, name: 'Services', item: 'https://backandbodydoc.com/#services' },
      { '@type': 'ListItem', position: 3, name: 'Chiropractor Near Rochester Hills, MI', item: PAGE_URL },
    ],
  };

  return (
    <>
      <PageHero
        aside={(
          <div className="bg-white rounded-2xl p-6 md:p-7 shadow-xl">
            <h3 className="text-xl font-bold text-teal mb-1" style={{ fontFamily: 'var(--font-heading)' }}>Claim your $67 visit</h3>
            <p className="text-sm text-text/60 mb-5">Fill this out and we&apos;ll reach out to lock in your time.</p>
            <BookingForm variant="compact" defaultService="Spinal Decompression" />
            <p className="mt-4 text-sm text-text/70">Prefer to call? <a href="tel:+15862071624" className="text-teal font-semibold">(586) 207-1624</a></p>
          </div>
        )}
        title={<>
          Chiropractor Near <span className="text-mint">Rochester Hills, MI.</span>
        </>}
        subtitle="Honest exams, spinal decompression, SoftWave therapy, and chiropractic adjustments straight east on 25 Mile Road."
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Services', href: '/#services' },
          { label: 'Rochester Hills Chiropractor' },
        ]}
      />

      <section className="py-20 bg-white">
        <div className="container">
          <ScrollReveal>
            <div className="max-w-[860px] mb-8">
              <span className="label">From Rochester Hills</span>
              <h2 className="text-[36px] md:text-[44px] text-teal" style={{ fontFamily: 'var(--font-heading)' }}>Easy Eastbound Drive From Rochester Hills</h2>
            </div>
          </ScrollReveal>
          <ScrollReveal>
            <div className="grid md:grid-cols-[1.5fr_1fr] gap-12 items-center">
              <div className="prose-custom">
                <p>Looking for a chiropractor near Rochester Hills, MI who starts with an honest exam and never pushes long-term contracts? Back and Body Chiropractic Center is at 55130 Van Dyke Avenue #25 in Shelby Charter Township, right at Van Dyke and 25 Mile Road.</p>
                <p>Dr. Bradley Krawczyk has cared for Oakland and Macomb County patients since 2011. Many Rochester Hills neighbors drive straight east on 24 Mile, 25 Mile, or Avon Road to reach us in 10 to 17 minutes.</p>
                <p>Your $67 first visit includes a talk with Dr. Brad, an exam, X-rays if needed, and your first adjustment. No long-term contracts and no pressure.</p>
                <p><strong>Address:</strong> <a href="https://maps.google.com/maps?cid=3971201418059877519" target="_blank" rel="noopener noreferrer" className="text-teal font-semibold">55130 Van Dyke Ave #25, Shelby Charter Township, MI 48317</a>. <strong>Phone:</strong> <a href="tel:+15862071624" className="text-teal font-semibold">(586) 207-1624</a>.</p>
              </div>
              <div className="h-[400px] rounded-xl overflow-hidden relative shadow-sm">
                <Image
                  src="/images/services/spinal-decompression-room.webp"
                  alt="Spinal decompression room at Back and Body Chiropractic Center near Rochester Hills, MI"
                  fill
                  sizes="(max-width: 768px) 100vw, 40vw"
                  className="object-cover"
                />
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      <section className="py-20 bg-light-gray">
        <div className="container">
          <ScrollReveal>
            <div className="max-w-[900px] mx-auto">
              <span className="label">Directions &amp; Map</span>
              <h2 className="text-[32px] md:text-[40px] text-teal mb-6" style={{ fontFamily: 'var(--font-heading)' }}>Drive Times From Rochester Hills</h2>
              <div className="overflow-x-auto bg-white rounded-xl shadow-sm p-6 mb-8">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 text-teal">
                      <th className="py-2 pr-4">Starting Point</th>
                      <th className="py-2 pr-4">Distance</th>
                      <th className="py-2 pr-4">Drive</th>
                      <th className="py-2">Route</th>
                    </tr>
                  </thead>
                  <tbody>
                    {drives.map((d) => (
                      <tr key={d.from} className="border-b border-gray-100 last:border-0">
                        <td className="py-3 pr-4 font-medium">{d.from}</td>
                        <td className="py-3 pr-4">{d.miles}</td>
                        <td className="py-3 pr-4">{d.time}</td>
                        <td className="py-3 text-text/75">{d.via}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="rounded-xl overflow-hidden shadow-sm border border-gray-200">
                <iframe
                  title="Back and Body Chiropractic Center Google Map"
                  src="https://maps.google.com/maps?cid=3971201418059877519&output=embed"
                  width="100%"
                  height="300"
                  style={{ border: 0, display: 'block' }}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      <section className="py-20 bg-white">
        <div className="container">
          <ScrollReveal>
            <div className="max-w-[860px] mb-10">
              <span className="label">Care Options</span>
              <h2 className="text-[36px] md:text-[44px] text-teal" style={{ fontFamily: 'var(--font-heading)' }}>How Our Chiropractor Near Rochester Hills, MI Helps</h2>
              <p className="text-text/75 mt-3">
                We build your plan around what your exam shows. Explore our{' '}
                <Link href="/" className="text-teal font-semibold hover:text-mint">main clinic page</Link>, our{' '}
                <Link href="/softwave-therapy-shelby-township-mi" className="text-teal font-semibold hover:text-mint">SoftWave tissue care page</Link>, or our{' '}
                <Link href="/chiropractic-utica-mi" className="text-teal font-semibold hover:text-mint">Utica chiropractic page</Link>.
              </p>
            </div>
          </ScrollReveal>
          <div className="grid md:grid-cols-3 gap-6 max-w-[1000px]">
            <Link href="/spinal-decompression-shelby-township-mi" className="block bg-light-gray rounded-xl p-7 hover:shadow-md transition-shadow group">
              <div className="w-10 h-10 rounded-lg bg-mint/10 text-mint flex items-center justify-center mb-4"><DiscIcon className="w-6 h-6" /></div>
              <h3 className="text-[17px] font-bold text-teal mb-2" style={{ fontFamily: 'var(--font-heading)' }}>Spinal Decompression Therapy</h3>
              <p className="text-sm text-text/70 leading-relaxed mb-3">Gentle, non-surgical traction for bulging discs, herniated discs, and sciatica in 15 to 20 minute sessions.</p>
              <div className="text-sm font-semibold text-mint group-hover:translate-x-1 transition-transform">Spinal Decompression &rarr;</div>
            </Link>
            <Link href="/softwave-therapy-shelby-township-mi" className="block bg-light-gray rounded-xl p-7 hover:shadow-md transition-shadow group">
              <div className="w-10 h-10 rounded-lg bg-mint/10 text-mint flex items-center justify-center mb-4"><SpineIcon className="w-6 h-6" /></div>
              <h3 className="text-[17px] font-bold text-teal mb-2" style={{ fontFamily: 'var(--font-heading)' }}>SoftWave Tissue Regeneration</h3>
              <p className="text-sm text-text/70 leading-relaxed mb-3">Sound wave care that may help stubborn shoulder, knee, elbow, or heel pain recover without injections.</p>
              <div className="text-sm font-semibold text-mint group-hover:translate-x-1 transition-transform">SoftWave Therapy &rarr;</div>
            </Link>
            <Link href="/sciatica-treatment-shelby-township-mi" className="block bg-light-gray rounded-xl p-7 hover:shadow-md transition-shadow group">
              <div className="w-10 h-10 rounded-lg bg-mint/10 text-mint flex items-center justify-center mb-4"><SciaticaIcon className="w-6 h-6" /></div>
              <h3 className="text-[17px] font-bold text-teal mb-2" style={{ fontFamily: 'var(--font-heading)' }}>Adjustments, Sciatica &amp; Massage</h3>
              <p className="text-sm text-text/70 leading-relaxed mb-3">Specific spinal adjustments, back pain treatment, sciatica care, and therapeutic massage.</p>
              <div className="text-sm font-semibold text-mint group-hover:translate-x-1 transition-transform">Sciatica Treatment &rarr;</div>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-16 bg-light-gray">
        <div className="container">
          <div className="grid md:grid-cols-2 gap-10 max-w-[1000px] mx-auto">
            <ScrollReveal>
              <div>
                <span className="label">Safety First</span>
                <h2 className="text-[28px] md:text-[34px] text-teal mb-4" style={{ fontFamily: 'var(--font-heading)' }}>Urgent Care Red Flags</h2>
                <p className="text-[15px] text-text/80 leading-relaxed">
                  Seek immediate medical care or call 911 if you have sudden loss of bowel or bladder control, severe leg weakness, saddle numbness, chest pain, or a major crash injury.
                </p>
              </div>
            </ScrollReveal>
            <ScrollReveal>
              <div>
                <span className="label">Hours</span>
                <h2 className="text-[28px] md:text-[34px] text-teal mb-4" style={{ fontFamily: 'var(--font-heading)' }}>Evening Hours Mon to Thu</h2>
                <ul className="text-[15px] text-text/80 leading-relaxed list-none p-0 space-y-1">
                  <li>Mon to Thu: 9am to 1pm, 3pm to 7pm</li>
                  <li>Fri: 9am to 12pm</li>
                  <li>Sat and Sun: Closed</li>
                </ul>
                <p className="text-sm text-text/70 mt-4">Call <a href="tel:+15862071624" className="text-teal font-semibold">(586) 207-1624</a> or book online to claim your $67 first visit.</p>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      <ConversionCTA line1="Rochester Hills back and disc pain, checked honestly." anchor="Claim your $67 exam." withForm={false} />

      <section className="py-20 bg-light-gray">
        <div className="container">
          <ScrollReveal>
            <div className="text-center mb-12">
              <span className="label">FAQ</span>
              <h2 className="text-[36px] md:text-[44px] text-teal" style={{ fontFamily: 'var(--font-heading)' }}>
                <span className="font-normal">Rochester Hills patient </span><span className="font-extrabold">questions.</span>
              </h2>
            </div>
          </ScrollReveal>
          <FAQAccordion items={faqItems} withSchema={false} />
        </div>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(businessSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceNode) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbNode) }} />
    </>
  );
}
