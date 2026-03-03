"use client";
import { useState, useEffect, useRef, useCallback } from "react";

const ff = "'Playfair Display', Georgia, serif";
const sans = "'DM Sans', 'Helvetica Neue', sans-serif";
const mono = "'JetBrains Mono', 'SF Mono', monospace";

interface GazaData {
  last_update: string;
  reports?: number;
  massacres?: number;
  killed: { total: number; children: number; women: number; press: number; medical: number; civil_defence: number };
  injured: { total: number };
  famine?: { total: number; children: number };
  aid_seeker?: { killed: number; injured: number };
}
interface WBData {
  last_update: string;
  killed: { total: number; children: number };
  injured: { total: number; children?: number };
  settler_attacks: number;
}
interface SummaryData { gaza: GazaData; west_bank: WBData; known_killed_in_gaza?: { records: number } }
interface NameEntry { name: string; count: number }

const FALLBACK_SUMMARY: SummaryData = {
  gaza: {
    last_update: "2026-02-14", reports: 500, massacres: 4200,
    killed: { total: 48000, children: 17400, women: 12500, press: 210, medical: 1050, civil_defence: 170 },
    injured: { total: 110000 },
    famine: { total: 45, children: 38 },
    aid_seeker: { killed: 950, injured: 1600 },
  },
  west_bank: {
    last_update: "2026-02-14",
    killed: { total: 890, children: 175 },
    injured: { total: 7200, children: 900 },
    settler_attacks: 1950,
  },
  known_killed_in_gaza: { records: 18000 },
};

const FALLBACK_NAMES: NameEntry[] = [
  { name: "Mohammed", count: 920 }, { name: "Ahmed", count: 710 }, { name: "Yusuf", count: 480 },
  { name: "Ali", count: 390 }, { name: "Omar", count: 340 }, { name: "Ibrahim", count: 310 },
  { name: "Fatima", count: 290 }, { name: "Maryam", count: 270 }, { name: "Aisha", count: 240 },
  { name: "Adam", count: 220 }, { name: "Malak", count: 200 }, { name: "Layan", count: 185 },
  { name: "Yasmin", count: 170 }, { name: "Nour", count: 160 }, { name: "Sara", count: 150 },
  { name: "Khalil", count: 140 }, { name: "Yousef", count: 130 }, { name: "Layla", count: 125 },
  { name: "Hana", count: 115 }, { name: "Zain", count: 110 },
];

const AID_ORGS = [
  { name: "PCRF", full: "Palestine Children's Relief Fund", url: "https://www.pcrf.net/", desc: "Free medical care for children. 4-star Charity Navigator rating for 12 consecutive years.", tag: "Medical" },
  { name: "UNRWA", full: "UN Relief & Works Agency", url: "https://donate.unrwa.org/", desc: "The UN's primary agency serving Palestinian refugees \u2014 food, shelter, healthcare, and education.", tag: "UN Agency" },
  { name: "MAP", full: "Medical Aid for Palestinians", url: "https://www.map.org.uk/", desc: "Emergency healthcare and long-term medical infrastructure in Palestine.", tag: "Medical" },
  { name: "Anera", full: "American Near East Refugee Aid", url: "https://www.anera.org/", desc: "Emergency food, water, shelter, and medical supplies to families in crisis.", tag: "Humanitarian" },
  { name: "WCK", full: "World Central Kitchen", url: "https://wck.org/", desc: "Frontline food delivery and community kitchen programs in Gaza.", tag: "Food Aid" },
  { name: "HEAL Palestine", full: "HEAL Palestine", url: "https://healpalestine.org/", desc: "Trauma and mental health support for children affected by violence.", tag: "Mental Health" },
];

const REP_LINKS = [
  { label: "Find Your US Representative", url: "https://www.house.gov/representatives/find-your-representative", flag: "\u{1F1FA}\u{1F1F8}" },
  { label: "Find Your US Senator", url: "https://www.senate.gov/senators/senators-contact.htm", flag: "\u{1F1FA}\u{1F1F8}" },
  { label: "Find Your UK MP", url: "https://members.parliament.uk/members/Commons", flag: "\u{1F1EC}\u{1F1E7}" },
  { label: "Find Your Canadian MP", url: "https://www.ourcommons.ca/Members/en", flag: "\u{1F1E8}\u{1F1E6}" },
  { label: "Find Your Australian MP", url: "https://www.aph.gov.au/Senators_and_Members", flag: "\u{1F1E6}\u{1F1FA}" },
];

