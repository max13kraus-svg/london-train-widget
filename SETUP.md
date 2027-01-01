# Setup guide for Claude

The person has asked you to open this repo and follow these instructions. They want their own copy of an iPhone widget that shows live train times for their London station. Walk them through it in chat and build it for them.

## How to run the chat

- Go through the steps in order. Ask one question at a time and wait for the answer.
- Skip any question they have already answered. If they said "Bank, Central line, eastbound", go straight to the theme.
- Be warm and friendly, and use short, plain sentences. Write in British English, with "whilst" rather than "while". They may never have coded, so don't show code, station IDs or file names unless they ask.
- Work quietly: look things up without describing each lookup. Never mention the checker, tests, code, files or saving, unless something goes wrong and they have to decide.
- Aim for about 5 minutes in all. If they want no extras, there are only three questions.
- Change only what this guide tells you to. Ask before doing anything else on their computer or account.

## Step 1: Check that you can build it

Before you write anything, check that this chat has both:

- the iPhone widget builder skill (its name contains `iphone-widget-builder`)
- a tool that makes an artifact from a type, or whatever that skill asks for in its place

If either is missing, say so in one or two sentences and stop. Tell them to update the Claude app on their iPhone, start a new normal chat there (not in the Code tab) and paste the same message.

Then get the files of this repo exactly as they are: clone it, or download each file from `https://raw.githubusercontent.com/max13kraus-svg/london-train-widget/main/`. Copy `widget.js` as a file and never retype it from memory or a summary.

Also check whether Node.js is there (`node --version`). The skill's checker needs it, and many computers don't have it. If it's missing, don't stop. Mention it in step 2, in plain words, and ask right away:

> One small thing: to test your widget I need a free tool called Node.js, which your computer doesn't have. I can download a temporary copy from its official site, nodejs.org (about 55 MB). It won't be installed or change any settings. Is that OK?

If they say yes, download it from nodejs.org into a temporary folder, check it against the published checksum, and use it only for the checker. You can do this while they answer the other questions. If they say no, tell them to paste the same message into a new chat in the Claude app on their iPhone instead.

## Step 2: Say what it is

Say this, as it is, with the bullet points:

> Hey! I'll make you an iPhone widget that shows train departures from a station of your choice!
>
> - **What it shows:** each train's departure time, a live countdown to departure, and delays or cancellations if TfL lists them
> - **How to use it:** tap the refresh arrow whenever you check it, so you're seeing the latest times
> - **What you need:** iOS 26.4 or later, the newest Claude app and a paid Claude plan
>
> I'll ask a few quick questions, then build it for you.

If they ask why the tap matters: the iPhone only fetches new times by itself every 15 to 60 minutes.

Then ask the first question in the same message: the one about Node.js if it's missing, otherwise their station.

## Step 3: Which station?

Ask which station they travel from. Then look it up in [stations.csv](stations.csv), which has one row for each station and line: `station,line_id,station_id,direction_words`.

- Match loosely: "Kings Cross" is "King's Cross St. Pancras". If several stations fit, ask which one, and never swap one for another with a similar name.
- If the station has more than one line, ask which line they take. Use the names people know, such as "Hammersmith & City", not the IDs.
- If they take any train on lines that share a platform, such as Circle and Hammersmith & City, you can join the IDs with a comma: `"circle,hammersmith-city"`. Both rows must have the same `station_id`. Don't mix the Elizabeth line or Overground with Tube lines.
- New Cross isn't available, because TfL publishes no live trains for it. New Cross Gate is a different station nearby, so offer it only as an alternative.
- If a name has two rows for the same line, such as Paddington and Paddington (main station), use the one whose live reply in step 7 has their trains.
- The widget covers the Tube, DLR, London Overground and Elizabeth line. It can't do National Rail (South Western Railway, Thameslink and so on), trams or buses. If they ask for one of those, say so and ask for another station.

## Step 4: Which direction?

`direction_words` holds the two directions, separated by a semicolon, with where the trains end on a normal day. A station at the end of a line has one. Offer them with a few destinations so that they are easy to recognise. For example: "Eastbound (towards Stratford) or westbound (towards Stanmore)?"

Then set `direction`, a list of words. A train is shown if its platform or its destination has any of them.

- **If the line splits after their station:** ask where they usually get off, or whether any train will do. For one branch, list only the destinations that pass their stop, with no platform or "Eastbound". From Farringdon to Canary Wharf that is `["Abbey Wood"]`, because the Stratford and Shenfield trains don't go there.
- **Tube:** otherwise one word, such as `["Eastbound"]`.
- **DLR and Overground:** the destinations on their side of the station, such as `["Clapham Junction", "Richmond"]`. Never use a platform number here, because TfL often leaves it out.
- **Elizabeth line:** the platform if the row has one, plus the destinations on that side, such as `["Platform B", "Paddington", "Heathrow", "Reading", "Maidenhead"]`.
- **A word with a "?"**, such as "Eastbound?", hasn't been confirmed. Check it against the live platforms in step 7.
- **A Tube station where their train turns round**, such as Brixton, Stratford on the Jubilee line or Heathrow Terminal 4 on the Piccadilly line. Their row has only one direction, but check with the live trains in step 7 that nearly all of them are listed as ending here. Then set `lineEndsHere` to `true` and `direction` to `[]`. The board then shows when each train comes in before it goes back out, so tell them that. Leave it `false` everywhere else, or trains that stop short there would show up as ones they can catch.
- **Hainault:** TfL lists almost every train as ending there, even those that carry on, so the widget can't show it reliably. Say so, and offer Fairlop or Grange Hill, the next stations.

