// Powered by TfL Open Data. Contains OS data © Crown copyright and database rights 2016
// and Geomni UK Map data © and database rights [2019]. Not made or endorsed by TfL.

// ─────────────── EDIT THIS PART ───────────────
// Station IDs, line IDs and direction words are all listed in stations.csv.
const TRIP = {
  from: "Canary Wharf",             // the name shown on the widget
  to: "Central London",             // where you are heading, shown after the arrow
  station: "910GCANWHRF",           // station ID
  line: "elizabeth",                // line ID. For two lines: "circle,hammersmith-city"
  direction: ["Platform B", "Paddington"],   // keep a train if its platform or its destination has any of these. [] keeps all
  lineEndsHere: false,              // true only at the last station of a Tube line, such as Brixton
};
const TRIP_BACK = null;             // null: no swap button. For one, put a second trip here, written like the one above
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

const TRIPS = TRIP_BACK ? [TRIP, TRIP_BACK] : [TRIP];

// TfL gives real leaving times for the Elizabeth line and London Overground.
// For the Tube and DLR it only predicts when a train reaches the platform.
const hasLeavingTimes = trip => ["elizabeth", "liberty", "lioness", "mildmay", "suffragette", "weaver", "windrush"].includes(trip.line.split(",")[0]);
const trainsUrl = trip => hasLeavingTimes(trip)
  ? API + "/StopPoint/" + trip.station + "/ArrivalDepartures?lineIds=" + trip.line
  : API + "/Line/" + trip.line + "/Arrivals/" + trip.station;
const statusUrl = trip => API + "/Line/" + trip.line + "/Status";

// ---------- Data ----------