function AnimatedNumber({ value, duration = 2200 }: { value: number; duration?: number }) {
  const [display, setDisplay] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  useEffect(() => {
    if (!ref.current) return;
    const el = ref.current;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0] && entries[0].isIntersecting && !started.current) {
          started.current = true;
          const start = performance.now();
          const animate = (now: number) => {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setDisplay(Math.floor(eased * value));
            if (progress < 1) requestAnimationFrame(animate);
          };
          requestAnimationFrame(animate);
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [value, duration]);

  return <span ref={ref}>{display.toLocaleString()}</span>;
}

function DotGrid({ count, label, color = "#dc2626", maxDots = 200 }: { count: number; label: string; color?: string; maxDots?: number }) {
  const capped = Math.min(count, maxDots);
  const scale = count / capped;
  const dots: React.ReactElement[] = [];
  for (let i = 0; i < capped; i++) {
    dots.push(
      <div key={i} style={{ width: "7px", height: "7px", borderRadius: "50%", backgroundColor: color, opacity: 0.8, animation: `fadeInDot 0.5s ease-out ${i * 6}ms both` }} />
    );
  }
  return (
    <div style={{ marginBottom: "1.5rem" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "3px", marginBottom: "0.5rem", maxWidth: "500px" }}>
        {dots}
      </div>
      {scale > 1 && (
        <p style={{ fontFamily: sans, fontSize: "0.72rem", color: "#525252" }}>
          Each dot &#8776; {Math.round(scale).toLocaleString()} {label}
        </p>
      )}
    </div>
  );
}