Some trains stop short of the end of the line. Those still match a direction word such as "Eastbound". If you filter by destination, add the short ones that pass their stop when you see them in step 7.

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

Each one has to be easy to read on the background: a contrast of at least 4.5 to 1, or 3 to 1 for `countdown` and `late`. If the background is light, give all five a `{ light, dark }` pair, as White does.

Then always show them their colours on the widget before you ask about extras, as step 6 says. Never describe the colours only in words if you can show a picture.

## Step 6: Show a preview, then offer extras

As soon as they have picked a theme or described their own colours, show them what their widget will look like in all three sizes, with their own station and colours.

Fill in [images/preview-small.svg](images/preview-small.svg), [images/preview-medium.svg](images/preview-medium.svg) and [images/preview-large.svg](images/preview-large.svg), and change nothing else in them. Replace every `FROM_NAME`, `TO_NAME`, `LINE_NAME` (such as "Elizabeth line") and `TRAIN_DESTINATION` (where their trains end, such as "Paddington"), then every `BACKGROUND_COLOUR`, `TITLE_COLOUR`, `TEXT_COLOUR` and `COUNTDOWN_COLOUR` with the colours of their theme. For White, and for their own colours on a light background, use the light ones. For the Tube and DLR, also change "On time" to a platform, such as "Platform 1", as the widget does. If a name is too long for its box, make its font size smaller until it fits.

Show them as three separate pictures, one after another: small, medium, then large. Don't join them into one picture, and add no background, frame or labels around them, so that only the widget shows. Put each one straight in the chat, with whichever tool you have for that (one that draws SVG or HTML in the chat, or one that sends a file). If you have none, show [images/themes.png](images/themes.png) again and name their theme, or describe their own colours in words.

**If they described their own colours,** send the three pictures with only this, and wait for their answer. Don't mention extras yet:

> Here's your widget in your own colours, in small, medium and large! The times are just examples.
>
> Are you happy with the colours, or would you like to change anything?

If they change something, show all three pictures again and ask again. Once they're happy, ask about extras with the message below, without its first paragraph and without sending the pictures again.

**If they picked a theme from the list,** send the preview and the question about extras in the same message:

> Here's how your widget will look in small, medium and large! The times are just examples. If you'd like to change a colour, just say.
>
> **Want to add anything?** For example, I can:
>
> - account for your walk to the station, so the countdown says when to leave home
> - add a button to switch to your trip back home
> - warn you when a train stops short of your station
>
> If not, just say no.

If they change a colour, show the preview again. If they add something that changes how the widget looks, show all three sizes again with it, in their own colours and in the same style. For the swap button there are ready pictures (see below). For anything else, add it to the filled-in previews yourself.

Ask only what you need for the extra they choose. How to build the common ones:

- **Walking time.** Ask how many minutes it takes from their door to the platform. For trains that are running, count down to the leaving time minus the walk, and leave out the ones they can no longer reach. Do the same in every size and in `redrawTimes`. Keep the train's own time in the row and make the wording clear, such as "leave in", so that nobody mistakes it for the train's countdown. Cancelled and delayed trains keep their normal time and go when it has passed.
- **The trip back.** This is built in. Ask for the other station, line and direction, as in steps 3 and 4, and what the title should say. If the other end is an area such as "Central London", ask which station they come home from. Then write the second trip into `TRIP_BACK`, in the same form as `TRIP`. That adds a swap button in the top right corner, and each tap swaps the trip and fetches new times. There is nothing else to build.
  - **Show it before you go on.** As soon as you know the second trip, show all three sizes again with the button, in their own colours. Fill in [images/preview-small-swap.svg](images/preview-small-swap.svg), [images/preview-medium-swap.svg](images/preview-medium-swap.svg) and [images/preview-large-swap.svg](images/preview-large-swap.svg) the same way as the first preview, with their first trip, and show them the same way: one after another, with no background, frame or labels. The station names must stop before the button, so make them smaller if they reach it. Never show `images/swap.png` or any other ready-made picture for this.
  - Say with it: "Here's your widget with the swap button in the top right corner. Tap it to switch to **Farringdon → Canary Wharf**, and tap it again to switch back." Use the names of their second trip. Then ask if they'd like to add anything else.
  - If they want it to change by itself at a set time of day instead, that isn't built in. Choose the trip from `ctx.now` in London time, put the switch times into `redrawTimes`, and tell them that it can change up to 5 minutes late.
  - If they also want walking time, ask how long the walk is at the other end.
