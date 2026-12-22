# Adhyayan

A self-study companion. It installs like an app, and every student sets up their own
profile that stays on their own phone or computer.

There is one **default course** that you manage in `data.js` (your MSc content). Students
can also **pick another exam, make their own exam with their own papers, and add their own
links, YouTube videos and notes**. Everything a student adds stays on their device.

## What students get
- **First visit:** three short steps: name, the exam they are studying for, and their papers (semester and electives for your MSc course, or their own paper list for an exam they make)
- **Exams:** switch between exams from Profile > My exams. Add an official exam you listed, make a new one, edit its papers, or import one a friend shared as a file
- **Own resources:** in the Library, **Add resource** saves a link (Google Drive, YouTube or any web page) or a typed note under any paper. They can edit or delete them. YouTube links play inside the app
- **Own topics:** in an exam they made, students add their own topics to each paper and tick them off, with a progress ring
- **Home:** one greeting card and the exam countdown, nothing else. The card shows the greeting, their name and a **Start focusing** button, beside an arched window with a small campus scene (sun, clouds or moon and stars, following the time of day). The **Exam countdown** shows the days left to the next exam on a calendar leaf, then the next few exams. Their papers are in the Library
- **Library:** it opens on a grid of their subjects. They pick a subject first, then see its files, with search, filters, saved files, preview, download, share and a syllabus checklist
- **Planner:** to-do list, own exam dates, and a weekly timetable. Students can **add their own entries** (study hours, tuition, gym) beside the class timetable, repeat them on several days, edit and remove them
- **Reminders:** give a to-do a date and a start and/or end time and the app reminds the student about 1 hour before it starts and 1 hour before it ends (they can pick 15 min, 30 min, 1 hour or 2 hours). Optional reminders for classes too
- **Attendance:** one simple page. A summary says how many classes they can still miss, or must attend, to reach the required percentage. Below it, today's classes each have big **Present** and **Absent** buttons (and a small **Class cancelled** link). A week strip goes back to earlier days, **Mark the rest present** and **No classes today** save taps, and a list shows each subject's percentage. Setting the session start date and the weekly classes is one short first-visit step, and later changes are under **Schedule and dates**. A CSV download is at the bottom
- **Focus room:** full-screen study timer shown as a flip clock (like the calendar-page clocks, every second flips). It counts study time up and stops when they leave the room. Nine scenes (five real rain, city and snow videos), real recorded sounds you can mix, thunder with lightning. The Focus page shows a weekly chart of study time per day and per subject
- **Footer:** a marigold garland over a lit diya, "By Shiv" (change the name with `author` in `data.js`), the app name and a total visitors counter
- **Profile:** a student card on a lanyard that flips to show their study numbers, in four colours (Neela, Genda, Mor, Gulabi), with a Hindi greeting. It is for the student only and says it is not an official ID. They can also change name, semester or electives, manage "My exams", and save and restore a backup
- **Page looks:** every page has its own soft backdrop named after what it is (a dotted notebook page with a warm glow for Home, parchment for Library, squared paper for Planner, ruled lines for Attendance, a night sky for Focus, a jaali lattice for Profile)
- **App features:** install to home screen (a labelled **Install** button in the top bar on phones, plus a permanent "Use it like an app" card in Profile), offline use, and a theme that switches to dark by itself in the evening

The subjects, files, classes and dates that come with it are **samples**. Replace them with yours.

---

## The focus room

Press **Start focusing** on the home page, or **Enter focus room** on the Focus page.

- **Computer:** opens full screen. Keys: Space (start or pause), M (mute), F (full screen), S (scenes), A (sound), left and right arrows (change scene), Esc (close).
- **Android phone:** opens full screen in landscape.
- **iPhone:** Safari does not let a website go full screen or lock rotation, so the room turns itself sideways. Added to the Home Screen, it has no browser bars. The flip button turns it the other way.
- **Scenes** (open the drawer with **Scenes**): Neon rain, Skyline rain, Autumn porch, Zen garden and Snowy cabin are real video loops. Campfire, Sunset sea, Northern lights and Deep space are drawn live by code (`scenes.js`). You can also **dim** any scene.
- **Sounds** (**Sound** in the drawer): rain on glass, roof and leaves, thunder, campfire, fireplace, ocean, wind, crickets, birds, stream, café murmur, deep hum and brown noise. Each scene starts with a good mix; add or remove sounds and change levels. The mix is remembered per scene. In the rain scenes, thunder rolls in now and then, a moment after a lightning flash (switched off for people who ask their device for reduced motion).
- **Timer:** a flip clock that counts up while they study. **Leaving the room stops it** and saves the time. Closing the app or putting the phone to sleep also stops it, and that gap is not counted.
- **On a phone:** the room shows one small settings button. Tapping it opens the controls (Reset, Play or Pause, Scenes, Sound, Mute, Window, Flip, Leave). The controls tuck away after a few seconds, then the button itself fades after 2 seconds, and a touch brings it back.

