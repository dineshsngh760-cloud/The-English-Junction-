import React, { useState } from 'react';
import { APIProvider, Map as GoogleMap, AdvancedMarker, InfoWindow, useAdvancedMarkerRef } from '@vis.gl/react-google-maps';
import { Clock, ExternalLink, Instagram, MapPin, MessageCircle, Navigation, Phone } from 'lucide-react';
import { ContactSettings } from '../types/site';
import { cleanPhoneDigits, sanitizeHref } from '../utils/siteLogic';
import { Reveal } from './ui/MotionPrimitives';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

function InstituteMap({ contact, center }: { contact: ContactSettings; center: { lat: number; lng: number } }) {
  const [infoOpen, setInfoOpen] = useState(true);
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <GoogleMap
      key={`${center.lat},${center.lng}`}
      defaultCenter={center}
      defaultZoom={16}
      mapId="DEMO_MAP_ID"
      colorScheme="DARK"
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      gestureHandling="cooperative"
      className="w-full h-full"
    >
      <AdvancedMarker
        ref={markerRef}
        position={center}
        title={contact.instituteName}
        onClick={() => setInfoOpen((prev) => !prev)}
      />
      {infoOpen && (
        <InfoWindow
          anchor={marker}
          onCloseClick={() => setInfoOpen(false)}
        >
          <div className="p-1 max-w-[230px]">
            <p className="font-heading text-[14px] font-bold text-[#101B36]">
              {contact.instituteName}
            </p>
            <p className="mt-1 text-[12px] text-[#17233D]/78 leading-snug">
              Zone-2, Maharana Pratap Nagar, Bhopal – 462011
            </p>
            <a
              href={sanitizeHref(contact.googleMapsUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-[#315EF6] hover:underline"
            >
              <span>Open in Google Maps</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </InfoWindow>
      )}
    </GoogleMap>
  );
}

export function ContactSection({ contact }: { contact: ContactSettings }) {
  const telDigits = cleanPhoneDigits(contact.phone);
  const waDigits = cleanPhoneDigits(contact.whatsapp);
  const center = { lat: contact.lat || 23.2332, lng: contact.lng || 77.4343 };

  return (
    <section id="contact" className="py-20 md:py-24 bg-[#0B1222] border-y border-white/[0.06]">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8">
        <Reveal>
          <div className="max-w-[58ch] mb-12">
            <p className="text-[12.5px] font-semibold uppercase tracking-[0.14em] text-[#F5B951] mb-3">
              Contact &amp; Location
            </p>
            <h2 className="font-heading text-[32px] md:text-[40px] font-bold tracking-[-0.02em] leading-[1.12] text-white">
              {contact.heading}
            </h2>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Contact Details Card */}
          <Reveal className="lg:col-span-5 flex">
            <div className="w-full bg-[#0F182B] border border-white/10 rounded-[22px] p-7 md:p-8 flex flex-col justify-between">
              <div className="space-y-6">
                <div>
                  <h3 className="font-heading text-[20px] font-bold text-white">
                    {contact.instituteName}
                  </h3>
                  <div className="mt-3 flex items-start gap-3 text-[14.5px] leading-relaxed text-[#C9D6EC] whitespace-pre-line">
                    <MapPin className="w-5 h-5 text-[#F5B951] shrink-0 mt-0.5" />
                    <span>{contact.address}</span>
                  </div>
                  {contact.verificationNotice && (
                    <p className="mt-2.5 ml-8 text-[12px] text-[#7D91B5]">
                      {contact.verificationNotice}
                    </p>
                  )}
                </div>

                <div className="space-y-3.5 pt-5 border-t border-white/10 text-[14.5px]">
                  <div className="flex items-center gap-3">
                    <Phone className="w-4 h-4 text-[#F5B951] shrink-0" />
                    <a
                      href={`tel:+91${telDigits.slice(-10)}`}
                      className="font-mono-tabular font-semibold text-white hover:text-[#F5B951]"
                    >
                      {contact.phone}
                    </a>
                  </div>

                  <div className="flex items-center gap-3">
                    <MessageCircle className="w-4 h-4 text-[#F5B951] shrink-0" />
                    <a
                      href={`https://wa.me/${waDigits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono-tabular font-semibold text-white hover:text-[#F5B951]"
                    >
                      +{waDigits} (WhatsApp)
                    </a>
                  </div>

                  <div className="flex items-center gap-3">
                    <Instagram className="w-4 h-4 text-[#F5B951] shrink-0" />
                    <a
                      href={sanitizeHref(contact.instagramUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-white hover:text-[#F5B951]"
                    >
                      {contact.instagramHandle}
                    </a>
                  </div>

                  <div className="flex items-start gap-3">
                    <Clock className="w-4 h-4 text-[#F5B951] shrink-0 mt-0.5" />
                    <span className="text-[#9FB0CC]">{contact.businessHours}</span>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-2 gap-2.5">
                <a
                  href={`tel:+91${telDigits.slice(-10)}`}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#16233D] border border-white/12 text-white text-[13.5px] font-semibold hover:bg-[#1E2E50] transition-colors whitespace-nowrap"
                >
                  <Phone className="w-4 h-4 text-[#F5B951]" />
                  <span>Call Now</span>
                </a>
                <a
                  href={`https://wa.me/${waDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#4B7BFF] text-white text-[13.5px] font-semibold hover:bg-[#5E8BFF] transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp Now</span>
                </a>
                <a
                  href={sanitizeHref(contact.googleMapsUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="col-span-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[10px] border border-white/15 text-[#E3EBF8] text-[13.5px] font-semibold hover:border-[#F5B951]/60 hover:text-[#FFE3A6] transition-colors whitespace-nowrap"
                >
                  <Navigation className="w-4 h-4 text-[#F5B951]" />
                  <span>Get Directions on Google Maps</span>
                </a>
              </div>
            </div>
          </Reveal>

          {/* Interactive Dark Google Map */}
          <Reveal delay={0.08} className="lg:col-span-7 flex">
            <div className="w-full min-h-[380px] rounded-[22px] overflow-hidden border border-white/12 bg-[#070B14] relative shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
              {MAPS_API_KEY ? (
                <APIProvider apiKey={MAPS_API_KEY} language="en" region="IN">
                  <div className="w-full h-[380px] lg:h-full min-h-[380px]">
                    <InstituteMap contact={contact} center={center} />
                  </div>
                </APIProvider>
              ) : (
                <div className="w-full h-full min-h-[380px] flex flex-col items-center justify-center p-8 text-center bg-[#0F182B]">
                  <MapPin className="w-9 h-9 text-[#F5B951] mb-3" />
                  <p className="font-heading text-[18px] font-semibold text-white">
                    M.P. Nagar, Zone-2, Bhopal
                  </p>
                  <p className="mt-2 text-[14px] text-[#9FB0CC] max-w-[40ch]">
                    Interactive Google Map loads when a Google Maps key is active. Use the button below to view directions directly.
                  </p>
                  <a
                    href={sanitizeHref(contact.googleMapsUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-[10px] bg-[#4B7BFF] text-white text-[14px] font-semibold hover:bg-[#5E8BFF]"
                  >
                    <Navigation className="w-4 h-4" />
                    <span>Open Directions in Google Maps</span>
                  </a>
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