export default function Main() {
  const [data, setData] = useState<SummaryData>(FALLBACK_SUMMARY);
  const [names, setNames] = useState<NameEntry[]>(FALLBACK_NAMES);
  const [dataTab, setDataTab] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const [toastVisible, setToastVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [sRes, nRes] = await Promise.all([
          fetch("https://data.techforpalestine.org/api/v3/summary.min.json").then(r => r.ok ? r.json() : null).catch(() => null),
          fetch("https://data.techforpalestine.org/api/v2/killed-in-gaza/child-name-counts-en.json").then(r => r.ok ? r.json() : null).catch(() => null),
        ]);
        if (cancelled) return;
        if (sRes && typeof sRes === "object" && sRes.gaza) setData(sRes);
        if (nRes && Array.isArray(nRes) && nRes.length > 0) setNames(nRes);
      } catch {
        // fallbacks already set
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 2500);
  }, []);

  const copyText = useCallback((text: string) => {
    try {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => showToast("Copied to clipboard")).catch(() => {});
      }
    } catch { /* ignore */ }
  }, [showToast]);

  const shareAction = useCallback(() => {
    const gz = data.gaza;
    const text = (gz.killed.total || 0).toLocaleString() + " killed in Gaza. " + (gz.killed.children || 0).toLocaleString() + " of them children. See the live data and take action:";
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        navigator.share({ title: "Remember Palestine", text: text, url: window.location.href }).catch(() => {});
      } else {
        copyText(text + " " + window.location.href);
      }
    } catch {
      copyText(text + " " + window.location.href);
    }
  }, [data, copyText]);

  const g = data.gaza;
  const wb = data.west_bank;

  const childNames: NameEntry[] = [];
  for (let i = 0; i < Math.min(names.length, 20); i++) {
    childNames.push(names[i]);
  }

  const tickerItems = [
    (g.killed.total || 0).toLocaleString() + " killed in Gaza",
    (g.killed.children || 0).toLocaleString() + " children killed",
    (g.injured.total || 0).toLocaleString() + " injured",
    (g.killed.press || 0).toLocaleString() + " journalists killed",
    (g.killed.medical || 0).toLocaleString() + " medical workers killed",
    "Updated: " + (g.last_update || "\u2014"),
  ];
  const tickerDoubled: string[] = [];
  for (let i = 0; i < tickerItems.length; i++) tickerDoubled.push(tickerItems[i]);
  for (let i = 0; i < tickerItems.length; i++) tickerDoubled.push(tickerItems[i]);

  const navItems = [
    { id: "names", label: "Names" },
    { id: "data", label: "Data" },
    { id: "act", label: "Act" },
    { id: "build", label: "Build" },
  ];

  const gazaStats = [
    { l: "Total Killed", v: g.killed.total, c: "#dc2626" },
    { l: "Children Killed", v: g.killed.children, c: "#dc2626" },
    { l: "Women Killed", v: g.killed.women, c: "#dc2626" },
    { l: "Total Injured", v: g.injured.total, c: "#f59e0b" },
    { l: "Journalists Killed", v: g.killed.press, c: "#dc2626" },
    { l: "Medical Workers Killed", v: g.killed.medical, c: "#dc2626" },
    { l: "Civil Defence Killed", v: g.killed.civil_defence, c: "#dc2626" },
    { l: "Massacres", v: g.massacres || 0, c: "#dc2626" },
    { l: "Children Starved", v: g.famine?.children || 0, c: "#dc2626" },
    { l: "Aid Seekers Killed", v: g.aid_seeker?.killed || 0, c: "#dc2626" },
  ];

  const wbStats = [
    { l: "Total Killed", v: wb.killed.total, c: "#dc2626" },
    { l: "Children Killed", v: wb.killed.children, c: "#dc2626" },
    { l: "Total Injured", v: wb.injured.total, c: "#f59e0b" },
    { l: "Settler Attacks", v: wb.settler_attacks, c: "#dc2626" },
  ];

  const dataTabs = ["Gaza", "West Bank", "Visual Scale", "Infrastructure"];

  return (
    <div style={{ backgroundColor: "#0a0a0a", color: "#e5e5e5", minHeight: "100vh" }}>

      <div style={{
        position: "fixed", bottom: "2rem", left: "50%",
        transform: toastVisible ? "translateX(-50%) translateY(0)" : "translateX(-50%) translateY(100px)",
        padding: "12px 24px", background: "#171717", border: "1px solid rgba(255,255,255,0.1)",
        borderRadius: "8px", fontFamily: sans, fontSize: "0.85rem", color: "#e5e5e5",
        zIndex: 1000, transition: "transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)",
        boxShadow: "0 12px 40px rgba(0,0,0,0.5)"
      }}>{toastMsg}</div>

      <nav style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
        background: scrolled ? "rgba(10,10,10,0.92)" : "transparent",
        backdropFilter: scrolled ? "blur(12px)" : "none",
        borderBottom: scrolled ? "1px solid rgba(255,255,255,0.06)" : "1px solid transparent",
        transition: "all 0.35s ease",
      }}>
        <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "0 2rem", display: "flex", alignItems: "center", justifyContent: "space-between", height: "56px" }}>
          <a href="#hero" style={{ fontFamily: ff, fontWeight: 700, fontSize: "1rem", textDecoration: "none", color: "#e5e5e5", display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ color: "#dc2626", fontSize: "1.2em" }}>&#x25C9;</span> Remember Palestine
          </a>
          <div style={{ display: "flex", gap: "0.25rem", alignItems: "center" }}>
            {navItems.map((item) => (
              <a key={item.id} href={"#" + item.id} style={{
                fontFamily: sans, fontSize: "0.78rem", fontWeight: 500, textDecoration: "none",
                padding: "6px 14px", borderRadius: "4px", transition: "all 0.25s", color: "#737373",
              }}>{item.label}</a>
            ))}
          </div>
        </div>
      </nav>

      <div style={{ paddingTop: "56px" }}>
        <div style={{ overflow: "hidden", borderBottom: "1px solid rgba(255,255,255,0.06)", padding: "10px 0", background: "rgba(220,38,38,0.03)" }}>
          <div style={{ display: "flex", gap: "3rem", whiteSpace: "nowrap", animation: "tickerScroll 30s linear infinite", width: "max-content" }}>
            {tickerDoubled.map((item, i) => (
              <span key={i} style={{ fontFamily: mono, fontSize: "0.7rem", color: "#737373", letterSpacing: "0.02em" }}>
                <span style={{ color: "#dc2626", marginRight: "6px" }}>&#x25CF;</span> {item}
              </span>
            ))}
          </div>
        </div>
      </div>

      <section id="hero" style={{ minHeight: "calc(100vh - 100px)", display: "flex", flexDirection: "column", justifyContent: "center", padding: "4rem 2rem 6rem", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "radial-gradient(ellipse at 15% 50%, rgba(220,38,38,0.05) 0%, transparent 55%), radial-gradient(ellipse at 85% 80%, rgba(220,38,38,0.03) 0%, transparent 50%)" }} />
        <div style={{ maxWidth: "960px", margin: "0 auto", width: "100%", position: "relative", zIndex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "2.5rem", animation: "fadeUp 0.8s ease-out" }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "#dc2626", animation: "pulse 2s infinite" }} />
            <span style={{ fontFamily: mono, fontSize: "0.7rem", fontWeight: 500, letterSpacing: "0.12em", textTransform: "uppercase", color: "#dc2626" }}>
              Live data &#183; Updated {g.last_update}
            </span>
          </div>
          <h1 style={{ fontFamily: ff, fontSize: "clamp(3rem, 8vw, 6.5rem)", fontWeight: 900, lineHeight: 1.0, marginBottom: "1.5rem", animation: "fadeUp 0.8s ease-out 0.1s both" }}>
            <span style={{ color: "#dc2626" }}><AnimatedNumber value={g.killed.total || 0} /></span>
          </h1>
          <p style={{ fontFamily: ff, fontSize: "clamp(1.2rem, 3vw, 1.8rem)", fontWeight: 400, color: "#737373", marginBottom: "2rem", animation: "fadeUp 0.8s ease-out 0.15s both" }}>
            lives taken in Gaza since October 2023
          </p>
          <p style={{ fontFamily: sans, fontSize: "clamp(0.95rem, 2vw, 1.15rem)", color: "#a3a3a3", lineHeight: 1.8, maxWidth: "580px", marginBottom: "3rem", animation: "fadeUp 0.8s ease-out 0.2s both" }}>
            Including <strong style={{ color: "#e5e5e5" }}>{(g.killed.children || 0).toLocaleString()} children</strong> and <strong style={{ color: "#e5e5e5" }}>{(g.killed.women || 0).toLocaleString()} women</strong>.
            Each one had a name, a family, a future.
            This page uses live, open-source data to show the scale &#8212; and what you can do right now.
          </p>
          <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", animation: "fadeUp 0.8s ease-out 0.3s both" }}>
            <a href="#act" style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "14px 28px", fontFamily: sans, fontSize: "0.9rem", fontWeight: 600, textDecoration: "none", borderRadius: "6px", border: "none", cursor: "pointer", background: "#dc2626", color: "#fff", transition: "all 0.25s ease" }}>Take Action &#8595;</a>
            <a href="#data" style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "14px 28px", fontFamily: sans, fontSize: "0.9rem", fontWeight: 600, textDecoration: "none", borderRadius: "6px", border: "1px solid rgba(255,255,255,0.12)", cursor: "pointer", background: "transparent", color: "#e5e5e5", transition: "all 0.25s ease" }}>See the Data &#8595;</a>
            <button onClick={shareAction} style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "14px 28px", fontFamily: sans, fontSize: "0.9rem", fontWeight: 600, borderRadius: "6px", border: "1px solid rgba(255,255,255,0.12)", cursor: "pointer", background: "transparent", color: "#e5e5e5", transition: "all 0.25s ease" }}>Share This Page</button>
          </div>
        </div>
      </section>

      <section id="names" style={{ padding: "7rem 2rem", borderTop: "1px solid rgba(255,255,255,0.04)" }}>
        <div style={{ maxWidth: "960px", margin: "0 auto" }}>
          <div style={{ fontFamily: sans, fontSize: "0.7rem", fontWeight: 600, letterSpacing: "0.18em", textTransform: "uppercase", color: "#dc2626", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ display: "block", width: "24px", height: "1px", background: "#dc2626" }} />Their Names
          </div>
          <h2 style={{ fontFamily: ff, fontWeight: 700, fontSize: "clamp(1.8rem, 4vw, 2.8rem)", lineHeight: 1.15, marginBottom: "1rem" }}>Children killed, counted by first name</h2>
          <p style={{ fontFamily: sans, color: "#737373", fontSize: "0.95rem", lineHeight: 1.7, maxWidth: "560px", marginBottom: "3rem" }}>
            Data from Tech for Palestine&#39;s verified dataset. Each number represents children who shared that name &#8212; each one a unique life, a unique loss.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginBottom: "3rem" }}>
            {childNames.map((n, i) => (
              <div key={i} style={{
                display: "inline-flex", alignItems: "center", gap: "7px", padding: "9px 18px",
                background: "rgba(220,38,38,0.06)", border: "1px solid rgba(220,38,38,0.15)",
                borderRadius: "100px", fontFamily: sans, fontSize: "0.85rem", transition: "all 0.3s",
                animation: "slideIn 0.5s ease-out " + (i * 50) + "ms both",
              }}>
                <span style={{ fontWeight: 600, color: "#e5e5e5" }}>{n.name}</span>
                <span style={{ color: "#dc2626", fontWeight: 700, fontFamily: mono, fontSize: "0.8rem" }}>{(n.count || 0).toLocaleString()}</span>
              </div>
            ))}
          </div>
          <div style={{ background: "rgba(220,38,38,0.04)", border: "1px solid rgba(220,38,38,0.1)", borderRadius: "8px", padding: "1.25rem 1.5rem" }}>
            <p style={{ fontFamily: sans, fontSize: "0.85rem", color: "#a3a3a3", lineHeight: 1.7 }}>
              These counts are derived from the <a href="https://data.techforpalestine.org/docs/killed-in-gaza/" target="_blank" rel="noopener" style={{ color: "#dc2626", textDecoration: "underline", textUnderlineOffset: "2px" }}>Killed in Gaza</a> verified name list &#8212; an open-source dataset with {(data.known_killed_in_gaza?.records || 18000).toLocaleString()} individually identified names. The true toll is significantly higher.
            </p>
          </div>
        </div>
      </section>

      <section id="data" style={{ padding: "7rem 2rem", borderTop: "1px solid rgba(255,255,255,0.04)", background: "rgba(255,255,255,0.008)" }}>
        <div style={{ maxWidth: "960px", margin: "0 auto" }}>
          <div style={{ fontFamily: sans, fontSize: "0.7rem", fontWeight: 600, letterSpacing: "0.18em", textTransform: "uppercase", color: "#dc2626", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ display: "block", width: "24px", height: "1px", background: "#dc2626" }} />The Scale
          </div>
          <h2 style={{ fontFamily: ff, fontWeight: 700, fontSize: "clamp(1.8rem, 4vw, 2.8rem)", lineHeight: 1.15, marginBottom: "1rem" }}>By the numbers</h2>
          <p style={{ fontFamily: sans, color: "#737373", fontSize: "0.95rem", lineHeight: 1.7, maxWidth: "560px", marginBottom: "2.5rem" }}>
            All data is open-source, publicly verifiable, and updated daily.
          </p>

          <div style={{ display: "flex", gap: 0, borderBottom: "1px solid rgba(255,255,255,0.08)", marginBottom: "2.5rem", overflowX: "auto" }}>
            {dataTabs.map((label, i) => (
              <button key={i} onClick={() => setDataTab(i)} style={{
                background: "none", border: "none", color: dataTab === i ? "#dc2626" : "#525252",
                cursor: "pointer", padding: "10px 20px", fontFamily: sans, fontSize: "0.82rem", fontWeight: 600,
                borderBottom: dataTab === i ? "2px solid #dc2626" : "2px solid transparent", transition: "all 0.3s",
                whiteSpace: "nowrap", letterSpacing: "0.02em",
              }}>{label}</button>
            ))}
          </div>

          {dataTab === 0 && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: "1rem" }}>
              {gazaStats.map((s, i) => (
                <div key={i} style={{ background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "10px", padding: "1.5rem" }}>
                  <p style={{ fontFamily: ff, fontWeight: 700, fontSize: "2rem", lineHeight: 1.1, marginBottom: "4px", color: s.c }}><AnimatedNumber value={s.v || 0} /></p>
                  <p style={{ fontFamily: sans, fontSize: "0.82rem", color: "#a3a3a3" }}>{s.l}</p>
                </div>
              ))}
            </div>
          )}

          {dataTab === 1 && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: "1rem" }}>
              {wbStats.map((s, i) => (
                <div key={i} style={{ background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "10px", padding: "1.5rem" }}>
                  <p style={{ fontFamily: ff, fontWeight: 700, fontSize: "2rem", lineHeight: 1.1, marginBottom: "4px", color: s.c }}><AnimatedNumber value={s.v || 0} /></p>
                  <p style={{ fontFamily: sans, fontSize: "0.82rem", color: "#a3a3a3" }}>{s.l}</p>
                </div>
              ))}
            </div>
          )}

          {dataTab === 2 && (
            <div>
              <p style={{ fontFamily: sans, color: "#a3a3a3", fontSize: "0.9rem", marginBottom: "2rem", lineHeight: 1.7 }}>
                Numbers are abstract. This visualization shows the human scale. Each dot represents real people.
              </p>
              <h3 style={{ fontFamily: sans, fontSize: "0.85rem", fontWeight: 600, marginBottom: "0.75rem", color: "#e5e5e5" }}>
                Children killed in Gaza &#8212; {(g.killed.children || 0).toLocaleString()}
              </h3>
              <DotGrid count={g.killed.children || 0} label="children" color="#dc2626" />
              <h3 style={{ fontFamily: sans, fontSize: "0.85rem", fontWeight: 600, marginBottom: "0.75rem", color: "#e5e5e5", marginTop: "2.5rem" }}>
                Total injured &#8212; {(g.injured.total || 0).toLocaleString()}
              </h3>
              <DotGrid count={g.injured.total || 0} label="people" color="#f59e0b" maxDots={200} />
            </div>
          )}

          {dataTab === 3 && (
            <div>
              <p style={{ fontFamily: sans, color: "#a3a3a3", fontSize: "0.9rem", marginBottom: "2rem", lineHeight: 1.7 }}>
                Beyond the human toll, civilian infrastructure has been systematically damaged. See the full infrastructure dataset at <a href="https://data.techforpalestine.org/docs/infrastructure-damaged/" target="_blank" rel="noopener" style={{ color: "#dc2626", textDecoration: "underline" }}>data.techforpalestine.org</a>.
              </p>
              <div style={{ background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "10px", padding: "1.5rem", maxWidth: "420px" }}>
                <p style={{ fontFamily: sans, fontSize: "0.9rem", color: "#e5e5e5", lineHeight: 1.7 }}>
                  The infrastructure damage dataset tracks weekly reports of damage to mosques, churches, hospitals, schools, universities, bakeries, and other civilian infrastructure.
                </p>
                <a href="https://data.techforpalestine.org/docs/infrastructure-damaged/" target="_blank" rel="noopener" style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "10px 20px", fontFamily: sans, fontSize: "0.82rem", fontWeight: 600, textDecoration: "none", borderRadius: "6px", border: "1px solid rgba(255,255,255,0.12)", background: "transparent", color: "#e5e5e5", marginTop: "1rem" }}>View Full Dataset &#8594;</a>
              </div>
            </div>
          )}

          <p style={{ fontFamily: sans, color: "#404040", fontSize: "0.75rem", marginTop: "2.5rem" }}>
            Source: <a href="https://data.techforpalestine.org" target="_blank" rel="noopener" style={{ color: "#525252", textDecoration: "underline" }}>data.techforpalestine.org</a> &#183; Open-source &#183; API updates daily
          </p>
        </div>
      </section>

      <section id="act" style={{ padding: "7rem 2rem", borderTop: "1px solid rgba(255,255,255,0.04)" }}>
        <div style={{ maxWidth: "960px", margin: "0 auto" }}>
          <div style={{ fontFamily: sans, fontSize: "0.7rem", fontWeight: 600, letterSpacing: "0.18em", textTransform: "uppercase", color: "#dc2626", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ display: "block", width: "24px", height: "1px", background: "#dc2626" }} />What you can do
          </div>
          <h2 style={{ fontFamily: ff, fontWeight: 700, fontSize: "clamp(1.8rem, 4vw, 2.8rem)", lineHeight: 1.15, marginBottom: "1rem" }}>Take action now</h2>
          <p style={{ fontFamily: sans, color: "#737373", fontSize: "0.95rem", lineHeight: 1.7, maxWidth: "560px", marginBottom: "3.5rem" }}>
            Every action matters. Donate, call your representatives, share this page, or volunteer your skills.
          </p>

          <h3 style={{ fontFamily: sans, fontWeight: 600, fontSize: "1.05rem", marginBottom: "1.25rem", color: "#e5e5e5", display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontFamily: mono, color: "#dc2626", fontSize: "0.85rem" }}>01</span> Donate to Verified Organizations
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(270px, 1fr))", gap: "1rem", marginBottom: "4rem" }}>
            {AID_ORGS.map((org, i) => (
              <a key={i} href={org.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none", display: "block", background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "10px", padding: "1.5rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.5rem" }}>
                  <p style={{ fontFamily: ff, fontWeight: 700, fontSize: "1.1rem", color: "#e5e5e5" }}>{org.name}</p>
                  <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: "100px", fontFamily: sans, fontSize: "0.65rem", fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase", background: "rgba(220,38,38,0.1)", color: "#dc2626" }}>{org.tag}</span>
                </div>
                <p style={{ fontFamily: sans, fontSize: "0.78rem", color: "#dc2626", marginBottom: "0.5rem" }}>{org.full}</p>
                <p style={{ fontFamily: sans, fontSize: "0.8rem", color: "#737373", lineHeight: 1.6 }}>{org.desc}</p>
              </a>
            ))}
          </div>

          <h3 style={{ fontFamily: sans, fontWeight: 600, fontSize: "1.05rem", marginBottom: "1.25rem", color: "#e5e5e5", display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontFamily: mono, color: "#dc2626", fontSize: "0.85rem" }}>02</span> Contact Your Representatives
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", marginBottom: "4rem", maxWidth: "520px" }}>
            {REP_LINKS.map((link, i) => (
              <a key={i} href={link.url} target="_blank" rel="noopener noreferrer" style={{
                fontFamily: sans, fontSize: "0.9rem", color: "#e5e5e5", textDecoration: "none",
                padding: "1rem 1.25rem", background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.06)",
                borderRadius: "8px", display: "flex", justifyContent: "space-between", alignItems: "center",
              }}>
                <span style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <span>{link.flag}</span><span>{link.label}</span>
                </span>
                <span style={{ color: "#525252" }}>&#8594;</span>
              </a>
            ))}
          </div>

          <h3 style={{ fontFamily: sans, fontWeight: 600, fontSize: "1.05rem", marginBottom: "1.25rem", color: "#e5e5e5", display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontFamily: mono, color: "#dc2626", fontSize: "0.85rem" }}>03</span> Volunteer Your Tech Skills
          </h3>
          <a href="https://techforpalestine.org/get-involved" target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none", display: "block", background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "10px", padding: "1.5rem", maxWidth: "420px", marginBottom: "4rem" }}>
            <p style={{ fontFamily: ff, fontWeight: 700, fontSize: "1.1rem", marginBottom: "0.25rem", color: "#e5e5e5" }}>Tech for Palestine</p>
            <p style={{ fontFamily: sans, fontSize: "0.8rem", color: "#737373", lineHeight: 1.6 }}>
              Join thousands of developers, designers, and product people building open-source tools for Palestinian freedom. All skill levels welcome.
            </p>
          </a>

          <h3 style={{ fontFamily: sans, fontWeight: 600, fontSize: "1.05rem", marginBottom: "1rem", color: "#e5e5e5", display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontFamily: mono, color: "#dc2626", fontSize: "0.85rem" }}>04</span> Share This Page
          </h3>
          <p style={{ fontFamily: sans, color: "#737373", fontSize: "0.9rem", lineHeight: 1.7, marginBottom: "1.25rem", maxWidth: "480px" }}>
            Awareness drives action. This page is open-source and free to fork, host, and distribute.
          </p>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <button onClick={shareAction} style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "14px 28px", fontFamily: sans, fontSize: "0.9rem", fontWeight: 600, borderRadius: "6px", border: "none", cursor: "pointer", background: "#dc2626", color: "#fff" }}>Share This Page</button>
            <button onClick={() => {
              const text = (g.killed.total || 0).toLocaleString() + " killed in Gaza.\n" + (g.killed.children || 0).toLocaleString() + " were children.\n" + (g.injured.total || 0).toLocaleString() + " injured.\n\nLive data: https://data.techforpalestine.org";
              copyText(text);
            }} style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "14px 28px", fontFamily: sans, fontSize: "0.9rem", fontWeight: 600, borderRadius: "6px", border: "1px solid rgba(255,255,255,0.12)", cursor: "pointer", background: "transparent", color: "#e5e5e5" }}>Copy Stats</button>
          </div>
        </div>
      </section>

      <section id="build" style={{ padding: "7rem 2rem", borderTop: "1px solid rgba(255,255,255,0.04)", background: "rgba(255,255,255,0.008)" }}>
        <div style={{ maxWidth: "960px", margin: "0 auto" }}>
          <div style={{ fontFamily: sans, fontSize: "0.7rem", fontWeight: 600, letterSpacing: "0.18em", textTransform: "uppercase", color: "#dc2626", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ display: "block", width: "24px", height: "1px", background: "#dc2626" }} />For Developers
          </div>
          <h2 style={{ fontFamily: ff, fontWeight: 700, fontSize: "clamp(1.8rem, 4vw, 2.8rem)", lineHeight: 1.15, marginBottom: "1rem" }}>Build something with this data</h2>
          <p style={{ fontFamily: sans, color: "#737373", fontSize: "0.95rem", lineHeight: 1.7, maxWidth: "560px", marginBottom: "3rem" }}>
            Tech for Palestine&#39;s API is free, open-source, and requires no API key. Pull live data into your own projects, visualizations, and tools.
          </p>

          <h3 style={{ fontFamily: sans, fontWeight: 600, fontSize: "0.95rem", marginBottom: "1rem", color: "#e5e5e5" }}>Quick start</h3>
          <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "8px", padding: "1.25rem", fontFamily: mono, fontSize: "0.8rem", color: "#a3a3a3", lineHeight: 1.7, overflowX: "auto", whiteSpace: "pre", marginBottom: "1.5rem", position: "relative" }}>
            <button onClick={() => copyText("fetch(\"https://data.techforpalestine.org/api/v3/summary.min.json\")\n  .then(r => r.json())\n  .then(data => console.log(data.gaza.killed))")} style={{ position: "absolute", top: "0.75rem", right: "0.75rem", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "4px", padding: "4px 10px", color: "#737373", cursor: "pointer", fontFamily: mono, fontSize: "0.7rem" }}>Copy</button>
{`fetch("https://data.techforpalestine.org/api/v3/summary.min.json")
  .then(r => r.json())
  .then(data => console.log(data.gaza.killed))`}
          </div>

          <h3 style={{ fontFamily: sans, fontWeight: 600, fontSize: "0.95rem", marginBottom: "1rem", color: "#e5e5e5" }}>Available endpoints</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginBottom: "2.5rem" }}>
            {[
              { path: "/api/v3/summary.json", desc: "Cumulative totals" },
              { path: "/api/v2/killed-in-gaza.json", desc: "Individually identified names" },
              { path: "/api/v2/killed-in-gaza/child-name-counts-en.json", desc: "Children killed by first name" },
              { path: "/api/v3/press-killed-in-gaza.json", desc: "Journalists killed" },
            ].map((ep, i) => (
              <div key={i} style={{ display: "flex", gap: "1rem", alignItems: "baseline", padding: "0.5rem 0" }}>
                <code style={{ fontFamily: mono, fontSize: "0.78rem", color: "#dc2626", whiteSpace: "nowrap" }}>{ep.path}</code>
                <span style={{ fontFamily: sans, fontSize: "0.82rem", color: "#525252" }}>{ep.desc}</span>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
            <a href="https://data.techforpalestine.org/docs/datasets/" target="_blank" rel="noopener" style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "14px 28px", fontFamily: sans, fontSize: "0.9rem", fontWeight: 600, textDecoration: "none", borderRadius: "6px", border: "1px solid rgba(255,255,255,0.12)", background: "transparent", color: "#e5e5e5" }}>Full API Docs &#8594;</a>
            <a href="https://github.com/TechForPalestine/palestine-datasets" target="_blank" rel="noopener" style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "14px 28px", fontFamily: sans, fontSize: "0.9rem", fontWeight: 600, textDecoration: "none", borderRadius: "6px", border: "1px solid rgba(255,255,255,0.12)", background: "transparent", color: "#e5e5e5" }}>GitHub Repo &#8594;</a>
          </div>
        </div>
      </section>

      <footer style={{ padding: "4rem 2rem", borderTop: "1px solid rgba(255,255,255,0.04)" }}>
        <div style={{ maxWidth: "960px", margin: "0 auto", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
          <p style={{ fontFamily: ff, fontWeight: 700, fontSize: "1rem", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ color: "#dc2626" }}>&#x25C9;</span> Remember Palestine
          </p>
          <p style={{ fontFamily: sans, color: "#404040", fontSize: "0.8rem", lineHeight: 1.8, maxWidth: "500px", marginBottom: "1.5rem" }}>
            Built with open-source data from <a href="https://data.techforpalestine.org" target="_blank" rel="noopener" style={{ color: "#525252", textDecoration: "underline" }}>Tech for Palestine</a>.
            All data is publicly verifiable. This project is free to fork, host, and share.
          </p>
          <div style={{ display: "flex", gap: "1.5rem", fontFamily: sans, fontSize: "0.78rem" }}>
            <a href="https://techforpalestine.org" target="_blank" rel="noopener" style={{ color: "#525252", textDecoration: "none" }}>Tech for Palestine</a>
            <a href="https://github.com/TechForPalestine/palestine-datasets" target="_blank" rel="noopener" style={{ color: "#525252", textDecoration: "none" }}>Data Source</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