If they open the room and leave it running, only the time before leaving counts. Videos use more battery and data than the drawn scenes; switch **Moving background** off in the drawer if needed. Sounds you have already played work offline afterwards. For the videos and all sounds, Profile has **Save sounds and videos** (about 15 MB, Wi-Fi is best): after that the whole room works without internet. Without it, offline the room shows its pictures and plays its built-in sounds.

Video and sound credits are in `CREDITS.md`. Keep that file in the repository.

### Using your own video or sound (optional)

Make a folder called `media`, upload your clips there, and name them in `FOCUS_MEDIA` at the bottom of `data.js`:

```js
const FOCUS_MEDIA = {
  tokyo: { video: "media/my-rain.mp4", sound: "media/my-rain.mp3" },
};
```

Only use clips you are allowed to share. Keep them small (GitHub refuses files over 100 MB), and note that your own clips need internet.

## 1. Put it on GitHub

1. Unzip the download. Open the folder.
2. Sign in at github.com and create a **new repository** (for example `adhyayan`).
   Choose **Public**. Free accounts can only publish GitHub Pages from public repositories.
3. In the repository choose **Add file > Upload files** (on a new empty repository, click
   the **uploading an existing file** link).
4. Select **everything inside** the folder, including the `icons` folder, and drag it onto the page.
   Use a computer; dragging keeps the folder structure.
5. Click **Commit changes**.
6. Open **Settings > Pages**. Under **Build and deployment** choose
   **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
7. Wait up to 10 minutes. Your address is:

   `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`

Check: `index.html` must be visible on the repository's first page, not inside another folder.

`.nojekyll` is a hidden file, so your computer may not show it. The site works without it.

Opening `index.html` directly from your computer shows the website, but installing and
offline mode only work on the `https://` address.

---

## 2. Add your content (edit only `data.js`)

To edit on GitHub: open `data.js` > pencil icon > make changes > **Commit changes**.
After each edit, open your site and check it. If the page looks empty or broken, a comma,
quote or bracket is usually missing.

Drive links: right click a file or folder > **Share** > General access:
**Anyone with the link** (Viewer) > **Copy link**.

### Your default course, and more exams

`COURSES` lists the official exams. **The first one is the default**: every new student
starts there, and you update it by editing `data.js` (papers, files, dates, notices).

```js
const COURSES = [
  { id: "msc", name: "MSc Mathematics, 1st year", about: "Core papers, DSE electives, notes and question papers.", date: "" },
  { id: "net", name: "NET Mathematics", about: "Revision notes and previous papers.", date: "2027-06-20" }
];
```

- `date` (optional, `YYYY-MM-DD`) shows an exam countdown on students' home screen.
- To give an exam its papers, add `course: "net"` to each paper in `SUBJECTS`. Papers without `course` belong to the first course.
- An exam with no semesters needs no `semester` field. Students then see a plain list of papers.
- `NOTICES` and `EXAMS` entries can also have `course: "net"` so they only show in that exam.
- Students can **add or remove** your official exams under Profile > My exams. Your first course is not forced on anyone.
- Keep each `id` the same once students use it. Their progress is saved under it.

### Core papers and electives

```js
const ELECTIVE_SLOTS = ["DSE1", "DSE2", "DSE3"];

const SUBJECTS = [
  // no slot = core paper, everyone gets it. Keep two per semester.
  { id: "algebra", semester: 1, code: "MM 101", name: "Abstract Algebra", folder: "", units: ["Groups"] },

  // an elective students can pick as DSE1
  { id: "linear", semester: 1, slot: "DSE1", code: "MM 111", name: "Linear Algebra", folder: "", units: [] },

  // can be picked as DSE2 or DSE3
  { id: "graphs", semester: 1, slot: ["DSE2", "DSE3"], code: "MM 120", name: "Graph Theory", folder: "", units: [] },

  // can be picked in any of the three boxes
  { id: "logic", semester: 1, slot: "any", code: "MM 130", name: "Logic", folder: "", units: [] }
];
```

