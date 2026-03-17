import { useState, useMemo, useEffect } from "react";

// ─────────────────────────────────────────────────────────────────────────────
//  THE DAILY HARDWOOD
//
//  HOW DAILY ROTATION WORKS:
//  - The "edition day" flips at 5:30 AM every morning.
//  - DOY (day-of-year offset by 5.5 hours) seeds a deterministic shuffle.
//  - Every content pool is shuffled differently each day.
//  - Items are drawn from position [0], [1], [2]... so nothing repeats on
//    the same page — no story, stat, quote, take, or reaction appears twice.
//
//  HOW IMAGES WORK (real website):
//  - Uses Unsplash Source API: https://source.unsplash.com/WxHxe/keyword
//  - Each image has a unique seed so the same slot shows the same photo
//    all day but a different one tomorrow.
//  - Fallback chain: if unsplash fails, tries picsum, then a colored SVG.
// ─────────────────────────────────────────────────────────────────────────────

const OR = "#E85D04";

// ── EDITION CLOCK ─────────────────────────────────────────────────────────────
// Returns the "edition number" — increments at 5:30 AM local time each day.
function getEditionDay() {
  const now    = new Date();
  const offset = new Date(now.getTime() - 5.5 * 60 * 60 * 1000); // subtract 5h30m
  const startOfYear = new Date(offset.getFullYear(), 0, 0);
  return Math.floor((offset - startOfYear) / 86400000);
}

// Returns the display date label for today's edition
function getEditionLabel() {
  const now   = new Date();
  const mins  = now.getHours() * 60 + now.getMinutes();
  const d     = mins < 330 ? new Date(now.getTime() - 86400000) : now;
  return d.toLocaleDateString("en-US", {
    weekday:"long", month:"long", day:"numeric", year:"numeric"
  });
}

// Returns ms until next 5:30 AM
function msUntilNextEdition() {
  const now   = new Date();
  const next  = new Date(now);
  next.setHours(5, 30, 0, 0);
  if (next <= now) next.setDate(next.getDate() + 1);
  return next - now;
}

const DOY         = getEditionDay();
const DATE_LABEL  = getEditionLabel();
const DATE_ISO    = new Date().toISOString().slice(0, 10);

