# London train widget for iPhone

A Home Screen widget with a live countdown to the next trains from your station, in the direction you travel. Claude makes it for you and it runs inside the Claude app. The times come straight from TfL.

<img src="images/widget.png" width="420" alt="Widget reading Canary Wharf to Central London, with three rows like a station board. Each says 1st, 2nd or 3rd, then the leaving time and a red countdown.">

It works for the Tube, DLR, London Overground and Elizabeth line.

## Get it on your phone

On your iPhone, open the Claude app, start a new chat and paste this:

```text
Open this repo and follow the instructions: https://github.com/max13kraus-svg/london-train-widget
```

(Claude: the instructions are in [SETUP.md](SETUP.md). Read that file and follow it.)

Claude explains the widget, asks for your station, direction and colours, then builds it. You can describe your own colours if you don't like the themes, and ask for extras, such as accounting for your walk to the station, a button to switch to your trip back home, or warning you when a train ends before your stop. At the end it tells you how to add it to your Home Screen. With no extras, allow about 5 minutes.

You need an iPhone on iOS 26.4 or later, the newest Claude app and a paid Claude plan (Pro, Max or Ultra). It also works in Claude Code on a computer, as long as you have the Claude app on your iPhone with the same account. If your computer doesn't have Node.js, Claude offers to download a temporary copy to test the widget with. If Claude Code says that it can't make widgets, paste the same line into a new chat in the Claude app on your iPhone.

## Pick a size

<img src="images/sizes.png" width="820" alt="The widget in small, medium and large, each with the 2nd train cancelled. Small has two trains with the reason below. Medium has three, with the reason in the row. Large also lists the 4th and 5th trains, with the reason at the bottom.">

- **Small** shows the next two trains. The line at the bottom says what is wrong with them. If nothing is, it says how the whole line is doing, such as "Good service" or "Minor delays". Tap anywhere to refresh.
- **Medium** shows the next three.
- **Large** adds the two after that, with room at the bottom for the reasons or how the line is doing.

## Add the trip home

<img src="images/swap.png" width="820" alt="The same widget with a swap button in the top right corner. Going out it reads Canary Wharf to Central London, and coming back Farringdon to Canary Wharf.">

If you want it, a button in the top right corner swaps to your trip home and back. Just tell Claude which station you come home from.

## Pick a colour theme

<img src="images/themes.png" width="820" alt="The widget in twelve themes: Original, Station board, Purple, Black, White, Nord, Dracula, Catppuccin Mocha, Tokyo Night, Gruvbox, Solarized Dark and Rosé Pine.">

## Change it later

Ask Claude: "make it Bank instead" or "use the Nord theme" is enough.

To do it by hand, edit the block at the top of [widget/widget.js](widget/widget.js). For Waterloo to Stratford on the Jubilee line it would be:

```js
const TRIP = {
  from: "Waterloo",
  to: "Stratford",
  station: "940GZZLUWLO",
  line: "jubilee",
  direction: ["Eastbound"],
  lineEndsHere: false,
};
const TRIP_BACK = null;
const THEME = "Station board";
```

Find your station in [stations.csv](stations.csv), which has a search box on GitHub, and copy its `station_id` and `line_id`. For `direction`, pick from its `direction_words`, which has the two directions with a semicolon between them: a train is shown if its platform or its destination has any of the words you list. The Overground and DLR rarely say "northbound", so there you list destinations, such as `["Clapham Junction", "Richmond"]`. At the last station of a Tube line, set `lineEndsHere` to `true`. For the swap button, replace `null` with a second trip, written like the first.

## Is it the leaving time?

On the Elizabeth line and Overground, yes. The time in each row is when TfL expects the train to leave your station.

For the Tube and DLR, TfL only predicts when the train reaches your platform, so that is the time you see. The train leaves shortly after, once the doors have closed. At the end of a line it can wait a few minutes before going back out.

## Late, delayed and cancelled trains

<img src="images/cancelled.png" width="420" alt="The same widget with the 1st train cancelled because of a staff problem, the 2nd delayed with no new time, and the 3rd on time.">

- A late train shows its new time and countdown, and the old time: "was 12:50".
- "Cancelled" comes with TfL's reason in a few words, or "no info" if TfL gives none. Large uses TfL's own words if they fit on one line. The row goes once the train's scheduled time has passed. That can take a few minutes longer, because iOS redraws a widget at least 5 minutes apart; tapping refresh clears it at once.
- "Delayed, no new time" means that the train is still to come but TfL hasn't said when.
- If every train on the board would be cancelled or delayed, the last row shows the next one that is running instead, so it can say "4th" or later.

This works on the Elizabeth line and Overground only. The Tube and DLR feed doesn't label trains as late or cancelled; their predicted times just move. For those, small and large still say how the whole line is doing.

## How accurate is it?

I had Claude log TfL's predictions for 26 minutes on 30 December 2026 and compare each one with TfL's last prediction for the same train, made about a minute before it came.

| Looking ahead | Tube, typical change | Tube, 9 in 10 trains | Elizabeth line, typical change |
|---|---|---|---|
| 5 minutes | 42 sec | within 2 min 1 sec | 20 sec |
| 10 minutes | 58 sec | within 2 min 22 sec | 42 sec |
| 15 minutes | 1 min 16 sec | within 3 min 1 sec | 41 sec |

The Tube figures cover 58 to 138 trains at four stations. The Elizabeth line ones cover only 5 to 10 trains, so treat them as a rough guide. I didn't stand on a platform with a stopwatch: this shows how much TfL's own estimate moves.

When trains are close together, the countdown reads "5:29" and can sit at 0:00 for up to 5 minutes after a train has gone, until iOS redraws the widget.

What matters more is how old the data is. The countdown ticks live, but iOS only lets a widget fetch new times every 15 to 60 minutes. A delay announced since then won't show until you tap refresh.

## What it can't do

- **National Rail** (South Western Railway, Thameslink and so on). TfL doesn't carry those times. National Rail's own live feed needs a personal key, and a key can't be kept safely inside a widget you share.
- **New Cross.** TfL publishes no live trains for it.
- **Trams.** TfL's feed had no live predictions for them when I checked.
- **Lock Screen.** It only has Home Screen sizes.
- **Alerts.** A widget can't send notifications.

## Credits and licence

Powered by TfL Open Data. Contains OS data © Crown copyright and database rights 2016 and Geomni UK Map data © and database rights [2019].

The train times and the station list come from TfL and stay under [TfL's own terms](https://tfl.gov.uk/corporate/terms-and-conditions/transport-data-service). If you share your own version, keep the credit above. Everything else here is under the [MIT licence](LICENSE), so change and share it as you like.

This is an unofficial hobby project. It isn't made, endorsed or supported by TfL or Anthropic, and the times can be wrong, so don't rely on it for a journey you can't miss.

Nord, Dracula, Catppuccin, Tokyo Night, Gruvbox, Solarized and Rosé Pine are colour palettes by their own creators.