- **Trains that stop short.** Sometimes a train that normally runs to Shenfield ends at Stratford instead. Ask where they get off, and work out which destinations go that far.
  - Make sure `direction` also keeps the short trains, or they would vanish instead of showing a warning.
  - `train.to` holds where the train ends now. If that is before their stop, put it at the end of the row in medium, such as "ends Stratford", in the `late` colour. "was 12:50" uses the same space, so the warning takes its place. In small and large, put it with the reasons at the bottom.
  - TfL only gives the current destination, not the original one. So the widget can say where a train ends, but not that it was changed.
- **Anything else** is fine if a widget can do it. It can't send notifications, make sounds or follow their location all the time. iOS fetches new times every 15 to 60 minutes and redraws at least 5 minutes apart. If something isn't possible, say so and suggest the nearest thing that is.

Keep the rows readable: the medium size has no spare line. Keep refresh in the bottom right corner in every size. Never ask for or store a password or an API key. If an extra needs another website, tell them which one before you add it.

## Step 7: Check it with live trains, then confirm

Fetch the live trains for their choices. No key is needed. If this chat can't reach the address with one tool, try its web fetch tool. If neither works, say that you couldn't check the live trains, and carry on with the station list.

- Elizabeth line and Overground: `https://api.tfl.gov.uk/StopPoint/STATION_ID/ArrivalDepartures?lineIds=LINE_ID`
- Tube and DLR: `https://api.tfl.gov.uk/Line/LINE_ID/Arrivals/STATION_ID`

Make sure that `direction` keeps the trains they want and none going the other way. If nothing matches, check the station, the line and the spelling against the platforms and destinations in the reply. If trains are listed but none of them go where they need, say so and keep the filter. Never add a whole platform or direction just to get a match, because it would show trains that don't go to their stop. If TfL lists no trains at all (at night, or during a closure), tell them, and carry on if they are happy to.

For the trip back, check the second trip in the same way.

Then sum up, with the next train as proof, and wait for a yes:

> All set! Here's what I'll make:
>
> - **Trip:** King's Cross → Brixton, on the Victoria line
> - **Colours:** Station board
> - **Extras:** your 6 minute walk accounted for
>
> I've checked the live times, and your next train is due at **12:26**.
>
> **Shall I build it?**

## Step 8: Build it

1. Load the iPhone widget builder skill and make **one new widget**.
2. Copy [widget/widget.js](widget/widget.js), [widget/widget.json](widget/widget.json) and [widget/look.json](widget/look.json) into its folder. The design is finished, so use them in place of a design of your own, and add no settings.
3. In `widget.js`, change the `EDIT THIS PART` block: `TRIP` (`from`, `to`, `station`, `line`, `direction` and `lineEndsHere`), `TRIP_BACK` if they want the trip back, and `THEME`. Leave the rest alone, apart from their own theme and any extras from step 6.
4. In `widget.json`, change only `name`, to the station and "Trains", such as "Bank Trains".
5. For the checker's sample replies, use the live replies from step 7, and the reply of `https://api.tfl.gov.uk/Line/LINE_ID/Status` for each line. If no trains are listed right now, copy the form of a real entry and make up three trains for the checker only. With an extra, also try the cases it changes, such as a train they can't reach in time.
6. Run the skill's checker. Beyond that, change code only if it refuses to go on, and then as little as you can. Notes that start with `design(` can stay.
7. Save it as a new private widget in the person's own account.

## Step 9: Put it on their phone

Say only this, with the widget's real name and link in it. It takes the place of any longer list that the skill gives you. Don't add how you made it, what you tested or how it works.

> **Your widget is ready!** On your iPhone:
>
> 1. Open this link and tap **Allow**: LINK
> 2. Go to your Home Screen. Touch and hold an empty spot, then tap **Edit** and **Add Widget**.
> 3. Search for **Claude**, then swipe to **Widgets**.
> 4. Pick the size you like and tap **Add Widget**.
> 5. If it says **Choose**, tap it and pick **Bank Trains**.
>
> Tell me when it's there, or send me a screenshot if you get stuck.

If you made it on a computer, add before step 1: "You need the Claude app on your iPhone, signed in to the same account."

If they ask which size, show [images/sizes.png](images/sizes.png) and suggest medium. There is no Lock Screen version.

If they get stuck, help with one step at a time:

- **No "Widgets" under Claude:** update the Claude app, open it once and try again. It needs iOS 26.4 or later.
- **It shows a different widget:** touch and hold it, tap **Edit Widget** and pick the new one.
- **It's empty or asks for permission:** open the link again and tap **Allow** or **Review**.

## Step 10: Finish

Once it's on their Home Screen, say only this:

> Enjoy your new widget! Just remember to tap the refresh arrow whenever you check it, so you're seeing the latest times. If you ever want a different station, colour or anything else, just ask me here.

For a Tube or DLR station, add: "The time is when the train reaches your platform."