- If all your electives come from one common list, give each of them `slot: "any"`.
  A student cannot pick the same paper twice in one semester.
- A student who has not chosen an elective sees only an empty box saying DSE1, DSE2 or DSE3.
- Once students are using the site, **do not change any `id`**. Their choices and progress
  are saved under it.

### The other lists

| List | What to put in it |
|---|---|
| `SITE` | App name, your name, college. Set `demo: false` when your content is in. `counter: false` hides the visitor counter |
| `FILES` | Single files you want searchable. `subject` is the paper's `id` |
| `TIMETABLE` | Weekly classes. Students see only their own papers, plus anything they add themselves |
| `EXAMS` | Exam dates. Leave out `subject` for a date everyone should see |
| `NOTICES` | Short messages |

Delete the samples you don't need. An empty list looks like `const EXAMS = [];`

Have a `data.js` from an earlier version? It still loads, but every paper counts as core
until you add `ELECTIVE_SLOTS` and a `slot` on each elective.

### Automatic file listing (optional)
1. Open console.cloud.google.com and create a project.
2. Enable **Google Drive API**.
3. Credentials > Create credentials > **API key**.
4. Restrict it before using it:
   - Application restriction: **Websites**, value `https://YOUR-USERNAME.github.io/*`
   - API restriction: **Google Drive API** only
5. Paste it in `SITE.apiKey`.

The key is visible to anyone, so do not skip step 4. Subfolders named Notes, PYQ,
Assignments, Lab / Practicals or Syllabus become the file type automatically.
Without a key, a paper with only a folder link shows that folder, but search cannot look inside it.

---

## 3. Where students' data is kept

