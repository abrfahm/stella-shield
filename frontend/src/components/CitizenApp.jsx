import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileCheck2,
  Flag,
  Home,
  LayoutGrid,
  Link2,
  Phone,
  ReceiptText,
  Scale,
  Search,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  AiScannerNavIcon,
  AppealScaleBannerGraphic,
  LaserScanBannerGraphic,
  LinkCheckIcon,
  LinkShieldBannerGraphic,
  ReceiptRedactBannerGraphic,
  ReportFraudIcon,
  ScamSmsIcon,
  VerifyPayIcon,
} from './BrandIcons';

const SCAM_PRESETS = [
  {
    label: 'Banglish Zero-Day SMS',
    sender: '01911000999',
    text: 'Sir apnar bKash account block hobe. Verify OTP now at bkash-verify-bd.xyz',
  },
  {
    label: 'Bangla Customer Care',
    sender: '01711000891',
    text: 'বিকাশ কাস্টমার কেয়ার অফিস থেকে বলছি, আপনার অ্যাকাউন্ট বন্ধ হয়ে যাবে। এখনি bkash-verify-bd.xyz লিংকে গিয়ে ওটিপি ও পিন দিন।',
  },
  {
    label: 'Telegram Task Lure',
    sender: '01311000610',
    text: 'Earn BDT 4,000 daily from home reviewing tasks! Pay BDT 1,000 activation fee and verify KYC at nagad-kyc-unlock.top',
  },
  {
    label: 'Safe Family Transfer',
    sender: '01811000204',
    text: 'Dosto ajker dinner er bill 650 tk tor bkash e pathay disi check koris.',
  },
];