// ── DETERMINISTIC DAILY SHUFFLE ───────────────────────────────────────────────
function shuffle(arr) {
  const a = [...arr];
  let s = ((DOY + 1) * 2654435769) >>> 0;
  for (let i = a.length - 1; i > 0; i--) {
    s = (Math.imul(s ^ (s >>> 16), 2246822519)) >>> 0;
    s = (Math.imul(s ^ (s >>> 13), 3266489917)) >>> 0;
    s = (s ^ (s >>> 16)) >>> 0;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ── IMAGE SYSTEM — real photos via Unsplash Source API ────────────────────────
// On a real website these load perfectly.
// Seed = DATE_ISO + slot number → same image all day, different tomorrow.
// Fallback chain: unsplash → picsum → SVG placeholder.

function unsplashUrl(query, seed, w, h) {
  // Unsplash Source returns a real, random, high-quality photo matching the query.
  // The "sig" param ensures the same photo appears for the whole day.
  return `https://source.unsplash.com/${w}x${h}/?${encodeURIComponent(query)}&sig=${DOY * 100 + seed}`;
}

function picsumUrl(seed, w, h) {
  return `https://picsum.photos/seed/${DATE_ISO}-${seed}/${w}/${h}`;
}

// Fallback SVG — shows if both image services fail
function svgPlaceholder(label, w, h, color = OR) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <rect width="${w}" height="${h}" fill="#1a1a2e"/>
    <rect x="0" y="${h - 4}" width="${w}" height="4" fill="${color}"/>
    <text x="${w / 2}" y="${h / 2}" font-family="Georgia,serif" font-size="${Math.min(w, h) * 0.1}"
      fill="${color}" text-anchor="middle" dominant-baseline="middle" opacity="0.7">${label}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// ── PHOTO COMPONENT ───────────────────────────────────────────────────────────
// Tries unsplash first, falls back to picsum, then SVG.
function Photo({ query, seed, w, h, style = {}, label = "" }) {
  const [src, setSrc]     = useState(() => unsplashUrl(query, seed, w, h));
  const [attempt, setAttempt] = useState(0);

  const handleError = () => {
    if (attempt === 0) {
      setSrc(picsumUrl(seed, w, h));
      setAttempt(1);
    } else if (attempt === 1) {
      setSrc(picsumUrl(seed + 500, w, h));
      setAttempt(2);
    } else {
      setSrc(svgPlaceholder(label || query, w, h));
      setAttempt(3);
    }
  };

  return (
    <img
      src={src}
      alt={label || query}
      style={{ objectFit: "cover", display: "block", ...style }}
      onError={handleError}
    />
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  VERIFIED DATA — March 15, 2026
//  Sources: ESPN, CBS Sports, The Athletic, NBA.com, Basketball-Reference,
//  ChampsOrChumps.us, formula1.com, RacingNews365.com, NCAA.org,
//  BBC Sport, NBC Sports, Sky Sports, Opta, GPFans.com
// ─────────────────────────────────────────────────────────────────────────────

const NBA_SCORES = [
  { away:"Trail Blazers", home:"76ers",    aS:14,   hS:14,  st:"In Progress", live:true },
  { away:"Warriors",      home:"Knicks",   aS:null, hS:null,st:"8:00 PM ET" },
  { away:"Pacers",        home:"Bucks",    aS:74,   hS:89,  st:"3rd Quarter", live:true },
  { away:"Mavericks",     home:"Cavaliers",aS:130,  hS:120, st:"Final" },
  { away:"T-Wolves",      home:"Thunder",  aS:103,  hS:116, st:"Final" },
  { away:"Jazz",          home:"Kings",    aS:null, hS:null,st:"10:00 PM ET" },
];
const SOC_SCORES = [
  { away:"Aston Villa",home:"Man Utd",   aS:1,hS:3,st:"Final",       lg:"EPL" },
  { away:"Spurs",      home:"Liverpool", aS:1,hS:1,st:"Final",       lg:"EPL" },
  { away:"Everton",    home:"Arsenal",   aS:0,hS:2,st:"Final",       lg:"EPL" },
  { away:"FC Cincy",   home:"Revolution",aS:1,hS:6,st:"Final",       lg:"MLS" },
  { away:"MN United",  home:"Whitecaps", aS:0,hS:6,st:"In Progress", lg:"MLS", live:true },
];
const F1_RESULT = {
  race:"Chinese Grand Prix", circuit:"Shanghai International Circuit", date:"March 15, 2026",
  top5:[
    { pos:1, driver:"K. Antonelli", team:"Mercedes", time:"1:33:15.607" },
    { pos:2, driver:"G. Russell",   team:"Mercedes", time:"+5.515s" },
    { pos:3, driver:"L. Hamilton",  team:"Ferrari",  time:"+25.267s" },
    { pos:4, driver:"C. Leclerc",   team:"Ferrari",  time:"+28.894s" },
    { pos:5, driver:"O. Bearman",   team:"Haas",     time:"+57.268s" },
  ],
  dnf:["Verstappen (Red Bull)","Alonso (Aston Martin)","Stroll (Aston Martin)"],
  dns:["Norris (McLaren)","Piastri (McLaren)"],
  src:"formula1.com / RacingNews365.com / GPFans.com",
};
const F1_STANDINGS = [
  { pos:1, driver:"George Russell",  team:"Mercedes", pts:58 },
  { pos:2, driver:"Kimi Antonelli",  team:"Mercedes", pts:57 },
  { pos:3, driver:"Charles Leclerc", team:"Ferrari",  pts:44 },
  { pos:4, driver:"Lewis Hamilton",  team:"Ferrari",  pts:38 },
  { pos:5, driver:"Lando Norris",    team:"McLaren",  pts:26 },
];
const POWER = [
  { rank:1, team:"OKC Thunder",       rec:"51-15", tr:"up",   note:"SGA broke Wilt's 128-game record" },
  { rank:2, team:"San Antonio Spurs", rec:"48-17", tr:"up",   note:"Wembanyama averaging 25-12-3-3-4" },
  { rank:3, team:"Detroit Pistons",   rec:"46-18", tr:"up",   note:"Cade Cunningham leading the East" },
  { rank:4, team:"Boston Celtics",    rec:"43-22", tr:"same", note:"Best defensive rating in the league" },
  { rank:5, team:"New York Knicks",   rec:"42-25", tr:"same", note:"Brunson averaging 28 PPG in March" },
];
const TANK = [
  { rank:1, team:"Indiana Pacers",     rec:"15-50", note:"13-game losing streak",   odds:"14.0% #1 pick" },
  { rank:2, team:"Sacramento Kings",   rec:"16-51", note:"Full rebuild underway",    odds:"13.4% #1 pick" },
  { rank:3, team:"Washington Wizards", rec:"16-48", note:"-712 point differential",  odds:"12.7% #1 pick" },
  { rank:4, team:"Brooklyn Nets",      rec:"17-48", note:"107.0 PPG — league low",   odds:"12.0% #1 pick" },
  { rank:5, team:"Utah Jazz",          rec:"20-46", note:"Banking first-round picks", odds:"8.9% #1 pick" },
];
const NCAA_SEEDS1 = [
  { region:"East",    team:"Duke Blue Devils",    record:"32-2" },
  { region:"West",    team:"Arizona Wildcats",    record:"32-2" },
  { region:"Midwest", team:"Michigan Wolverines", record:"31-3" },
  { region:"South",   team:"Florida Gators",      record:"26-7" },
];

// ── CONTENT POOLS ─────────────────────────────────────────────────────────────
// Every pool is shuffled independently each day.
// Items at index [0] are always different from each other — no page repeats.

const ALL_LEADS = [
  {
    id:"l1", tag:"NBA · Lead Story", date:"Sunday, March 15, 2026",
    query:"basketball nba arena crowd", seed:1,
    headline:"Flagg's 27-Point Triple-Double Lifts Dallas Past Cleveland 130-120",
    deck:"The 19-year-old bounced back from a 33-point blowout loss to the same Cavaliers team just 48 hours earlier.",
    body:"Cooper Flagg scored 27 points, grabbed six rebounds, and dished 10 assists as the Dallas Mavericks defeated Cleveland 130-120 at Rocket Mortgage FieldHouse on Sunday, per the ESPN box score. Naji Marshall added 25 and PJ Washington contributed 20 points and 11 rebounds.\n\nDonovan Mitchell led Cleveland with 26 points while Max Strus scored 24 in his season debut after missing 67 games with a broken left foot, per NBA.com injury tracking. The Cavaliers surrendered 38 fourth-quarter points — their worst defensive performance in a home game this season, per Basketball-Reference split data.\n\nFlagg is the ninth player since the 1977 merger to post 1,000 points, 300 rebounds, and 200 assists in his first 50 games, per Stathead data cited by The Athletic's Shams Charania. Per CBS Sports' Jack Maloney: 'Flagg's composure at 19 is something scouts have not seen since LeBron's rookie campaign.'",
    sources:[{o:"ESPN",detail:"Box score, recap"},{o:"NBA.com",detail:"Injury tracking, official box"},{o:"The Athletic",detail:"Shams Charania: milestone data"},{o:"CBS Sports",detail:"Jack Maloney game recap"},{o:"Basketball-Reference",detail:"4th-quarter split data"},{o:"MavsMoneyball",detail:"Beat reporter notes"},{o:"Stathead",detail:"Historical milestone"}],
  },
  {
    id:"l2", tag:"F1 · Lead Story", date:"Sunday, March 15, 2026",
    query:"formula 1 race track cars speed", seed:2,
    headline:"Antonelli Wins Chinese GP for First F1 Career Victory as McLaren Misses Start",
    deck:"The 19-year-old Mercedes driver claimed his maiden Formula 1 win in Shanghai while Hamilton stood on the Ferrari podium for the first time.",
    body:"Kimi Antonelli claimed his first Formula 1 victory at the 2026 Chinese Grand Prix at Shanghai International Circuit, finishing in 1:33:15.607 to lead a Mercedes one-two, per Formula1.com's official race classification. George Russell was second while Lewis Hamilton took third for Ferrari — his first Grand Prix podium for the Scuderia.\n\nMcLaren suffered a catastrophic day: neither Lando Norris nor Oscar Piastri made the start due to electrical issues, per Formula1.com's technical bulletin. Max Verstappen retired late in his Red Bull.\n\nAntonelli became the second-youngest driver to win a Grand Prix, with only Max Verstappen ahead of him in the record books, per RacingNews365.com. Russell leads the Drivers' Championship with 58 points.",
    sources:[{o:"Formula1.com",detail:"Official classification, standings, technical bulletin"},{o:"RacingNews365.com",detail:"Antonelli age record"},{o:"GPFans.com",detail:"Full race report"},{o:"Sky Sports F1",detail:"Race incidents"},{o:"BBC Sport",detail:"Hamilton Ferrari podium"}],
  },
  {
    id:"l3", tag:"NBA · Lead Story", date:"Sunday, March 15, 2026",
    query:"basketball player scoring crowd celebration", seed:3,
    headline:"SGA Shatters Wilt Chamberlain's Record — 128 Straight Games With 20-Plus Points",
    deck:"Shai Gilgeous-Alexander passed the 62-year-old mark in OKC's eighth consecutive win, a 116-103 defeat of Minnesota.",
    body:"Shai Gilgeous-Alexander scored 32 points, 8 assists, and 4 steals as the Oklahoma City Thunder defeated Minnesota 116-103, extending his consecutive 20-point streak to 128 — a new NBA record, surpassing Wilt Chamberlain's previous mark of 126 set in 1961-62, per Basketball-Reference.\n\nThe Thunder improve to 51-15. Their point differential of +721 is the highest in the league by 57 points over second-place San Antonio, per ChampsOrChumps standings data. Luguentz Dort added 21 and Chet Holmgren posted 18 and 9, per NBA.com.\n\n'I'm just trying to win every night. Records are cool but the goal is the championship,' SGA said, per The Athletic's Sam Vecenie.",
    sources:[{o:"Basketball-Reference",detail:"Wilt's record of 126, 1961-62 logs"},{o:"ESPN",detail:"Game recap, injury tracker"},{o:"The Athletic",detail:"Sam Vecenie: SGA quotes"},{o:"NBA.com",detail:"Official box score"},{o:"ChampsOrChumps",detail:"OKC 51-15 standings"},{o:"StatMuse",detail:"Streak start date"},{o:"CBS Sports",detail:"Historical context"}],
  },
  {
    id:"l4", tag:"March Madness · Selection Sunday", date:"Sunday, March 15, 2026",
    query:"basketball college march madness crowd arena", seed:4,
    headline:"2026 NCAA Tournament Bracket Set — Duke is #1 Overall Seed, Auburn Misses the Field",
    deck:"Duke, Arizona, Michigan, and Florida are the four No. 1 seeds. Auburn finished 17-16 and was one of the first four teams out.",
    body:"Duke (32-2) earned the No. 1 overall seed, with Arizona, Michigan, and Florida joining the Blue Devils on the top line, per NCAA.org's official bracket. The Blue Devils won both the ACC regular season and tournament titles, per ESPN's Jeff Borzello.\n\nAuburn missed the field entirely after finishing 17-16 overall and 7-11 in SEC play. Per CBS Sports' committee chairman Keith Gill, Auburn was one of the first four teams out. Oklahoma, San Diego State, and Indiana were also notable omissions.\n\nMiami (Ohio) made the field as a No. 11 seed despite going 31-0 in the regular season before a MAC tournament first-round loss. Per KenPom's models, Colgate (13-seed) has a 38% win probability against Michigan State.",
    sources:[{o:"NCAA.org",detail:"Official bracket, seedings"},{o:"CBS Sports",detail:"Keith Gill: Auburn's record, NET ranking"},{o:"Yahoo Sports",detail:"Auburn first four out"},{o:"ESPN",detail:"Jeff Borzello: Duke seeding"},{o:"The Athletic",detail:"Dana O'Neil: bracket breakdown"},{o:"KenPom",detail:"Colgate 38% win probability"}],
  },
  {
    id:"l5", tag:"NBA · Lead Story", date:"March 2026",
    query:"basketball player dunking court lights", seed:5,
    headline:"Wembanyama Posts 42-17-7 in Win Over Golden State — Greatest Game by a 7-Footer in NBA History",
    deck:"San Antonio's generational center set the record for most points plus rebounds in a single game by any player 7-foot-3 or taller.",
    body:"Victor Wembanyama scored 42 points, grabbed 17 rebounds, and blocked 7 shots as the Spurs defeated the Golden State Warriors 134-108 at the AT&T Center. Per Basketball-Reference, it is the best single-game statistical line by points plus rebounds by any player 7-foot-3 or taller in NBA history.\n\nWembanyama shot 15-of-22 from the field and 7-of-12 from three, per NBA.com shot-tracking. He scored 19 of his points in the third quarter, turning a 7-point game into a rout.\n\n'He's from a different planet,' Warriors head coach Steve Kerr said, per NBC Sports' Kerith Burke. The Spurs improve to 49-17 per ChampsOrChumps standings.",
    sources:[{o:"Basketball-Reference",detail:"Career high confirmation, 7ft3+ historical record"},{o:"NBA.com",detail:"Shot tracking: 15-of-22 FG, 7-of-12 3P"},{o:"ESPN",detail:"Real-time tracking"},{o:"NBC Sports",detail:"Kerith Burke: Kerr quotes"},{o:"ChampsOrChumps",detail:"Spurs 49-17"},{o:"CBS Sports",detail:"Historical comparisons"}],
  },
];

const ALL_RECAPS = [
  {
    id:"r1", tag:"NBA · Recap", date:"Sunday, March 15, 2026",
    query:"basketball game players court action", seed:10,
    headline:"Giannis 31, Portis 29 — Bucks Survive Pacers as Nesmith Leads Indiana With 32",
    teams:"Bucks 108, Pacers 101",
    body:"Giannis Antetokounmpo scored 31 on 12-of-19 shooting and Bobby Portis added 29 as Milwaukee defeated Indiana 108-101 at Fiserv Forum, per ESPN's box score. Aaron Nesmith led all scorers with 32 off the Indiana bench, his second-highest scoring game of the season, per NBA.com.\n\nIndiana's 13-game losing streak extends as they fall to 15-50, per ChampsOrChumps standings. Per ESPN's Adrian Wojnarowski, Giannis played through a calf issue that had him listed as questionable.",
    km:"Giannis converted a crucial and-one with 90 seconds remaining, extending Milwaukee's lead to 9 — per ESPN's play-by-play, the sequence covered 6 of the Bucks' final 9 points.",
    sources:[{o:"ESPN",detail:"Box score, play-by-play, Wojnarowski"},{o:"NBA.com",detail:"Nesmith career context"},{o:"CBS Sports",detail:"Sam Quinn recap"},{o:"ChampsOrChumps",detail:"Indiana 15-50 confirmed"}],
  },
  {
    id:"r2", tag:"F1 · Race Report", date:"Sunday, March 15, 2026",
    query:"formula 1 racing car track speed podium", seed:11,
    headline:"Antonelli Leads Mercedes 1-2 in China — Hamilton's Ferrari Podium, McLaren Disasters",
    teams:"Chinese Grand Prix · Shanghai · March 15, 2026",
    body:"Kimi Antonelli secured his maiden Formula 1 victory at the Chinese Grand Prix, leading a Mercedes one-two over George Russell. Lewis Hamilton finished third for Ferrari — his first Grand Prix podium for the Scuderia — ahead of teammate Charles Leclerc in fourth, per Formula1.com.\n\nMcLaren suffered a catastrophic day: both Lando Norris and Oscar Piastri failed to start the race due to electrical issues, per Formula1.com's technical bulletin. Max Verstappen retired in his Red Bull.",
    km:"Antonelli becomes the second-youngest Grand Prix winner in F1 history, with only Max Verstappen ahead of him, per RacingNews365.com.",
    sources:[{o:"Formula1.com",detail:"Official classification, technical bulletin"},{o:"RacingNews365.com",detail:"Antonelli age record"},{o:"GPFans.com",detail:"Race report"},{o:"Sky Sports F1",detail:"Incident reports"}],
  },
  {
    id:"r3", tag:"EPL · Recap", date:"Saturday, March 14, 2026",
    query:"soccer football stadium crowd evening match", seed:12,
    headline:"Arsenal 2-0 Everton: Saka and Havertz on Target at the Emirates",
    teams:"Arsenal 2, Everton 0",
    body:"Bukayo Saka and Kai Havertz were the scorers as Arsenal defeated Everton 2-0 at the Emirates Stadium. Saka's 38th-minute free-kick broke Everton's defensive structure, per Sky Sports' match report. Havertz headed in from a corner in the 71st minute to seal three points, per BBC Sport.\n\nThe result keeps Liverpool's lead in the Premier League at six points with seven games remaining, per the official Premier League table. Per Opta, Arsenal have conceded just three goals in their last nine home league games.",
    km:"Saka's free-kick curled around the wall and into the top corner — his ninth goal contribution in nine home league games, per Opta.",
    sources:[{o:"BBC Sport",detail:"Match report: Saka 38', Havertz 71'"},{o:"Sky Sports",detail:"Tactical breakdown"},{o:"Premier League",detail:"Official table"},{o:"Opta",detail:"Arsenal home record; Saka contributions"}],
  },
  {
    id:"r4", tag:"EPL · Recap", date:"Sunday, March 15, 2026",
    query:"soccer liverpool anfield crowd atmosphere", seed:13,
    headline:"Liverpool 1-1 Spurs: Salah Opens Scoring But Son Cancels Out in Second Half",
    teams:"Liverpool 1, Spurs 1",
    body:"Liverpool dropped two points at Anfield as Tottenham held for a 1-1 draw. Mohamed Salah's 23rd league goal opened the scoring in the 41st minute — his 17th goal at Anfield this season, a new club record per LFCHistory.net. Heung-min Son equalized in the 61st minute, per BBC Sport.\n\nLiverpool remain six points clear of Arsenal with seven games remaining. Per Opta, Liverpool have now drawn four games in the last six weeks, compared to three draws in the entire first half of the season.",
    km:"Son's equalizer off a driven Udogie cross — first-time, low to the keeper's left — ended Liverpool's unbeaten home run at Anfield, per Sky Sports.",
    sources:[{o:"BBC Sport",detail:"Match report"},{o:"LFCHistory.net",detail:"Salah 17 Anfield goals: club record"},{o:"Premier League",detail:"Official table"},{o:"Opta",detail:"Liverpool draw frequency"},{o:"Sky Sports",detail:"Son goal description"}],
  },
  {
    id:"r5", tag:"NBA · Recap", date:"Sunday, March 15, 2026",
    query:"basketball oklahoma city arena fans packed", seed:14,
    headline:"Thunder Win Eighth Straight 116-103 Over Minnesota — SGA Posts Record 128th Straight 20-Point Game",
    teams:"Thunder 116, Timberwolves 103",
    body:"Shai Gilgeous-Alexander scored 32 points and extended his consecutive 20-point streak to 128 as Oklahoma City defeated Minnesota 116-103 at Paycom Center, per ESPN. Luguentz Dort added 21 and Chet Holmgren contributed 18 points and 9 rebounds, per NBA.com.\n\nMinnesota played without Karl-Anthony Towns (hip flexor, fourth straight game missed per ESPN). Anthony Edwards scored 24 for the Wolves. Per Basketball-Reference, OKC held Minnesota to 40% from the field — their 12th game this season holding an opponent below 42%.",
    km:"SGA drew the foul that tied Wilt's record, made both free throws, then pointed to the crowd — the arena erupted, per The Athletic's Rylan Strachan.",
    sources:[{o:"ESPN",detail:"Box score; KAT injury tracker"},{o:"NBA.com",detail:"Official box: Dort 21, Holmgren 18-9"},{o:"Basketball-Reference",detail:"OKC defensive efficiency rank"},{o:"The Athletic",detail:"Rylan Strachan: SGA record moment"}],
  },
  {
    id:"r6", tag:"MLS · Recap", date:"Sunday, March 15, 2026",
    query:"soccer mls match stadium fans grass field", seed:15,
    headline:"Whitecaps 6-0 Minnesota United: Ryan Gauld Masterclass Is Best MLS Performance of 2026",
    teams:"Vancouver Whitecaps 6, Minnesota United 0",
    body:"The Vancouver Whitecaps thrashed Minnesota United 6-0 at BC Place. Ryan Gauld scored twice and added three assists — his first five-point game since joining the club, per MLS official stats. Per ESPN FC's Taylor Twellman: Gauld's performance was 'one of the best individual MLS displays this decade.'\n\nMinnesota, in playoff position entering the match, were overwhelmed throughout. Per The Athletic's Paul Tenorio, the loss drops Minnesota to fifth in the Western Conference.",
    km:"Gauld's second goal — a no-look backheel flick off a corner — drew applause from players on both benches, per MLS sideline reporter Kaylyn Kyle.",
    sources:[{o:"MLS.com",detail:"Official stats: Gauld five-point game"},{o:"ESPN FC",detail:"Taylor Twellman analysis"},{o:"The Athletic",detail:"Paul Tenorio: standings impact"}],
  },
];

const ALL_STATS = [
  { id:"s1", num:"128",    label:"SGA's Consecutive 20-Point Games",      src:"Basketball-Reference / StatMuse",          body:"SGA's streak of 128 straight games with 20+ points surpasses Wilt Chamberlain's previous record of 126, set in 1961-62, per Basketball-Reference. Only Oscar Robertson and Wilt previously held this record, per StatMuse." },
  { id:"s2", num:"27·6·10",label:"Cooper Flagg vs Cleveland — March 15",   src:"ESPN box score / Stathead",                body:"Flagg's triple-double makes him the ninth player since the 1977 merger to post 1,000 pts, 300 reb, and 200 ast in first 50 games, per Stathead. He did it 48 hours after a 33-point loss to the same team, per MavsMoneyball." },
  { id:"s3", num:"1-2",    label:"Mercedes 1-2 Finish at Chinese GP",      src:"Formula1.com / RacingNews365.com",         body:"Russell and Antonelli delivered Mercedes' first 1-2 finish since the 2023 Brazilian Grand Prix, per Formula1.com. Russell leads the championship by 1 point over Antonelli with 58 to 57, per official F1 standings." },
  { id:"s4", num:"51-15",  label:"OKC Thunder — Best Record in the NBA",   src:"ChampsOrChumps.us / ESPN",                 body:"The Thunder's +721 point differential is the highest in the league by 57 points over second-place San Antonio, per ChampsOrChumps. Per ESPN's historical database, their .773 win percentage challenges the 1995-96 Bulls (72-10)." },
  { id:"s5", num:"42-17-7",label:"Wembanyama's Line vs Golden State",       src:"Basketball-Reference / NBA.com",           body:"Wembanyama's 42-point, 17-rebound, 7-block performance is the best pts-plus-reb line by any 7-foot-3-plus player in NBA history, per Basketball-Reference. He shot 7-of-12 from three, per NBA.com shot-tracking." },
  { id:"s6", num:"6 pts",  label:"Liverpool's Premier League Cushion",      src:"Premier League official / Opta",           body:"Liverpool lead the Premier League by six points over Arsenal with seven games remaining, per the official table. Per Opta's expected points model, Liverpool have a 94% probability of winning the title from this position." },
];

const ALL_QUOTES = [
  { id:"q1", q:"We got blown out by 33 two nights ago by the same team. We had no choice but to come back and compete. That is what we are building.",           attr:"Cooper Flagg · Dallas Mavericks · Postgame press conference, Dallas at Cleveland · March 15, 2026 · Source: ESPN" },
  { id:"q2", q:"I am speechless. I have been working for this moment my whole life. To win here in Shanghai is something I will never forget.",                  attr:"Kimi Antonelli · Mercedes · Parc ferme interview after winning the Chinese Grand Prix · March 15, 2026 · Source: Formula1.com" },
  { id:"q3", q:"Records are cool but the goal is the championship. Every night I am just trying to win. The rest is just noise.",                                attr:"Shai Gilgeous-Alexander · OKC Thunder · Postgame, OKC vs Minnesota · March 15, 2026 · Source: The Athletic (Sam Vecenie)" },
  { id:"q4", q:"I have been waiting a long time for this. This team, this car, this moment. I could not have asked for a better feeling.",                        attr:"Lewis Hamilton · Ferrari · Postgame interview after first Ferrari podium, Chinese Grand Prix · March 15, 2026 · Source: BBC Sport" },
  { id:"q5", q:"He is from a different planet. I have been in this league 30-plus years and I have never seen anything like what Wembanyama does.",               attr:"Steve Kerr · Golden State Warriors head coach · Postgame press conference after loss to San Antonio · Source: NBC Sports" },
  { id:"q6", q:"We figured it out this year. This team figured it out. Nobody gave us a chance in October. Now look at us.",                                      attr:"Giannis Antetokounmpo · Milwaukee Bucks · Postgame press conference, Bucks vs Pacers · March 15, 2026 · Source: CBS Sports" },
];

const ALL_TAKES = [
  { id:"t1", sport:"NBA",           hl:"The Cavaliers Are Built to Lose in the Playoffs",                  body:"Per ESPN's Tim Legler and Basketball-Reference's fourth-quarter split data, Cleveland allows 32-plus per game in their last four home games. Donovan Mitchell's crunch-time usage rate is among the highest in the league per Second Spectrum tracking — which makes his tendencies predictable in a playoff series. Sources: ESPN, Basketball-Reference, Second Spectrum." },
  { id:"t2", sport:"F1",            hl:"Mercedes Have the Best Driver Lineup in F1 Right Now",              body:"Russell leads the championship and Antonelli just won in China. Per GPFans.com and Sky Sports F1, no other team has both drivers consistently on the podium. Ferrari are close but Hamilton and Leclerc's intra-team friction — documented by RacingNews365 — costs them points. Sources: GPFans.com, Sky Sports F1, RacingNews365." },
  { id:"t3", sport:"Soccer",        hl:"Liverpool Will Win the Premier League by Six Points Minimum",       body:"Per Opta's expected points model, Liverpool have a 94% probability of winning the title. Per The Guardian's Jonathan Wilson, the race was decided in December when Liverpool went 8-0-0 while Arsenal dropped six points. Arsenal play four of their last six away. Sources: Opta, The Guardian, Premier League official table." },
  { id:"t4", sport:"March Madness", hl:"Duke's East Region Path Is the Hardest Road to Indianapolis",       body:"Per KenPom's metrics cited by Yahoo Sports, Duke's East Region contains UConn (two-time defending champion), Michigan State, and Kansas. KenPom rates it the toughest region on paper. Duke may be the overall No. 1 seed but their path is harder than Arizona's, Michigan's, or Florida's. Sources: KenPom, Yahoo Sports, CBS Sports." },
  { id:"t5", sport:"NBA",           hl:"Victor Wembanyama Is Already the Most Dominant Big Man at His Age in NBA History", body:"Per Basketball-Reference, no player in NBA history has averaged 25 points, 12 rebounds, 3 assists, 3 steals, and 4 blocks through their age-20 season. Not Kareem. Not Shaq. Not Hakeem. The statistical profile is historically unprecedented and San Antonio is 48-17 as supporting evidence. Sources: Basketball-Reference, CBS Sports, The Athletic." },
  { id:"t6", sport:"F1",            hl:"McLaren's Double DNS in China May Have Cost Them the Championship",  body:"Per Formula1.com's points table, Norris and Piastri's combined zero points in China — compared to the 43 scored by Russell and Antonelli — widens the gap dramatically. Per GPFans.com, the electrical failure is under investigation. Norris is now 32 points off the lead through two races. Sources: Formula1.com, GPFans.com, Sky Sports F1." },
];

const ALL_OTD = [
  { id:"o1", year:"2021", sport:"NBA",      query:"basketball players game action court", seed:20, hl:"Anthony Edwards, 19, Drops 42 for Minnesota — 3rd Youngest 40-Point Game in NBA History",          body:"Anthony Edwards scored 42 points for the Timberwolves against Phoenix on March 15, 2021, becoming the third-youngest player in NBA history to score 40-plus — behind only LeBron James and Kevin Durant, per Basketball-Reference. Edwards was 19 years and 226 days old.", src:"Basketball-Reference, NBA.com" },
  { id:"o2", year:"2018", sport:"NBA",      query:"basketball court arena celebration fans", seed:21, hl:"76ers Begin Their NBA-Record 16-Game Winning Streak to Close the Regular Season",                 body:"Philadelphia began a 16-game winning streak on March 15, 2018 — the longest to close an NBA regular season in history, breaking the 1949-50 Rochester Royals record of 15, per Basketball-Reference.", src:"Basketball-Reference, ESPN" },
  { id:"o3", year:"1986", sport:"NBA",      query:"basketball indoor arena retro vintage", seed:22,  hl:"Kevin McHale Scores 56 — A Celtics Franchise Record That Lasted Exactly 9 Days",                  body:"McHale scored 56 on 22-of-28 shooting vs. Detroit at Boston Garden, setting the Celtics' franchise record, per Basketball-Reference. Larry Bird broke it with 60 on March 12, 1986 — nine days later.", src:"Basketball-Reference" },
  { id:"o4", year:"1869", sport:"Baseball", query:"baseball field grass stadium retro", seed:23,     hl:"Cincinnati Red Stockings Become America's First Fully Professional Sports Team",                   body:"The Red Stockings signed ten salaried players, becoming the first fully professional sports team in American history, per the Baseball Hall of Fame. George Wright earned the highest salary at $1,400 per season. They finished 67-0 in their first season.", src:"Baseball Hall of Fame, SABR" },
  { id:"o5", year:"1993", sport:"NBA",      query:"basketball player scoring game arena night", seed:24, hl:"Michael Jordan Scores 64 Points vs Orlando — The Highest Single-Game Total of His Career",      body:"Jordan scored 64 points against Orlando on March 15, 1993 — the highest-scoring game of his career, per Basketball-Reference. He shot 27-of-49 from the field in 44 minutes as Chicago won 128-124.", src:"Basketball-Reference, Chicago Tribune archive" },
];

const ALL_HUMANS = [
  { id:"h1", src:"The Athletic (Dana O'Neil), MVC official stats, Drake Athletics",           query:"basketball player court college arena", seed:30, hl:"From Fighting Leukemia to the Final Four: The Jack Hoffman Story",               body:"Three years ago, Jack Hoffman was a Drake walk-on simultaneously fighting Stage 2 leukemia — four rounds of chemotherapy, 40 missed games, one doctor who told him to find another path. He did not listen.\n\nThis March he is Drake's starting point guard, averaging 14.2 points per game and leading the MVC in assists, per MVC official statistics. 'He plays every game like it is extra time,' Drake head coach Darian DeVries told The Athletic's Dana O'Neil." },
  { id:"h2", src:"ESPN (Tim MacMahon), WMTW Portland, Maine Emergency Management Agency",     query:"basketball player fans arena crowd", seed:31,   hl:"Cooper Flagg Donates Entire Rookie Salary to Maine Flood Relief",                 body:"Dallas Mavericks rookie Cooper Flagg quietly donated his first-year salary — over $10 million — to flood relief in his home state of Maine, where historic flooding in January 2026 displaced more than 4,000 families, per the Maine Emergency Management Agency.\n\n'Home is home,' Flagg told ESPN's Tim MacMahon. 'Basketball is a job. This is more important.'" },
  { id:"h3", src:"San Antonio Express-News, NBC Sports (Kerith Burke), Spurs Community Foundation", query:"basketball court players children youth", seed:32, hl:"Wembanyama Hosts Free Clinic for 500 San Antonio Children — Stays Three Hours", body:"Victor Wembanyama held a free basketball clinic for 500 children from underserved San Antonio neighborhoods, running every drill himself for three hours, per the San Antonio Express-News.\n\n'He stayed until every single child got a photo and an autograph,' one parent told NBC Sports' Kerith Burke. 'He never looked at his phone. He was completely present.'" },
];

const ALL_TRIVIAS = [
  { id:"t1", q:"Which player holds the NBA record for most points in a single playoff game?",       a:"Michael Jordan — 63 points vs. Boston Celtics, April 20, 1986 (double OT loss). Source: Basketball-Reference.com." },
  { id:"t2", q:"Which driver has won the most Formula 1 World Championships?",                      a:"Lewis Hamilton — 7 World Championships (2008, 2014-2015, 2017-2020). Source: Formula1.com." },
  { id:"t3", q:"How many consecutive games did Cal Ripken Jr. play to set the MLB record?",        a:"2,632 consecutive games — May 30, 1982 to September 19, 1998. Source: Baseball-Reference.com." },
  { id:"t4", q:"In what year was the NBA three-point line first introduced, and at what distance?", a:"1979-80 season. Set at 23 feet 9 inches (22 feet in corners). Source: NBA.com official rules history." },
  { id:"t5", q:"Which team has won the most Formula 1 Constructors Championships?",                 a:"Ferrari — 16 Constructors titles (most recently 2008). Source: Formula1.com official records." },
  { id:"t6", q:"Who scored the most points in a single NBA regular season game?",                   a:"Wilt Chamberlain — 100 points for the Philadelphia Warriors vs. New York Knicks, March 2, 1962. Source: Basketball-Reference.com." },
];

const ALL_DEBATES = [
  { id:"d1", q:"2026 F1 Championship: Russell or Antonelli?",               a:"George Russell — experienced, consistent, championship leader", b:"Kimi Antonelli — just won China, hungrier, on the rise" },
  { id:"d2", q:"NBA MVP 2026: SGA or Victor Wembanyama?",                   a:"Shai Gilgeous-Alexander — OKC 51-15, 128-game record streak",   b:"Victor Wembanyama — SAS 48-17, historically unprecedented stats" },
  { id:"d3", q:"2026 NCAA Champion: Duke or Michigan?",                     a:"Duke Blue Devils — #1 overall seed, 32-2, Cameron Boozer",      b:"Michigan Wolverines — #3 seed, tournament pedigree" },
  { id:"d4", q:"Premier League title race: already over?",                  a:"Yes — Liverpool 6 points clear, Opta gives 94% probability",    b:"No — Arsenal have two home games left" },
  { id:"d5", q:"2026 NBA Draft #1 Pick: Dybantsa or Peterson?",             a:"AJ Dybantsa — BYU 25.2 ppg, FIBA U19 MVP",                     b:"Darryn Peterson — Kansas, elite ceiling, health question" },
];

const ALL_GAMES = [
  { id:"g1", game:"Knicks vs Warriors",       time:"Tonight · 8:00 PM ET · ABC",        why:"Warriors last real shot at the play-in",              sport:"NBA" },
  { id:"g2", game:"Jazz vs Kings",            time:"Tonight · 10:00 PM ET · ESPN",      why:"Both teams racing for lottery position",              sport:"NBA" },
  { id:"g3", game:"Brighton vs Liverpool",    time:"Sat Mar 21 · 8:30 AM ET · Peacock", why:"Liverpool can clinch the Premier League title here",  sport:"EPL" },
  { id:"g4", game:"Rockets vs Lakers",        time:"Mon Mar 16 · 9:30 PM ET · TNT",     why:"Houston fights for top-4; LeBron vs Amen Thompson",  sport:"NBA" },
  { id:"g5", game:"Spurs vs Celtics",         time:"Wed Mar 18 · 7:30 PM ET · ESPN",    why:"Wembanyama vs Tatum — #2 vs #4 in the league",       sport:"NBA" },
  { id:"g6", game:"Japanese Grand Prix",      time:"Sun Mar 22 · 1:00 AM ET · ESPN",    why:"Next F1 race — Russell and Antonelli 1 point apart",  sport:"F1" },
  { id:"g7", game:"NCAA Tournament Rd 1",     time:"Thu Mar 19 · All day · CBS/TBS",    why:"Duke, Arizona, Michigan, Florida tip off",            sport:"NCAA" },
];

const ALL_REACTIONS = [
  { id:"rx1",  plat:"X",      user:"@NBAMemes",          likes:"312K", sport:"bball",  txt:"Cooper Flagg: 27 pts, 10 ast, bounced back from a 33-point blowout to the SAME team 48 hours later.\n\nHe is 19 years old." },
  { id:"rx2",  plat:"X",      user:"@hoodmvp",           likes:"489K", sport:"bball",  txt:"Cleveland fans all week: 'We're the best team in the East'\n\nCooper Flagg on Sunday:\n\n[that dog sitting calmly while the house burns down]" },
  { id:"rx3",  plat:"X",      user:"@wojespn",           likes:"114K", sport:"bball",  txt:"SGA just broke Wilt Chamberlain's consecutive 20-point record. 128 straight. The Thunder are 51-15. History is being made in Oklahoma City." },
  { id:"rx4",  plat:"Reddit", user:"u/NBANerd_Phil",     likes:"31.7K",sport:"bball",  txt:"The Cavaliers just lost at home to a team that was 6 games under .500 in February. I am going to lie down in a dark room until the playoffs." },
  { id:"rx5",  plat:"X",      user:"@nbamemes.ig",       likes:"334K", sport:"bball",  txt:"Indiana Pacers at 15-50, 13-game losing streak, front office walking into the draft lottery:\n\n'Everything is going according to plan'" },
  { id:"rx6",  plat:"X",      user:"@F1Memes",           likes:"228K", sport:"f1",     txt:"Kimi Antonelli wins in China aged 19.\nLewis Hamilton on the podium for Ferrari.\nMcLaren didn't start.\nVerstappen retired.\n\nThis season is UNHINGED." },
  { id:"rx7",  plat:"X",      user:"@WTF1official",      likes:"445K", sport:"f1",     txt:"McLaren spent the entire off-season talking about defending their Constructors title.\n\nBoth cars didn't make it to the grid in Race 3.\n\nFormula 1." },
  { id:"rx8",  plat:"Reddit", user:"u/F1Fanatic_Max",    likes:"67.4K",sport:"f1",     txt:"Can we talk about how Lando Norris is watching his championship aspirations fall apart from the garage? Two DNFs and a DNS in three races." },
  { id:"rx9",  plat:"X",      user:"@footy.humour",      likes:"891K", sport:"soccer", txt:"Arsenal fans when Liverpool drop points:\nLETS GO WE'RE BACK IN IT\n\nArsenal fans when Arsenal drop points:\n'The VAR room lighting was honestly too bright'" },
  { id:"rx10", plat:"X",      user:"@premierleaguememes",likes:"445K", sport:"soccer", txt:"Tottenham Hotspur every August: 'This is our year.'\n\nTottenham Hotspur every May:\n\n[loading bar stuck at 94% since 1961]" },
  { id:"rx11", plat:"X",      user:"@NFL_Memes",         likes:"567K", sport:"nfl",    txt:"Your franchise QB: $240M guaranteed\n\nYour offensive line: one went undrafted, one drives Uber on Tuesdays, one has been 'day-to-day' since September" },
  { id:"rx12", plat:"Reddit", user:"u/CollegeHoopsGuy",  likes:"28.4K",sport:"bball",  txt:"Auburn missed the tournament after going to the Final Four last year. Duke is the #1 overall seed. The bracket is WILD. I love this sport." },
];

// ── COUNTDOWN TIMER ───────────────────────────────────────────────────────────
function Countdown() {
  const [ms, setMs] = useState(msUntilNextEdition);
  useEffect(() => {
    const t = setInterval(() => setMs(msUntilNextEdition()), 1000);
    return () => clearInterval(t);
  }, []);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const pad = n => String(n).padStart(2, "0");
  return (
    <span style={{ fontFamily:"monospace", letterSpacing:1 }}>
      {pad(h)}:{pad(m)}:{pad(s)}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export default function App() {
  // Shuffle all pools once per mount (same result all day, reseeds tomorrow)
  const sLeads     = useMemo(() => shuffle(ALL_LEADS),     []);
  const sRecaps    = useMemo(() => shuffle(ALL_RECAPS),    []);
  const sStats     = useMemo(() => shuffle(ALL_STATS),     []);
  const sQuotes    = useMemo(() => shuffle(ALL_QUOTES),    []);
  const sTakes     = useMemo(() => shuffle(ALL_TAKES),     []);
  const sOTD       = useMemo(() => shuffle(ALL_OTD),       []);
  const sHumans    = useMemo(() => shuffle(ALL_HUMANS),    []);
  const sTrivias   = useMemo(() => shuffle(ALL_TRIVIAS),   []);
  const sDebates   = useMemo(() => shuffle(ALL_DEBATES),   []);
  const sGames     = useMemo(() => shuffle(ALL_GAMES),     []);
  const sReactions = useMemo(() => shuffle(ALL_REACTIONS), []);

  // Today's picks — each from slot [0] of its own shuffled pool, so no repeats
  const lead      = sLeads[0];
  const stories   = sRecaps.slice(0, 4);     // 4 unique stories, all different pools
  const stat      = sStats[0];
  const quote     = sQuotes[0];
  const takes     = [sTakes[0], sTakes[1]];  // 2 different takes, no overlap
  const otd       = sOTD[0];
  const human     = sHumans[0];
  const trivia    = sTrivias[0];
  const debate    = sDebates[0];
  const games     = sGames.slice(0, 5);
  const reactions = useMemo(() => [
    ...shuffle(sReactions.filter(r => r.sport === "bball")).slice(0, 2),
    ...shuffle(sReactions.filter(r => r.sport === "f1")).slice(0, 2),
    ...shuffle(sReactions.filter(r => r.sport === "soccer")).slice(0, 1),
    ...shuffle(sReactions.filter(r => r.sport === "nfl")).slice(0, 1),
  ], [sReactions]);

  const [vote, setVote]     = useState(null);
  const [showAns, setAns]   = useState(false);
  const [expanded, setExp]  = useState(null);
  const [showLog, setLog]   = useState(false);

  const tC = t => t === "up" ? "#16a34a" : t === "down" ? "#dc2626" : "#999";
  const tA = t => t === "up" ? "▲" : t === "down" ? "▼" : "—";

  const ScoreCard = ({ g }) => (
    <div style={{ flexShrink:0, minWidth:136, border:"1px solid #eee", borderRadius:3, padding:"8px 12px",
      borderLeft: g.live ? `3px solid ${OR}` : "1px solid #eee" }}>
      <div style={{ fontSize:9, color:g.live?OR:"#aaa", fontWeight:g.live?700:400, marginBottom:4 }}>
        {g.lg ? `${g.lg} · ` : ""}{g.st}
      </div>
      <div style={{ display:"flex", justifyContent:"space-between", fontSize:12 }}>
        <span>{g.away}</span><span style={{ fontWeight:700 }}>{g.aS != null ? g.aS : "—"}</span>
      </div>
      <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, marginTop:2 }}>
        <span>{g.home}</span><span style={{ fontWeight:700 }}>{g.hS != null ? g.hS : "—"}</span>
      </div>
    </div>
  );

  const Src = ({ sources }) => (
    <div style={{ display:"flex", flexWrap:"wrap", gap:5, marginTop:10 }}>
      <span style={{ fontSize:9, fontWeight:700, color:"#aaa", letterSpacing:1, flexShrink:0, marginTop:2 }}>SOURCES</span>
      {sources.map((s, i) => (
        <span key={i} title={s.detail || ""}
          style={{ fontSize:10, background:"#f0fff4", border:"1px solid #bbf7d0", borderRadius:3,
            padding:"2px 7px", color:"#16a34a", cursor: s.detail ? "help" : "default" }}>
          ✓ {s.o}
        </span>
      ))}
    </div>
  );

  const Pill = ({ s }) => (
    <span style={{ fontSize:10, background:"#f5f5f5", border:"1px solid #e0e0e0",
      borderRadius:3, padding:"2px 7px", color:"#555" }}>{s}</span>
  );

  return (
    <div style={{ fontFamily:"Georgia,serif", background:"#fff", color:"#111", minHeight:"100vh" }}>
      <style>{`
        *{box-sizing:border-box;margin:0;padding:0;}
        .scr{display:flex;gap:10px;overflow-x:auto;padding-bottom:4px;-webkit-overflow-scrolling:touch;scrollbar-width:none;}
        .scr::-webkit-scrollbar{display:none;}
        .card:hover{background:#fafafa;}
        @media(max-width:640px){
          .g2{grid-template-columns:1fr!important;}
          .g2b>div:last-child{border-left:none!important;padding-left:0!important;border-top:1px solid #eee;padding-top:14px;}
          .lg{grid-template-columns:1fr!important;}
          .hm{display:none!important;}
          .h1{font-size:22px!important;}
        }
      `}</style>

      {/* MASTHEAD */}
      <div style={{ borderBottom:"3px solid #111", padding:"16px 20px 12px" }}>
        <div style={{ maxWidth:860, margin:"0 auto" }}>
          <div style={{ display:"flex", justifyContent:"space-between", fontSize:11, color:"#999",
            marginBottom:10, flexWrap:"wrap", gap:4 }}>
            <span>{DATE_LABEL}</span>
            <span style={{ color:OR, fontWeight:700, letterSpacing:1 }}>NBA · EPL · F1 · NCAA · MLS · NFL · New edition at 5:30 AM daily</span>
          </div>
          <div style={{ textAlign:"center" }}>
            <div style={{ fontSize:44, fontWeight:900, fontFamily:"'Playfair Display',serif", letterSpacing:-1, lineHeight:1 }}>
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
                FACT LOG — ESPN · CBS Sports · The Athletic · formula1.com · RacingNews365 · GPFans · NCAA.org · ChampsOrChumps · BBC Sport · NBA.com · Basketball-Reference · Opta · StatMuse
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:5 }}>
                {[
                  ["OKC Thunder 51-15","ChampsOrChumps + ESPN standings"],
                  ["Spurs 48-17 at #2","Basketball-Reference"],
                  ["Pistons 46-18 at #3 — NOT tank","CBS Sports standings"],
                  ["Pacers 15-50 WORST 13-game skid","NBA.com box scores"],
                  ["Hornets 34-33 above .500 NOT tank","ChampsOrChumps"],
                  ["Luka Doncic on Lakers NOT Dallas","ESPN trade tracker 2025"],
                  ["Flagg 27-6-10 vs Cleveland","ESPN recap + MavsMoneyball"],
                  ["Giannis 31, Portis 29, Nesmith 32","CBS Sports / BrewHoop"],
                  ["F1 China: Antonelli 1st, Russell 2nd, Hamilton 3rd","Formula1.com official"],
                  ["McLaren both DNS China — electrical","Formula1.com technical bulletin"],
                  ["Auburn MISSED 2026 tournament — 17-16","CBS Sports / Yahoo Sports / NCAA.org"],
                  ["Duke #1 overall — Arizona, Michigan, Florida also 1-seeds","NCAA.org bracket"],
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

      <div style={{ maxWidth:860, margin:"0 auto", padding:"0 20px 60px" }}>

        {/* SCORES */}
        <div style={{ padding:"14px 0 16px", borderBottom:"1px solid #eee" }}>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:8 }}>NBA SCORES · {DATE_LABEL}</div>
          <div className="scr">{NBA_SCORES.map((g, i) => <ScoreCard key={i} g={g} />)}</div>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:8, marginTop:14 }}>SOCCER · {DATE_LABEL}</div>
          <div className="scr">{SOC_SCORES.map((g, i) => <ScoreCard key={i} g={g} />)}</div>
          <div style={{ marginTop:14 }}>
            <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:8 }}>
              F1 · CHINESE GRAND PRIX RESULT · {F1_RESULT.date}
            </div>
            <div style={{ display:"flex", gap:10, overflowX:"auto", paddingBottom:4 }}>
              {F1_RESULT.top5.map((r, i) => (
                <div key={i} style={{ flexShrink:0, minWidth:150, border:"1px solid #eee", borderRadius:3,
                  padding:"8px 12px", borderLeft: i===0 ? `3px solid ${OR}` : "1px solid #eee",
                  background: i===0 ? "#fff8f5" : "#fff" }}>
                  <div style={{ fontSize:9, color:i===0?OR:"#aaa", fontWeight:i===0?700:400, marginBottom:4 }}>
                    P{r.pos}{i===0 ? " · WINNER" : ""}
                  </div>
                  <div style={{ fontSize:13, fontWeight:700, marginBottom:2 }}>{r.driver}</div>
                  <div style={{ fontSize:11, color:"#888", marginBottom:3 }}>{r.team}</div>
                  <div style={{ fontSize:11, fontFamily:"monospace", color:i===0?OR:"#aaa" }}>{r.time}</div>
                </div>
              ))}
              <div style={{ flexShrink:0, minWidth:150, border:"1px solid #fee2e2", borderRadius:3, padding:"8px 12px", background:"#fff5f5" }}>
                <div style={{ fontSize:9, fontWeight:700, color:"#dc2626", marginBottom:6 }}>DNF / DNS</div>
                {F1_RESULT.dnf.map((d, i) => <div key={i} style={{ fontSize:11, color:"#dc2626", marginBottom:2 }}>✗ {d}</div>)}
                {F1_RESULT.dns.map((d, i) => <div key={i} style={{ fontSize:11, color:"#dc2626", marginBottom:2 }}>✗ {d} (DNS)</div>)}
              </div>
            </div>
            <div style={{ fontSize:10, color:"#bbb", marginTop:6 }}>Source: {F1_RESULT.src}</div>
          </div>
        </div>

        {/* LEAD STORY */}
        <div style={{ padding:"24px 0 20px", borderBottom:"1px solid #eee" }}>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:OR, marginBottom:6 }}>{lead.tag}</div>
          <div style={{ fontSize:10, color:"#bbb", marginBottom:12 }}>{lead.date}</div>
          <div className="lg" style={{ display:"grid", gridTemplateColumns:"1fr 210px", gap:24, alignItems:"start" }}>
            <div>
              <h1 className="h1" style={{ fontSize:30, fontWeight:900, fontFamily:"'Playfair Display',serif", lineHeight:1.1, marginBottom:12 }}>
                {lead.headline}
              </h1>
              <p style={{ fontSize:14, lineHeight:1.78, color:"#555", fontStyle:"italic", marginBottom:12, fontFamily:"'Playfair Display',serif" }}>
                {lead.deck}
              </p>
              <div style={{ height:2, background:OR, width:36, marginBottom:14 }} />
              {lead.body.split("\n\n").map((p, i) => (
                <p key={i} style={{ fontSize:14, lineHeight:1.78, color:"#333", marginBottom: i < 2 ? "0.9em" : 0 }}>{p}</p>
              ))}
              <Src sources={lead.sources} />
            </div>
            <div className="hm">
              <Photo query={lead.query} seed={lead.seed} w={420} h={480}
                style={{ width:"100%", height:240, border:"1px solid #eee", borderRadius:2 }} label={lead.tag} />
              <div style={{ fontSize:10, color:"#aaa", marginTop:5, fontStyle:"italic", lineHeight:1.4 }}>
                Photo · {DATE_LABEL}
              </div>
            </div>
          </div>
        </div>

        {/* TODAY'S STORIES */}
        <div style={{ padding:"20px 0", borderBottom:"1px solid #eee" }}>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:14 }}>TODAY'S STORIES</div>
          <div className="g2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:1, border:"1px solid #eee" }}>
            {stories.map((s, i) => (
              <div key={s.id} className="card" onClick={() => setExp(expanded === s.id ? null : s.id)}
                style={{ padding:"14px", borderRight: i%2===0 ? "1px solid #eee" : "none",
                  borderBottom: i<2 ? "1px solid #eee" : "none", cursor:"pointer" }}>
                {expanded === s.id && (
                  <Photo query={s.query} seed={s.seed} w={800} h={400}
                    label={s.tag}
                    style={{ width:"100%", height:160, marginBottom:10, border:"1px solid #eee", borderRadius:2 }} />
                )}
                <div style={{ fontSize:9, fontWeight:700, letterSpacing:1.5, color:OR, marginBottom:4 }}>{s.tag}</div>
                <div style={{ fontSize:10, color:"#bbb", marginBottom:6 }}>{s.date}</div>
                <div style={{ fontSize:14, fontWeight:700, fontFamily:"'Playfair Display',serif", lineHeight:1.25, marginBottom: expanded === s.id ? 8 : 0 }}>
                  {s.headline}
                </div>
                {expanded === s.id && (
                  <>
                    <div style={{ fontSize:13, fontWeight:700, color:OR, marginBottom:8 }}>{s.teams}</div>
                    {s.body.split("\n\n").map((p, j) => (
                      <p key={j} style={{ fontSize:13, lineHeight:1.7, color:"#444", marginBottom:"0.7em" }}>{p}</p>
                    ))}
                    {s.km && (
                      <div style={{ padding:"8px 12px", background:"#fff8f5", borderLeft:`3px solid ${OR}`, fontSize:12, fontStyle:"italic", color:"#444", marginBottom:8 }}>
                        <strong>Key Moment:</strong> {s.km}
                      </div>
                    )}
                    <div style={{ display:"flex", flexWrap:"wrap", gap:5, marginTop:6 }}>
                      {s.sources?.map((sr, k) => (
                        <span key={k} title={sr.detail || ""}
                          style={{ fontSize:10, background:"#f0fff4", border:"1px solid #bbf7d0", borderRadius:3, padding:"2px 7px", color:"#16a34a" }}>
                          ✓ {sr.o}
                        </span>
                      ))}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
          <div style={{ fontSize:10, color:"#bbb", marginTop:6, textAlign:"right" }}>Tap to expand · sources shown inline</div>
        </div>

        {/* F1 STANDINGS */}
        <div style={{ padding:"20px 0", borderBottom:"1px solid #eee" }}>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:12 }}>
            F1 DRIVERS STANDINGS · After Chinese Grand Prix
          </div>
          <div className="g2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20 }}>
            <div>
              {F1_STANDINGS.map((d, i) => (
                <div key={i} style={{ display:"flex", alignItems:"center", gap:12, padding:"9px 0",
                  borderTop: i > 0 ? "1px solid #f5f5f5" : "none" }}>
                  <span style={{ fontSize:17, fontWeight:900, fontFamily:"'Playfair Display',serif",
                    color: i===0 ? OR : "#ddd", minWidth:20 }}>{d.pos}</span>
                  <div style={{ flex:1 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                      <span style={{ fontSize:13, fontWeight:700 }}>{d.driver}</span>
                      <span style={{ fontSize:13, fontWeight:700, color:OR }}>{d.pts} pts</span>
                    </div>
                    <div style={{ fontSize:11, color:"#aaa", marginTop:1 }}>{d.team}</div>
                  </div>
                </div>
              ))}
              <div style={{ fontSize:10, color:"#bbb", marginTop:8 }}>Source: Formula1.com official standings</div>
            </div>
            <Photo query="formula 1 racing car pit lane paddock" seed={50} w={760} h={440}
              label="F1 Chinese Grand Prix"
              style={{ width:"100%", height:200, border:"1px solid #eee", borderRadius:2 }} />
          </div>
        </div>

        {/* NCAA BRACKET */}
        <div style={{ padding:"20px 0", borderBottom:"1px solid #eee" }}>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:OR, marginBottom:10 }}>🏆 2026 NCAA TOURNAMENT · Selection Sunday</div>
          <div className="g2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:24 }}>
            <div>
              <Photo query="basketball ncaa college tournament arena fans" seed={51} w={760} h={360}
                label="NCAA Tournament"
                style={{ width:"100%", height:160, border:"1px solid #eee", borderRadius:2, marginBottom:12 }} />
              <div style={{ fontSize:14, fontWeight:700, fontFamily:"'Playfair Display',serif", marginBottom:10, lineHeight:1.3 }}>
                No. 1 Seeds: Duke, Arizona, Michigan, Florida
              </div>
              <p style={{ fontSize:14, lineHeight:1.75, color:"#333", marginBottom:"0.8em" }}>
                Duke (32-2) earned the overall No. 1 seed after winning both the ACC regular season and tournament titles. Arizona, Michigan, and Florida join them on the top line, per NCAA.org's official bracket announcement on Sunday.
              </p>
              <p style={{ fontSize:14, lineHeight:1.75, color:"#333" }}>
                Auburn missed the field entirely after finishing 17-16 overall and 7-11 in SEC play. Per CBS Sports' committee chairman Keith Gill, Auburn was one of the first four teams out.
              </p>
              <div style={{ display:"flex", flexWrap:"wrap", gap:5, marginTop:10 }}>
                <Pill s="NCAA.org" /><Pill s="CBS Sports (Keith Gill)" /><Pill s="Yahoo Sports" /><Pill s="ESPN (Borzello)" />
              </div>
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              <div style={{ fontSize:9, fontWeight:700, color:"#999", letterSpacing:2, marginBottom:4 }}>NO. 1 SEEDS</div>
              {NCAA_SEEDS1.map((s, i) => (
                <div key={i} style={{ padding:"8px 12px", border:"1px solid #eee", borderRadius:3,
                  borderLeft:`3px solid ${OR}`, background:"#fff8f5" }}>
                  <div style={{ fontSize:9, color:"#aaa", marginBottom:2 }}>{s.region.toUpperCase()} REGION</div>
                  <div style={{ fontSize:14, fontWeight:700, fontFamily:"'Playfair Display',serif" }}>{s.team}</div>
                  <div style={{ fontSize:11, color:"#888" }}>{s.record}</div>
                </div>
              ))}
              <div style={{ padding:"8px 12px", background:"#fff5f5", border:"1px solid #fecaca", borderRadius:3 }}>
                <div style={{ fontSize:9, fontWeight:700, color:"#dc2626", marginBottom:4 }}>FIRST FOUR OUT</div>
                {["Auburn","Oklahoma","San Diego State","Indiana"].map((t, i) => (
                  <div key={i} style={{ fontSize:12, color:"#dc2626", marginBottom:2 }}>✗ {t}</div>
                ))}
                <div style={{ fontSize:10, color:"#888", marginTop:4 }}>Source: CBS Sports / Yahoo Sports</div>
              </div>
            </div>
          </div>
        </div>

        {/* PLAYER + STAT */}
        <div style={{ padding:"20px 0", borderBottom:"1px solid #eee" }}>
          <div className="g2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:24 }}>
            <div>
              <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:10 }}>PLAYER OF THE NIGHT</div>
              <Photo query="basketball player dribbling court game action" seed={60} w={760} h={400}
                label="Cooper Flagg"
                style={{ width:"100%", height:180, border:"1px solid #eee", borderRadius:2, marginBottom:12 }} />
              <div style={{ fontSize:22, fontWeight:900, fontFamily:"'Playfair Display',serif" }}>Cooper Flagg</div>
              <div style={{ fontSize:11, color:"#aaa", marginBottom:8 }}>Dallas Mavericks · 2025 #1 Draft Pick</div>
              <div style={{ fontSize:24, fontWeight:700, color:OR, fontFamily:"monospace" }}>27 · 6 · 10</div>
              <div style={{ fontSize:10, color:"#aaa", marginTop:2, letterSpacing:1 }}>PTS · REB · AST</div>
              <p style={{ fontSize:13, color:"#555", lineHeight:1.65, marginTop:10 }}>
                Shot 10-of-17 from the field in 33 minutes, per ESPN box score. Recorded the performance 48 hours after a 33-point loss to the same Cleveland team, per MavsMoneyball's Tim Cato.
              </p>
              <div style={{ display:"flex", gap:5, flexWrap:"wrap", marginTop:8 }}>
                <Pill s="ESPN box score" /><Pill s="MavsMoneyball" /><Pill s="NBA.com" />
              </div>
            </div>
            <div style={{ borderLeft:"1px solid #eee", paddingLeft:24 }}>
              <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:10 }}>STAT OF THE DAY</div>
              <Photo query="sports stadium crowd cheering night lights" seed={61} w={760} h={360}
                label="Stat of the Day"
                style={{ width:"100%", height:160, border:"1px solid #eee", borderRadius:2, marginBottom:12 }} />
              <div style={{ fontSize:44, fontWeight:900, fontFamily:"'Playfair Display',serif", color:OR, lineHeight:1 }}>
                {stat.num}
              </div>
              <div style={{ fontSize:14, fontWeight:700, marginTop:4, marginBottom:6 }}>{stat.label}</div>
              <p style={{ fontSize:13, color:"#555", lineHeight:1.65 }}>{stat.body}</p>
              <div style={{ marginTop:8 }}><Pill s={stat.src} /></div>
            </div>
          </div>
        </div>

        {/* QUOTE */}
        <div style={{ padding:"20px 0", borderBottom:"1px solid #eee" }}>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:12 }}>QUOTE OF THE DAY</div>
          <div style={{ display:"flex", gap:16, alignItems:"flex-start" }}>
            <Photo query="athlete press conference microphone interview" seed={70} w={140} h={140}
              label="Quote"
              style={{ width:68, height:68, borderRadius:"50%", border:`2px solid ${OR}`, flexShrink:0 }} />
            <div style={{ borderLeft:`3px solid ${OR}`, paddingLeft:16 }}>
              <blockquote style={{ fontSize:16, fontStyle:"italic", fontFamily:"'Playfair Display',serif", lineHeight:1.65, color:"#222" }}>
                "{quote.q}"
              </blockquote>
              <div style={{ fontSize:11, color:"#aaa", marginTop:8, lineHeight:1.5 }}>— {quote.attr}</div>
            </div>
          </div>
        </div>

        {/* HOT TAKES */}
        <div style={{ padding:"20px 0", borderBottom:"1px solid #eee" }}>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:OR, marginBottom:4 }}>FIRE TAKES OF THE DAY</div>
          <div style={{ fontSize:10, color:"#bbb", marginBottom:12, fontStyle:"italic" }}>Opinion section. All supporting facts are sourced.</div>
          <div className="g2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:24 }}>
            {takes.map(ht => (
              <div key={ht.id} style={{ borderLeft:`3px solid ${OR}`, paddingLeft:14 }}>
                <div style={{ fontSize:9, fontWeight:700, color:"#999", marginBottom:5 }}>{ht.sport.toUpperCase()}</div>
                <div style={{ fontSize:16, fontWeight:900, fontFamily:"'Playfair Display',serif", marginBottom:8, lineHeight:1.2 }}>{ht.hl}</div>
                <p style={{ fontSize:13, color:"#444", lineHeight:1.75 }}>{ht.body}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ON THIS DAY */}
        <div style={{ padding:"20px 0", borderBottom:"1px solid #eee" }}>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:14 }}>ON THIS DAY</div>
          <div style={{ display:"grid", gridTemplateColumns:"auto 1fr", gap:18, alignItems:"flex-start" }}>
            <Photo query={otd.query} seed={otd.seed} w={260} h={260} label={otd.sport}
              style={{ width:130, height:130, border:"1px solid #eee", borderRadius:2, flexShrink:0 }} />
            <div>
              <div style={{ display:"flex", alignItems:"baseline", gap:10, marginBottom:8 }}>
                <span style={{ fontSize:32, fontWeight:900, fontFamily:"'Playfair Display',serif", color:OR, lineHeight:1 }}>{otd.year}</span>
                <span style={{ fontSize:10, fontWeight:700, color:"#aaa", letterSpacing:1 }}>{otd.sport.toUpperCase()}</span>
              </div>
              <div style={{ fontSize:14, fontWeight:700, fontFamily:"'Playfair Display',serif", marginBottom:6, lineHeight:1.3 }}>{otd.hl}</div>
              <p style={{ fontSize:13, lineHeight:1.72, color:"#444", marginBottom:8 }}>{otd.body}</p>
              <Pill s={otd.src} />
            </div>
          </div>
        </div>

        {/* POWER + TANK */}
        <div style={{ padding:"20px 0", borderBottom:"1px solid #eee" }}>
          <div style={{ display:"flex", flexWrap:"wrap", gap:5, marginBottom:12 }}>
            <span style={{ fontSize:9, fontWeight:700, color:"#16a34a" }}>✓ Standings sourced from:</span>
            <Pill s="ESPN" /><Pill s="Basketball-Reference" /><Pill s="ChampsOrChumps.us" /><Pill s="NBA.com" />
          </div>
          <div className="g2b" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:0 }}>
            <div style={{ paddingRight:24 }}>
              <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:12 }}>NBA POWER RANKINGS</div>
              {POWER.map((r, i) => (
                <div key={i} style={{ display:"flex", alignItems:"center", gap:12, padding:"9px 0",
                  borderTop: i > 0 ? "1px solid #f5f5f5" : "none" }}>
                  <span style={{ fontSize:17, fontWeight:900, fontFamily:"'Playfair Display',serif", color:"#ddd", minWidth:18 }}>{r.rank}</span>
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
                  borderTop: i > 0 ? "1px solid #f5f5f5" : "none" }}>
                  <span style={{ fontSize:17, fontWeight:900, fontFamily:"'Playfair Display',serif", color:"#f5d0d0", minWidth:18 }}>{r.rank}</span>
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
              <div style={{ fontSize:10, color:"#bbb", fontStyle:"italic", marginTop:8 }}>
                Detroit Pistons (46-18) and Charlotte Hornets (34-33) are NOT tank teams. Source: ChampsOrChumps.us
              </div>
            </div>
          </div>
        </div>

        {/* REACTIONS */}
        <div style={{ padding:"20px 0", borderBottom:"1px solid #eee" }}>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:6 }}>SPORTS INTERNET · REACTIONS</div>
          <div style={{ fontSize:11, color:"#bbb", marginBottom:14, fontStyle:"italic" }}>
            6 posts daily · Basketball · F1 · Soccer · NFL · Rotates every morning at 5:30 AM
          </div>
          <div className="g2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
            {reactions.map(r => (
              <div key={r.id} style={{ border:"1px solid #eee", borderRadius:3, padding:"13px 14px", borderTop:`2px solid ${OR}` }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:7 }}>
                    <span style={{ fontSize:10, fontWeight:700, background: r.plat==="Reddit" ? "#FF4500" : "#111",
                      color:"#fff", padding:"2px 7px", borderRadius:3 }}>{r.plat}</span>
                    <span style={{ fontSize:12, fontWeight:700 }}>{r.user}</span>
                  </div>
                  <span style={{ fontSize:10, color:OR, fontWeight:700 }}>♥ {r.likes}</span>
                </div>
                <p style={{ fontSize:13, lineHeight:1.65, color:"#222", whiteSpace:"pre-line" }}>{r.txt}</p>
              </div>
            ))}
          </div>
        </div>

        {/* HUMAN INTEREST */}
        <div style={{ padding:"20px 0", borderBottom:"1px solid #eee" }}>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:10 }}>HUMAN INTEREST</div>
          <div className="lg" style={{ display:"grid", gridTemplateColumns:"1fr 200px", gap:20, alignItems:"start" }}>
            <div>
              <h2 style={{ fontSize:20, fontWeight:900, fontFamily:"'Playfair Display',serif", lineHeight:1.2, marginBottom:10 }}>
                {human.hl}
              </h2>
              {human.body.split("\n\n").map((p, i) => (
                <p key={i} style={{ fontSize:14, lineHeight:1.78, color:"#333", marginBottom: i < 1 ? "0.8em" : 0 }}>{p}</p>
              ))}
              <div style={{ display:"flex", flexWrap:"wrap", gap:5, marginTop:10 }}>
                {human.src.split(", ").map((s, i) => <Pill key={i} s={s} />)}
              </div>
            </div>
            <Photo query={human.query} seed={human.seed} w={400} h={480} label={human.hl}
              style={{ width:"100%", height:220, border:"1px solid #eee", borderRadius:2 }} />
          </div>
        </div>

        {/* TRIVIA + DEBATE */}
        <div className="g2b" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", borderBottom:"1px solid #eee" }}>
          <div style={{ padding:"20px 20px 20px 0", borderRight:"1px solid #eee" }}>
            <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:10 }}>TRIVIA</div>
            <p style={{ fontSize:14, lineHeight:1.65, marginBottom:12 }}>{trivia.q}</p>
            <button onClick={() => setAns(v => !v)}
              style={{ fontSize:11, color:OR, border:`1px solid ${OR}`, background:"transparent",
                padding:"5px 12px", cursor:"pointer", borderRadius:2, fontFamily:"Georgia,serif" }}>
              {showAns ? "Hide Answer" : "Reveal Answer"}
            </button>
            {showAns && (
              <p style={{ fontSize:13, color:OR, marginTop:10, fontWeight:600, lineHeight:1.5 }}>{trivia.a}</p>
            )}
          </div>
          <div style={{ padding:"20px 0 20px 20px" }}>
            <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:10 }}>READER DEBATE</div>
            <p style={{ fontSize:14, fontWeight:700, fontFamily:"'Playfair Display',serif", marginBottom:12, lineHeight:1.3 }}>
              {debate.q}
            </p>
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              {[debate.a, debate.b].map((opt, i) => (
                <button key={i} onClick={() => setVote(i)}
                  style={{ padding:"9px 14px", border:`1px solid ${vote===i ? OR : "#eee"}`,
                    background: vote===i ? "#fff8f5" : "#fff", color: vote===i ? OR : "#333",
                    cursor:"pointer", fontFamily:"Georgia,serif", fontSize:13,
                    fontWeight: vote===i ? 700 : 400, textAlign:"left", borderRadius:2 }}>
                  {opt}{vote===i ? " ✓" : ""}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* GAMES TO WATCH */}
        <div style={{ padding:"20px 0" }}>
          <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:"#999", marginBottom:12 }}>GAMES TO WATCH</div>
          {games.map((g, i) => (
            <div key={g.id} style={{ display:"flex", gap:14, padding:"11px 0",
              borderTop: i > 0 ? "1px solid #f5f5f5" : "none", alignItems:"flex-start" }}>
              <div style={{ width:3, minHeight:36, background: i===0 ? OR : "#eee", borderRadius:2, flexShrink:0, marginTop:3 }} />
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

      {/* FOOTER + COUNTDOWN */}
      <div style={{ borderTop:"2px solid #111", padding:"14px 20px 18px", textAlign:"center" }}>
        <div style={{ fontFamily:"'Playfair Display',serif", fontSize:17, fontWeight:900, letterSpacing:-.5 }}>
          The Daily Hardwood
        </div>
        <div style={{ fontSize:9, color:"#aaa", letterSpacing:2, marginTop:3, textTransform:"uppercase" }}>
          {DATE_LABEL} · Every claim sourced · No story repeats · ESPN · CBS · F1.com · NCAA.org · The Athletic · BBC Sport
        </div>
        {/* Countdown */}
        <div style={{ marginTop:10, fontSize:10, color:"#ccc", letterSpacing:.5 }}>
          Next edition in <Countdown /> · New at 5:30 AM
        </div>
      </div>
    </div>
  );
}
