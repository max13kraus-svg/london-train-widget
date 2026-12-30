// Powered by TfL Open Data. Contains OS data © Crown copyright and database rights 2016
// and Geomni UK Map data © and database rights [2019]. Not made or endorsed by TfL.

// ─────────────── EDIT THIS PART ───────────────
// Station IDs, line IDs and direction words are all listed in stations.csv.
const FROM = "Canary Wharf";        // the name shown on the widget
const TO = "Central London";        // where you are heading, shown after the arrow
const STATION = "910GCANWHRF";      // station ID
const LINE = "elizabeth";           // line ID. For two lines: "circle,hammersmith-city"
const DIRECTION = ["Platform B", "Paddington"];   // keep a train if its platform or its destination has any of these. [] keeps all
const LINE_ENDS_HERE = false;       // true only at the last station of a Tube line, such as Brixton
const THEME = "Original";           // any name from the list below
// ──────────────────────────────────────────────

// Add your own theme here if you like. White turns into Black when the iPhone is in dark mode.
const THEMES = {
  "Original":         { background: "#04203D", title: "#8DB8DA", text: "#E3ECF4", countdown: "#EB2E33", late: "#F2B84B" },
  "Station board":    { background: "#0B0B0B", title: "#FFB000", text: "#FFF3D6", countdown: "#FFB000", late: "#FF6B3D" },
  "Purple":           { background: "#2A1E4F", title: "#C9B8F5", text: "#FFFFFF", countdown: "#FFC857", late: "#FF9E7A" },
  "Black":            { background: "#000000", title: "#98989F", text: "#FFFFFF", countdown: "#FF453A", late: "#FFD60A" },
  "White":            { background: { light: "#FFFFFF", dark: "#000000" }, title: { light: "#5B6472", dark: "#98989F" }, text: { light: "#14171C", dark: "#FFFFFF" }, countdown: { light: "#C8201F", dark: "#FF453A" }, late: { light: "#8A5A00", dark: "#FFD60A" } },
  "Nord":             { background: "#2E3440", title: "#88C0D0", text: "#ECEFF4", countdown: "#A3BE8C", late: "#EBCB8B" },
  "Dracula":          { background: "#282A36", title: "#BD93F9", text: "#F8F8F2", countdown: "#FF79C6", late: "#F1FA8C" },
  "Catppuccin Mocha": { background: "#1E1E2E", title: "#89B4FA", text: "#CDD6F4", countdown: "#F38BA8", late: "#F9E2AF" },
  "Tokyo Night":      { background: "#1A1B26", title: "#7AA2F7", text: "#C0CAF5", countdown: "#F7768E", late: "#E0AF68" },
  "Gruvbox":          { background: "#282828", title: "#83A598", text: "#EBDBB2", countdown: "#FB4934", late: "#FABD2F" },
  "Solarized Dark":   { background: "#002B36", title: "#2AA198", text: "#EEE8D5", countdown: "#B58900", late: "#EE7A3F" },
  "Rosé Pine":        { background: "#191724", title: "#C4A7E7", text: "#E0DEF4", countdown: "#EB6F92", late: "#F6C177" },
};
const COLOURS = THEMES[THEME] ?? THEMES.Original;
const faint = share => typeof COLOURS.text === "string"
  ? { color: COLOURS.text, opacity: share }
  : { light: { color: COLOURS.text.light, opacity: share }, dark: { color: COLOURS.text.dark, opacity: share } };

const MIN = 60000;
const API = "https://api.tfl.gov.uk";

// TfL gives real leaving times for the Elizabeth line and London Overground.
// For the Tube and DLR it only predicts when a train reaches the platform, so the wording changes to "due".
const HAS_LEAVING_TIMES = ["elizabeth", "liberty", "lioness", "mildmay", "suffragette", "weaver", "windrush"].includes(LINE.split(",")[0]);
const TRAINS_URL = HAS_LEAVING_TIMES
  ? API + "/StopPoint/" + STATION + "/ArrivalDepartures?lineIds=" + LINE
  : API + "/Line/" + LINE + "/Arrivals/" + STATION;
const LEAVES_AT = HAS_LEAVING_TIMES ? "leaves at" : "due at";

// ---------- Data ----------