function renderHighlightedText(text, spans = []) {
  if (!text) return null;
  if (!spans || spans.length === 0) return <span>{text}</span>;

  const escaped = spans
    .filter((s) => s && s.trim().length > 1)
    .sort((a, b) => b.length - a.length)
    .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

  if (escaped.length === 0) return <span>{text}</span>;
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);

  return parts.map((part, idx) => {
    const isHit = spans.some((s) => s.toLowerCase() === part.toLowerCase());
    if (isHit) {
      return (
        <span
          key={idx}
          className="inline-block px-1.5 py-0.5 mx-0.5 rounded bg-crimson/10 text-crimson font-semibold border-b-2 border-crimson"
        >
          {part}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function getBadgeStyle(level) {
  switch (level) {
    case 'RED':
      return 'bg-crimson text-white';
    case 'ORANGE':
      return 'bg-amber-600 text-white';
    case 'YELLOW':
      return 'bg-zinc-800 text-white';
    default:
      return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
  }
}

export default function CitizenApp({
  currentUser,
  authToken,
  cheatSheet,
  notifications,
  onRefreshGlobal,
  onOpenAccountModal,
  frameMode,
}) {
  const [activeView, setActiveView] = useState('home'); // home | result | scanner | report | appeal | alerts
  const [searchInput, setSearchInput] = useState('');
  const [selectedProvider, setSelectedProvider] = useState('bKash');
  const [checking, setChecking] = useState(false);
  const [checkResult, setCheckResult] = useState(null);
  const [lastQueriedRaw, setLastQueriedRaw] = useState('01711000891');
  const [shareToast, setShareToast] = useState('');

  const [recentChecks, setRecentChecks] = useState([
    {
      raw: '01711000891',
      masked: '017XX-XXX891',
      provider: 'bKash',
      sub: '3 corroborated reports',
      badge: 'HIGH RISK',
      level: 'RED',
      isUrl: false,
    },
    {
      raw: '01811000204',
      masked: '018XX-XXX204',
      provider: 'Nagad',
      sub: 'No matching reports',
      badge: 'NO REPORTS',
      level: 'GREEN',
      isUrl: false,
    },
    {
      raw: 'bkash-verify-bd.xyz',
      masked: 'bkash-verify-bd.xyz',
      provider: 'Web URL',
      sub: 'Linked to phishing ring',
      badge: 'BLOCKED',
      level: 'RED',
      isUrl: true,
    },
  ]);

  // AI Scanner state
  const [scanTab, setScanTab] = useState('sms'); // sms | ocr | url
  const [scanText, setScanText] = useState(SCAM_PRESETS[0].text);
  const [scanSender, setScanSender] = useState(SCAM_PRESETS[0].sender);
  const [scanUrlInput, setScanUrlInput] = useState('bkash-verify-bd.xyz/otp-login');
  const [scanLoading, setScanLoading] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [urlResult, setUrlResult] = useState(null);

  // Report Fraud state
  const [repIdentifier, setRepIdentifier] = useState('01711000891');
  const [repProvider, setRepProvider] = useState('bKash');
  const [repCategory, setRepCategory] = useState('Fake Customer Care / OTP Phishing');
  const [repAmount, setRepAmount] = useState('5000');
  const [repNarrative, setRepNarrative] = useState(
    'Caller posed as bKash customer care, sent bkash-verify-bd.xyz and asked for OTP 883920. My wallet balance: BDT 14,500.'
  );
  const [repLinkedUrl, setRepLinkedUrl] = useState('bkash-verify-bd.xyz');
  const [repFile, setRepFile] = useState(null);
  const [repAutoReceipt, setRepAutoReceipt] = useState(true);
  const [repSubmitting, setRepSubmitting] = useState(false);
  const [repResponse, setRepResponse] = useState(null);

  // Appeal state
  const [appealIdInput, setAppealIdInput] = useState('01711000891');
  const [appealReason, setAppealReason] = useState('FALSE_REPORT');
  const [appealExplanation, setAppealExplanation] = useState(
    'I am the verified owner of this mobile wallet; requesting human review of disputed transaction context.'
  );
  const [appealEvidence, setAppealEvidence] = useState('Official trade license & SIM ownership record');
  const [appealOtp, setAppealOtp] = useState('202700');
  const [appealResponse, setAppealResponse] = useState(null);

  // Alerts filter
  const [alertFilter, setAlertFilter] = useState('ALL');

  // Auto-sliding Home Banner Carousel state
  const [activeSlide, setActiveSlide] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);

  const isPhonePreview = frameMode === 'phone';

  const promoSlides = [
    {
      id: 'sms-ai',
      title: 'Got a suspicious bKash or Nagad SMS?',
      subtitle: 'Detect Bangla, Banglish & English OTP phishing traps in seconds.',
      cta: 'Scan with AI →',
      Graphic: LaserScanBannerGraphic,
      onAction: () => {
        setScanTab('sms');
        setActiveView('scanner');
        if (!scanResult) runMessageScan(SCAM_PRESETS[0].text, SCAM_PRESETS[0].sender);
      },
    },
    {
      id: 'url-check',
      title: 'Received a strange payment or KYC link?',
      subtitle: 'Inspect fake bank & MFS lookalike domains safely without opening them.',
      cta: 'Check Link →',
      Graphic: LinkShieldBannerGraphic,
      onAction: () => {
        setScanTab('url');
        setActiveView('scanner');
        if (!urlResult) runUrlScan('bkash-verify-bd.xyz/otp-login');
      },
    },
    {
      id: 'report-fraud',
      title: 'Scammed by a fake customer care call?',
      subtitle: 'Report with proof to warn others — your PIN, OTP & balance stay hidden.',
      cta: 'Report Fraud →',
      Graphic: ReceiptRedactBannerGraphic,
      onAction: () => setActiveView('report'),
    },
    {
      id: 'safe-harbor',
      title: 'Number flagged by mistake or recycled SIM?',
      subtitle: 'Verify ownership with OTP and request a transparent moderator review.',
      cta: 'File Appeal →',
      Graphic: AppealScaleBannerGraphic,
      onAction: () => setActiveView('appeal'),
    },
  ];

  useEffect(() => {
    if (activeView !== 'home' || carouselPaused) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % promoSlides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [activeView, carouselPaused, promoSlides.length]);

  async function runIdentifierCheck(rawIdentifier, providerOverride) {
    const target = (rawIdentifier ?? searchInput).trim();
    if (!target) return;
    setChecking(true);
    setLastQueriedRaw(target);
    try {
      const res = await fetch('/api/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: target,
          provider: providerOverride || selectedProvider,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Check failed');
      setCheckResult(data);
      setActiveView('result');

      const badgeText =
        data.risk_level === 'RED'
          ? 'HIGH RISK'
          : data.risk_level === 'ORANGE'
          ? 'WARNING'
          : data.risk_level === 'YELLOW'
          ? 'CAUTION'
          : 'NO REPORTS';

      setRecentChecks((prev) => {
        const filtered = prev.filter((item) => item.masked !== data.masked_display);
        return [
          {
            raw: target,
            masked: data.masked_display,
            provider: data.provider,
            sub: `${data.independent_reports} independent report(s)`,
            badge: badgeText,
            level: data.risk_level,
            isUrl: data.entity_type === 'URL',
          },
          ...filtered,
        ].slice(0, 6);
      });
    } catch (err) {
      alert(err.message);
    } finally {
      setChecking(false);
    }
  }

  async function runMessageScan(customText, customSender) {
    const msg = customText !== undefined ? customText : scanText;
    const snd = customSender !== undefined ? customSender : scanSender;
    if (!msg.trim()) return;
    setScanLoading(true);
    try {
      const res = await fetch('/api/scan/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg, sender_number: snd || null }),
      });
      const data = await res.json();
      setScanResult(data);
    } finally {
      setScanLoading(false);
    }
  }

  async function runUrlScan(customUrl) {
    const target = (customUrl ?? scanUrlInput).trim();
    if (!target) return;
    setScanLoading(true);
    try {
      const res = await fetch('/api/scan/url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: target }),
      });
      const data = await res.json();
      setUrlResult(data);
    } finally {
      setScanLoading(false);
    }
  }

  async function handleOcrFileUpload(e) {
    const file = e.target?.files?.[0];
    if (!file) return;
    const simulatedOcr =
      'URGENT bKash Customer Care Alert: Your wallet is temporarily blocked. Verify OTP now at bkash-verify-bd.xyz to avoid account freeze.';
    setScanText(simulatedOcr);
    setScanSender('01911000999');
    setScanTab('sms');
    await runMessageScan(simulatedOcr, '01911000999');
  }

  async function handleReportSubmit(e) {
    e.preventDefault();
    if (!authToken) {
      onOpenAccountModal();
      return;
    }
    setRepSubmitting(true);
    setRepResponse(null);
    try {
      const form = new FormData();
      form.append('identifier', repIdentifier);
      form.append('provider', repProvider);
      form.append('scam_category', repCategory);
      form.append('amount_bdt', repAmount || '0');
      form.append('narrative', repNarrative);
      form.append('money_sent', 'true');
      form.append('reported_to_provider', 'false');
      if (repLinkedUrl.trim()) form.append('linked_url', repLinkedUrl.trim());
      form.append('auto_generate_demo_receipt', repFile ? 'false' : String(repAutoReceipt));
      if (repFile) form.append('evidence_file', repFile);

      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Submission failed');
      setRepResponse(data);
      onRefreshGlobal();
    } catch (err) {
      alert(err.message);
    } finally {
      setRepSubmitting(false);
    }
  }

  async function handleAppealSubmit(e) {
    e.preventDefault();
    if (!authToken) {
      onOpenAccountModal();
      return;
    }
    try {
      const res = await fetch('/api/appeals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          identifier: appealIdInput,
          reason_type: appealReason,
          explanation: appealExplanation,
          counter_evidence_note: appealEvidence,
          otp_code: appealOtp,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Appeal failed');
      setAppealResponse(data);
      onRefreshGlobal();
    } catch (err) {
      alert(err.message);
    }
  }

  function handleShareWarning(profile) {
    const summary = `[STELLA SHIELD PRE-TRANSFER ALERT]\nIdentifier: ${profile.masked_display} (${profile.provider})\nStatus: ${profile.risk_label.toUpperCase()} (Risk Index ${profile.risk_score}/100)\nIndependent Reports: ${profile.independent_reports}\nReason: ${profile.reasons?.[0] || 'Community fraud intelligence alert'}\nThink Before You Transfer — Verify recipient independently.`;
    navigator.clipboard?.writeText(summary);
    setShareToast('Family warning summary copied to clipboard!');
    setTimeout(() => setShareToast(''), 3200);
  }

  const navGroups = [
    {
      heading: 'Verification',
      items: [
        { id: 'home', label: 'Verify Recipient', icon: Home },
        {
          id: 'scanner',
          label: 'AI Scam Scanner',
          icon: AiScannerNavIcon,
          onClick: () => {
            setActiveView('scanner');
            if (!scanResult) runMessageScan(SCAM_PRESETS[0].text, SCAM_PRESETS[0].sender);
          },
        },
      ],
    },
    {
      heading: 'Community & Safety',
      items: [
        { id: 'report', label: 'Report Fraud', icon: Flag },
        { id: 'appeal', label: 'Dispute & Appeal', icon: Scale },
        { id: 'alerts', label: 'Security Alerts', icon: Bell },
      ],
    },
  ];

  // Dedicated Mobile Preview Frame Mode
  if (isPhonePreview) {
    return (
      <div className="py-6 px-3 bg-surface min-h-[calc(100vh-52px)]">
        <div className="max-w-[430px] mx-auto bg-white min-h-[820px] rounded-[34px] border-[8px] border-black shadow-2xl overflow-hidden flex flex-col justify-between">
          <div className="flex-1">{renderWorkspaceBody(true)}</div>
          {renderMobileBottomNav(true)}
        </div>
      </div>
    );
  }

  // Structured Desktop + Responsive Web Layout (Single Header in App.jsx + Pure Section Nav Rail)
  return (
    <div className="w-full min-h-[calc(100vh-52px)] bg-[#FAFAFB] flex flex-col lg:flex-row">
      {/* LEFT SECTION NAVIGATION RAIL — Strictly Navigation Only (No Duplicate Logo/Account Clutter) */}
      <aside className="hidden lg:flex lg:w-64 shrink-0 border-r border-zinc-200 bg-white flex-col justify-between p-5 sticky top-[52px] h-[calc(100vh-52px)]">
        <div className="space-y-6">
          {navGroups.map((group) => (
            <div key={group.heading}>
              <div className="px-3 mb-2 text-[11px] font-extrabold uppercase tracking-wider text-zinc-400">
                {group.heading}
              </div>
              <nav className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    activeView === item.id || (item.id === 'home' && activeView === 'result');
                  return (
                    <button
                      key={item.id}
                      onClick={item.onClick || (() => setActiveView(item.id))}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition ${
                        isActive
                          ? 'bg-black text-white'
                          : 'text-zinc-700 hover:bg-surface hover:text-black'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-black'}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        {/* Clean Privacy Guarantee Footer Note */}
        <div className="p-3.5 rounded-xl bg-surface border border-zinc-200/70 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-black">
            <ShieldCheck className="w-3.5 h-3.5 text-crimson" />
            Privacy-First Lookup
          </div>
          <p className="text-[11px] text-zinc-500 leading-relaxed">
            Exact-match HMAC blind indexing. Zero raw personal numbers stored publicly.
          </p>
        </div>
      </aside>

      {/* MAIN STRUCTURED CONTENT CONTAINER */}
      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div className="flex-1 w-full max-w-[1240px] mx-auto">
          {renderWorkspaceBody(false)}
        </div>
        {renderMobileBottomNav(false)}
      </div>
    </div>
  );

  function renderMobileBottomNav(forceShow) {
    return (
      <nav
        className={`${
          forceShow ? 'grid' : 'grid lg:hidden'
        } border-t border-zinc-200 bg-white px-4 py-2.5 grid-cols-4 text-center sticky bottom-0 z-20`}
      >
        <button
          onClick={() => setActiveView('home')}
          className={`flex flex-col items-center gap-1 py-1 ${
            activeView === 'home' || activeView === 'result'
              ? 'text-black font-extrabold'
              : 'text-zinc-400 font-semibold'
          }`}
        >
          <Home className="w-5 h-5" strokeWidth={activeView === 'home' ? 2.6 : 2} />
          <span className="text-[11px]">Verify</span>
        </button>

        <button
          onClick={() => {
            setActiveView('scanner');
            if (!scanResult) runMessageScan(SCAM_PRESETS[0].text, SCAM_PRESETS[0].sender);
          }}
          className={`flex flex-col items-center gap-1 py-1 ${
            activeView === 'scanner' ? 'text-black font-extrabold' : 'text-zinc-400 font-semibold'
          }`}
        >
          <LayoutGrid className="w-5 h-5" strokeWidth={activeView === 'scanner' ? 2.6 : 2} />
          <span className="text-[11px]">Scanner</span>
        </button>

        <button
          onClick={() => setActiveView('report')}
          className={`flex flex-col items-center gap-1 py-1 ${
            activeView === 'report' || activeView === 'appeal'
              ? 'text-black font-extrabold'
              : 'text-zinc-400 font-semibold'
          }`}
        >
          <Flag className="w-5 h-5" strokeWidth={activeView === 'report' ? 2.6 : 2} />
          <span className="text-[11px]">Report</span>
        </button>

        <button
          onClick={() => setActiveView('alerts')}
          className={`flex flex-col items-center gap-1 py-1 ${
            activeView === 'alerts' ? 'text-black font-extrabold' : 'text-zinc-400 font-semibold'
          }`}
        >
          <ReceiptText className="w-5 h-5" strokeWidth={activeView === 'alerts' ? 2.6 : 2} />
          <span className="text-[11px]">Alerts</span>
        </button>
      </nav>
    );
  }

  function renderPageHeader(eyebrow, title, subtitle, showBack = false) {
    return (
      <div className="pb-5 mb-6 border-b border-zinc-200 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          {showBack && (
            <button
              onClick={() => setActiveView('home')}
              className="mt-1 w-9 h-9 rounded-full bg-white border border-zinc-200 flex items-center justify-center hover:bg-surface transition shrink-0"
            >
              <ArrowLeft className="w-4 h-4 text-black" />
            </button>
          )}
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-crimson mb-1">
              {eyebrow}
            </div>
            <h1 className="text-2xl lg:text-[28px] font-black tracking-tight text-black leading-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs sm:text-sm font-medium text-zinc-500 mt-1">{subtitle}</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  function renderWorkspaceBody(compact) {
    const pad = compact ? 'px-5 py-6' : 'px-5 sm:px-8 lg:px-10 py-7 lg:py-9';

    return (
      <>
        {/* ================= 1. VERIFY RECIPIENT (STRICTLY LOOKUP + RECENT CHECKS) ================= */}
        {activeView === 'home' && (
          <div className={pad}>
            {renderPageHeader(
              'Pre-Transfer Check',
              'Verify Recipient Before Sending Money',
              'Check bKash, Nagad, Rocket, bank accounts, or suspicious URLs against corroborated community fraud reports.'
            )}

            <div className="space-y-6">
              {/* SECTION A: PRIMARY SEARCH BOX (Strictly Lookup) */}
              <section className="bg-white rounded-2xl border border-zinc-200 p-5 sm:p-7 space-y-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runIdentifierCheck(searchInput);
                  }}
                  className="flex flex-col sm:flex-row items-stretch sm:items-center bg-surface-pill rounded-2xl sm:rounded-full p-2 sm:pl-5 sm:pr-2 gap-2 focus-within:ring-2 focus-within:ring-black transition"
                >
                  <div className="flex items-center gap-3 flex-1 px-2 sm:px-0 py-1.5 sm:py-0">
                    <Search className="w-5 h-5 text-black shrink-0" strokeWidth={2.4} />
                    <input
                      type="text"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="Enter phone number, MFS wallet, bank ID, or URL..."
                      className="w-full bg-transparent text-sm sm:text-[15px] font-semibold text-black placeholder:text-zinc-500 focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="relative flex-1 sm:flex-initial">
                      <select
                        aria-label="Select payment rail"
                        value={selectedProvider}
                        onChange={(e) => setSelectedProvider(e.target.value)}
                        className="w-full appearance-none bg-white text-black text-xs sm:text-sm font-bold pl-4 pr-8 py-2.5 rounded-xl sm:rounded-full cursor-pointer focus:outline-none"
                      >
                        <option value="bKash">bKash</option>
                        <option value="Nagad">Nagad</option>
                        <option value="Rocket">Rocket</option>
                        <option value="Bank">Bank</option>
                        <option value="URL">URL</option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-black absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                    <button
                      type="submit"
                      disabled={checking}
                      className="bg-black text-white text-xs sm:text-sm font-extrabold px-6 py-2.5 rounded-xl sm:rounded-full hover:bg-zinc-800 transition shrink-0"
                    >
                      {checking ? 'Checking...' : 'Verify'}
                    </button>
                  </div>
                </form>

                {/* Sample Test Identifiers */}
                <div className="flex items-center gap-2 flex-wrap pt-1">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-400">
                    Synthetic Demo Numbers:
                  </span>
                  {(cheatSheet || []).slice(0, 5).map((item) => (
                    <button
                      key={item.input_value}
                      type="button"
                      onClick={() => {
                        setSearchInput(item.input_value);
                        setSelectedProvider(item.provider);
                        runIdentifierCheck(item.input_value, item.provider);
                      }}
                      className="text-xs font-semibold px-3 py-1.5 rounded-full bg-surface hover:bg-black hover:text-white text-zinc-700 transition"
                    >
                      {item.masked} ({item.label.split(' ')[0]})
                    </button>
                  ))}
                </div>
              </section>

              {/* SECTION B: QUICK TOOLS NAVIGATION ROW (Cleanly Separated Feature Shortcuts) */}
              <section>
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-zinc-500 mb-3">
                  Protection Tools
                </h2>
                <div className={`grid ${compact ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-4'} gap-4`}>
                  <button
                    onClick={() => runIdentifierCheck(searchInput || '01711000891')}
                    className="relative bg-white hover:border-black border border-zinc-200 transition rounded-2xl p-5 flex flex-col items-start text-left gap-3"
                  >
                    <span className="absolute top-3.5 right-3.5 px-2.5 py-0.5 rounded-full bg-crimson text-white text-[10px] font-extrabold">
                      Instant
                    </span>
                    <VerifyPayIcon className="w-9 h-9" />
                    <div>
                      <div className="text-sm font-extrabold text-black">Verify Pay</div>
                      <div className="text-xs text-zinc-500 mt-0.5">Pre-send number check</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      setScanTab('sms');
                      setActiveView('scanner');
                      if (!scanResult) runMessageScan(SCAM_PRESETS[0].text, SCAM_PRESETS[0].sender);
                    }}
                    className="bg-white hover:border-black border border-zinc-200 transition rounded-2xl p-5 flex flex-col items-start text-left gap-3"
                  >
                    <ScamSmsIcon className="w-9 h-9" />
                    <div>
                      <div className="text-sm font-extrabold text-black">Scam SMS</div>
                      <div className="text-xs text-zinc-500 mt-0.5">Bangla &amp; Banglish AI</div>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      setScanTab('url');
                      setActiveView('scanner');
                      if (!urlResult) runUrlScan('bkash-verify-bd.xyz/otp-login');
                    }}
                    className="bg-white hover:border-black border border-zinc-200 transition rounded-2xl p-5 flex flex-col items-start text-left gap-3"
                  >
                    <LinkCheckIcon className="w-9 h-9" />
                    <div>
                      <div className="text-sm font-extrabold text-black">Link Check</div>
                      <div className="text-xs text-zinc-500 mt-0.5">Phishing domain guard</div>
                    </div>
                  </button>

                  <button
                    onClick={() => setActiveView('report')}
                    className="bg-white hover:border-black border border-zinc-200 transition rounded-2xl p-5 flex flex-col items-start text-left gap-3"
                  >
                    <ReportFraudIcon className="w-9 h-9" />
                    <div>
                      <div className="text-sm font-extrabold text-black">Report Fraud</div>
                      <div className="text-xs text-zinc-500 mt-0.5">Submit proof safely</div>
                    </div>
                  </button>
                </div>
              </section>

              {/* SECTION C: AUTO-SLIDING FEATURED ACTION CARDS CAROUSEL */}
              <section
                onMouseEnter={() => setCarouselPaused(true)}
                onMouseLeave={() => setCarouselPaused(false)}
                className="space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-zinc-500">
                    Quick Actions
                  </h2>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Previous card"
                      onClick={() =>
                        setActiveSlide((prev) => (prev - 1 + promoSlides.length) % promoSlides.length)
                      }
                      className="w-7 h-7 rounded-full bg-white border border-zinc-200 hover:border-black flex items-center justify-center transition"
                    >
                      <ChevronLeft className="w-4 h-4 text-black" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next card"
                      onClick={() => setActiveSlide((prev) => (prev + 1) % promoSlides.length)}
                      className="w-7 h-7 rounded-full bg-white border border-zinc-200 hover:border-black flex items-center justify-center transition"
                    >
                      <ChevronRight className="w-4 h-4 text-black" />
                    </button>
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl">
                  <div
                    className="flex transition-transform duration-500 ease-out"
                    style={{ transform: `translateX(-${activeSlide * 100}%)` }}
                  >
                    {promoSlides.map((slide) => {
                      const Graphic = slide.Graphic;
                      return (
                        <div key={slide.id} className="w-full shrink-0">
                          <div
                            onClick={slide.onAction}
                            className="cursor-pointer bg-black text-white rounded-2xl px-6 py-5 sm:px-8 sm:py-6 flex items-center justify-between gap-4 hover:bg-zinc-950 transition"
                          >
                            <div className="space-y-3 max-w-lg">
                              <h3 className="text-lg sm:text-xl font-extrabold leading-snug text-white">
                                {slide.title}
                              </h3>
                              <p className="hidden sm:block text-xs sm:text-sm text-zinc-400 leading-relaxed">
                                {slide.subtitle}
                              </p>
                              <span className="inline-flex items-center gap-1.5 bg-white text-black text-xs sm:text-sm font-extrabold px-5 py-2.5 rounded-full">
                                {slide.cta}
                              </span>
                            </div>
                            <Graphic className="w-28 h-24 sm:w-36 sm:h-28 shrink-0" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Slide Indicator Pills */}
                <div className="flex items-center justify-center gap-2 pt-0.5">
                  {promoSlides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-label={`Go to slide ${idx + 1}`}
                      onClick={() => setActiveSlide(idx)}
                      className={`h-1.5 rounded-full transition-all ${
                        activeSlide === idx ? 'w-7 bg-crimson' : 'w-2 bg-zinc-300 hover:bg-zinc-400'
                      }`}
                    />
                  ))}
                </div>
              </section>

              {/* SECTION D: RECENT VERIFICATION HISTORY (Strictly Verification Records) */}
              <section className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-black">Recent Verification Checks</h2>
                  <span className="text-[11px] font-bold text-zinc-400 uppercase">
                    Synthetic Test Data
                  </span>
                </div>
                <div className="divide-y divide-zinc-100">
                  {recentChecks.map((item) => (
                    <button
                      key={item.masked}
                      onClick={() => runIdentifierCheck(item.raw)}
                      className="w-full px-6 py-4 flex items-center justify-between gap-4 hover:bg-surface/60 transition text-left"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-surface flex items-center justify-center shrink-0">
                          {item.isUrl ? (
                            <Link2 className="w-4 h-4 text-black" />
                          ) : (
                            <Phone className="w-4 h-4 text-black" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-extrabold text-black truncate">
                            {item.masked}
                          </div>
                          <div className="text-xs font-medium text-zinc-500 truncate">
                            {item.provider} • {item.sub}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-extrabold px-3 py-1 rounded-full shrink-0 ${getBadgeStyle(
                          item.level
                        )}`}
                      >
                        {item.badge}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* ================= 2. VERIFICATION RESULT (STRICTLY 2 STRUCTURED PANELS) ================= */}
        {activeView === 'result' && checkResult && (
          <div className={pad}>
            {renderPageHeader(
              'Verification Result',
              checkResult.masked_display,
              `${checkResult.provider} Account • ${checkResult.trust_tier}`,
              true
            )}

            {shareToast && (
              <div className="mb-5 px-4 py-3 rounded-xl bg-black text-white text-xs font-bold flex items-center justify-between">
                <span>{shareToast}</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>
            )}

            <div className={compact ? 'space-y-5' : 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'}>
              {/* Left Panel: Risk Verdict & Reasons */}
              <div className={`${compact ? '' : 'lg:col-span-7'} bg-white rounded-2xl border border-zinc-200 p-6 space-y-5`}>
                {checkResult.dispute_status && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-2.5">
                    <Scale className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <div className="text-xs font-semibold text-amber-950">
                      {checkResult.dispute_status}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-zinc-500">
                    Pre-Transfer Risk Verdict
                  </span>
                  <span
                    className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold ${getBadgeStyle(
                      checkResult.risk_level
                    )}`}
                  >
                    {checkResult.risk_level === 'RED'
                      ? `HIGH RISK • ${checkResult.risk_score}/100`
                      : checkResult.risk_level === 'ORANGE'
                      ? `WARNING • ${checkResult.risk_score}/100`
                      : checkResult.risk_level === 'YELLOW'
                      ? `CAUTION • ${checkResult.risk_score}/100`
                      : 'NO REPORTS • 0/100'}
                  </span>
                </div>

                <div className="grid grid-cols-3 bg-surface rounded-xl py-3.5 px-2 divide-x divide-zinc-200 text-center">
                  <div>
                    <div className="text-base font-black text-black">
                      {checkResult.independent_reports}
                    </div>
                    <div className="text-[11px] font-semibold text-zinc-500">Independent Reports</div>
                  </div>
                  <div>
                    <div className="text-base font-black text-black">
                      {checkResult.evidence_backed_reports}
                    </div>
                    <div className="text-[11px] font-semibold text-zinc-500">Verified Receipts</div>
                  </div>
                  <div>
                    <div className="text-base font-black text-black">
                      {checkResult.quarantined_reports > 0
                        ? `${checkResult.quarantined_reports} Blocked`
                        : checkResult.risk_level}
                    </div>
                    <div className="text-[11px] font-semibold text-zinc-500">
                      {checkResult.quarantined_reports > 0 ? 'Sybil Guard' : 'Risk Band'}
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-1">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-zinc-500">
                    Key Findings
                  </div>
                  {(checkResult.reasons || []).map((reason, idx) => (
                    <div key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-surface/70">
                      {reason.toLowerCase().includes('domain') ||
                      reason.toLowerCase().includes('zero-day') ? (
                        <Share2 className="w-4 h-4 text-crimson shrink-0 mt-0.5" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-black shrink-0 mt-0.5" />
                      )}
                      <div className="text-xs sm:text-sm font-semibold text-zinc-800 leading-snug">
                        {reason}
                      </div>
                    </div>
                  ))}
                </div>

                <p className="text-xs text-zinc-500 border-t border-zinc-100 pt-4">
                  Community intelligence — verify recipient independently. Never labels any individual a criminal.
                </p>

                <div className="space-y-2.5">
                  <button
                    onClick={() => handleShareWarning(checkResult)}
                    className="w-full bg-black hover:bg-zinc-900 text-white font-bold text-sm py-3.5 rounded-xl transition flex items-center justify-center gap-2"
                  >
                    <Copy className="w-4 h-4" />
                    Share Warning to Family
                  </button>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      onClick={() => {
                        setAppealIdInput(lastQueriedRaw);
                        setActiveView('appeal');
                      }}
                      className="bg-surface-pill hover:bg-zinc-200 text-black font-bold text-xs sm:text-sm py-3 rounded-xl transition"
                    >
                      Dispute / Appeal
                    </button>
                    <button
                      onClick={() => {
                        setRepIdentifier(lastQueriedRaw);
                        setRepProvider(checkResult.provider || 'bKash');
                        setActiveView('report');
                      }}
                      className="bg-surface-pill hover:bg-zinc-200 text-black font-bold text-xs sm:text-sm py-3 rounded-xl transition"
                    >
                      Add Report
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Panel: Score Breakdown & Redacted Evidence */}
              <div className={`${compact ? '' : 'lg:col-span-5'} space-y-5`}>
                {checkResult.factor_breakdown && (
                  <div className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-3">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-zinc-500">
                      Explainable Risk Score Math
                    </div>
                    <div className="text-xs sm:text-sm space-y-2.5 font-medium text-zinc-700">
                      <div className="flex justify-between">
                        <span>Corroboration (180d Time-Decayed)</span>
                        <strong className="text-black">
                          +{checkResult.factor_breakdown.corroboration_component} / 55
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Network Risk Propagation</span>
                        <strong className="text-black">
                          +{checkResult.factor_breakdown.graph_propagation_component} / 20
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>AI NLP / Phishing Signal</span>
                        <strong className="text-black">
                          +{checkResult.factor_breakdown.ai_signal_component} / 15
                        </strong>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-zinc-100">
                        <span>Safe-Harbor Dispute Factor</span>
                        <strong className="text-black">
                          ×{checkResult.factor_breakdown.dispute_dampener}
                        </strong>
                      </div>
                    </div>
                  </div>
                )}

                {checkResult.recent_reports_public?.some((r) => r.evidence_image_url) && (
                  <div className="bg-white rounded-2xl border border-zinc-200 p-6">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-zinc-500 mb-3 flex items-center gap-1.5">
                      <FileCheck2 className="w-4 h-4 text-crimson" />
                      Corroborated Evidence (PII Auto-Redacted)
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      {checkResult.recent_reports_public
                        .filter((r) => r.evidence_image_url)
                        .map((r) => (
                          <a
                            key={r.id}
                            href={r.evidence_image_url}
                            target="_blank"
                            rel="noreferrer"
                            className="block rounded-xl overflow-hidden border border-zinc-200 hover:border-black transition"
                          >
                            <img
                              src={r.evidence_image_url}
                              alt="Auto-redacted synthetic receipt"
                              className="w-full h-24 object-cover"
                            />
                            <div className="p-2 text-[11px] font-bold text-zinc-800 truncate">
                              Report #{r.id} • View
                            </div>
                          </a>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= 3. AI SCAM SCANNER (STRICT 2-COLUMN INPUT / OUTPUT) ================= */}
        {activeView === 'scanner' && (
          <div className={pad}>
            {renderPageHeader(
              'AI Threat Analysis',
              'AI Scam & Phishing Scanner',
              'Analyze suspicious Bangla, Banglish, or English messages, screenshots, and lookalike links.'
            )}

            {/* Mode Tabs */}
            <div className="flex items-center gap-2 mb-6">
              {[
                { id: 'sms', label: 'SMS & Chat' },
                { id: 'ocr', label: 'Screenshot OCR' },
                { id: 'url', label: 'URL Link' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setScanTab(tab.id)}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition ${
                    scanTab === tab.id
                      ? 'bg-black text-white'
                      : 'bg-white border border-zinc-200 text-black hover:bg-surface'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {scanTab === 'sms' && (
              <div className={compact ? 'space-y-5' : 'grid grid-cols-1 lg:grid-cols-2 gap-6 items-start'}>
                {/* Left Card: Message Input Only */}
                <div className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-4">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-zinc-500">
                    1. Message Input
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SCAM_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setScanText(p.text);
                          setScanSender(p.sender);
                          runMessageScan(p.text, p.sender);
                        }}
                        className="text-xs font-semibold px-3 py-1.5 rounded-full bg-surface hover:bg-black hover:text-white text-zinc-700 transition"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={5}
                    value={scanText}
                    onChange={(e) => setScanText(e.target.value)}
                    placeholder="Paste SMS, WhatsApp, or Messenger text..."
                    className="w-full bg-surface rounded-xl p-4 text-sm font-medium text-black focus:outline-none focus:ring-2 focus:ring-black"
                  />
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="text"
                      value={scanSender}
                      onChange={(e) => setScanSender(e.target.value)}
                      placeholder="Optional sender phone (e.g. 01911000999)"
                      className="flex-1 bg-surface rounded-xl px-4 py-3 text-xs sm:text-sm font-semibold text-black focus:outline-none focus:ring-2 focus:ring-black"
                    />
                    <button
                      type="button"
                      onClick={() => runMessageScan()}
                      disabled={scanLoading}
                      className="bg-black text-white text-xs sm:text-sm font-extrabold px-6 py-3 rounded-xl hover:bg-zinc-800 transition"
                    >
                      {scanLoading ? 'Analyzing...' : 'Analyze Message'}
                    </button>
                  </div>
                </div>

                {/* Right Card: AI Analysis Verdict Only */}
                <div className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-4">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-zinc-500">
                    2. AI Detection Verdict
                  </div>
                  {scanResult ? (
                    <>
                      <div className="bg-surface rounded-xl p-4">
                        <div className="text-[11px] font-bold uppercase text-zinc-500 mb-1.5">
                          Highlighted Signals • {scanResult.detected_language}
                        </div>
                        <div className="text-sm font-medium text-zinc-900 leading-relaxed">
                          {renderHighlightedText(scanText, scanResult.highlighted_spans)}
                        </div>
                      </div>

                      <div className="bg-black text-white rounded-xl p-5 space-y-3">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                              scanResult.scam_score >= 45 ? 'bg-crimson' : 'bg-emerald-600'
                            }`}
                          >
                            {scanResult.scam_score}% {scanResult.scam_score >= 45 ? 'SCAM' : 'LOW RISK'}
                            {scanResult.zero_day_linked ? ' • ZERO-DAY LINKED' : ''}
                          </span>
                          <span className="text-xs text-zinc-400">{scanResult.inferred_category}</span>
                        </div>
                        <h3 className="text-lg font-black">
                          {scanResult.scam_score >= 45
                            ? 'Do not share OTP or transfer funds'
                            : 'No strong scam triggers detected'}
                        </h3>
                        <p className="text-xs text-zinc-300 leading-relaxed">
                          {scanResult.zero_day_linked && scanResult.sender_status
                            ? `Sender ${scanResult.sender_status.masked} has ${scanResult.sender_status.direct_reports} prior report(s), but shares phishing links tied to flagged accounts.`
                            : scanResult.reasons?.[0]}
                        </p>
                        {scanResult.signals?.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {scanResult.signals.map((sig) => (
                              <span
                                key={sig}
                                className="px-3 py-1 rounded-full bg-zinc-800 text-zinc-100 text-xs font-bold"
                              >
                                {sig}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => {
                          setRepIdentifier(scanSender || '01911000999');
                          setRepNarrative(scanText);
                          setRepCategory(scanResult.inferred_category);
                          if (scanResult.extracted_urls?.[0]) {
                            setRepLinkedUrl(scanResult.extracted_urls[0].domain);
                          }
                          setActiveView('report');
                        }}
                        className="w-full bg-black hover:bg-zinc-900 text-white font-bold text-sm py-3.5 rounded-xl transition"
                      >
                        Report This Scam
                      </button>
                    </>
                  ) : (
                    <div className="py-12 text-center text-sm text-zinc-500">
                      Run an analysis on the left to inspect manipulation signals and zero-day links.
                    </div>
                  )}
                </div>
              </div>
            )}

            {scanTab === 'ocr' && (
              <div className="max-w-xl bg-white rounded-2xl border border-zinc-200 p-8 text-center space-y-4">
                <Upload className="w-10 h-10 text-black mx-auto" />
                <div>
                  <h3 className="text-base font-extrabold text-black">
                    Upload Suspicious Chat or SMS Screenshot
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-500 mt-1">
                    Extracts text for AI scam detection while automatically redacting balances, OTPs, and NIDs.
                  </p>
                </div>
                <label className="inline-block cursor-pointer bg-black text-white text-xs sm:text-sm font-extrabold px-6 py-3 rounded-xl hover:bg-zinc-800 transition">
                  Choose Screenshot Image
                  <input type="file" accept="image/*" onChange={handleOcrFileUpload} className="hidden" />
                </label>
                <div>
                  <button
                    type="button"
                    onClick={() =>
                      handleOcrFileUpload({ target: { files: [new File(['demo'], 'demo.png')] } })
                    }
                    className="text-xs font-bold text-crimson underline"
                  >
                    Or test with synthetic bKash phishing screenshot
                  </button>
                </div>
              </div>
            )}

            {scanTab === 'url' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                <div className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-4">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-zinc-500">
                    1. Suspicious Link Input
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={scanUrlInput}
                      onChange={(e) => setScanUrlInput(e.target.value)}
                      placeholder="e.g. bkash-verify-bd.xyz"
                      className="flex-1 bg-surface rounded-xl px-4 py-3 text-sm font-semibold text-black focus:outline-none focus:ring-2 focus:ring-black"
                    />
                    <button
                      type="button"
                      onClick={() => runUrlScan()}
                      className="bg-black text-white text-sm font-extrabold px-6 py-3 rounded-xl"
                    >
                      Inspect
                    </button>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {['bkash-verify-bd.xyz', 'nagad-kyc-unlock.top', 'bka5h-bonus.click', 'bkash.com'].map(
                      (u) => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => {
                            setScanUrlInput(u);
                            runUrlScan(u);
                          }}
                          className="text-xs font-semibold px-3 py-1.5 rounded-full bg-surface text-zinc-700 hover:bg-black hover:text-white transition"
                        >
                          {u}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-zinc-200 p-6">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-zinc-500 mb-4">
                    2. Safe Backend URL Verdict
                  </div>
                  {urlResult ? (
                    <div className="bg-black text-white rounded-xl p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                            urlResult.is_suspicious ? 'bg-crimson' : 'bg-emerald-600'
                          }`}
                        >
                          {urlResult.is_suspicious
                            ? `PHISHING RISK • ${urlResult.risk_score}/100`
                            : 'OFFICIAL / LOW RISK'}
                        </span>
                        <span className="text-xs text-zinc-400">{urlResult.domain}</span>
                      </div>
                      <ul className="space-y-1.5 text-xs sm:text-sm text-zinc-200">
                        {urlResult.reasons.map((r, i) => (
                          <li key={i}>• {r}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="py-10 text-center text-sm text-zinc-500">
                      Enter a URL on the left to inspect brand impersonation safely without visiting it.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= 4. REPORT FRAUD (STRICTLY CITIZEN REPORTING — NO ADMIN SIMULATOR MIXED IN) ================= */}
        {activeView === 'report' && (
          <div className={pad}>
            {renderPageHeader(
              'Community Reporting',
              'Report Financial Fraud',
              `Submitting as ${currentUser?.name || 'Guest'} • Sensitive OTP, PIN, NID & wallet balance are auto-redacted.`
            )}

            <div className={compact ? 'space-y-5' : 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'}>
              <form
                onSubmit={handleReportSubmit}
                className={`${compact ? '' : 'lg:col-span-7'} bg-white rounded-2xl border border-zinc-200 p-6 space-y-4`}
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase text-zinc-500 mb-1.5">
                      Suspected Number / Account / URL
                    </label>
                    <input
                      type="text"
                      required
                      value={repIdentifier}
                      onChange={(e) => setRepIdentifier(e.target.value)}
                      className="w-full bg-surface rounded-xl px-3.5 py-2.5 text-sm font-bold text-black focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase text-zinc-500 mb-1.5">
                      Payment Service
                    </label>
                    <select
                      value={repProvider}
                      onChange={(e) => setRepProvider(e.target.value)}
                      className="w-full bg-surface rounded-xl px-3.5 py-2.5 text-sm font-bold text-black focus:outline-none focus:ring-2 focus:ring-black"
                    >
                      <option value="bKash">bKash</option>
                      <option value="Nagad">Nagad</option>
                      <option value="Rocket">Rocket</option>
                      <option value="Bank">Bank Account</option>
                      <option value="Web">Website / URL</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase text-zinc-500 mb-1.5">
                      Scam Category
                    </label>
                    <select
                      value={repCategory}
                      onChange={(e) => setRepCategory(e.target.value)}
                      className="w-full bg-surface rounded-xl px-3.5 py-2.5 text-sm font-bold text-black focus:outline-none"
                    >
                      <option>Fake Customer Care / OTP Phishing</option>
                      <option>Brand Impersonation Phishing Link</option>
                      <option>Telegram Task / Investment Scam</option>
                      <option>Online Shopping Advance-Fee Fraud</option>
                      <option>Accidental Transfer Return Trick</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase text-zinc-500 mb-1.5">
                      Loss Amount (BDT — Optional)
                    </label>
                    <input
                      type="number"
                      value={repAmount}
                      onChange={(e) => setRepAmount(e.target.value)}
                      className="w-full bg-surface rounded-xl px-3.5 py-2.5 text-sm font-bold text-black focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase text-zinc-500 mb-1.5">
                    Incident Description
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={repNarrative}
                    onChange={(e) => setRepNarrative(e.target.value)}
                    className="w-full bg-surface rounded-xl p-3.5 text-sm font-medium text-black focus:outline-none focus:ring-2 focus:ring-black"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase text-zinc-500 mb-1.5">
                      Linked Phishing URL (Optional)
                    </label>
                    <input
                      type="text"
                      value={repLinkedUrl}
                      onChange={(e) => setRepLinkedUrl(e.target.value)}
                      placeholder="e.g. bkash-verify-bd.xyz"
                      className="w-full bg-surface rounded-xl px-3.5 py-2.5 text-xs font-semibold text-black focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase text-zinc-500 mb-1.5">
                      Evidence Screenshot
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setRepFile(e.target.files?.[0] || null)}
                      className="w-full text-xs text-zinc-700"
                    />
                    <label className="flex items-center gap-2 mt-2 text-xs font-semibold text-zinc-600">
                      <input
                        type="checkbox"
                        checked={repAutoReceipt}
                        onChange={(e) => setRepAutoReceipt(e.target.checked)}
                      />
                      Attach synthetic MFS receipt for demo
                    </label>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={repSubmitting}
                  className="w-full bg-black hover:bg-zinc-900 text-white font-bold text-sm py-3.5 rounded-xl transition"
                >
                  {repSubmitting ? 'Processing & Redacting PII...' : 'Submit Evidence-Backed Report'}
                </button>
              </form>

              {/* Right Panel: Strictly Privacy Safeguards & Submission Receipt */}
              <div className={`${compact ? '' : 'lg:col-span-5'} space-y-5`}>
                <div className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-3">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-zinc-500">
                    Automatic Evidence Safeguards
                  </div>
                  <ul className="text-xs sm:text-sm text-zinc-600 space-y-2.5 leading-relaxed">
                    <li>• <strong>Auto-PII Redaction:</strong> Masks OTPs, PINs, NIDs, and wallet balances before storage.</li>
                    <li>• <strong>Duplicate Screenshot Check:</strong> Perceptual dHash blocks recycled or fake evidence.</li>
                    <li>• <strong>Fair Escalation:</strong> A single unverified report is capped at Yellow Caution.</li>
                  </ul>
                </div>

                {repResponse && (
                  <div className="p-6 rounded-2xl bg-black text-white space-y-3.5">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                          repResponse.report_status === 'QUARANTINED_BRIGADING'
                            ? 'bg-amber-500 text-black'
                            : 'bg-emerald-500 text-black'
                        }`}
                      >
                        REPORT #{repResponse.report_id} • {repResponse.report_status}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      <strong>PII Scrubbed ({repResponse.redaction_summary.pii_redacted_count} items):</strong>{' '}
                      {repResponse.redaction_summary.narrative_redacted}
                    </p>
                    {repResponse.redaction_summary.evidence_image_url && (
                      <img
                        src={repResponse.redaction_summary.evidence_image_url}
                        alt="Redacted receipt"
                        className="w-48 rounded-lg border border-zinc-700"
                      />
                    )}
                    <button
                      onClick={() => runIdentifierCheck(repIdentifier, repProvider)}
                      className="bg-white text-black text-xs font-extrabold px-4 py-2 rounded-full"
                    >
                      View Updated Risk Result →
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= 5. DISPUTE & APPEAL (STRICTLY APPEALS) ================= */}
        {activeView === 'appeal' && (
          <div className={pad}>
            {renderPageHeader(
              'Due Process',
              'Dispute & Appeal',
              'Challenge inaccurate reports or recycled-SIM history with OTP-verified Safe-Harbor review.'
            )}

            <div className={compact ? 'space-y-5' : 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'}>
              <form
                onSubmit={handleAppealSubmit}
                className={`${compact ? '' : 'lg:col-span-7'} bg-white rounded-2xl border border-zinc-200 p-6 space-y-4`}
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase text-zinc-500 mb-1.5">
                      Your Reported Number / ID
                    </label>
                    <input
                      type="text"
                      required
                      value={appealIdInput}
                      onChange={(e) => setAppealIdInput(e.target.value)}
                      className="w-full bg-surface rounded-xl px-3.5 py-2.5 text-sm font-bold text-black"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase text-zinc-500 mb-1.5">
                      Dispute Category
                    </label>
                    <select
                      value={appealReason}
                      onChange={(e) => setAppealReason(e.target.value)}
                      className="w-full bg-surface rounded-xl px-3.5 py-2.5 text-sm font-bold text-black"
                    >
                      <option value="FALSE_REPORT">False or Malicious Competitor Report</option>
                      <option value="SIM_RECYCLED">Newly Purchased Recycled SIM (BTRC)</option>
                      <option value="RESOLVED_MERCHANT_DISPUTE">Resolved Customer Delivery Dispute</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase text-zinc-500 mb-1.5">
                    Explanation for Human Moderator
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={appealExplanation}
                    onChange={(e) => setAppealExplanation(e.target.value)}
                    className="w-full bg-surface rounded-xl p-3.5 text-sm font-medium text-black"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase text-zinc-500 mb-1.5">
                      Supporting Proof Reference
                    </label>
                    <input
                      type="text"
                      value={appealEvidence}
                      onChange={(e) => setAppealEvidence(e.target.value)}
                      className="w-full bg-surface rounded-xl px-3.5 py-2.5 text-xs font-semibold text-black"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase text-zinc-500 mb-1.5">
                      Ownership Verification OTP (Demo: 202700)
                    </label>
                    <input
                      type="text"
                      value={appealOtp}
                      onChange={(e) => setAppealOtp(e.target.value)}
                      className="w-full bg-surface rounded-xl px-3.5 py-2.5 text-xs font-bold text-black"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-black hover:bg-zinc-900 text-white font-bold text-sm py-3.5 rounded-xl transition"
                >
                  Submit OTP-Verified Appeal
                </button>
              </form>

              <div className={`${compact ? '' : 'lg:col-span-5'} space-y-5`}>
                <div className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-3">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-zinc-500">
                    Safe-Harbor Protections
                  </div>
                  <ul className="text-xs sm:text-sm text-zinc-600 space-y-2.5 leading-relaxed">
                    <li>• Verified appeals immediately display an active moderator review banner.</li>
                    <li>• Historical reports decay automatically with a 180-day recycled-SIM half-life.</li>
                    <li>• Every moderator action is recorded in an immutable audit trail.</li>
                  </ul>
                </div>

                {appealResponse && (
                  <div className="p-6 rounded-2xl bg-black text-white space-y-3">
                    <div className="text-xs font-extrabold text-amber-400">
                      APPEAL #{appealResponse.appeal_id} LOGGED • SAFE-HARBOR ACTIVE
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      Public lookups for {appealResponse.masked_display} now show an active review notice pending moderator decision.
                    </p>
                    <button
                      onClick={() => runIdentifierCheck(appealIdInput)}
                      className="bg-white text-black text-xs font-extrabold px-4 py-2 rounded-full"
                    >
                      Inspect Updated Public Status →
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= 6. SECURITY ALERTS (STRICTLY ADVISORIES) ================= */}
        {activeView === 'alerts' && (
          <div className={pad}>
            {renderPageHeader(
              'Threat Feed',
              'Security Alerts & Advisories',
              'Real-time alerts on active phishing campaigns, quarantined attacks, and appeal updates.'
            )}

            <div className="flex gap-2 mb-5">
              {['ALL', 'RED', 'ORANGE', 'YELLOW'].map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setAlertFilter(lvl)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition ${
                    alertFilter === lvl
                      ? 'bg-black text-white'
                      : 'bg-white border border-zinc-200 text-zinc-700 hover:bg-surface'
                  }`}
                >
                  {lvl === 'ALL' ? 'All Alerts' : lvl}
                </button>
              ))}
            </div>

            <div className="bg-white rounded-2xl border border-zinc-200 divide-y divide-zinc-100 overflow-hidden">
              {(notifications || [])
                .filter((n) => alertFilter === 'ALL' || n.level === alertFilter)
                .map((n) => (
                  <div key={n.id} className="p-5 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${getBadgeStyle(
                            n.level
                          )}`}
                        >
                          {n.level}
                        </span>
                        {n.entity_masked && (
                          <span className="text-xs font-bold text-zinc-500">{n.entity_masked}</span>
                        )}
                      </div>
                      <h3 className="text-sm font-extrabold text-black">{n.title}</h3>
                      <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">{n.body}</p>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}
      </>
    );
  }
}