// Capitals, punctuation and anything in brackets make no difference: "King's Cross" is "kings cross".
const plain = words => String(words ?? "").toLowerCase().replace(/['’]/g, "").replace(/\([^)]*\)/g, " ").replace(/[^\p{L}\d]+/gu, " ").trim();
const has = (words, wanted) => (" " + plain(words) + " ").includes(" " + plain(wanted) + " ");
const matches = (train, trip) => trip.direction.length === 0 ||
  trip.direction.some(wanted => plain(wanted) && (has(train.platform, wanted) || has(train.to, wanted)));

// TfL gives the reason as a sentence. These are the common ones in a few words, the first match wins.
const REASONS = [
  [/crew|driver|staff/i, "staff problem"], [/signal|track circuit/i, "signal fault"], [/\bpoints\b/i, "points fault"], [/overhead|\bpower\b|electric/i, "power problem"],
  [/flood|snow|\bice\b|\bicy\b|\bwinds?\b|weather|\bheat\b|temperature|\bleaves\b|\btrees?\b/i, "weather"],
  [/incident|trespass|hit by|\bperson\b|casualty|\bill\b|police|emergency|ambulance|security/i, "line incident"],
  [/engineering|track|\brails?\b/i, "track problem"],
  [/fault|broken|failure|repair|defect/i, "train fault"], [/\b(late|delay(s|ed)?|congestion|earlier)\b/i, "earlier delays"],
];
const reasonOf = cause => (typeof cause === "string" && cause ? REASONS.find(([words]) => words.test(cause.replace(/^.*because of /i, "")))?.[1] ?? "other problem" : "no info");
// The large size has room for TfL's own words, such as "shortage of train crew". If they are too long for one line, it uses the few words.
const longReasonOf = cause => {
  const words = typeof cause === "string" ? cause.match(/(?:because of|due to) (?:an? |the )?(.+?)\.?\s*$/i)?.[1] : null;
  return words && words.length <= 26 ? words : reasonOf(cause);
};

const text = value => (typeof value === "string" ? value : "");
const readTrain = (x, trip) => {
  const planned = Date.parse(text(x.scheduledTimeOfDeparture));
  const expected = Date.parse(text(hasLeavingTimes(trip) ? x.estimatedTimeOfDeparture : x.expectedArrival));
  const status = text(x.departureStatus);
  return {
    platform: text(x.platformName),
    to: (text(x.destinationName) || "Check front of train").replace(/ \(.*\)/, "").replace(/ (Rail|Underground|DLR) Station$/, ""),
    endsHere: x.destinationNaptanId === trip.station,
    id: text(x.vehicleId) && text(x.lineId) + " " + text(x.vehicleId),
    time: expected || planned,          // neither one: the train ends here too
    planned: planned || null,
    minutesLate: Math.max(0, Math.round((expected - planned) / MIN)) || 0,
    // TfL marks a train "Delayed" when it is 2 seconds late, and takes the estimate away once it has gone.
    // So only a train that is still to come, with no estimate, counts as delayed here.
    problem: /cancel/i.test(status) ? "Cancelled" : !expected && /delay/i.test(status) ? "Delayed" : null,
    reason: reasonOf(x.cause),
    longReason: longReasonOf(x.cause),
  };
};

// TfL can list a train once for each platform that it may use. DLR trains have no number, so for those
// it is the same train if it goes to the same place from another platform within 2 seconds.
const sameTrain = (a, b, trip) => (a.id || b.id
  ? a.id === b.id && Math.abs(a.time - b.time) < 10 * MIN
  : !hasLeavingTimes(trip) && a.to === b.to && a.platform !== b.platform && Math.abs(a.time - b.time) <= 2000);

const loadTrains = async trip => {
  const reply = await fetch(trainsUrl(trip));
  if (!reply.ok) throw new Error("TfL answered " + reply.status);
  const list = await reply.json();
  if (!Array.isArray(list)) throw new Error("TfL sent no list of trains");
  const now = Date.now();
  return list.filter(x => x && typeof x === "object").map(x => readTrain(x, trip))
    .filter(x => x.time > now && (trip.lineEndsHere || !x.endsHere) && matches(x, trip))   // at a line's end, trains that end there go back out
    .sort((a, b) => a.time - b.time)
    .reduce((kept, x) => (kept.some(y => sameTrain(x, y, trip)) ? kept : [...kept, x]), [])
    .slice(0, 40);
};

// How the whole line is doing: "Good service", "Minor delays". The trains matter more, so if this fails the widget does without it.
const loadStatus = async trip => {
  try {
    const all = (await (await fetch(statusUrl(trip))).json()).flatMap(line => line.lineStatuses);
    const trouble = all.filter(x => x.statusSeverity !== 10 && x.statusSeverity !== 18).sort((a, b) => a.statusSeverity - b.statusSeverity)[0];
    const words = text((trouble ?? all[0]).statusSeverityDescription);
    return words ? { words: words[0].toUpperCase() + words.slice(1).toLowerCase(), good: !trouble } : null;
  } catch { return null; }
};

const tripNumber = ctx => (TRIPS[ctx.state.trip] ? ctx.state.trip : 0);
const tripOf = ctx => TRIPS[tripNumber(ctx)];
const boardOf = ctx => ctx.state.boards[tripNumber(ctx)] ?? { trains: [], status: null };

const upcoming = ctx => boardOf(ctx).trains.filter(x => x.time > ctx.now).map((x, i) => ({ ...x, place: i + 1 }));
// If none of the trains on the board runs, the last row shows the first one that does, so that there is always a train to catch.
const firstTrains = (ctx, rows) => {
  const all = upcoming(ctx), trains = all.slice(0, rows);
  if (trains.length === rows && trains.every(x => x.problem)) trains[rows - 1] = all.find(x => !x.problem) ?? trains[rows - 1];
  return trains;
};

// When to redraw: as each train goes, so that the next one moves up. iOS wants 5 minutes between redraws.
// A cancelled train waits for the next running train if that goes within 5 minutes, so nothing stays much longer than that.
// The plan counts from the last load, so that every picture works with the same one.
const redrawTimes = ctx => {
  const trains = boardOf(ctx).trains.filter(x => x.time > (ctx.state.loadedAt ?? 0)), redraws = [];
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

const ICON = { font: 17, color: faint(0.72), width: 32, height: 32 };
const refreshButton = () => Button({ action: "refresh" }, Icon("arrow-clockwise", { ...ICON, label: "Refresh", frameAlign: "bottomTrailing" }));
const swapButton = () => Button({ action: "swap" }, Icon("arrows-down-up", { ...ICON, label: "Swap trips", frameAlign: "topTrailing" }));
// Refresh sits in the bottom right corner. The swap button, for those who want one, sits in the top right.
const withButtons = content => ZStack({ align: "bottomTrailing", ...ALL }, content,
  TRIP_BACK ? VStack({ spacing: 0, align: "trailing", width: 32, maxHeight: "infinity" }, swapButton(), Spacer({ minLength: 0 }), refreshButton()) : refreshButton());

const LINE_NAMES = {
  bakerloo: "Bakerloo line", central: "Central line", circle: "Circle line", district: "District line", "hammersmith-city": "Hammersmith & City line",
  jubilee: "Jubilee line", metropolitan: "Metropolitan line", northern: "Northern line", piccadilly: "Piccadilly line", victoria: "Victoria line",
  "waterloo-city": "Waterloo & City line", dlr: "DLR", elizabeth: "Elizabeth line", liberty: "Liberty line", lioness: "Lioness line",
  mildmay: "Mildmay line", suffragette: "Suffragette line", weaver: "Weaver line", windrush: "Windrush line",
};
// "Circle line", or "Circle, H&C lines" for more than one.
const lineName = line => {
  const names = line.split(",").map(id => LINE_NAMES[id.trim()] ?? id);
  return names.length === 1 ? names[0] : names.map(name => name.replace(/ line$/, "").replace("Hammersmith & City", "H&C")).join(", ") + " lines";
};

const title = ctx => VStack({ align: "leading", spacing: 0, height: 36, ...WIDE, padding: { trailing: TRIP_BACK ? 32 : 0 } },
  label(tripOf(ctx).from + " → " + tripOf(ctx).to, 17, { ...LEFT, height: 20, color: COLOURS.title, minScale: 0.77 }),
  label(lineName(tripOf(ctx).line), 13, { ...LEFT, height: 16, weight: "regular" }));

const lateText = train => train.minutesLate < 10 ? train.minutesLate + " min late" : "+" + train.minutesLate + " min";

// iOS counts these down by itself. "5 min, 29 sec" starts to count up once a train has gone, until the next redraw.
// So if a train on the board can't be redrawn away in time, all of them use "5:29", which stops at 0:00.
const wordsAreSafe = (ctx, trains) => {
  const at = redrawTimes(ctx);
  return hasLeavingTimes(tripOf(ctx)) && trains.filter(x => x && !x.problem).every(x => at.includes(x.time + 1000));
};
const countdown = (train, inWords, options) => Text(
  inWords ? { date: train.time, style: "relative" } : { timerInterval: [train.time - 180 * MIN, train.time], countsDown: true },
  { weight: "bold", color: COLOURS.countdown, monospacedDigit: true, lineLimit: 1, ...options });

// "1st", "2nd", "3rd", "4th"
const place = n => n + (Math.floor(n / 10) % 10 === 1 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th");
const isLate = train => !train.problem && train.planned && train.time > train.planned &&
  (train.minutesLate >= 30 || clock(train.time) !== clock(train.planned));
const line = () => Rectangle({ fill: faint(0.16), height: 1, ...WIDE });

// One row, as on a station board: 1st, the time it leaves, then the countdown, or Cancelled with the reason, or Delayed.
// A late train shows its new time and countdown, and what the time was. In large, the reasons go to the bottom instead.
const boardRow = (train, ctx, inWords, withReason) => {
  const late = isLate(train);
  const extra = late ? "was " + clock(train.planned) : !withReason ? null : train.problem === "Cancelled" ? train.reason : train.problem ? "no new time" : null;
  return HStack({ height: 27, spacing: 7, ...LEFT, padding: { trailing: 24 } },
    label(place(train.place), 14, { width: 27, frameAlign: "leading", color: COLOURS.title, minScale: 0.8 }),
    label(clock(train.time), 17, { width: 50, frameAlign: "leading", weight: "bold", monospacedDigit: true }),
    train.problem
      ? label(train.problem, 17, { fixedSize: true, weight: "bold", color: train.problem === "Delayed" ? COLOURS.late : COLOURS.text })
      : countdown(train, inWords, { font: 17, accentable: train.place === 1, minScale: 0.8, ...LEFT }),
    late ? Spacer({ minLength: 0 }) : null,   // "was 12:50" goes to the end of the row: iOS gives a live text all the width
    extra ? label(extra, 13, { ...(late ? { fixedSize: true } : LEFT), weight: "regular", minScale: 0.8 }) : null);
};

const board = (ctx, withReason) => {
  const trains = firstTrains(ctx, 3), inWords = wordsAreSafe(ctx, trains);
  return VStack({ align: "leading", spacing: 0, height: 84, ...WIDE },
    trains.length
      ? trains.flatMap((x, i) => [i ? line() : null, boardRow(x, ctx, inWords, withReason)])
      : label("No trains listed", 17, { ...LEFT, height: 29, weight: "bold" }),
    Spacer({ minLength: 0 }));
};

// The small size: two trains, and what is wrong with them below. If nothing is, how the line is doing.
const smallRow = (train, ctx) => HStack({ height: 27, spacing: 3, ...WIDE },
  label(place(train.place), 11, { width: 23, frameAlign: "leading", color: COLOURS.title, minScale: 0.8 }),
  label(clock(train.time), 15, { width: 46, frameAlign: "leading", weight: "bold", monospacedDigit: true }),
  train.problem
    ? label(train.problem, 11, { ...LEFT, minScale: 0.7, color: train.problem === "Delayed" ? COLOURS.late : COLOURS.text })
    : countdown(train, false, { font: 15, minScale: 0.75, accentable: train.place === 1, ...LEFT }));

const smallNotes = (ctx, trains) => {
  const status = boardOf(ctx).status;
  const notes = trains.map(x => [x, x.problem === "Cancelled" ? x.reason : x.problem ? "no new time" : isLate(x) ? "was " + clock(x.planned) : null])
    .filter(([, words]) => words).map(([x, words]) => ({ words: place(x.place) + ": " + words, color: COLOURS.late }));
  if (!notes.length && status && (trains.length || !status.good)) notes.push({ words: status.words, color: status.good ? COLOURS.title : COLOURS.late });
  return VStack({ align: "leading", spacing: 0, height: 30, ...WIDE, padding: { trailing: 19 } },
    Spacer({ minLength: 0 }),
    notes.map(x => label(x.words, 12, { ...LEFT, height: 15, weight: "regular", color: x.color, minScale: 0.75 })));
};

const smallBoard = ctx => {
  const trains = firstTrains(ctx, 2), trip = tripOf(ctx);
  const content = VStack({ align: "leading", spacing: 0, ...ALL },
    label(trip.from, 15, { ...LEFT, height: 19, color: COLOURS.title, minScale: 0.7, padding: { trailing: TRIP_BACK ? 24 : 0 } }),
    label("to " + trip.to, 13, { ...LEFT, height: 16, weight: "regular", minScale: 0.8 }),
    Spacer({ minLength: 0 }),
    VStack({ align: "leading", spacing: 0, height: 55, ...WIDE },
      trains.length ? trains.flatMap((x, i) => [i ? line() : null, smallRow(x, ctx)]) : label("No trains listed", 13, { ...LEFT, height: 27 }),
      Spacer({ minLength: 0 })),
    smallNotes(ctx, trains));
  if (TRIP_BACK) return withButtons(content);
  return Button({ action: "refresh", style: "plain", ...ALL }, ZStack({ align: "bottomTrailing", ...ALL }, content,   // a tap anywhere refreshes it
    Icon("arrow-clockwise", { label: "Refresh", font: 15, color: faint(0.72) })));
};

// The large size: the board, the next trains after it, and the reasons at the bottom, one line each.
const laterRow = (x, ctx) => HStack({ height: ctx.height > 450 ? 41 : 28, spacing: 7, ...WIDE },
  label(place(x.place), 14, { width: 27, frameAlign: "leading", color: COLOURS.title, minScale: 0.8 }),
  label(clock(x.time), 15, { width: 50, frameAlign: "leading", monospacedDigit: true }),
  label(x.to, 15, { ...LEFT, weight: "regular", minScale: 0.8 }),
  label(x.problem ?? (x.minutesLate ? lateText(x) : hasLeavingTimes(tripOf(ctx)) ? "On time" : x.platform.replace(/.* - /, "")), 14, { fixedSize: true, color: x.problem || x.minutesLate ? COLOURS.late : COLOURS.title }));

const largeNotes = (ctx, trains, later) => {
  const { status } = boardOf(ctx);
  const notes = [...trains, ...later.filter(x => x.problem)]
    .map(x => [x, x.problem === "Cancelled" ? "Cancelled, " + x.longReason : x.problem ? "Delayed, no new time" : isLate(x) ? "Running " + Math.max(1, x.minutesLate) + " min late" : null])
    .filter(([, words]) => words).slice(0, 4);
  const note = (words, options = {}) => label(words, 14, { ...LEFT, weight: "regular", minScale: 0.8, ...options });
  return VStack({ align: "leading", spacing: 3, ...WIDE, padding: { trailing: 28 } },
    notes.length
      ? notes.map(([x, words]) => HStack({ height: 18, spacing: 7, ...WIDE }, label(place(x.place), 14, { width: 27, frameAlign: "leading", color: COLOURS.title, minScale: 0.8 }), note(words)))
      : status && (trains.length || !status.good) ? note(lineName(tripOf(ctx).line) + ": " + status.words.toLowerCase(), { height: 18 }) : null);
};

const largeBoard = ctx => {
  const trains = firstTrains(ctx, 3), last = trains[trains.length - 1]?.place ?? 0;
  const later = upcoming(ctx).filter(x => x.place > last).slice(0, ctx.height > 450 ? 6 : 2);
  return VStack({ align: "leading", spacing: 0, ...ALL },
    title(ctx), Spacer({ minLength: 4, maxHeight: 4 }), board(ctx, false),
    trains.length ? label("Later trains", 14, { ...LEFT, height: 28, frameAlign: "bottomLeading", color: COLOURS.title }) : null,
    trains.length ? Spacer({ minLength: 4, maxHeight: 4 }) : null,
    later.flatMap((x, i) => [i < 2 ? line() : null, laterRow(x, ctx)]),
    trains.length && !later.length ? label("No later trains listed", 14, { ...LEFT, height: 28, weight: "regular" }) : null,
    Spacer({ minLength: 6, maxHeight: 6 }), trains.length ? line() : null, Spacer({ minLength: 8, maxHeight: 8 }),
    largeNotes(ctx, trains, later),
    Spacer({ minLength: 0 }));
};

widget = {
  layout: 2,
  refreshMinutes: 5,   // what the widget asks for. iOS decides, and usually takes 15 to 60 minutes
  initialState: { trip: 0, boards: [], loadedAt: null },   // trip: 0 is the first one, 1 the trip back

  async load(ctx) {
    const boards = await Promise.all(TRIPS.map(async trip => {
      const [trains, status] = await Promise.all([loadTrains(trip), loadStatus(trip)]);
      return { trains, status };
    }));
    Object.assign(ctx.state, { boards, loadedAt: Date.now() });
  },

  timeline: ctx => redrawTimes(ctx).filter(at => at > ctx.now).map(at => ({ at, state: {} })),

  actions: {
    async refresh(ctx) { await widget.load(ctx); },
    ...(TRIP_BACK ? {
      // Swaps, and gets new times too. With no signal it still swaps, to the times it had.
      async swap(ctx) {
        ctx.state.trip = 1 - tripNumber(ctx);
        try { await widget.load(ctx); } catch {}
      },
    } : {}),
  },

  render(ctx) {
    const root = { containerBackground: { linear: [COLOURS.background, COLOURS.background] }, tint: COLOURS.countdown, color: COLOURS.text, align: "leading", spacing: 0, maxWidth: "infinity", maxHeight: "infinity", padding: 4 };
    if (ctx.family === "small") return VStack(root, smallBoard(ctx));
    if (ctx.family === "medium") return VStack(root, withButtons(VStack({ align: "leading", spacing: 0, ...ALL }, title(ctx), Spacer({ minLength: 0 }), board(ctx, true))));
    return VStack(root, withButtons(largeBoard(ctx)));
  },
  extraWide: ctx => widget.render(ctx),
};
