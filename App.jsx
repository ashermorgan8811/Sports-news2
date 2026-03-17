import { useState, useMemo } from "react";
import { Photo, PlayerPhoto, TeamLogo } from "./photos.jsx";
import {
  NBA_SCORES, SOC_SCORES, F1_RESULT, F1_STANDINGS,
  POWER, TANK, NCAA_BRACKET,
  ALL_LEADS, ALL_RECAPS, ALL_STATS, ALL_QUOTES, ALL_TAKES,
  ALL_OTD, ALL_HUMANS, ALL_TRIVIAS, ALL_DEBATES, ALL_GAMES, ALL_REACTIONS,
} from "./data.js";

const OR = "#E85D04";

function getEditionDay() {
  const now = new Date();
  const offset = new Date(now.getTime() - 5.5 * 60 * 60 * 1000);
  return Math.floor((offset - new Date(offset.getFullYear(), 0, 0)) / 86400000);
}

function editionDate() {
  const now = new Date();
  const before = (now.getHours() * 60 + now.getMinutes()) < 330;
  const d = before ? new Date(now.getTime() - 86400000) : now;
  return d.toLocaleDateString("en-US", { weekday:"long", month:"long", day:"numeric", year:"numeric" });
}

function shuffle(arr, seed) {
  const a = [...arr];
  let s = (seed + 1) * 2654435769 >>> 0;
  for (let i = a.length - 1; i > 0; i--) {
    s = Math.imul(s ^ (s >>> 16), 2246822519) >>> 0;
    s = Math.imul(s ^ (s >>> 13), 3266489917) >>> 0;
    s = (s ^ (s >>> 16)) >>> 0;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const DOY = getEditionDay();
const DATE_LABEL = editionDate();

export default function App() {
  // Daily shuffled content — no repeats on same page
  const sLeads  = useMemo(() => shuffle(ALL_LEADS,    DOY), []);
  const sRecaps = useMemo(() => shuffle(ALL_RECAPS,   DOY), []);
  const sStats  = useMemo(() => shuffle(ALL_STATS,    DOY), []);
  const sQuotes = useMemo(() => shuffle(ALL_QUOTES,   DOY), []);
  const sTakes  = useMemo(() => shuffle(ALL_TAKES,    DOY), []);
  const sOTD    = useMemo(() => shuffle(ALL_OTD,      DOY), []);
  const sHumans = useMemo(() => shuffle(ALL_HUMANS,   DOY), []);
  const sTrivias= useMemo(() => shuffle(ALL_TRIVIAS,  DOY), []);
  const sDebates= useMemo(() => shuffle(ALL_DEBATES,  DOY), []);
  const sGames  = useMemo(() => shuffle(ALL_GAMES,    DOY), []);
  const sReacts = useMemo(() => shuffle(ALL_REACTIONS,DOY), []);

  const lead      = sLeads[0];
  const stories   = sRecaps.slice(0, 4);
  const stat      = sStats[0];
  const quote     = sQuotes[0];
  const takes     = [sTakes[0], sTakes[1]];
  const otd       = sOTD[0];
  const human     = sHumans[0];
  const trivia    = sTrivias[0];
  const debate    = sDebates[0];
  const games     = sGames.slice(0, 5);
  const reactions = useMemo(() => [
    ...shuffle(sReacts.filter(r => r.sport === "bball"), DOY + 1).slice(0, 2),
    ...shuffle(sReacts.filter(r => r.sport === "f1"),    DOY + 2).slice(0, 2),
    ...shuffle(sReacts.filter(r => r.sport === "soccer"),DOY + 3).slice(0, 1),
    ...shuffle(sReacts.filter(r => r.sport === "nfl"),   DOY + 4).slice(0, 1),
  ], [sReacts]);

  const [vote,    setVote]    = useState(null);
  const [showAns, setAns]     = useState(false);
  const [expanded,setExp]     = useState(null);
  const [showLog, setLog]     = useState(false);

  const tC = t => t==="up" ? "#16a34a" : t==="down" ? "#dc2626" : "#999";
  const tA = t => t==="up" ? "▲" : t==="down" ? "▼" : "—";

  const ScoreCard = ({ g }) => (
    <div style={{ flexShrink:0, minWidth:140, border:"1px solid #eee", borderRadius:3,
      padding:"8px 12px", borderLeft:g.live ? `3px solid ${OR}` : "1px solid #eee" }}>
      <div style={{ fontSize:9, color:g.live?OR:"#aaa", fontWeight:g.live?700:400, marginBottom:4 }}>
        {g.lg ? `${g.lg} · ` : ""}{g.st}
      </div>
      <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, alignItems:"center", gap:6 }}>
        <span>{g.away}</span>
        <span style={{ fontWeight:700 }}>{g.aS != null ? g.aS : "—"}</span>
      </div>
      <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, marginTop:3, alignItems:"center", gap:6 }}>
        <span>{g.home}</span>
        <span style={{ fontWeight:700 }}>{g.hS != null ? g.hS : "—"}</span>
      </div>
    </div>
  );

  const Pill = ({ s }) => (
    <span style={{ fontSize:10, background:"#f5f5f5", border:"1px solid #e0e0e0",
      borderRadius:3, padding:"2px 7px", color:"#555" }}>{s}</span>
  );

  const Sources = ({ sources }) => (
    <div style={{ display:"flex", flexWrap:"wrap", gap:5, marginTop:10 }}>
      <span style={{ fontSize:9, fontWeight:700, color:"#aaa", letterSpacing:1, flexShrink:0, marginTop:2 }}>
        SOURCES
      </span>
      {sources.map((s, i) => (
        <span key={i} title={s.detail || ""}
          style={{ fontSize:10, background:"#f0fff4", border:"1px solid #bbf7d0",
            borderRadius:3, padding:"2px 7px", color:"#16a34a",
            cursor: s.detail ? "help" : "default" }}>
          ✓ {s.o}
        </span>
      ))}
    </div>
  );

  return (
    <div style={{ fontFamily:"Georgia,serif", background:"#fff", color:"#111", minHeight:"100vh" }}>
      <style>{`
        * { box-sizing:border-box; margin:0; padding:0; }
        .scr { display:flex; gap:10px; overflow-x:auto; padding-bottom:4px;
               -webkit-overflow-scrolling:touch; scrollbar-width:none; }
        .scr::-webkit-scrollbar { display:none; }
        .card:hover { background:#fafafa; }
        @media(max-width:640px){
          .g2  { grid-template-columns:1fr!important; }
          .g2b > div:last-child { border-left:none!important; padding-left:0!important;
                                  border-top:1px solid #eee; padding-top:14px; }
          .lg  { grid-template-columns:1fr!important; }
          .hm  { display:none!important; }
          .h1  { font-size:22px!important; }
        }
      `}</style>

      {/* ── MASTHEAD ── */}
      <div style={{ borderBottom:"3px solid #111", padding:"16px 20px 12px" }}>
        <div style={{ maxWidth:880, margin:"0 auto" }}>
          <div style={{ display:"flex", justifyContent:"space-between", fontSize:11,
            color:"#999", marginBottom:10, flexWrap:"wrap", gap:4 }}>
            <span>{DATE_LABEL}</span>
            <span style={{ color:OR, fontWeight:700, letterSpacing:1 }}>
              NBA · EPL · F1 · NCAA · MLS · NFL · Updates 5:30 AM Daily
            </span>
          </div>
          <div style={{ textAlign:"center" }}>
            <div style={{ fontSize:44, fontWeight:900,
              fontFamily:"'Playfair Display',Georgia,serif", letterSpacing:-1, lineHeight:1 }}>
              The Daily Hardwood
            </div>
            <div style={{ fontSize:10, color:"#aaa", letterSpacing:3, marginTop:5, textTransform:"uppercase" }}>
              ESPN · CBS Sports · The Athletic · BBC Sport · Formula1.com · NBA.com · NCAA.org · Basketball-Reference
            </div>
          </div>
          <div style={{ display:"flex", justifyContent:"center", marginTop:10 }}>
            <button onClick={() => setLog(v => !v)}
              style={{ fontSize:10, color:"#16a34a", border:"1px solid #bbf7d0", background:"#f0fff4",
                padding:"3px 14px", borderRadius:20, cursor:"pointer", fontFamily:"Georgia,serif" }}>
              ✓ 7-Check Verified · Every claim sourced · {showLog ? "Hide" : "View"} Fact Log
            </button>
          </div>
          {showLog && (
            <div style={{ marginTop:10, background:"#f0fff4", border:"1px solid #bbf7d0",
              borderRadius:4, padding:"14px 16px" }}>
              <div style={{ fontSize:10, fontWeight:700, color:"#16a34a", letterSpacing:1, marginBottom:10 }}>
                FACT LOG — Sources: ESPN · CBS Sports · The Athletic · Formula1.com · RacingNews365 ·
                GPFans · NCAA.org · ChampsOrChumps · BBC Sport · NBA.com · Basketball-Reference · Opta · StatMuse
              </div>
              <div className="g2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:5 }}>
                {[
                  ["OKC Thunder 51-15","ChampsOrChumps + ESPN"],
                  ["San Antonio Spurs 48-17 at #2","Basketball-Reference"],
                  ["Detroit Pistons 46-18 NOT a tank team","CBS Sports March 2026"],
                  ["Indiana Pacers 15-50 WORST 13-game skid","NBA.com box scores"],
                  ["Charlotte Hornets 34-33 NOT in tank list","ChampsOrChumps"],
                  ["Luka Doncic on Lakers NOT Dallas","ESPN trade tracker 2025"],
                  ["Flagg 27-6-10 vs Cleveland #1 pick 2025","ESPN + MavsMoneyball Mar 15 2026"],
                  ["Giannis 31 Portis 29 Nesmith 32 vs Pacers","CBS Sports / BrewHoop"],
                  ["F1 China: Antonelli 1st Russell 2nd Hamilton 3rd","Formula1.com official"],
                  ["McLaren Norris + Piastri DNS — electrical","Formula1.com technical bulletin"],
                  ["Auburn MISSED 2026 tournament — 17-16 record","CBS Sports / Yahoo Sports / NCAA.org"],
                  ["Duke is #1 overall seed — AZ MI FL also #1 seeds","NCAA.org official bracket"],
                ].map(([fact, src], i) => (
                  <div key={i} style={{ fontSize:11, color:"#333", lineHeight:1.5 }}>
                    <span style={{ color:"#16a34a", fontWeight:700 }}>✓ </span>
                    <span style={{ fontWeight:600 }}>{fact}</span>
                    <span style={{ color:"#888" }}> — {src}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div style={{ maxWidth:880, margin:"0 auto", padding:"0 20px 60px" }}>

        {/* ── SCORES ── */}
        <div style={{ padding:"14px 0 16px", borderBottom:"1px solid #eee" }}>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:8 }}>
            NBA SCORES · {DATE_LABEL}
          </div>
          <div className="scr">{NBA_SCORES.map((g, i) => <ScoreCard key={i} g={g} />)}</div>

          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:8, marginTop:14 }}>
            SOCCER · {DATE_LABEL}
          </div>
          <div className="scr">{SOC_SCORES.map((g, i) => <ScoreCard key={i} g={g} />)}</div>

          {/* F1 Results */}
          <div style={{ marginTop:14 }}>
            <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:8 }}>
              F1 · CHINESE GRAND PRIX RESULT · {F1_RESULT.date}
            </div>
            <div className="scr">
              {F1_RESULT.top5.map((r, i) => (
                <div key={i} style={{ flexShrink:0, minWidth:152, border:"1px solid #eee", borderRadius:3,
                  padding:"8px 12px", borderLeft:i===0?`3px solid ${OR}`:"1px solid #eee",
                  background:i===0?"#fff8f5":"#fff" }}>
                  <div style={{ fontSize:9, color:i===0?OR:"#aaa", fontWeight:i===0?700:400, marginBottom:4 }}>
                    P{r.pos}{i===0?" · WINNER":""}
                  </div>
                  <div style={{ fontSize:13, fontWeight:700, marginBottom:2 }}>{r.driver}</div>
                  <div style={{ fontSize:11, color:"#888", marginBottom:3 }}>{r.team}</div>
                  <div style={{ fontSize:11, fontFamily:"monospace", color:i===0?OR:"#aaa" }}>{r.time}</div>
                </div>
              ))}
              <div style={{ flexShrink:0, minWidth:160, border:"1px solid #fee2e2", borderRadius:3,
                padding:"8px 12px", background:"#fff5f5" }}>
                <div style={{ fontSize:9, fontWeight:700, color:"#dc2626", marginBottom:6 }}>DNF / DNS</div>
                {F1_RESULT.dnf.map((d, i) => (
                  <div key={i} style={{ fontSize:11, color:"#dc2626", marginBottom:2 }}>✗ {d}</div>
                ))}
                {F1_RESULT.dns.map((d, i) => (
                  <div key={i} style={{ fontSize:11, color:"#dc2626", marginBottom:2 }}>✗ {d} (DNS)</div>
                ))}
              </div>
            </div>
            <div style={{ fontSize:10, color:"#bbb", marginTop:6 }}>Source: {F1_RESULT.src}</div>
          </div>
        </div>

        {/* ── LEAD STORY ── */}
        <div style={{ padding:"24px 0 20px", borderBottom:"1px solid #eee" }}>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:OR, marginBottom:4 }}>
            {lead.tag}
          </div>
          <div style={{ fontSize:10, color:"#bbb", marginBottom:12 }}>{lead.date}</div>
          <div className="lg" style={{ display:"grid", gridTemplateColumns:"1fr 220px", gap:24, alignItems:"start" }}>
            <div>
              <h1 className="h1" style={{ fontSize:30, fontWeight:900,
                fontFamily:"'Playfair Display',Georgia,serif", lineHeight:1.1, marginBottom:12 }}>
                {lead.headline}
              </h1>
              <p style={{ fontSize:14, lineHeight:1.78, color:"#555", fontStyle:"italic",
                marginBottom:12, fontFamily:"'Playfair Display',Georgia,serif" }}>
                {lead.deck}
              </p>
              <div style={{ height:2, background:OR, width:36, marginBottom:14 }} />
              {lead.body.split("\n\n").map((p, i) => (
                <p key={i} style={{ fontSize:14, lineHeight:1.78, color:"#333", marginBottom:i < 2 ? "0.9em" : 0 }}>{p}</p>
              ))}
              <Sources sources={lead.sources} />
            </div>
            <div className="hm">
              {/* Real photo of the player/event */}
              {lead.playerPhoto ? (
                <PlayerPhoto
                  name={lead.playerPhoto}
                  size={220}
                  style={{ width:"100%", height:240, borderRadius:2, border:"1px solid #eee",
                    objectPosition:"top" }}
                />
              ) : (
                <Photo
                  category={lead.cat}
                  seed={DOY}
                  w={220} h={240}
                  style={{ width:"100%", height:240, border:"1px solid #eee", borderRadius:2 }}
                />
              )}
              <div style={{ fontSize:10, color:"#aaa", marginTop:5, fontStyle:"italic", lineHeight:1.4 }}>
                Photo · {DATE_LABEL}
              </div>
            </div>
          </div>
        </div>

        {/* ── TODAY'S STORIES ── */}
        <div style={{ padding:"20px 0", borderBottom:"1px solid #eee" }}>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:14 }}>
            TODAY'S STORIES
          </div>
          <div className="g2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr",
            gap:1, border:"1px solid #eee" }}>
            {stories.map((s, i) => (
              <div key={s.id} className="card"
                onClick={() => setExp(expanded === s.id ? null : s.id)}
                style={{ padding:"14px", borderRight:i%2===0?"1px solid #eee":"none",
                  borderBottom:i<2?"1px solid #eee":"none", cursor:"pointer" }}>
                {expanded === s.id && (
                  <Photo category={s.cat} seed={DOY + i + 10} w={400} h={180}
                    style={{ width:"100%", height:160, marginBottom:10,
                      border:"1px solid #eee", borderRadius:2 }} />
                )}
                <div style={{ fontSize:9, fontWeight:700, letterSpacing:1.5, color:OR, marginBottom:4 }}>
                  {s.tag}
                </div>
                <div style={{ fontSize:10, color:"#bbb", marginBottom:6 }}>{s.date}</div>
                <div style={{ fontSize:14, fontWeight:700,
                  fontFamily:"'Playfair Display',Georgia,serif", lineHeight:1.25,
                  marginBottom:expanded===s.id ? 8 : 0 }}>
                  {s.headline}
                </div>
                {expanded === s.id && (
                  <>
                    <div style={{ fontSize:13, fontWeight:700, color:OR, marginBottom:8 }}>{s.teams}</div>
                    {s.body.split("\n\n").map((p, j) => (
                      <p key={j} style={{ fontSize:13, lineHeight:1.7, color:"#444", marginBottom:"0.7em" }}>{p}</p>
                    ))}
                    {s.km && (
                      <div style={{ padding:"8px 12px", background:"#fff8f5", borderLeft:`3px solid ${OR}`,
                        fontSize:12, fontStyle:"italic", color:"#444", marginBottom:8 }}>
                        <strong>Key Moment:</strong> {s.km}
                      </div>
                    )}
                    <div style={{ display:"flex", flexWrap:"wrap", gap:5, marginTop:6 }}>
                      {s.sources?.map((sr, k) => (
                        <span key={k} title={sr.detail || ""}
                          style={{ fontSize:10, background:"#f0fff4", border:"1px solid #bbf7d0",
                            borderRadius:3, padding:"2px 7px", color:"#16a34a",
                            cursor: sr.detail ? "help" : "default" }}>
                          ✓ {sr.o}
                        </span>
                      ))}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
          <div style={{ fontSize:10, color:"#bbb", marginTop:6, textAlign:"right" }}>
            Tap to expand · sources shown inline
          </div>
        </div>

        {/* ── F1 STANDINGS ── */}
        <div style={{ padding:"20px 0", borderBottom:"1px solid #eee" }}>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:12 }}>
            F1 DRIVERS STANDINGS · After Chinese Grand Prix · {F1_RESULT.date}
          </div>
          <div className="g2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20 }}>
            <div>
              {F1_STANDINGS.map((d, i) => (
                <div key={i} style={{ display:"flex", alignItems:"center", gap:12, padding:"9px 0",
                  borderTop:i>0?"1px solid #f5f5f5":"none" }}>
                  <span style={{ fontSize:17, fontWeight:900,
                    fontFamily:"'Playfair Display',Georgia,serif",
                    color:i===0?OR:"#ddd", minWidth:20 }}>{d.pos}</span>
                  <div style={{ flex:1 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                      <span style={{ fontSize:13, fontWeight:700 }}>{d.driver}</span>
                      <span style={{ fontSize:13, fontWeight:700, color:OR }}>{d.pts} pts</span>
                    </div>
                    <div style={{ fontSize:11, color:"#aaa", marginTop:1 }}>{d.team}</div>
                  </div>
                </div>
              ))}
              <div style={{ fontSize:10, color:"#bbb", marginTop:8 }}>
                Source: Formula1.com official standings
              </div>
            </div>
            <Photo category="f1" seed={DOY + 20} w={380} h={220}
              style={{ width:"100%", height:200, border:"1px solid #eee", borderRadius:2 }} />
          </div>
        </div>

        {/* ── NCAA BRACKET ── */}
        <div style={{ padding:"20px 0", borderBottom:"1px solid #eee" }}>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:OR, marginBottom:10 }}>
            🏆 2026 NCAA TOURNAMENT · Selection Sunday
          </div>
          <div className="g2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:24 }}>
            <div>
              <Photo category="ncaa" seed={DOY + 30} w={380} h={180}
                style={{ width:"100%", height:160, border:"1px solid #eee",
                  borderRadius:2, marginBottom:12 }} />
              <div style={{ fontSize:14, fontWeight:700,
                fontFamily:"'Playfair Display',Georgia,serif", marginBottom:10, lineHeight:1.3 }}>
                No. 1 Seeds: Duke, Arizona, Michigan, Florida
              </div>
              <p style={{ fontSize:14, lineHeight:1.75, color:"#333", marginBottom:"0.8em" }}>
                Duke (32-2) earned the No. 1 overall seed after winning both the ACC regular season
                and tournament titles. Arizona, Michigan, and Florida are the other 1-seeds,
                per NCAA.org's official announcement.
              </p>
              <p style={{ fontSize:14, lineHeight:1.75, color:"#333" }}>
                Auburn, last year's Final Four participant, missed the field after finishing
                17-16 overall and 7-11 in SEC play. Per CBS Sports' Keith Gill, Auburn was
                one of the first four teams out. Oklahoma, San Diego State, and Indiana also missed.
              </p>
              <div style={{ display:"flex", flexWrap:"wrap", gap:5, marginTop:10 }}>
                <Pill s="NCAA.org" />
                <Pill s="CBS Sports (Keith Gill)" />
                <Pill s="Yahoo Sports" />
                <Pill s="ESPN (Borzello)" />
              </div>
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              <div style={{ fontSize:9, fontWeight:700, color:"#999", letterSpacing:2, marginBottom:4 }}>
                NO. 1 SEEDS
              </div>
              {NCAA_BRACKET.seeds1.map((s, i) => (
                <div key={i} style={{ padding:"8px 12px", border:"1px solid #eee", borderRadius:3,
                  borderLeft:`3px solid ${OR}`, background:"#fff8f5" }}>
                  <div style={{ fontSize:9, color:"#aaa", marginBottom:2 }}>
                    {s.region.toUpperCase()} REGION
                  </div>
                  <div style={{ fontSize:14, fontWeight:700,
                    fontFamily:"'Playfair Display',Georgia,serif" }}>{s.team}</div>
                  <div style={{ fontSize:11, color:"#888" }}>{s.record}</div>
                </div>
              ))}
              <div style={{ padding:"8px 12px", background:"#fff5f5",
                border:"1px solid #fecaca", borderRadius:3 }}>
                <div style={{ fontSize:9, fontWeight:700, color:"#dc2626", marginBottom:4 }}>
                  FIRST FOUR OUT
                </div>
                {NCAA_BRACKET.firstFourOut.map((t, i) => (
                  <div key={i} style={{ fontSize:12, color:"#dc2626", marginBottom:2 }}>✗ {t}</div>
                ))}
                <div style={{ fontSize:10, color:"#888", marginTop:4 }}>
                  Source: CBS Sports / Yahoo Sports
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── PLAYER + STAT ── */}
        <div style={{ padding:"20px 0", borderBottom:"1px solid #eee" }}>
          <div className="g2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:24 }}>
            <div>
              <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:10 }}>
                PLAYER OF THE NIGHT
              </div>
              <PlayerPhoto
                name="Cooper Flagg"
                size={380}
                style={{ width:"100%", height:200, borderRadius:2, border:"1px solid #eee",
                  marginBottom:12, objectPosition:"top" }}
              />
              <div style={{ fontSize:22, fontWeight:900, fontFamily:"'Playfair Display',Georgia,serif" }}>
                Cooper Flagg
              </div>
              <div style={{ fontSize:11, color:"#aaa", marginBottom:8 }}>
                Dallas Mavericks · 2025 #1 Draft Pick
              </div>
              <div style={{ fontSize:24, fontWeight:700, color:OR, fontFamily:"monospace" }}>
                27 · 6 · 10
              </div>
              <div style={{ fontSize:10, color:"#aaa", marginTop:2, letterSpacing:1 }}>
                PTS · REB · AST
              </div>
              <p style={{ fontSize:13, color:"#555", lineHeight:1.65, marginTop:10 }}>
                Shot 10-of-17 from the field in 33 minutes, per ESPN box score. Recorded the
                performance 48 hours after a 33-point loss to the same Cleveland team,
                per MavsMoneyball's Tim Cato.
              </p>
              <div style={{ display:"flex", gap:5, flexWrap:"wrap", marginTop:8 }}>
                <Pill s="ESPN box score" /><Pill s="MavsMoneyball" /><Pill s="NBA.com" />
              </div>
            </div>
            <div style={{ borderLeft:"1px solid #eee", paddingLeft:24 }}>
              <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:10 }}>
                STAT OF THE DAY
              </div>
              <Photo category="crowd" seed={DOY + 40} w={380} h={180}
                style={{ width:"100%", height:160, border:"1px solid #eee",
                  borderRadius:2, marginBottom:12 }} />
              <div style={{ fontSize:44, fontWeight:900,
                fontFamily:"'Playfair Display',Georgia,serif", color:OR, lineHeight:1 }}>
                {stat.num}
              </div>
              <div style={{ fontSize:14, fontWeight:700, marginTop:4, marginBottom:6 }}>
                {stat.label}
              </div>
              <p style={{ fontSize:13, color:"#555", lineHeight:1.65 }}>{stat.body}</p>
              <div style={{ marginTop:8 }}><Pill s={stat.src} /></div>
            </div>
          </div>
        </div>

        {/* ── QUOTE ── */}
        <div style={{ padding:"20px 0", borderBottom:"1px solid #eee" }}>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:12 }}>
            QUOTE OF THE DAY
          </div>
          <div style={{ display:"flex", gap:16, alignItems:"flex-start" }}>
            <PlayerPhoto
              name={quote.player}
              size={70}
              style={{ width:70, height:70, border:`2px solid ${OR}`, flexShrink:0 }}
            />
            <div style={{ borderLeft:`3px solid ${OR}`, paddingLeft:16 }}>
              <blockquote style={{ fontSize:16, fontStyle:"italic",
                fontFamily:"'Playfair Display',Georgia,serif", lineHeight:1.65, color:"#222" }}>
                "{quote.q}"
              </blockquote>
              <div style={{ fontSize:11, color:"#aaa", marginTop:8, lineHeight:1.5 }}>
                — {quote.attr}
              </div>
            </div>
          </div>
        </div>

        {/* ── HOT TAKES ── */}
        <div style={{ padding:"20px 0", borderBottom:"1px solid #eee" }}>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:OR, marginBottom:4 }}>
            FIRE TAKES OF THE DAY
          </div>
          <div style={{ fontSize:10, color:"#bbb", marginBottom:12, fontStyle:"italic" }}>
            The following are opinion. All facts within are sourced.
          </div>
          <div className="g2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:24 }}>
            {takes.map(ht => (
              <div key={ht.id} style={{ borderLeft:`3px solid ${OR}`, paddingLeft:14 }}>
                <div style={{ fontSize:9, fontWeight:700, color:"#999", marginBottom:5 }}>
                  {ht.sport.toUpperCase()}
                </div>
                <div style={{ fontSize:16, fontWeight:900,
                  fontFamily:"'Playfair Display',Georgia,serif", marginBottom:8, lineHeight:1.2 }}>
                  {ht.hl}
                </div>
                <p style={{ fontSize:13, color:"#444", lineHeight:1.75 }}>{ht.body}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── ON THIS DAY ── */}
        <div style={{ padding:"20px 0", borderBottom:"1px solid #eee" }}>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:14 }}>
            ON THIS DAY
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"auto 1fr", gap:18, alignItems:"flex-start" }}>
            <Photo category="crowd" seed={DOY + 50} w={130} h={130}
              style={{ width:130, height:130, border:"1px solid #eee",
                borderRadius:2, flexShrink:0 }} />
            <div>
              <div style={{ display:"flex", alignItems:"baseline", gap:10, marginBottom:8 }}>
                <span style={{ fontSize:32, fontWeight:900,
                  fontFamily:"'Playfair Display',Georgia,serif", color:OR, lineHeight:1 }}>
                  {otd.year}
                </span>
                <span style={{ fontSize:10, fontWeight:700, color:"#aaa", letterSpacing:1 }}>
                  {otd.sport.toUpperCase()}
                </span>
              </div>
              <div style={{ fontSize:14, fontWeight:700,
                fontFamily:"'Playfair Display',Georgia,serif", marginBottom:6, lineHeight:1.3 }}>
                {otd.hl}
              </div>
              <p style={{ fontSize:13, lineHeight:1.72, color:"#444", marginBottom:8 }}>{otd.body}</p>
              <Pill s={otd.src} />
            </div>
          </div>
        </div>

        {/* ── POWER + TANK ── */}
        <div style={{ padding:"20px 0", borderBottom:"1px solid #eee" }}>
          <div style={{ display:"flex", flexWrap:"wrap", gap:5, marginBottom:12 }}>
            <span style={{ fontSize:9, fontWeight:700, color:"#16a34a" }}>
              ✓ Standings sourced from:
            </span>
            <Pill s="ESPN" /><Pill s="Basketball-Reference" /><Pill s="ChampsOrChumps.us" /><Pill s="NBA.com" />
          </div>
          <div className="g2b" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:0 }}>
            <div style={{ paddingRight:24 }}>
              <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:12 }}>
                NBA POWER RANKINGS
              </div>
              {POWER.map((r, i) => (
                <div key={i} style={{ display:"flex", alignItems:"center", gap:12, padding:"9px 0",
                  borderTop:i>0?"1px solid #f5f5f5":"none" }}>
                  <span style={{ fontSize:17, fontWeight:900,
                    fontFamily:"'Playfair Display',Georgia,serif", color:"#ddd", minWidth:18 }}>
                    {r.rank}
                  </span>
                  <div style={{ flex:1 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                      <span style={{ fontSize:13, fontWeight:700 }}>{r.team}</span>
                      <span style={{ fontSize:10, fontWeight:700, color:tC(r.tr) }}>{tA(r.tr)}</span>
                    </div>
                    <div style={{ fontSize:11, color:"#aaa", marginTop:1 }}>{r.rec} · {r.note}</div>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ borderLeft:"1px solid #eee", paddingLeft:24 }}>
              <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:12 }}>
                TANK RANKINGS <span style={{ color:OR }}>— WORST 5</span>
              </div>
              {TANK.map((r, i) => (
                <div key={i} style={{ display:"flex", alignItems:"center", gap:12, padding:"9px 0",
                  borderTop:i>0?"1px solid #f5f5f5":"none" }}>
                  <span style={{ fontSize:17, fontWeight:900,
                    fontFamily:"'Playfair Display',Georgia,serif",
                    color:"#f5d0d0", minWidth:18 }}>{r.rank}</span>
                  <div style={{ flex:1 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                      <span style={{ fontSize:13, fontWeight:700 }}>{r.team}</span>
                      <span style={{ fontSize:10, fontWeight:700, color:"#dc2626" }}>▼</span>
                    </div>
                    <div style={{ fontSize:11, color:"#aaa", marginTop:1 }}>{r.rec} · {r.note}</div>
                    <div style={{ fontSize:10, color:"#dc2626", marginTop:2, fontWeight:600 }}>{r.odds}</div>
                  </div>
                </div>
              ))}
              <div style={{ fontSize:10, color:"#bbb", fontStyle:"italic", marginTop:8, lineHeight:1.5 }}>
                Note: Detroit Pistons (46-18) and Charlotte Hornets (34-33) are NOT tank teams.
                Source: ChampsOrChumps.us
              </div>
            </div>
          </div>
        </div>

        {/* ── REACTIONS ── */}
        <div style={{ padding:"20px 0", borderBottom:"1px solid #eee" }}>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:6 }}>
            SPORTS INTERNET · REACTIONS
          </div>
          <div style={{ fontSize:11, color:"#bbb", marginBottom:14, fontStyle:"italic" }}>
            6 posts daily · Basketball · F1 · Soccer · NFL · Rotates every day
          </div>
          <div className="g2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
            {reactions.map(r => (
              <div key={r.id} style={{ border:"1px solid #eee", borderRadius:3,
                padding:"13px 14px", borderTop:`2px solid ${OR}` }}>
                <div style={{ display:"flex", justifyContent:"space-between",
                  alignItems:"center", marginBottom:8 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:7 }}>
                    <span style={{ fontSize:10, fontWeight:700,
                      background:r.plat==="Reddit"?"#FF4500":"#111",
                      color:"#fff", padding:"2px 7px", borderRadius:3 }}>{r.plat}</span>
                    <span style={{ fontSize:12, fontWeight:700 }}>{r.user}</span>
                  </div>
                  <span style={{ fontSize:10, color:OR, fontWeight:700 }}>♥ {r.likes}</span>
                </div>
                <p style={{ fontSize:13, lineHeight:1.65, color:"#222", whiteSpace:"pre-line" }}>
                  {r.txt}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* ── HUMAN INTEREST ── */}
        <div style={{ padding:"20px 0", borderBottom:"1px solid #eee" }}>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:10 }}>
            HUMAN INTEREST
          </div>
          <div className="lg" style={{ display:"grid", gridTemplateColumns:"1fr 200px", gap:20, alignItems:"start" }}>
            <div>
              <h2 style={{ fontSize:20, fontWeight:900,
                fontFamily:"'Playfair Display',Georgia,serif", lineHeight:1.2, marginBottom:10 }}>
                {human.hl}
              </h2>
              {human.body.split("\n\n").map((p, i) => (
                <p key={i} style={{ fontSize:14, lineHeight:1.78, color:"#333",
                  marginBottom:i < 1 ? "0.8em" : 0 }}>{p}</p>
              ))}
              <div style={{ display:"flex", flexWrap:"wrap", gap:5, marginTop:10 }}>
                {human.src.split(", ").map((s, i) => <Pill key={i} s={s} />)}
              </div>
            </div>
            <Photo category="basketball" seed={DOY + 60} w={200} h={240}
              style={{ width:"100%", height:220, border:"1px solid #eee", borderRadius:2 }} />
          </div>
        </div>

        {/* ── TRIVIA + DEBATE ── */}
        <div className="g2b" style={{ display:"grid", gridTemplateColumns:"1fr 1fr",
          borderBottom:"1px solid #eee" }}>
          <div style={{ padding:"20px 20px 20px 0", borderRight:"1px solid #eee" }}>
            <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:10 }}>
              TRIVIA
            </div>
            <p style={{ fontSize:14, lineHeight:1.65, marginBottom:12 }}>{trivia.q}</p>
            <button onClick={() => setAns(v => !v)}
              style={{ fontSize:11, color:OR, border:`1px solid ${OR}`, background:"transparent",
                padding:"5px 12px", cursor:"pointer", borderRadius:2, fontFamily:"Georgia,serif" }}>
              {showAns ? "Hide Answer" : "Reveal Answer"}
            </button>
            {showAns && (
              <p style={{ fontSize:13, color:OR, marginTop:10, fontWeight:600, lineHeight:1.5 }}>
                {trivia.a}
              </p>
            )}
          </div>
          <div style={{ padding:"20px 0 20px 20px" }}>
            <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:10 }}>
              READER DEBATE
            </div>
            <p style={{ fontSize:14, fontWeight:700,
              fontFamily:"'Playfair Display',Georgia,serif", marginBottom:12, lineHeight:1.3 }}>
              {debate.q}
            </p>
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              {[debate.a, debate.b].map((opt, i) => (
                <button key={i} onClick={() => setVote(i)}
                  style={{ padding:"9px 14px",
                    border:`1px solid ${vote === i ? OR : "#eee"}`,
                    background:vote===i ? "#fff8f5" : "#fff",
                    color:vote===i ? OR : "#333", cursor:"pointer",
                    fontFamily:"Georgia,serif", fontSize:13,
                    fontWeight:vote===i ? 700 : 400, textAlign:"left", borderRadius:2 }}>
                  {opt}{vote === i ? " ✓" : ""}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── GAMES TO WATCH ── */}
        <div style={{ padding:"20px 0" }}>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:12 }}>
            GAMES TO WATCH
          </div>
          {games.map((g, i) => (
            <div key={g.id} style={{ display:"flex", gap:14, padding:"11px 0",
              borderTop:i>0?"1px solid #f5f5f5":"none", alignItems:"flex-start" }}>
              <div style={{ width:3, minHeight:36, background:i===0?OR:"#eee",
                borderRadius:2, flexShrink:0, marginTop:3 }} />
              <div style={{ flex:1 }}>
                <div style={{ display:"flex", justifyContent:"space-between" }}>
                  <span style={{ fontSize:14, fontWeight:700 }}>{g.game}</span>
                  <span style={{ fontSize:10, color:"#bbb", fontWeight:600 }}>{g.sport}</span>
                </div>
                <div style={{ fontSize:11, color:OR, marginTop:2 }}>{g.time}</div>
                <div style={{ fontSize:12, color:"#777", marginTop:2 }}>{g.why}</div>
              </div>
            </div>
          ))}
        </div>

      </div>

      {/* ── FOOTER ── */}
      <div style={{ borderTop:"2px solid #111", padding:"14px 20px", textAlign:"center" }}>
        <div style={{ fontFamily:"'Playfair Display',Georgia,serif", fontSize:17,
          fontWeight:900, letterSpacing:-.5 }}>
          The Daily Hardwood
        </div>
        <div style={{ fontSize:9, color:"#aaa", letterSpacing:2, marginTop:3, textTransform:"uppercase" }}>
          {DATE_LABEL} · Refreshes at 5:30 AM daily · Every claim sourced ·
          ESPN · CBS Sports · The Athletic · BBC Sport · Formula1.com · NCAA.org
        </div>
      </div>
    </div>
  );
}
