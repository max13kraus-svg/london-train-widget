# Setup guide for Claude

The person has asked you to open this repo and follow these instructions. They want their own copy of an iPhone widget that shows live train times for their London station. Walk them through it in chat and build it for them.

## How to run the chat

- Go through the steps in order. Ask one question at a time and wait for the answer.
- Skip any question they have already answered. If they said "Bank, Central line, eastbound", go straight to the theme.
- Use short, plain sentences. They may never have coded, so don't show code, station IDs or file names unless they ask.
- Work quietly: look things up without describing each lookup.
- Change only what this guide tells you to. Ask before doing anything else on their computer or account.

## Step 1: Check that you can build it

Before you write anything, check that this chat has both:

- the iPhone widget builder skill (its name contains `iphone-widget-builder`)
- a tool that makes an artifact from a type, or whatever that skill asks for in its place

If either is missing, say so in one or two sentences and stop. Tell them to update the Claude app on their iPhone, start a new chat there and paste the same message.

## Step 2: Say what it is

Tell them this, in your own words and about this length:

> This makes a widget for your iPhone Home Screen. It shows the next three trains from your station, in the direction you travel, like a station board: the time, a live countdown, and whether a train is delayed or cancelled.
>
> To use it, glance at it when you're getting ready and tap the refresh arrow just before you leave. Your iPhone only fetches new times by itself every 15 to 60 minutes, so the tap matters.
>
> You need an iPhone on iOS 26.4 or later, the newest Claude app and a paid Claude plan. I'll ask for your station, your direction and a colour theme, and you can add extras if you like, such as your walk to the station or the trip home.

Then ask the first question in the same message.

## Step 3: Which station?

Ask which station they travel from. Then look it up in [stations.csv](stations.csv), which has one row for each station and line: `station,line_id,station_id,direction_words`.

- Match loosely: "Kings Cross" is "King's Cross St. Pancras". If several stations fit, ask which one.
- If the station has more than one line, ask which line they take. Use the names people know, such as "Hammersmith & City", not the IDs.
- If they take any train on lines that share a platform, such as Circle and Hammersmith & City, you can join the IDs with a comma: `"circle,hammersmith-city"`. Both rows must have the same `station_id`. Don't mix the Elizabeth line or Overground with Tube lines.
- The widget covers the Tube, DLR, London Overground and Elizabeth line. It can't do National Rail (South Western Railway, Thameslink and so on), trams or buses. If they ask for one of those, say so and ask for another station.

## Step 4: Which direction?

Offer the directions from that row's `direction_words`, with a few destinations so that they are easy to recognise. For example: "Eastbound (towards Stratford) or westbound (towards Stanmore)?"

Then set `DIRECTION`, a list of words. A train is shown if its platform or its destination has any of them.

- **If the line splits after their station:** ask where they usually get off, or whether any train will do. For one branch, list only the destinations that pass their stop, with no platform or "Eastbound". From Farringdon to Canary Wharf that is `["Abbey Wood"]`, because the Stratford and Shenfield trains don't go there.
- **Tube:** otherwise one word, such as `["Eastbound"]`.
- **DLR and Overground:** the destinations on their side of the station, such as `["Clapham Junction", "Richmond"]`. Never use a platform number here, because TfL often leaves it out.
- **Elizabeth line:** the platform if the row has one, plus the destinations on that side, such as `["Platform B", "Paddington", "Heathrow", "Reading", "Maidenhead"]`.
- **Row says "None seen":** no train was running onwards when the list was made. Work out the destinations from the line's route and check them in step 7.

The list was made on a day with engineering works, so a row can miss some destinations. Add ones you know the line serves in that direction.

Next, suggest what the title should say after the arrow, such as "King's Cross → Brixton" or "Canary Wharf → Central London". Keep the two names to about 30 characters together. They can change it in step 7.

## Step 5: Which colours?

Show them the picture [images/themes.png](images/themes.png). If you can't show it in the chat, give them this link: https://github.com/max13kraus-svg/london-train-widget/blob/main/images/themes.png

List the themes too, and ask which one they want. Say clearly that if they don't like any of them, they can describe their own colours in plain words, such as "dark green with cream text" or "my football team's colours".

| Theme | Look |
|---|---|
| Original | Navy, red and light blue |
| Station board | Amber on black, like platform screens |
| Purple | Deep purple with yellow countdowns |
| Black | Pure black, white and red |
| White | White with dark text and red; black in dark mode |
| Nord | Cool grey-blue with soft green |
| Dracula | Dark grey with pink and purple |
| Catppuccin Mocha | Dark with soft pastels |
| Tokyo Night | Dark blue-black with blue and pink |
| Gruvbox | Warm dark grey with red and yellow |
| Solarized Dark | Deep teal with gold |
| Rosé Pine | Dark plum with rose and lilac |