The profile, exams and papers they made, their own links and notes, electives, syllabus ticks, tasks (with times), reminder
settings, attendance schedule and marks, exam dates, their own timetable entries, saved and recent files, study time and theme are saved **in the browser on that device**.
Their own resources are never uploaded, so you cannot see them and other students cannot either.
A student can share an exam they made (with its links and notes) from **Profile > My exams > Edit papers > Share file**.
Browsers keep about 5 MB per site, which is thousands of links and many pages of notes. Files themselves can't be added, only links:
students should upload a file to their own Google Drive and paste its link. There is no account or
database, and you cannot see any of it. The one exception is the sign-up details you can choose to receive
(see **Get your students' details** below). It is off until you turn it on.

| Situation | What happens |
|---|---|
| Closing and reopening | Data is still there |
| You update the site | Data is still there |
| Another phone, computer or browser | Starts empty. Use **Profile > Save backup**, then **Restore backup** there |
| Clearing browsing data | Data is deleted. Restore from a backup |
| Private / incognito window | Data is lost when it closes |
| Shared computer | Anyone using that browser can see the profile |

**iPhone and iPad:** add the site to the Home Screen **first**, then create the profile inside
that app. The Home Screen app keeps data separately from Safari. Safari can also delete a
website's saved data after 7 days of Safari use without visiting it.

If you publish a second copy of this app under the same GitHub username, both copies
would share the same saved data. Separate them in `core.js` before doing that.

### Light and dark theme

Out of the box the theme is **Auto**: light from 6 am to 7 pm, dark from 7 pm to 6 am, switching by itself even while the app is open. It follows the clock, not the phone's own setting. The moon and sun button in the top bar picks Light or Dark by hand and remembers it. **Profile > Theme** has Auto, Light and Dark, and Auto goes back to day and night. The saved choice lives under `shelf-theme` (no value means Auto). To change the hours, edit the two places that say `h >= 19 || h < 6`: the script at the top of `index.html` and `byClock` in `app.js`.

---

## 4. How installing works

| Phone | What happens |
|---|---|
| Android (Chrome) | After the profile is created, a banner offers to install. One-tap install appears once Chrome allows it (after a tap and about 30 seconds on the page). Until then the button shows the menu steps. |
| iPhone / iPad | Apple does not let a website button install. The app shows the Share > Add to Home Screen steps. |
| Inside Instagram, Facebook etc. | The banner asks to open the page in the real browser first. |

"Not now" hides the banner for 7 days. The **Install** button in the top bar (phones) and the **Use it like an app** card in Profile (every device) stay available. When the browser does not offer a one-tap install, the card shows the exact steps for that device, including Chrome or Edge on a computer. Firefox on a computer cannot install web apps.

### Working without internet

- The app, every page, the icons, fonts and scene pictures are saved on the first visit (it needs internet once). After that it opens offline.
- Everything the student typed is stored on the phone, so papers, planner, attendance, notes, timer and profile work offline.
- Profile > **Use it like an app** shows what is saved and has a **Save sounds and videos** button for the focus room (12 sounds, 5 videos, about 15 MB). It also has a Remove button.
- These need internet: Google Drive files, the visitor counter and sending a sign-up (it is sent the next time they are online). Outside links show a short "you are offline" message instead of failing.
- `sw.js` keeps two caches: `adhyayan:<folder>:vN` (the app, replaced on every update) and `adhyayan-media:<folder>` (sounds and videos, kept across updates). Files are fetched fresh whenever there is internet and the saved copy is only the fallback, so updates reach phones by themselves; raise the `v18` in `const CACHE` of `sw.js` only when you add or remove files, to clear old copies.

---

## Reminders and attendance

**How reminders work.** A website has no server to wake a phone, so the app checks the clock itself every 15 seconds.
It shows a card inside the app and, if the student allowed notifications and the app is in another tab or app, a system
notification too. What this means in practice:

| Situation | Result |
|---|---|
| App open, or open in the background | Reminders arrive on time |
| App was closed and is opened later | Reminders that were missed, for events not over yet, show once on opening |
| App fully closed or phone off | Nothing can arrive. The Planner has **Add to-dos to my calendar**, which saves a `.ics` file. Calendar apps remind on their own. Apple Calendar and Outlook use the built-in alarms. Google Calendar may ignore them and use its own default |
| iPhone / iPad | Add the app to the Home Screen first (iOS 16.4 or newer) before notifications can be allowed |
| A to-do that lasts less than the reminder time | Only the start reminder is sent. An end reminder would arrive before it begins |
| Saving a to-do when its reminder time has already passed | No instant alert. The next reminder still comes |

**Attendance.** Everything is stored on the device. The session start date decides where attendance begins: earlier days don't show up on the page, and the catch-up reminder only looks back to that day. The end date is optional; after it, days are left out the same way. Marks outside the dates are kept, just not counted, so changing a date back brings them back. The weekly schedule has one entry per class per weekday. A day that
differs gets its own list (or is marked a holiday) without touching the weekly schedule. Cancelled classes and holidays
are not counted. Changing the weekly schedule never changes days that were already marked. The student's class timetable
(and their own timetable entries) can be imported into the schedule with one tap. Schedule, marks and the required
percentage are included in **Profile > Save backup**.

---

## Get your students' details
Turn this on and every **new** student is asked a few questions when they make their profile, and their answers arrive in a Google Form (and from there in a Google Sheet).
Nothing is sent until you do the steps below. Students who already have a profile are not asked.

**What you receive:** name, exam, semester and electives, plus the extra questions you choose: **email**, **phone** and **college**.
Students must tick a box saying they agree to share these details with you before they can continue. The sign-up also tells them their details are sent once.

**Set up (about 5 minutes, free):**
1. Go to **forms.google.com** and start a blank form. Add seven **Short answer** questions, in any order, with any wording:
   Name, Email, Phone, College, Exam, Semester, Electives. Make Electives a **Paragraph**.
2. Leave every question **not required**, and leave "Collect email addresses" **off** in Settings. (The app checks the answers itself. A required question in Google Forms would make it reject a student who skipped an optional one.)
3. Click the **three dots** at the top right, then **Get pre-filled link**. In each box type exactly one of these words, in lowercase:
   `name`, `email`, `phone`, `college`, `exam`, `semester`, `electives`. Click **Get link**, then **Copy link**.
   This tells the app which question gets which answer.
4. Paste that link into `data.js`, inside the quotes after `form:`. In `ask` choose which extra questions to show (`"email"`, `"phone"`, `"college"`),
   and in `required` which of those a student must answer. For example:
   ```js
   registration: {
     form: "https://docs.google.com/forms/d/e/1FAIpQ.../viewform?usp=pp_url&entry.111=name&entry.222=email...",
     ask: ["email", "phone"],
     required: ["email"]
   }
   ```
5. In your form, open **Responses** and click **Link to Sheets** to get a spreadsheet of everyone. Click the three dots there and choose **Get email notifications for new responses** if you want an email each time.
6. **Test it:** open your site in a private window, make a test profile, and check that a row appears in Responses within a few seconds.

**Good to know**
- If a student is offline when they finish, their details are kept on their phone and sent the next time they open the app with internet. Each student is sent once.
- Restoring a backup does not count as a new sign-up, so those students are not sent.
- Students cannot change their email or phone after they sign up. If one is wrong, they can erase their data in Profile and sign up again, which adds a second row.
- To use another form service instead (for example Formspree or Web3Forms), paste its endpoint link into `form`. It must accept a JSON post. If it needs a key, add `extra: { access_key: "your key" }` next to `form`. The app sends each answer under the names `name`, `email`, `phone`, `college`, `exam`, `semester` and `electives`.
- If the link is wrong (for example a short `forms.gle` link), the app switches the questions off instead of asking students for details it cannot send. Press F12 and look at the Console for the reason.
- You are collecting personal details, so keep the Sheet private, collect only what you need, and delete rows you no longer need. Change the agreement sentence with `consent: "..."` in `registration` if you want your own wording.

## Sharing a paper or file with someone
Open any paper or file in **Library** and press **Share**. The link it copies opens that exact paper or file for the other person,
**without asking them to make a profile first**. A bar at the top tells them they can make a profile later to keep their own papers,
planner and progress. If they open another part of the app, they are asked to set up a profile, and **Not now** takes them back to what was shared.
Links work for files you listed in `data.js`; a file with no Drive or web link in it has nothing to open. Some web pages refuse to appear inside another site,
and for those the viewer shows an **Open** button to tap.

## Logo, lettering and app name
- The logo is `icons/icon.svg`: a little sailboat on a moonlit night lake, its mast topped with an engraved fountain-pen nib shaped like the flame of a diya, glowing moon-cream and lavender to match the night colours (gold ring and silver section below it), with a big faded S sitting behind the boat. The PNG files in `icons/` are made from it at the same sizes:
  `icon-192`, `icon-512`, `icon-maskable-512`, `apple-touch-icon` and `favicon-32` (the browser-tab icon leaves the S out so it stays clear at that size).
- The lowercase "adhyayan" lettering is a drawing built into `index.html` (the `id="wordmark"` shape), so it looks the same on every phone and needs no font download.
  If you rename the app, change `SITE.name` in `data.js` (used for the install window, titles and screen readers), `manifest.webmanifest`, and the
  `<title>` and `apple-mobile-web-app-title` lines in `index.html`, and replace that drawing.
- The two `screen-*.png` files appear in Android's install window; replace them with your own screenshots.
- Backups made by the older "MSc Shelf" version still restore. The saved data keeps its old `shelf:` key names on purpose, so nobody loses their profile after the rename.

## Files
| File | What it does |
|---|---|
| index.html, style.css | Pages and design |
| data.js | **Your content** |
| room.js, room.css | The focus room |
| scenes.js, scenes/ | Drawn scenes, video loops (`.mp4`) and preview pictures (`.jpg`) |
| sounds/ | Recorded background sounds (`.m4a`) |
| soundlab.js | Made-by-code sounds: deep hum, brown noise, and a backup if a recording can't load |
| counter.js | Total visitors counter |
| CREDITS.md | Who made the videos and sounds |
| exams.js | Switching exams, making and editing a student's own exam |
| notify.js | To-do reminders, system notifications, calendar file |
| attendance.js, attendance.css | Attendance: today, the week strip, subject by subject, schedule and dates |
| flip.js | The flip clock used in the focus room and on the Focus page |
| profile.css | The student card and profile look |
| register.js | Sends a new student's details to your form (only if you turn it on) |
| core.js, library.js, companion.js, profile.js, app.js | How the app works |
| pwa.js, sw.js, manifest.webmanifest, icons/ | Install and offline support |

If you add a new file to the project, add its name to the `CORE` list in `sw.js`.

## Total visitors counter

The footer shows "visitors so far". Each phone or computer is counted once, by a free public counter
(abacus.jasoncameron.dev). It needs no account and stores no names. Things to know:

- It starts counting only on the real `https://` address, not when you open `index.html` from your computer.
- The counter's name comes from the site address, so a second copy of the app gets its own number.
  To pick your own name, set `counter: { namespace: "my-adhyayan", key: "visitors" }` in `data.js`
  (3 to 64 letters, numbers, dots, dashes).
- Anyone who knows the name could add to it. Treat the number as friendly, not as exact analytics.
- If the service is down or blocked, the number is simply hidden. `counter: false` turns it off.

## Sharing responsibly
A public repository and website mean anyone can read `data.js`, including your Drive links.
Anyone who has a link can open that file. Share only material you are allowed to share,
and keep personal documents out of those folders.

The repository is about 17 MB because of the focus room videos and sounds. GitHub allows this easily, but uploads in the browser can take a minute.