// Capitals, punctuation and anything in brackets make no difference: "King's Cross" is "kings cross".
const plain = words => String(words ?? "").toLowerCase().replace(/['’]/g, "").replace(/\([^)]*\)/g, " ").replace(/[^\p{L}\d]+/gu, " ").trim();
const has = (words, wanted) => (" " + plain(words) + " ").includes(" " + plain(wanted) + " ");
const matches = train => DIRECTION.length === 0 ||
  DIRECTION.some(wanted => plain(wanted) && (has(train.platform, wanted) || has(train.to, wanted)));

// TfL gives the reason as a sentence. These are the common ones in a few words, the first match wins.
const REASONS = [
  [/crew|driver|staff/i, "staff problem"], [/signal|track circuit/i, "signal fault"], [/\bpoints\b/i, "points fault"], [/overhead|\bpower\b|electric/i, "power problem"],
  [/flood|snow|\bice\b|\bicy\b|\bwinds?\b|weather|\bheat\b|temperature|\bleaves\b|\btrees?\b/i, "weather"],
  [/incident|trespass|hit by|\bperson\b|casualty|\bill\b|police|emergency|ambulance|security/i, "incident on the line"],
  [/engineering|track|\brails?\b/i, "track problem"],
  [/fault|broken|failure|repair|defect/i, "train fault"], [/\b(late|delay(s|ed)?|congestion|earlier)\b/i, "earlier delays"],
];
const reasonOf = cause => (typeof cause === "string" && cause ? REASONS.find(([words]) => words.test(cause.replace(/^.*because of /i, "")))?.[1] ?? "other problem" : "no info");

const text = value => (typeof value === "string" ? value : "");
const readTrain = x => {
  const planned = Date.parse(text(x.scheduledTimeOfDeparture));
  const expected = Date.parse(text(HAS_LEAVING_TIMES ? x.estimatedTimeOfDeparture : x.expectedArrival));
  const status = text(x.departureStatus);
  return {
    platform: text(x.platformName),
    to: (text(x.destinationName) || "Check front of train").replace(/ \(.*\)/, "").replace(/ (Rail|Underground|DLR) Station$/, ""),
    endsHere: x.destinationNaptanId === STATION,
    id: text(x.vehicleId) && text(x.lineId) + " " + text(x.vehicleId),
    time: expected || planned,          // neither one: the train ends here too
    planned: planned || null,
    minutesLate: Math.max(0, Math.round((expected - planned) / MIN)) || 0,
    // TfL marks a train "Delayed" when it is 2 seconds late, and takes the estimate away once it has gone.
    // So only a train that is still to come, with no estimate, counts as delayed here.
    problem: /cancel/i.test(status) ? "Cancelled" : !expected && /delay/i.test(status) ? "Delayed" : null,
    reason: reasonOf(x.cause),
  };
};

// TfL can list a train once for each platform that it may use. DLR trains have no number, so for those
// it is the same train if it goes to the same place from another platform within 2 seconds.
const sameTrain = (a, b) => (a.id || b.id
  ? a.id === b.id && Math.abs(a.time - b.time) < 10 * MIN
  : !HAS_LEAVING_TIMES && a.to === b.to && a.platform !== b.platform && Math.abs(a.time - b.time) <= 2000);

const upcoming = ctx => ctx.state.trains.filter(x => x.time > ctx.now);
const running = ctx => upcoming(ctx).filter(x => !x.problem);
// The board has 3 rows. If none of the 3 runs, the last row shows the first one that does, so that there is always a train to catch.
const firstThree = ctx => {
  const trains = upcoming(ctx).slice(0, 3);
  if (trains.length === 3 && trains.every(x => x.problem)) trains[2] = running(ctx)[0] ?? trains[2];
  return trains;
};

// When to redraw: as each train goes, so that the next one moves up. iOS wants 5 minutes between redraws.
// A cancelled train waits for the next running train if that goes within 5 minutes, so nothing stays much longer than that.
// The plan counts from the last load, so that every picture works with the same one.
const redrawTimes = ctx => {
  const trains = ctx.state.trains.filter(x => x.time > (ctx.state.loadedAt ?? 0)), redraws = [];
  for (const train of trains) {
    const gone = train.time + 1000, last = redraws[redraws.length - 1] ?? 0;
    if (last >= gone) continue;
    if (train.problem && trains.some(x => !x.problem && x.time >= train.time && x.time <= train.time + 5 * MIN)) continue;
    redraws.push(Math.max(gone, last + 5 * MIN));
  }
  return redraws.slice(0, 40);
};

// ---------- Drawing ----------

const WIDE = { maxWidth: "infinity" };
const ALL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const label = (words, size, options = {}) => Text(words, { font: size, weight: "semibold", color: COLOURS.text, lineLimit: 1, ...options });

// Always 24 hour, as on a station board, whatever the iPhone is set to.
const clock = ms => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Europe/London" }).format(ms);

const refreshButton = () => Button({ action: "refresh" },
  Icon("arrow-clockwise", { label: "Refresh", font: 17, color: faint(0.72), width: 32, height: 32, frameAlign: "trailing" }));

const LINE_NAMES = {
  bakerloo: "Bakerloo line", central: "Central line", circle: "Circle line", district: "District line", "hammersmith-city": "Hammersmith & City line",
  jubilee: "Jubilee line", metropolitan: "Metropolitan line", northern: "Northern line", piccadilly: "Piccadilly line", victoria: "Victoria line",
  "waterloo-city": "Waterloo & City line", dlr: "DLR", elizabeth: "Elizabeth line", liberty: "Liberty line", lioness: "Lioness line",
  mildmay: "Mildmay line", suffragette: "Suffragette line", weaver: "Weaver line", windrush: "Windrush line",
};
// "Circle line", or "Circle, H&C lines" for more than one.
const lineName = () => {
  const names = LINE.split(",").map(id => LINE_NAMES[id.trim()] ?? id);
  return names.length === 1 ? names[0] : names.map(name => name.replace(/ line$/, "").replace("Hammersmith & City", "H&C")).join(", ") + " lines";
};

const title = () => HStack({ height: 36, spacing: 0, align: "top" },
  VStack({ align: "leading", spacing: 0, ...WIDE },
    label(FROM + " → " + TO, 17, { ...LEFT, height: 20, color: COLOURS.title, minScale: 0.77 }),
    label(lineName(), 13, { ...LEFT, height: 16, weight: "regular" })),
  refreshButton());

const lateText = train => train.minutesLate < 10 ? train.minutesLate + " min late" : "+" + train.minutesLate + " min";

// iOS counts these down by itself. "5 min, 29 sec" starts to count up once a train has gone, until the next redraw.
// So if a train on the board can't be redrawn away in time, all of them use "5:29", which stops at 0:00.
const wordsAreSafe = (ctx, trains) => {
  const at = redrawTimes(ctx);
  return HAS_LEAVING_TIMES && trains.filter(x => x && !x.problem).every(x => at.includes(x.time + 1000));
};
const countdown = (train, inWords, options) => Text(
  inWords ? { date: train.time, style: "relative" } : { timerInterval: [train.time - 180 * MIN, train.time], countsDown: true },
  { weight: "bold", color: COLOURS.countdown, monospacedDigit: true, lineLimit: 1, ...options });

// One row, as on a station board: 1, the time it leaves, then the countdown, or Cancelled with the reason, or Delayed.
// A late train shows its new time and countdown, and what the time was.
const boardRow = (train, i, ctx, inWords) => {
  const late = !train.problem && train.planned && train.time > train.planned &&
    (train.minutesLate >= 30 || clock(train.time) !== clock(train.planned));
  const extra = train.problem === "Cancelled" ? train.reason : train.problem ? "no new time" : late ? "was " + clock(train.planned) : null;
  return HStack({ height: 27, spacing: 9, ...WIDE },
    label(String(i + 1), 17, { width: 12, frameAlign: "leading", color: COLOURS.title }),
    label(clock(train.time), 17, { width: 54, frameAlign: "leading", weight: "bold", monospacedDigit: true }),
    train.problem
      ? label(train.problem, 17, { fixedSize: true, weight: "bold", color: train.problem === "Delayed" ? COLOURS.late : COLOURS.text })
      : countdown(train, inWords, { font: 17, accentable: i === 0, ...LEFT }),
    late ? Spacer({ minLength: 0 }) : null,   // "was 12:50" goes to the end of the row: iOS gives a live text all the width
    extra ? label(extra, 13, { ...(late ? { fixedSize: true } : LEFT), weight: "regular" }) : null);
};

const board = ctx => {
  const trains = firstThree(ctx), inWords = wordsAreSafe(ctx, trains);
  return VStack({ align: "leading", spacing: 0, height: 84, ...WIDE },
    trains.length
      ? trains.flatMap((x, i) => [i ? Rectangle({ fill: faint(0.16), height: 1, ...WIDE }) : null, boardRow(x, i, ctx, inWords)])
      : label("No trains listed", 17, { ...LEFT, height: 29, weight: "bold" }),
    Spacer({ minLength: 0 }));
};

// The small size: the same three trains, with only the time and the countdown. A tap anywhere refreshes it.
const smallRow = (train, ctx) => HStack({ height: 25, spacing: 8, ...WIDE },
  label(clock(train.time), 15, { width: 46, frameAlign: "leading", weight: "bold", monospacedDigit: true }),
  train.problem
    ? label(train.problem, 13, { ...LEFT, color: train.problem === "Delayed" ? COLOURS.late : COLOURS.text })
    : countdown(train, false, { font: 15, ...LEFT }));

const smallBoard = ctx => {
  const trains = firstThree(ctx);
  return Button({ action: "refresh", style: "plain", ...ALL }, VStack({ align: "leading", spacing: 0, ...ALL },
    HStack({ height: 19, spacing: 4, ...WIDE },
      label(FROM, 15, { ...LEFT, color: COLOURS.title, minScale: 0.7 }),
      Icon("arrow-clockwise", { label: "Refresh", font: 15, color: faint(0.72) })),
    label("to " + TO, 13, { ...LEFT, height: 17, weight: "regular" }),
    Spacer({ minLength: 0 }),
    VStack({ align: "leading", spacing: 0, height: 79, ...WIDE },
      trains.length
        ? trains.flatMap((x, i) => [i ? Rectangle({ fill: faint(0.16), height: 1, ...WIDE }) : null, smallRow(x, ctx)])
        : label("No trains listed", 13, { ...LEFT, height: 25 }),
      Spacer({ minLength: 0 }))));
};

const laterTrains = (ctx, room, titleGap = 0) => {
  const shown = firstThree(ctx), trains = upcoming(ctx).filter(x => !shown.includes(x)).slice(0, 30);
  if (!trains.length) return VStack({ ...WIDE, maxHeight: "infinity" }, label("No later trains listed", 15));
  const rowHeight = Math.floor((room - 32) / Math.min(6, Math.floor((room - 32) / 36)));   // 4 rows in large, 6 in extra large
  return List({ id: "later", spacing: 0 },
    Header({ height: 32, padding: { trailing: titleGap } }, label("Later trains", 15, LEFT)),
    trains.map(x => HStack({ spacing: 12, height: rowHeight, ...WIDE },
      label(clock(x.time), 15, { width: 50, frameAlign: "leading", monospacedDigit: true }),
      label(x.to, 15, { ...LEFT, weight: "regular" }),
      label(x.problem ?? (x.minutesLate ? lateText(x) : HAS_LEAVING_TIMES ? "On time" : x.platform.replace(/.* - /, "")), 15, { fixedSize: true, color: x.problem || x.minutesLate ? COLOURS.late : COLOURS.title }))));
};

widget = {
  layout: 2,
  refreshMinutes: 5,   // what the widget asks for. iOS decides, and usually takes 15 to 60 minutes
  initialState: { trains: [], loadedAt: null },

  async load(ctx) {
    const reply = await fetch(TRAINS_URL);
    if (!reply.ok) throw new Error("TfL answered " + reply.status);
    const list = await reply.json();
    if (!Array.isArray(list)) throw new Error("TfL sent no list of trains");
    const now = Date.now();
    const trains = list.filter(x => x && typeof x === "object").map(readTrain)
      .filter(x => x.time > now && (LINE_ENDS_HERE || !x.endsHere) && matches(x))   // at a line's end, trains that end there go back out
      .sort((a, b) => a.time - b.time)
      .reduce((kept, x) => (kept.some(y => sameTrain(x, y)) ? kept : [...kept, x]), []);
    Object.assign(ctx.state, { trains, loadedAt: now });
  },

  timeline: ctx => redrawTimes(ctx).filter(at => at > ctx.now).map(at => ({ at, state: {} })),

  actions: { async refresh(ctx) { await widget.load(ctx); } },

  render(ctx) {
    const root = { containerBackground: { linear: [COLOURS.background, COLOURS.background] }, tint: COLOURS.countdown, color: COLOURS.text, align: "leading", spacing: 0, maxWidth: "infinity", maxHeight: "infinity", padding: 4 };
    const gap = Spacer({ minLength: 0 });
    if (ctx.family === "small") return VStack(root, smallBoard(ctx));
    if (ctx.family === "medium") return VStack({ ...root, padding: { horizontal: 4, bottom: 4 } }, title(), gap, board(ctx));
    return VStack({ ...root, padding: { horizontal: 4, bottom: 4 } }, title(), Spacer({ minLength: 8, maxHeight: 8 }), board(ctx), Spacer({ minLength: 8, maxHeight: 8 }), laterTrains(ctx, ctx.height - 174));
  },
  extraWide: ctx => widget.render(ctx),

  lockScreen: {
    circular: ctx => { const x = running(ctx)[0]; return VStack({ spacing: 2 }, Icon("train", { font: 17, style: "fill", label: "Next train" }), Text(x ? clock(x.time) : "None", { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => VStack({ align: "leading", spacing: 0, ...LEFT }, Text(FROM, { font: 15, weight: "semibold", lineLimit: 1 }),
      [0, 1].map(i => running(ctx)[i]).map(x => Text(x ? LEAVES_AT + " " + clock(x.time) : "No train", { font: 15, lineLimit: 1, monospacedDigit: true, ...LEFT }))),
    inline: ctx => { const x = running(ctx)[0]; return Text(x ? LEAVES_AT + " " + clock(x.time) : "No trains soon", { lineLimit: 1 }); },
  },
};
