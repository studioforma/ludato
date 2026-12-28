'use client';

import { useState } from 'react';
import { trackLeadThen } from '@/lib/analytics';
import { LEAD_SOURCES, LEAD_SOURCE_LABEL } from '@/lib/leadSource';
import { readLeadOrigin } from '@/lib/leadOrigin';

// On /kontakt the section heading is the page H1; on the homepage it stays an H2.
// The Google Ads landing pages use the same form with formOnly (no heading,
// contact pills or map, the LP has its own) and variant="light" (light page).
// quote turns it into the quote form (LP Autoservis): phone and "ŠPZ alebo VIN"
// required, email optional, sent as formType 'quote'. The plate or VIN goes only
// into the email, never into the lead statistics sheet.
// ownerPhone (only /kontakt) adds the owner's number as plain text: no tel:
// link, so the Ads call swap and the phone-click conversion never touch it.
// Defaults keep the homepage and /kontakt exactly as they are.
export default function ContactSection({
    asPageHeading = false,
    variant = 'dark',
    formOnly = false,
    quote = false,
    ownerPhone = false,
}: {
    asPageHeading?: boolean;
    variant?: 'dark' | 'light';
    formOnly?: boolean;
    quote?: boolean;
    ownerPhone?: boolean;
}) {
    const Heading = asPageHeading ? 'h1' : 'h2';
    const light = variant === 'light';
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        message: '',
        source: '',
        plate: '',
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');


    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: name === 'plate' ? value.toUpperCase() : value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setError('');
        try {
            const response = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({
                    name: formData.name,
                    email: formData.email,
                    phone: formData.phone,
                    message: formData.message,
                    source: formData.source || undefined,
                    subject: quote
                        ? `Nová žiadosť o cenovú ponuku od ${formData.name} – LUDATO Cars Services`
                        : `Nová správa od ${formData.name} – LUDATO Cars Services`,
                    formType: quote ? 'quote' : 'contact',
                    plate: quote ? formData.plate : undefined,
                    // Statistics only (no personal data), see lib/leadStats.ts.
                    stranka: window.location.pathname,
                    zdroj: readLeadOrigin(),
                }),
            });
            const result = await response.json();
            if (result.success) {
                trackLeadThen('kontakt', () => {
                    window.location.href = '/dakujeme';
                });
            } else {
                setError('Nastala chyba. Skúste to prosím znova.');
            }
        } catch {
            setError('Nastala chyba. Skúste to prosím znova.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const inputClass = light
        ? 'w-full bg-white border border-black/20 hover:border-[#E31C25]/50 focus:border-[#E31C25] focus:outline-none text-[#1D1D1B] placeholder-[#1D1D1B]/45 px-4 py-3 rounded-sm text-sm transition-colors duration-300'
        : 'w-full bg-white/5 border border-white/10 hover:border-[#E31C25]/40 focus:border-[#E31C25] focus:outline-none text-white placeholder-white/30 px-4 py-3 rounded-sm text-sm transition-colors duration-300';
    const labelClass = `block ${light ? 'text-[#1D1D1B]/75' : 'text-white/60'} text-xs tracking-widest uppercase mb-2`;

    const form = (
        <form
            onSubmit={handleSubmit}
            className="space-y-4"
            style={{ fontFamily: 'var(--font-inter)' }}
        >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label className={labelClass} style={{ fontFamily: 'var(--font-montserrat)' }}>
                        Meno *
                    </label>
                    <input type="text" name="name" required value={formData.name} onChange={handleChange} placeholder="Vaše meno" className={inputClass} />
                </div>
                <div>
                    <label className={labelClass} style={{ fontFamily: 'var(--font-montserrat)' }}>
                        {quote ? 'Telefón *' : 'Telefón'}
                    </label>
                    <input type="tel" name="phone" required={quote} value={formData.phone} onChange={handleChange} placeholder="+421 9XX XXX XXX" className={inputClass} />
                </div>
            </div>
            <div>
                <label className={labelClass} style={{ fontFamily: 'var(--font-montserrat)' }}>
                    {quote ? 'Email' : 'Email *'}
                </label>
                <input type="email" name="email" required={!quote} value={formData.email} onChange={handleChange} placeholder="vas@email.sk" className={inputClass} />
            </div>
            {quote && (
                <div>
                    <label htmlFor="kontakt-spz" className={labelClass} style={{ fontFamily: 'var(--font-montserrat)' }}>
                        ŠPZ alebo VIN *
                    </label>
                    <input id="kontakt-spz" type="text" name="plate" required maxLength={25} autoComplete="off" value={formData.plate} onChange={handleChange} placeholder="BA123AB alebo VIN" className={inputClass} />
                </div>
            )}
            <div>
                <label className={labelClass} style={{ fontFamily: 'var(--font-montserrat)' }}>
                    Správa *
                </label>
                <textarea name="message" required rows={5} value={formData.message} onChange={handleChange} placeholder={quote ? 'Opíšte, čo treba na aute urobiť' : 'Opíšte váš problém alebo otázku...'} className={`${inputClass} resize-none`} />
            </div>
            <div>
                <label htmlFor="kontakt-zdroj" className={labelClass} style={{ fontFamily: 'var(--font-montserrat)' }}>
                    {LEAD_SOURCE_LABEL} <span className="normal-case tracking-normal">(nepovinné)</span>
                </label>
                <select id="kontakt-zdroj" name="source" value={formData.source} onChange={handleChange} className={`${inputClass} [&_option]:text-[#1D1D1B]`}>
                    <option value="">Vyberte možnosť</option>
                    {LEAD_SOURCES.map((s) => (
                        <option key={s} value={s}>
                            {s}
                        </option>
                    ))}
                </select>
            </div>
            {error && <p className="text-[#E31C25] text-sm">{error}</p>}
            <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-[#E31C25] hover:bg-[#c0151d] disabled:opacity-60 text-white font-black py-4 rounded-sm tracking-widest uppercase text-sm transition-all duration-300 hover:shadow-lg hover:shadow-[#E31C25]/40 hover:-translate-y-0.5 group relative overflow-hidden"
                style={{ fontFamily: 'var(--font-montserrat)' }}
            >
                <span className="relative z-10">{isSubmitting ? 'Odosiela sa...' : 'ODOSLAŤ SPRÁVU'}</span>
                <span className="absolute inset-0 bg-white/10 translate-x-full group-hover:translate-x-0 transition-transform duration-300 skew-x-12" />
            </button>
            <p className={`${light ? 'text-[#1D1D1B]/65' : 'text-white/30'} text-xs text-center`} style={{ fontFamily: 'var(--font-inter)' }}>
                * Povinné polia. Vaše údaje sú v bezpečí.
            </p>
        </form>
    );

    if (formOnly) return form;

    return (
        <section id="kontakt" className="bg-[#111111] py-24 lg:py-32">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Header */}
                <div
                    className="text-center mb-16"
                >
                    <p
                        className="text-[#FF5A60] text-xs tracking-[0.4em] uppercase mb-4 font-semibold"
                        style={{ fontFamily: 'var(--font-montserrat)' }}
                    >
                        <span className="font-black">//</span> Sme tu pre vás
                    </p>
                    <Heading
                        className="uppercase text-4xl md:text-5xl font-black text-white mb-4"
                        style={{ fontFamily: 'var(--font-montserrat)' }}
                    >
                        Kontaktujte <span className="text-[#E31C25]">nás</span>
                    </Heading>
                    <p
                        className="text-white/50 max-w-lg mx-auto"
                        style={{ fontFamily: 'var(--font-inter)' }}
                    >
                        Napíšte nám správu alebo si dohodte termín. Ozveme sa vám do 48 hodín.
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                    {/* Form */}
                    <div>
                        {form}
                    </div>

                    {/* Map & Info */}
                    <div
                        className="space-y-6"
                    >
                        {/* Contact info pills */}
                        <div className="grid grid-cols-1 gap-3">
                            {[
                                {
                                    icon: (
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                        </svg>
                                    ),
                                    label: 'Adresa servisu',
                                    value: 'Odborárska 52, 831 02 Bratislava',
                                },
                                {
                                    icon: (
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                        </svg>
                                    ),
                                    label: 'Telefón',
                                    value: '0944 763 725',
                                    href: 'tel:+421944763725',
                                },
                                ...(ownerPhone
                                    ? [
                                          {
                                              icon: (
                                                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                                  </svg>
                                              ),
                                              label: 'Majiteľ',
                                              value: '0944 236 257',
                                          },
                                      ]
                                    : []),
                                {
                                    icon: (
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                    ),
                                    label: 'Otváracie hodiny',
                                    value: 'Pondelok–Štvrtok 8:00–17:00 | Piatok 7:00–16:00 | Sobota – Nedeľa zatvorené',
                                },
                            ].map((item) => (
                                <div key={item.label} className="flex items-start gap-4 bg-white/5 border border-white/10 rounded-sm p-4">
                                    <div className="text-[#E31C25] flex-shrink-0 mt-0.5">{item.icon}</div>
                                    <div>
                                        <div className="text-white/40 text-xs uppercase tracking-widest mb-0.5" style={{ fontFamily: 'var(--font-montserrat)' }}>{item.label}</div>
                                        {item.href ? (
                                            <a href={item.href} className="text-white text-sm hover:text-[#E31C25] transition-colors" style={{ fontFamily: 'var(--font-inter)' }}>{item.value}</a>
                                        ) : (
                                            <div className="text-white text-sm" style={{ fontFamily: 'var(--font-inter)' }}>{item.value}</div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Google Map embed, correct location, no fake overlay pin */}
                        <div className="rounded-sm overflow-hidden border border-white/10 h-64">
                            <iframe
                                src="https://maps.google.com/maps?q=Ludato+Family+Autoservis,Odbor%C3%A1rska%2052,%20831%2002%20Bratislava&t=&z=16&ie=UTF8&iwloc=&output=embed"
                                width="100%"
                                height="100%"
                                style={{ border: 0, filter: 'grayscale(60%) contrast(110%)' }}
                                allowFullScreen
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                                title="LUDATO FAMILY Cars Services a pneuservis – Odborárska 52, Bratislava"
                            />
                        </div>

                        {/* Direct link */}
                        <a
                            href="https://maps.app.goo.gl/xaKkcTPLukbzixYB6"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 text-[#E31C25] hover:text-white text-sm font-semibold tracking-wide transition-colors duration-300"
                            style={{ fontFamily: 'var(--font-montserrat)' }}
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                            </svg>
                            Otvoriť v Google Mapách
                        </a>
                    </div>
                </div>
            </div>
        </section>
    );
}