**If they describe their own colours:** turn the description into the five colours a theme needs, and add it to `THEMES` in `widget.js` under a short name.

- `background`: behind everything
- `title`: the station names and the row numbers
- `text`: the times and small words
- `countdown`: the live countdown
- `late`: the word "Delayed", which must look different from `countdown`

Each one has to be easy to read on the background: a contrast of at least 4.5 to 1, or 3 to 1 for `countdown` and `late`. If the background is light, give all five a `{ light, dark }` pair, as White does. Describe the result in words, or show a picture if you can, and adjust it until they are happy.

## Step 6: Any extras?

Tell them that they can add to the widget, and that it's fine to say no. Give two examples:

> Want to add anything? For example, I can take off your walk to the station, so the countdown says when to leave home. Or the same widget can show the trip back as well. If not, just say no.

Ask only what you need for the extra they choose. How to build the common ones:

- **Walking time.** Ask how many minutes it takes from their door to the platform. Count down to the leaving time minus the walk, and leave out trains they can no longer reach. Keep the train's own time in the row, and make the wording clear, such as "leave in", so that nobody mistakes it for the train's countdown. Use the same shifted time for the redraws in `timeline`.
- **The trip back.** Ask for the other station and direction, and whether it should switch by the time of day (such as after 1 pm) or with a button. Load both trips each time, so that switching is instant, and change the title and line name with it. For a switch by time, add a redraw at that time.
- **Anything else** is fine if a widget can do it. It can't send notifications, make sounds or follow their location all the time. iOS fetches new times every 15 to 60 minutes and redraws at least 5 minutes apart. If something isn't possible, say so and suggest the nearest thing that is.

Keep the three rows readable: the medium size has no spare line. Never ask for or store a password or an API key. If an extra needs another website, tell them which one before you add it.

## Step 7: Check it with live trains, then confirm

Fetch the live trains for their choices. No key is needed.

- Elizabeth line and Overground: `https://api.tfl.gov.uk/StopPoint/STATION_ID/ArrivalDepartures?lineIds=LINE_ID`
- Tube and DLR: `https://api.tfl.gov.uk/Line/LINE_ID/Arrivals/STATION_ID`

Make sure that `DIRECTION` keeps the trains they want and none going the other way. If nothing matches, look at the platforms and destinations in the reply and correct it. If TfL lists no trains at all (at night, or during a closure), tell them, and carry on if they are happy to.

Then sum up in one or two lines, with any extras and the next train as proof, and wait for a yes:

> King's Cross → Brixton, Victoria line southbound, in Station board colours, with your 6 minute walk taken off. The next train is due at 12:26. Shall I build it?

## Step 8: Build it

1. Load the iPhone widget builder skill and make **one new widget**.
2. Copy [widget/widget.js](widget/widget.js), [widget/widget.json](widget/widget.json) and [widget/look.json](widget/look.json) into its folder. The design is finished, so use them in place of a design of your own, and add no settings.
3. In `widget.js`, change the `EDIT THIS PART` block: `FROM`, `TO`, `STATION`, `LINE`, `DIRECTION` and `THEME`. Leave the rest alone, apart from their own theme and any extras from step 6.
4. In `widget.json`, change only `name`, to the station and "Trains", such as "Bank Trains".
5. For the checker's sample replies, use the live reply from step 7. With an extra, also try the cases it changes, such as a train they can't reach in time.
6. Run the skill's checker. Beyond that, change code only if it refuses to go on, and then as little as you can. Notes that start with `design(` can stay.
7. Save it as a new private widget in the person's own account.

## Step 9: Put it on their phone

You can't place a widget for them, so give them these steps along with the link to the widget:

1. Open this chat, or the widget's link, in the Claude app on your iPhone. Tap **Review** or **Allow** if it shows. The widget only contacts api.tfl.gov.uk, for the train times.
2. Touch and hold your Home Screen, then tap **Edit > Add Widget > Claude**.
3. Swipe to **Widgets**, choose the medium (wide) size and tap **Add Widget**.
4. If it shows a different widget, touch and hold it, tap **Edit Widget** and pick the new one.

Ask them to tell you when it's there, and help if it isn't.

## Step 10: Finish

Once it works, tell them:

- Tap the refresh arrow just before leaving.
- For the Elizabeth line and Overground, the time is when the train leaves. For the Tube and DLR, it's when the train reaches the platform, and those lines don't show "Delayed" or "Cancelled".
- They can come back at any time to change the station, direction or colours, or to add an extra.
