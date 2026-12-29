import { useState, type SyntheticEvent } from 'react';
import {
  BookOpen,
  Briefcase,
  Building2,
  Bus,
  GraduationCap,
  HeartPulse,
  Landmark,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import type { BdEssentialLink, BdLinkCategory } from '../data/bdLinks';

import govEmblemImg from '../assets/images/bd/bd_gov_emblem.png';
import nationalPortalImg from '../assets/images/bd/bd_national_portal_full.jpg';
import mygovImg from '../assets/images/bd/bd_mygov.jpg';
import landImg from '../assets/images/bd/bd_land.jpg';
import railwayImg from '../assets/images/bd/bd_railway.jpg';
import teletalkJobsImg from '../assets/images/bd/bd_teletalk_alljobs.jpg';
import bdjobsImg from '../assets/images/bd/bd_bdjobs.jpg';
import freelancerImg from '../assets/images/bd/bd_freelancer.jpg';
import nagadImg from '../assets/images/bd/bd_nagad.jpg';
import shohozImg from '../assets/images/bd/bd_shohoz.jpg';
import prothomAloImg from '../assets/images/bd/bd_prothomalo.jpg';
import avroImg from '../assets/images/bd/bd_avro.jpg';
import bcbImg from '../assets/images/bd/bd_bcb.jpg';
import freeProgBooksImg from '../assets/images/bd/bd_free_prog_books.jpg';
import openStaxImg from '../assets/images/bd/bd_openstax.jpg';
import dmtclImg from '../assets/images/bd/bd_dmtcl.jpg';
import brtcImg from '../assets/images/bd/bd_brtc.jpg';
import fireServiceImg from '../assets/images/bd/bd_fireservice.jpg';
import dghsImg from '../assets/images/bd/bd_dghs.jpg';
import bpscImg from '../assets/images/bd/bd_bpsc.jpg';
import banglaAcademyImg from '../assets/images/bd/bd_banglaacademy.jpg';
import btebImg from '../assets/images/bd/bd_bteb.jpg';
import dpdcImg from '../assets/images/bd/bd_dpdc.jpg';
import dncrpImg from '../assets/images/bd/bd_dncrp.jpg';
import muktopaathImg from '../assets/images/bd/bd_muktopaath.jpg';
import eduResultImg from '../assets/images/bd/bd_eduresult.jpg';
import dwasaImg from '../assets/images/bd/bd_dwasa.jpg';
import islamicImg from '../assets/images/bd/bd_islamic.jpg';
import ntrcaImg from '../assets/images/bd/bd_ntrca.jpg';
import bdlawsImg from '../assets/images/bd/bd_bdlaws.jpg';
import dpeImg from '../assets/images/bd/bd_dpe.jpg';
import boeslImg from '../assets/images/bd/bd_boesl.jpg';
import brebImg from '../assets/images/bd/bd_breb.jpg';
import rjscImg from '../assets/images/bd/bd_rjsc.jpg';
import titasImg from '../assets/images/bd/bd_titas.jpg';
import bouImg from '../assets/images/bd/bd_bou.jpg';
import openLibraryImg from '../assets/images/bd/bd_openlibrary.jpg';
import archiveImg from '../assets/images/bd/bd_archive.jpg';
import khanImg from '../assets/images/bd/bd_khan.jpg';

import amiprobashiLogo from '../assets/images/bd/amiprobashi_logo.png';
import bmdLogo from '../assets/images/bd/bmd_logo.jpg';
import dictLogo from '../assets/images/bd/dict_logo.png';
import gutenbergLogo from '../assets/images/bd/gutenberg_logo.png';
import quantumLogo from '../assets/images/bd/quantum_logo.png';

/**
 * Real official website banners & live screenshots bundled locally.
 * Rendered completely unobstructed (no overlay pills blocking text/logos).
 */
const LOCAL_BANNER_BY_ID: Record<
  string,
  { src: string; fit: 'cover' | 'contain'; pos: 'top' | 'center'; bg?: string }
> = {
  'bd-national-portal': { src: nationalPortalImg, fit: 'cover', pos: 'center', bg: 'bg-[#f4efe6]' },
  'bd-mygov': { src: mygovImg, fit: 'cover', pos: 'top' },
  'bd-land': { src: landImg, fit: 'cover', pos: 'top' },
  'bd-railway': { src: railwayImg, fit: 'cover', pos: 'center', bg: 'bg-white' },
  'bd-teletalk-alljobs': { src: teletalkJobsImg, fit: 'cover', pos: 'top', bg: 'bg-white' },
  'bd-bdjobs': { src: bdjobsImg, fit: 'cover', pos: 'top', bg: 'bg-white' },
  'bd-freelancer': { src: freelancerImg, fit: 'cover', pos: 'center' },
  'bd-nagad': { src: nagadImg, fit: 'cover', pos: 'center', bg: 'bg-white' },
  'bd-shohoz': { src: shohozImg, fit: 'cover', pos: 'center', bg: 'bg-white' },
  'bd-prothomalo': { src: prothomAloImg, fit: 'cover', pos: 'center', bg: 'bg-white' },
  'bd-avro': { src: avroImg, fit: 'cover', pos: 'center' },
  'bd-bcb-cricket': { src: bcbImg, fit: 'cover', pos: 'center', bg: 'bg-white' },
  'bd-free-prog-books': { src: freeProgBooksImg, fit: 'cover', pos: 'center', bg: 'bg-white' },
  'bd-openstax': { src: openStaxImg, fit: 'cover', pos: 'center' },
  'bd-metro': { src: dmtclImg, fit: 'cover', pos: 'top' },
  'bd-brtc': { src: brtcImg, fit: 'cover', pos: 'top' },
  'bd-fireservice': { src: fireServiceImg, fit: 'cover', pos: 'top' },
  'bd-dghs': { src: dghsImg, fit: 'cover', pos: 'top' },
  'bd-bpsc': { src: bpscImg, fit: 'cover', pos: 'top' },
  'bd-bangla-academy': { src: banglaAcademyImg, fit: 'cover', pos: 'top' },
  'bd-bteb': { src: btebImg, fit: 'cover', pos: 'top' },
  'bd-dpdc': { src: dpdcImg, fit: 'cover', pos: 'top' },
  'bd-dncrp': { src: dncrpImg, fit: 'cover', pos: 'top' },
  'bd-muktopaath': { src: muktopaathImg, fit: 'cover', pos: 'top' },
  'bd-board-results': { src: eduResultImg, fit: 'cover', pos: 'top', bg: 'bg-white' },
  'bd-eboardresults': { src: eduResultImg, fit: 'cover', pos: 'top', bg: 'bg-white' },
  'bd-dwasa': { src: dwasaImg, fit: 'cover', pos: 'top' },
  'bd-islamic-foundation': { src: islamicImg, fit: 'cover', pos: 'top' },
  'bd-ntrca': { src: ntrcaImg, fit: 'cover', pos: 'top' },
  'bd-laws': { src: bdlawsImg, fit: 'cover', pos: 'top' },
  'bd-dpe': { src: dpeImg, fit: 'cover', pos: 'top' },
  'bd-boesl': { src: boeslImg, fit: 'cover', pos: 'top' },
  'bd-breb': { src: brebImg, fit: 'cover', pos: 'top' },
  'bd-rjsc': { src: rjscImg, fit: 'cover', pos: 'top' },
  'bd-titas': { src: titasImg, fit: 'cover', pos: 'top' },
  'bd-bou': { src: bouImg, fit: 'cover', pos: 'top', bg: 'bg-white' },
  'bd-openlibrary': { src: openLibraryImg, fit: 'cover', pos: 'top' },
  'bd-archive-books': { src: archiveImg, fit: 'cover', pos: 'top' },
  'bd-khan-bangla': { src: khanImg, fit: 'cover', pos: 'top', bg: 'bg-white' },
};

const LOCAL_LOGO_BY_ID: Record<string, string> = {
  'bd-amiprobashi': amiprobashiLogo,
  'bd-bmd': bmdLogo,
  'bd-dictionary': dictLogo,
  'bd-gutenberg': gutenbergLogo,
  'bd-quantum-blood': quantumLogo,
};

/**
 * Brand header palettes for portals without a direct screenshot
 * (e.g. Cloudflare-protected or maintenance-mode websites).
 */
const BRAND_BANNER_THEME: Record<string, { bar: string; accent: string; tag: string }> = {
  'bd-bkash': { bar: 'from-[#E2136E] to-[#B80B56]', accent: 'bg-pink-400/30', tag: 'MFS • ২৪/৭' },
  'bd-rocket': { bar: 'from-[#7A1FA2] to-[#51106E]', accent: 'bg-purple-300/30', tag: 'DBBL Rocket' },
  'bd-upay': { bar: 'from-[#005BAC] to-[#003F7D]', accent: 'bg-sky-300/30', tag: 'UCB Fintech' },
  'bd-gp': { bar: 'from-[#0089CF] to-[#005B8F]', accent: 'bg-cyan-300/30', tag: '4G / 5G Network' },
  'bd-robi': { bar: 'from-[#D71920] to-[#9E0E14]', accent: 'bg-red-300/30', tag: 'Telecom' },
  'bd-banglalink': { bar: 'from-[#F37021] to-[#C8530E]', accent: 'bg-orange-200/30', tag: 'Telecom' },
  'bd-teletalk': { bar: 'from-[#0E7A3A] to-[#085426]', accent: 'bg-emerald-300/30', tag: 'সরকারি টেলিকম' },
  'bd-biman': { bar: 'from-[#B91C1C] to-[#7F1D1D]', accent: 'bg-amber-300/30', tag: 'জাতীয় এয়ারলাইন্স' },
  'bd-dailystar': { bar: 'from-[#0F3D6E] to-[#082442]', accent: 'bg-sky-300/30', tag: 'English Daily' },
  'bd-10ms': { bar: 'from-[#C81E1E] to-[#881337]', accent: 'bg-rose-300/30', tag: 'EdTech Platform' },
};

/**
 * Domains where Google's favicon service returns 404 or a blurry/placeholder icon.
 */
const SKIP_FAVICON_HOSTS = new Set<string>([
  'mygov.bd',
  'dlrms.land.gov.bd',
  'services.nidw.gov.bd',
  'bdris.gov.bd',
  'etaxnbr.gov.bd',
  'pcc.police.gov.bd',
  'nhd.gov.bd',
  'educationboardresults.gov.bd',
  'eboardresults.com',
  'bkash.com',
  'dutchbanglabank.com',
  'desco.org.bd',
  'grameenphone.com',
  'surokkha.gov.bd',
  'visa.gov.bd',
  'forms.portal.gov.bd',
  'admission.eis.du.ac.bd',
  'gstadmission.ac.bd',
  'erecruitment.bb.org.bd',
  'echallan.gov.bd',
  'titasgas.org.bd',
  'infokosh.gov.bd',
]);

const CATEGORY_THEME: Record<
  BdLinkCategory,
  { bar: string; accent: string; Icon: typeof Building2 }
> = {
  Emergency: {
    bar: 'from-rose-700 to-rose-900',
    accent: 'bg-rose-400/25',
    Icon: ShieldAlert,
  },
  'Govt & NID': {
    bar: 'from-emerald-700 to-emerald-900',
    accent: 'bg-emerald-400/25',
    Icon: Landmark,
  },
  Education: {
    bar: 'from-sky-700 to-blue-900',
    accent: 'bg-sky-400/25',
    Icon: GraduationCap,
  },
  Jobs: {
    bar: 'from-violet-700 to-indigo-900',
    accent: 'bg-violet-400/25',
    Icon: Briefcase,
  },
  Transport: {
    bar: 'from-amber-600 to-orange-800',
    accent: 'bg-amber-300/25',
    Icon: Bus,
  },
  'Banking & Utility': {
    bar: 'from-teal-700 to-emerald-900',
    accent: 'bg-teal-300/25',
    Icon: Building2,
  },
  'News & Health': {
    bar: 'from-cyan-700 to-teal-900',
    accent: 'bg-cyan-300/25',
    Icon: HeartPulse,
  },
  'Daily & Bangla Tools': {
    bar: 'from-emerald-600 to-teal-800',
    accent: 'bg-emerald-300/25',
    Icon: Wrench,
  },
  'PDF Books & Study': {
    bar: 'from-indigo-700 to-slate-900',
    accent: 'bg-indigo-400/25',
    Icon: BookOpen,
  },
};

export function getPortalHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function isBdGovPortal(url: string, category: BdLinkCategory): boolean {
  const host = getPortalHostname(url);
  return (
    host.endsWith('.gov.bd') ||
    host === 'mygov.bd' ||
    (host === 'dwasa.org.bd' && category === 'Banking & Utility') ||
    category === 'Govt & NID'
  );
}

interface BdLinkImageProps {
  link: BdEssentialLink;
}

export function BdLinkImage({ link }: BdLinkImageProps) {
  const hostname = getPortalHostname(link.url);
  const banner = LOCAL_BANNER_BY_ID[link.id];
  const logoSrc = LOCAL_LOGO_BY_ID[link.id];
  const govSite = isBdGovPortal(link.url, link.category);
  const categoryTheme = CATEGORY_THEME[link.category];
  const brandTheme = BRAND_BANNER_THEME[link.id];
  const CategoryIcon = categoryTheme.Icon;

  const [faviconFailed, setFaviconFailed] = useState(false);

  const handleFaviconLoad = (e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.naturalWidth <= 16 && img.naturalHeight <= 16) {
      setFaviconFailed(true);
    }
  };

  if (banner) {
    return (
      <div
        className={`relative aspect-[16/9] w-full overflow-hidden border-b border-slate-200/80 ${
          banner.bg || 'bg-slate-100'
        }`}
      >
        <img
          src={banner.src}
          alt={`${link.title} ওয়েবসাইটের ব্যানার`}
          loading="lazy"
          className={`h-full w-full ${
            banner.fit === 'contain' ? 'object-contain' : 'object-cover'
          } ${
            banner.pos === 'top' ? 'object-top' : 'object-center'
          } transition-transform duration-300 group-hover:scale-[1.03]`}
        />
      </div>
    );
  }

  const useLocalLogo = Boolean(logoSrc);
  const canTryFavicon = Boolean(hostname) && !SKIP_FAVICON_HOSTS.has(hostname);
  const faviconUrl = canTryFavicon
    ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=128`
    : '';

  const barGradient = brandTheme?.bar || (govSite ? 'from-[#006A4E] to-[#004632]' : categoryTheme.bar);
  const subtitleText =
    brandTheme?.tag || (govSite ? 'গণপ্রজাতন্ত্রী বাংলাদেশ সরকার' : link.badge);

  return (
    <div
      className={`relative aspect-[16/9] w-full overflow-hidden border-b border-slate-200/80 bg-gradient-to-br ${barGradient} flex flex-col justify-between p-3.5 text-white`}
    >
      {/* Subtle geometric accent mimicking official portal header bar */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full ${
          brandTheme?.accent || categoryTheme.accent
        } blur-md`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-white/20"
      />

      {/* Top mini portal chrome bar */}
      <div className="relative flex items-center justify-between gap-2 text-[10px] font-medium text-white/90">
        <span className="truncate font-mono bg-black/20 px-2 py-0.5 rounded-md">
          {hostname}
        </span>
        {govSite && (
          <span className="inline-flex items-center gap-1 rounded-md bg-white/15 px-1.5 py-0.5 text-[9px] font-bold tracking-wide shrink-0">
            BD GOV
          </span>
        )}
      </div>

      {/* Main emblem / logo + title */}
      <div className="relative flex items-center gap-3 my-auto pt-1">
        <div className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-xl bg-white shadow-md p-1.5 shrink-0 overflow-hidden">
          {useLocalLogo ? (
            <img
              src={logoSrc}
              alt={`${link.title} লোগো`}
              loading="lazy"
              className="h-full w-full object-contain"
            />
          ) : !faviconFailed && faviconUrl ? (
            <img
              src={faviconUrl}
              alt={`${link.title} লোগো`}
              loading="lazy"
              onLoad={handleFaviconLoad}
              onError={() => setFaviconFailed(true)}
              className="h-full w-full object-contain"
            />
          ) : govSite ? (
            <img
              src={govEmblemImg}
              alt="গণপ্রজাতন্ত্রী বাংলাদেশ সরকার প্রতীক"
              loading="lazy"
              className="h-full w-full object-contain"
            />
          ) : (
            <CategoryIcon className="h-6 w-6 text-slate-700" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0">
          <div className="font-display text-sm font-extrabold leading-snug text-white line-clamp-2 drop-shadow-sm">
            {link.title}
          </div>
          <div className="text-[10px] text-white/85 truncate mt-0.5">
            {subtitleText}
          </div>
        </div>
      </div>
    </div>
  );
}
