# UI spec

The design for the client app (working name Ringtype), drawn for a 390 × 844 phone. The receipts come from the mockup and the other screenshots from the app, with the mockup's keyboard under the ones of a call. There is a light theme (Cobalt) and a dark one (Midnight). Only the colors differ.

The site starts with a main page at `/`, and the app itself is at `/call`. The caller goes through Home, Waiting, Live call and Receipt. The friend opens the link on Incoming call, then joins the Live call and gets the same Receipt. Up to four people can be in a call. Whoever opens the link once it has started can join it from the same screen. None of that needs an account. Signed in, `/call` shows your [friends](#friends) in place of Home, and you can call one without sending a link.

## Colors

| Use | Light | Dark |
| --- | --- | --- |
| Background | `#FFFFFF` | `#0E1116` |
| Text | `#101319` | `#F2F4F7` |
| Secondary text | `#5C6370` | `#9AA4B2` |
| Field fill | `#F1F2F5` | `#1A2029` |
| Placeholder avatar and pulse | `#E3E5E9` | `#29313C` |
| Dividers | `#E3E5E9` | `#29313C` |
| Text links (Copy, Done) | `#174FB5` | `#A9C6FF` |
| Cancel call, Sign out, Remove friend and error text | `#C22D31` | `#FF7A7D` |
| Add people dialog, background / fields | `#FFFFFF` / `#F1F2F5` | `#1A2029` / `#29313C` |
| Friend's avatar, fill / letter | `#5C6370` / `#FFFFFF` | `#343D4A` / `#F2F4F7` |
| Focus outline | `#1B5FD9` | `#A9C6FF` |

Both themes share:

- Brand blue `#1B5FD9` for primary buttons, the Home header, your half of the call and the caller's avatar
- Black at 20% over the blue for the name field in a call
- Red `#D13438` for Decline, End call and Leave call
- Green `#188A4B` for Answer and Join
- White text and icons on all three

## Type

Inter in weights 400, 500 and 600, falling back to the system font.

| Size | Weight | Used for |
| --- | --- | --- |
| 40px, line height 1.1 | 600 | Home and Receipt headlines |
| 28px | 600 | Screen title, caller's name |
| 28px, line height 1.25 | 400 | Current line in a call (22px past 72 characters, or 36 in Japanese) |
| 17px, line height 1.35 | 400, 500, 600 | Body text, buttons, names, title of the Add people dialog |
| 13px | 400 | Call timer, what a friend in a group is doing, characters left, column names, labels under call buttons, headings in Friends, hints under fields, and a long line in a call with very little room |

## Layout

- Side margin: 20px on every screen. Decline and Answer sit 48px in.
- Buttons and fields: 52px tall, 14px corner radius, 12px apart.
- A field has its label above it, small and in secondary text, 6px up. The label, what you type and any hint under the field start on the same line, 16px in, and you type from the left.
- Round buttons: 72px for Decline and Answer, 44px for Add people and End call.
- Tap targets are at least 44px.
- No floating cards. Color blocks run to the screen edges with square corners.
- Primary actions sit at the bottom.

## Screens

### Main page

The front page says what a text call is, for someone who has never seen one. It uses the app's colors and type, at a larger size, and scrolls like any web page. Its headings are in sentence case, like the app's. The design is the "Main page" tab of the [mockups](https://claude.ai/artifact/9abFKdPz76X11r6B6DrNZA).

- The top is blue: the headline, what the app does, **Start a call**, and two phones in a call. The call types to itself until you tap or type on Mia's phone. From then on it is yours. Tabbing through leaves it playing.
- The phones are the app's own call screen, so they stay true to it. The pictures further down are screenshots, taken at 390px wide, in light and dark.
- The headline types "texting", takes it back and types "typing".
- **Pause** stops both. With reduced motion on, nothing moves until you press **Play**.
- At 900px and under, only Sam's phone shows, with a field above it to type as Mia.
- **Start a call** goes to `/call`. **Features** and **Questions** jump down the page, and **Code** opens the repository.
- On blue, the keyboard focus ring is white, here and in the app. Mia's phone gets a white outline while you're in it.

### Home

| Light | Dark |
| --- | --- |
| <img src="screenshots/home-light.png" width="260" alt="Home, light"> | <img src="screenshots/home-dark.png" width="260" alt="Home, dark"> |

- The blue block fills the screen down to the form. It holds the app name, the headline with a blinking caret, and one line saying what the app does.
- The app name goes to the main page, and on a phone so does **What is this?** across from it.
- From 901px wide there are two columns: the blue block on the left, and on the right "Who’s calling?", the form and "Next, you get a link to send to your friend." **Features**, **Questions** and **Code** sit in the top right.
- "Your name" takes up to 24 characters and can also be changed during a call.
- **New call** opens Waiting. It needs a name: with the field empty, it puts the cursor there instead.
- **Sign in to call friends** is under it. Over plain HTTP, where signing in can't work, it isn't there.

### Waiting

| Light | Dark |
| --- | --- |
| <img src="screenshots/waiting-light.png" width="260" alt="Waiting, light"> | <img src="screenshots/waiting-dark.png" width="260" alt="Waiting, dark"> |

- A 120px placeholder avatar with a pulsing ring.
- It says how many friends can join and that the call starts with the first answer. If someone declines, "Sam declined. The link still works for anyone else." takes that place, and the call keeps ringing.
- A QR code of the link fills the space above the buttons, up to 200px. A friend can scan it to open the call. It is black on white in both themes, so any camera reads it.
- **Share QR code** sends it as a picture through the phone's share sheet. Without HTTPS there is no share sheet, so "Press and hold the code to save it" takes the button's place.
- On screens shorter than 800px the space at the top tightens, and under 720px the avatar hides to keep the code big enough to scan. Under 620px the other gaps tighten too.
- A 1px line, with 20px on each side, sets the code and its button apart from the link, as in the Add people dialog.
- The link sits in one row and is cut off with "…" if too long. **Copy** reads "Copied" for 1.6s. It works over plain HTTP too.
- **Share link** opens the phone's share sheet. It needs HTTPS, so it is missing without it. In the mockup it jumps to Incoming call so you can click through.
- **Cancel call** goes back to Home.

### Incoming call

| Light | Dark |
| --- | --- |
| <img src="screenshots/incoming-light.png" width="260" alt="Incoming call, light"> | <img src="screenshots/incoming-dark.png" width="260" alt="Incoming call, dark"> |

- The caller's initial in a 120px blue circle, then their name and "Incoming text call".
- Above the two buttons, the same "Your name" field as on Home. It holds the name this phone used last. Without one it is empty with "Friend" as its placeholder, and the call uses "Friend" if left that way.
- **Decline** goes to Home, **Answer** to the call. Declining tells the caller, but doesn't end the call for anyone else who has the link.

| Light | Dark |
| --- | --- |
| <img src="screenshots/join-light.png" width="260" alt="Joining a call in progress, light"> | <img src="screenshots/join-dark.png" width="260" alt="Joining a call in progress, dark"> |

- Once the call has started, the same screen shows everyone in it, with 96px circles that overlap by 16px, the caller's in blue. It reads "Text call in progress", the green button is **Join**, and nothing rings.
- A full call reads "There is no room for anyone else." If someone leaves while that is showing, it turns into the screen above.

### Live call

| Light | Dark |
| --- | --- |
| <img src="screenshots/live-call-light.png" width="260" alt="Live call, light"> | <img src="screenshots/live-call-dark.png" width="260" alt="Live call, dark"> |

| Empty line | Near the limit |
| --- | --- |
| <img src="screenshots/live-call-empty.png" width="260" alt="Live call with an empty line"> | <img src="screenshots/live-call-long.png" width="260" alt="Live call with a long line"> |

| Changing your name, light | Changing your name, dark |
| --- | --- |
| <img src="screenshots/live-call-name-light.png" width="260" alt="Changing your name in a call, light"> | <img src="screenshots/live-call-name-dark.png" width="260" alt="Changing your name in a call, dark"> |

**Layout**

- Your friend is on top, you are below in blue. The two text areas are about the same height.
- The top row has their avatar (40px), name, call timer, a grey **Add people** button and the End call button. There is no other header.
- A small lock sits by the call timer. Their name and the timer are a button that says what the lock means. While words such as "Reconnecting…" take the timer's place, the lock makes way for them.
- **Buzz** ends your own row, a text button with a vibrating-phone icon. It is on your half so that nobody hangs up by reaching for it. Under 360px wide it drops the icon to leave room for "N left".
- Text is left-aligned and anchored to the bottom of each half, so typed words don't shift sideways.
- Each half shows the previous line (17px, one line) above the current one.
- When both lines don't fit, as on a small phone with the keyboard open, the current line steps down through 22px, 17px and 15px. If it still doesn't fit, the previous line is hidden, and then the current one goes to 13px. A full line fits with 280px or more above the keyboard. With less, it can lose its first rows. They go a whole row at a time.

**Behavior**

- Both sides update on every keystroke, including deletions. There is no send button.
- A current line of one emoji and nothing else is shown big, centered in its half, on both phones. It is up to 128px, under the previous line. Where that would make it smaller than 64px, the previous line is hidden. Anything more, a second emoji included, brings back text size, and Return leaves the emoji as an ordinary previous line.
- A line holds up to 120 characters. Wide characters, such as Japanese, Chinese, Korean and emoji, count as two, so a line holds 60 of them. "N left" appears for the last 20.
- Return starts a new line. The current one becomes the previous line.
- The clear button (✕) shows only when your line has text.
- Tapping anywhere in your half opens the keyboard.
- A pencil beside "You" turns that row into a name field that runs edge to edge. With no room above it, "Your name" goes first in the row and what you type follows it. The character count, clear button and your line's caret hide, and the keyboard types into the name.
- The whole name starts out selected, highlighted in white at 30%.
- Return or tapping away saves the name, and your friend sees it at once. Clearing the field keeps the old name.
- The caret is solid while that person types and blinks when they stop.
- An empty line reads "Start typing".
- **End call** opens the Receipt, and so does the browser's Back button.
- **Buzz** shakes your friend's screen. It reads "Buzzed" and waits 3s before it works again, and it waits too while either phone is reconnecting.
- When you are buzzed, "Buzzed you!" takes the timer's place for 2s, the phone vibrates and a sound plays. The keyboard stays as it was.

### Encryption

| Light | Dark |
| --- | --- |
| <img src="screenshots/encryption-light.png" width="260" alt="What the lock means, in a call to a friend, light"> | <img src="screenshots/encryption-dark.png" width="260" alt="What the lock means, in a call to a friend, dark"> |

- Tapping the name or the timer at the top of a call opens "End-to-end encrypted", a dialog that closes like Add people. Your typing carries on where it was.
- It says that what you type is locked on your phone and unlocked only on the phones in the call, and that the server passes it on but can't read it.
- In a call to a friend, it also shows four emoji and asks you to check that they see the same four, in person, by phone or in another app. A call by link has no emoji.
- The design is the "Encryption" page of the [mockups](https://claude.ai/artifact/9abFKdPz76X11r6B6DrNZA).
- Words that can't be unlocked don't show, and "Can’t unlock their words" takes the timer's place, or shows in their row in a group.

### Adding people

| Light | Dark |
| --- | --- |
| <img src="screenshots/add-people-light.png" width="260" alt="Adding people during a call, light"> | <img src="screenshots/add-people-dark.png" width="260" alt="Adding people during a call, dark"> |

- **Add people** opens a dialog with the QR code and the link, and both can be shared. It says how many more people can join.
- It works as on Waiting: without a share sheet, the code is saved by pressing and holding, and the link is copied.
- The ✕, a tap outside and the browser's Back button all close it, and so does sharing. Your typing carries on where it was.
- Anyone in the call can add people. Once the call is full, the button is gone.

### Group call

| Three people, light | Three people, dark |
| --- | --- |
| <img src="screenshots/group-three-light.png" width="260" alt="Three people in a call, light"> | <img src="screenshots/group-three-dark.png" width="260" alt="Three people in a call, dark"> |

| Four people, light | Four people, dark |
| --- | --- |
| <img src="screenshots/group-four-light.png" width="260" alt="Four people in a call, light"> | <img src="screenshots/group-four-dark.png" width="260" alt="Four people in a call, dark"> |

- With three or four people, the top row says how many there are, over the call timer. Each friend has a row under it, in the order they joined, and you stay below in blue. A call that goes back to two people goes back to the two halves.
- A row has a 28px avatar and the friend's name over their words, with a 1px divider on top. Everyone's text area is the same height, yours included.
- "Mia joined" or "Jun left" takes the timer's place for 2.5s.
- At the right of a friend's row: "Just joined", "Buzzed you!" or "Reconnecting…". While they reconnect, their words turn grey.
- A friend's caret shows only while they type. Two or three of them blinking at once would be too much.
- When the words don't fit, the previous line goes first and then the size steps down, through 28px, 22px, 17px, 15px and 13px. With four people it starts at 22px.
- With little height left above the keyboard (under 500px with four people, 400px with three), rows lose their avatars, names go down to 13px and the padding tightens.
- A full line fits with about 350px above the keyboard with three people, and 420px with four (450px in the [phone app](#phone-app)). With less, it shows its last rows.
- **Buzz** shakes everyone else's screen. Buzzes from several friends shake it no more than once every 2.5s.
- The red button is **Leave call**. It opens your Receipt, up to that moment, and the others go on. The call ends when one person is left.

### Receipt

| Light | Dark |
| --- | --- |
| <img src="screenshots/receipt-light.png" width="260" alt="Receipt, light"> | <img src="screenshots/receipt-dark.png" width="260" alt="Receipt, dark"> |

- The headline is a funny line picked from that call's numbers.
- Call length, longest pause and typed together are shared. Letters typed and taken back have a column for each person.
- With three or more people there is a 44px row for each person instead, with columns for typed and taken back.
- Rows are 52px with 1px dividers, and numbers use tabular figures.
- On screens shorter than 750px the gaps tighten so the whole receipt shows. The buttons stay at the bottom, and on very short screens the rows scroll above them, fading out at the edge. A group's receipt does that from 800px down.
- Deleted text is never shown.
- **Share receipt** is the main button. **Done** goes to Home.
- The shared image is the receipt on white, with the app's name at the bottom. Where the share sheet isn't available, it opens in a dialog to press and hold.
- The set of numbers isn't final.

| Light | Dark |
| --- | --- |
| <img src="screenshots/group-receipt-light.png" width="260" alt="Receipt of a group call, light"> | <img src="screenshots/group-receipt-dark.png" width="260" alt="Receipt of a group call, dark"> |

### Sign in and Create account

| Light | Dark |
| --- | --- |
| <img src="screenshots/signup-light.png" width="260" alt="Create account, light"> | <img src="screenshots/signup-dark.png" width="260" alt="Create account, dark"> |

- The title is on blue with the form under it, and an arrow at the top goes back.
- Create account takes an email, a username and a password. Friends add you by the username and don't see your email. The username field only takes letters, digits and _, in lower case.
- Sign in takes the username and password.
- **Show** reveals the password.
- What's wrong is said under the field it's about, which gets a red outline, such as "That username is taken. Try another one." A wrong username or password doesn't say which.
- There is no password reset, and Create account says so.
- Both end on Friends.
- From 901px wide, the blue column stays on the left, as on Home.

### Friends

| Light | Dark |
| --- | --- |
| <img src="screenshots/friends-light.png" width="260" alt="Friends, light"> | <img src="screenshots/friends-dark.png" width="260" alt="Friends, dark"> |

- The blue bar has the title, **Add a friend** and your initial, which opens Account.
- The list shows friend requests, friends who are online, friends who are offline, and requests you've sent. An empty group is left out. Online means they have Ringtype open and are signed in.
- A request has **Accept** and a ✕ that declines it. A sent request has **Cancel**.
- Tapping a friend calls them. Pressing and holding, or right-clicking on a computer, removes them after asking.
- **Call with a link** is New call from Home, under your account's name.
- With nobody listed, it reads "No friends yet", gives your username and shows **Add a friend**.
- While the phone is offline, "You’re offline. Reconnecting…" shows above the buttons.
- From 901px wide, **Friends** and **Account** are links in the top right, and there is no blue bar.

### Adding and removing a friend

| Light | Dark |
| --- | --- |
| <img src="screenshots/add-friend-light.png" width="260" alt="Adding a friend, light"> | <img src="screenshots/add-friend-dark.png" width="260" alt="Adding a friend, dark"> |

- The dialog takes a username, and shows yours with **Copy** to give to someone.
- **Send request** closes it, and the request appears under Sent requests. If they had already asked you, you're friends at once.
- A username nobody has keeps the dialog open: "There’s no one called @nobody."
- Removing asks "Remove Sam?", with **Remove friend** and **Keep**. Sam isn't told.
- Both dialogs close with the ✕, a tap outside or the Back button.

### Calling a friend

| Light | Dark |
| --- | --- |
| <img src="screenshots/calling-light.png" width="260" alt="Calling a friend, light"> | <img src="screenshots/calling-dark.png" width="260" alt="Calling a friend, dark"> |

| No answer, light | No answer, dark |
| --- | --- |
| <img src="screenshots/no-answer-light.png" width="260" alt="No answer, light"> | <img src="screenshots/no-answer-dark.png" width="260" alt="No answer, dark"> |

- The caller sees their friend's initial in the pulsing ring, "Calling…" and **Cancel**.
- The friend gets Incoming call without the name field, on every device where they have the app open. It takes over any screen except a call, so someone already on one isn't interrupted. The main page doesn't ring.
- Answering on one device stops the others. If the caller gives up first, it reads "Missed call".
- It rings for 45 seconds. A decline and no answer look the same to the caller: "No answer", with **Call again**, **Send a link** and **Done**.
- Calling someone offline reads "Sam is offline" and offers **Send a link**, which starts a call with a link.
- A friend who calls while you're on a receipt, or is still ringing when you hang up, takes over the screen. **Decline**, or **Done** after their call, goes back to the receipt.
- Once answered it is an ordinary call, with Add people and a receipt.

### Account

| Light | Dark |
| --- | --- |
| <img src="screenshots/account-light.png" width="260" alt="Account, light"> | <img src="screenshots/account-dark.png" width="260" alt="Account, dark"> |

- **Your name** is what friends see. Return, or leaving the field, saves it. An empty field keeps the old one.
- **Username** can be copied and can't be changed.
- **Email** is shown only to you.
- **Sign out** goes back to Home.

## Demo

`bun run demo` opens two phones in one call on a computer screen, for showing the app to someone. It isn't part of the website. The design is the "Demo" page of the [mockups](https://claude.ai/artifact/9abFKdPz76X11r6B6DrNZA#page-demo).

| Sam's Wi-Fi off, light | Sam's Wi-Fi off, dark |
| --- | --- |
| <img src="screenshots/demo-light.png" width="420" alt="The demo with Sam's Wi-Fi off, light"> | <img src="screenshots/demo-dark.png" width="420" alt="The demo with Sam's Wi-Fi off, dark"> |

- Mia's phone is on the left and Sam's on the right, each the app's own call screen at 390px wide, scaled to fit and cut off where its keyboard would start. Typing starts on Mia's.
- Above each is a **Wi-Fi** switch. Off is a slate grey. Using it leaves the keyboard on the phone being typed on.
- The middle is light grey, dark grey in the dark theme, with generous space above and below: **Type on either phone**, then **What the server sees**, a sentence on what is happening, and a list of what has arrived. Only whole rows show, the newest at the bottom.
- A row is the call time, who sent it and the start of the locked line, or "Buzz". While one phone is offline, the other's last line reads "Kept for Sam".
- The server holds a dropped phone's place for 30 seconds. After that the call is over, and **Start over** makes a new one.
- **Ringtype** goes to the main page and **Code** to the repository.
- Under 1080px wide, the middle goes below the two phones.

## Motion

| What | How |
| --- | --- |
| Caret | Blinks on a 1.1s cycle |
| Waiting and Calling ring | Grows to 1.35× and fades, every 2s |
| New line in a call | Slides up 20px from 30% opacity, 220ms, `cubic-bezier(0.2, 0.8, 0.2, 1)` |
| Buzzed | The call screen shakes side to side, from 16px and less each time, for 600ms |
| Big emoji | Grows from half size and 30% opacity, 220ms, `cubic-bezier(0.2, 0.8, 0.2, 1)` |
| Button press | Scales to 0.97 and dims to 0.88, 120ms ease-out |

With reduced motion on, all of these stop.

## Sound

The website makes the sounds as it plays them. The [phone app](#phone-app) plays the same notes from files.

| When | Sound |
| --- | --- |
| Incoming call | Four quick notes, played twice, every 3s |
| A call ends, or you leave it | Two falling notes |
| Buzzed | Two low rattles |

A browser stays silent until the page has been tapped, so the ringtone can start late on a friend's first visit.

## App icon

A white handset beside a typing caret, on the brand blue (`app/public/icon.svg`). It is a first version.

## When building

- The keyboard in the mockup stands in for the phone's own. Don't build it.
- The real keyboard's height varies, so split whatever space is left so both text areas stay equal.
- The top and bottom padding stands in for the status bar and home indicator. Use `env(safe-area-inset-*)`.
- Keep the caret on the same line as the last word. In the mockup it can wrap onto its own line.
- The friend's words in the mockup are scripted.

## Screens without a mockup

- A link with no call to join shows a title, one line and a **Home** button, centered. The titles are "Missed call", "Call ended", "Call in progress" (the call is full), "No call here" and "This link is incomplete" (the part after the `#` is gone).
- While a friend reconnects, "Reconnecting…" takes the timer's place, or shows in their row in a group. When your own phone is offline, it reads "You're offline. Reconnecting…".

## Phone app

The iPhone and Android app has the screens above, without the main page. It is drawn on the [iPhone and Android](https://claude.ai/artifact/9abFKdPz76X11r6B6DrNZA#page-app) page of the mockups. Where it differs:

- Signed out, it opens on Welcome: the headline, **Create account**, **Sign in** and **Call without an account**, which goes to Home.
- Signed in, it opens on Friends, and Home is only for calls without an account. Calls start out with your account's name.
- Friends also has **Join with a link**, under **Call with a link**. With no connection it reads "Can’t reach the server. Trying again…" under the blue top.
- **Add a friend** and removing one are sheets that come up from the bottom.
- **Create account** and **Sign in** say what went wrong above their button, such as "That username is taken." or "Wrong username or password."
- On Account, the name is saved when you leave the field. The username has **Copy**. **Sign out** is at the bottom.
- Home has **Join with a link** under **New call**, since a phone without the website's address bar needs a way in. It opens a screen with a **Link** field and **Paste**. Pasting a call link joins straight away, and anything else reads "That isn't a call link."
- With the keyboard open on Home, the headline shrinks and the line under it makes way for the form.
- **Share QR code** and **Share link** are always there, since an app can open the share sheet over plain HTTP.
- A group's rows tighten up sooner than on the website, under 525px with four people and 425px with three, counted below the status bar. Four people need about 450px there for a full line.
- Android's Back hangs up, as the browser's does. An iPhone's swipe back is off during a call.
- The keyboard is open from the moment a call is answered, for the caller too.
- **Share receipt** opens the share sheet with the picture.
- Each phone shares with its own icon.
