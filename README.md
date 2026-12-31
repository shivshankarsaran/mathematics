# Adhyayan

A self-study companion. It installs like an app, and every student sets up their own
profile that stays on their own phone or computer.

There is one **default course** that you manage in `data.js` (your MSc content). Students
can also **pick another exam, make their own exam with their own papers, and add their own
links, YouTube videos and notes**. Everything a student adds stays on their device.

## What students get
- **First visit:** one short step: their name (plus the extra details you ask for). Courses are chosen later, in the Library
- **Courses (exams):** only in the **Library**. The **gear** at the top right of the Library opens **My courses** (the same way the gear in Attendance opens its settings) and it stays tucked away until needed. It lists your official exams and the ones a student made as tick boxes. Students can tick or untick **any** course, even all of them, and every ticked course gets its **own rack**. Unticking keeps the student's progress, and an exam they made is only hidden, not deleted. The gear also holds **Make my own exam** and **Import an exam file**
- **Own resources:** in the Library, **Add resource** saves a link (Google Drive, YouTube or any web page), a typed note or a **PDF from the device** under any paper. They can edit or delete them. YouTube links play inside the app
- **Own topics:** in an exam they made, students add their own topics to each paper and tick them off, with a progress ring
- **Home:** a greeting card and the exam countdown, nothing else. The greeting card has an arch window with the sky (sun, clouds or moon and stars that follow the time of day, with a small campus on the hills), their name, and a round gold **Focus Room** badge: the word FOCUS curves over the top and ROOM under the bottom of a meditating person. Tapping it opens the focus room. The **Exam countdown** is a card shaped like an ID card. The front shows the first exam (big days-left tiles, the paper's name and date, and an **Open this paper** link) with a small strip at the bottom for the **next** exam. Tap the card, or **All dates**, to turn it over (tap anywhere on the back, or **Back**, to turn it over again): the back lists every coming exam (of every course they follow), with **Add a date** and a bin on the ones they added. On a laptop, desktop or tablet both cards have a fixed size (about 860 x 470 and 572 x 420 on a wide screen, smaller on a small laptop), so the cards and the footer fit one screen (on a tall screen the footer stretches to fill whatever is left under the cards, so there is no empty band); a long list scrolls inside the back of the card. The top-right round button, on every screen size, is the student's **profile** (photo or initials) and opens the Profile page. There are only three tabs: Home, Library and Attendance
- **Library:** a glass, futuristic archive. A soft aurora backdrop over a fine grid (pale blue and violet by day, deep space blue at night). Each ticked course is a frosted glass panel with luminous edges and corner marks, with its own semester switch. Every paper is a glowing card in its own colour with its code, a progress ring and a thin progress bar, and a light that follows the pointer on a laptop. Electives not chosen yet are dashed empty cards: tap one to choose. Opening a paper shows a dark glass panel with the syllabus checklist (done units light up), then its files with type filters, a **Sort** button (Type, Name A to Z, Name Z to A, Recently added), starred files, preview, download and share. There is no search bar
- **No "Add topic":** the old "Add topic" button and the "Now studying" bookmark are gone. A paper's card has just **Add resource**. (On a paper a student made, the card still has its own **Add a topic** box for its topic list.)
- **Add resource:** one window for everything, with no tabs: pick the paper and a **Type**, then fill in any of a **link** (Google Drive, YouTube or any web page), one or several **PDFs** (saved on that device, up to 100 MB each) and a **note**. One Save adds whatever was filled in. A title is used when only one thing is added; with several, each keeps its own name. **Type** is a dropdown with exactly four choices: Lecture, Tutorial, Practical and Self-study (a resource saved earlier with another type keeps it until it is edited). PDFs appear in the paper's list with Open, Save a copy, rename, star and delete. They live in the browser's own file storage (IndexedDB), so they work offline, but they are **not** part of backups or shared links, and clearing the browser's data removes them
- **Attendance:** one modern page. A dark summary card has a **gauge** (a 270 degree arc with a notch at the percentage the college needs), the plain sentence "You can miss N more classes" or "Attend the next N", the totals (attended, missed, cancelled) and the "Your college needs __ %" box. On a wide screen it also lists the subjects that need attention. Below, **Today** is a timeline of classes, each with a **Present / Absent / Cancelled** switch. A week strip goes back to earlier days; **Mark the rest present** and **Holiday** save taps. **Subject by subject** is a clean list with a percentage, a bar with the college's line marked, and a short "Can miss 3" or "Attend the next 5" label. Setting the session start date and the weekly classes is one short first-visit step, and later changes are under the **gear** at the top right. A CSV download is at the bottom
- **Focus room:** full-screen study timer shown as a flip clock. The first time it opens it asks **how long they will study** (quick choices from 30 minutes to 3 hours, or hours and minutes of their own, or **No target**). A ring around the clock then fills as they study, like a real clock: a bright dot goes once around every minute, a gold line shows how much of the target is done, and the text under the clock says how much is left. The **Target** button under the clock changes it any time. A soft bell rings when the target is reached, and the ring turns gold. It counts study time up and stops when they leave the room. **Resume** continues where it stopped, **Restart** starts again from 0:00:00 (the study time already counted stays counted). Four scenes, each made for one kind of work: **Rainy window** (study: lo-fi chords and soft rain), **Deep space** (deep focus: a slow drone), **Zen garden** (calm: a bansuri over a tanpura, with a stream) and **Snowy cabin** (reading: soft piano and a quiet fireplace). There is no Focus tab: the room opens from the round **Focus Room** badge on Home, and scenes, sound, Restart and the rest are changed inside the room. Study time is still counted and saved
- **Footer:** a marigold garland over a diya whose flame is the name "Shiv", glowing and flickering (change the name with `author` in `data.js`), the app name and a total visitors counter
- **Profile:** opened from the round button at the top right. A student card on a lanyard, in four colours (Neela, Genda, Mor, Gulabi), with a Hindi greeting (Namaste, in Poppins). The front has their photo, name, a roll number, the session, their **IP address**, the country (India) and the generation (Gen-Z). The roll number is `ADH-XXXX-XXXX`, a random number made once on that device and kept there (a browser cannot read a real hardware address; it is not part of backups, and a new device gets a new number). The IP address is looked up when the card is shown, by asking the free service <https://api64.ipify.org> (the only outside request the app makes besides the visitor counter, the Google fonts and the optional Google Drive links). It is shown only on that student's own card and is kept on their device, never sent to you. Offline it says "Not available offline". **Add photo** crops the picture square, keeps it on the device and puts it on the card and on the top-right button; **Remove** takes it off. The back of the card shows their attendance: the overall percentage and each subject's percentage (a subject under the college's line is red). They can also change their name and theme and save and restore a backup (the photo is in the backup)
- **Page looks:** every page has its own soft backdrop named after what it is (a dotted notebook page with a warm glow for Home, a quiet wall of bookshelves for Library, ruled lines for Attendance, a night sky for Focus, a jaali lattice for Profile)
- **App features:** install to home screen (a labelled **Install** button in the top bar on phones, and an Install button in the sidebar on a computer), offline use that sets itself up, and a theme that is **Auto** by default (dark from 7 pm to 6 am)

The subjects, files, classes and dates that come with it are **samples**. Replace them with yours.

---

## The focus room

Tap the round **Focus Room** badge on the home page. The room opens at once. The first time, it asks how long they will study and starts the timer when they choose.

- **Computer:** opens full screen. Keys: Space (start or pause), M (mute), F (full screen), S (scenes), A (sound), left and right arrows (change scene), Esc (close).
- **Android phone:** opens full screen in landscape.
- **iPhone:** Safari does not let a website go full screen or lock rotation, so the room turns itself sideways. Added to the Home Screen, it has no browser bars. The flip button turns it the other way.
- **Scenes** (open the drawer with **Scenes**): four large cards, each with a picture, what it is for and the sound that goes with it. **Rainy window** (study) and **Snowy cabin** (reading) and **Zen garden** (calm) are real video loops. **Deep space** (deep focus) is drawn live by code (`scenes.js`). You can also **dim** any scene. A scene a student picked in an older version that no longer exists falls back to Rainy window.
- **Sounds** (**Sound** in the drawer): three parts. **Music** is one soft track at a time: Soft piano, Lo-fi chords, Warm pad, Singing bowls, Bansuri (flute over a tanpura), Kalimba and Space drone, or No music. **Ambience** is quiet nature recordings (rain on glass, fireplace, ocean, wind, crickets, birds, a stream, distant thunder, brown noise) that students can add, remove and mix. Each scene starts with a mix made for it, remembered per scene. **8D sound** makes the sound slowly travel in a circle around the head (slow, medium or fast). It works only with headphones, and uses the browser's built-in 3D audio (a panner with a head model), so nothing is downloaded. The seven music tracks were made for this app by computer (see `CREDITS.md`); each is about 80 seconds and repeats without a gap. The recordings are softened a little so nothing hisses. Choosing an older saved mix that uses a sound which no longer exists simply returns to the scene's own mix.
- **Timer:** a flip clock that counts up while they study, inside the target ring. **Leaving the room stops it** and saves the time. Closing the app or putting the phone to sleep also stops it, and that gap is not counted. The target is remembered on that device, and is part of a backup.
- **On a phone:** the room shows one small settings button. Tapping it opens the controls (Reset, Play or Pause, Scenes, Sound, Mute, Window, Flip, Leave). The controls tuck away after a few seconds, then the button itself fades after 2 seconds, and a touch brings it back.

If they open the room and leave it running, only the time before leaving counts. Videos use more battery and data than the drawn scenes; switch **Moving background** off in the drawer if needed. Sounds you have already played work offline afterwards. For the videos and all sounds, Profile has **Save sounds and videos** (about 16 MB, Wi-Fi is best): after that the whole room works without internet. Without it, offline the room shows its pictures and plays its built-in sounds.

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
- Students tick the exams they study in the **Library** (several at once, one rack each). Everyone starts with your first course ticked, and any course can be unticked.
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
| `SITE` | App name, your name, college. `counter: false` hides the visitor counter |
| `FILES` | Single files you want listed. `subject` is the paper's `id` |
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
Without a key, a paper with only a folder link shows that folder, but the app cannot list the files inside it.

**Saved file names:** every file a student saves gets `SITE.downloadSuffix` (set to `-SHIv`) added before its extension, so `Unit notes.pdf` is saved as `Unit notes-SHIv.pdf`. Set it to `""` to turn it off. PDFs a student uploaded are always renamed. A file in Google Drive can only be renamed if `SITE.apiKey` is set (the page then fetches the file itself; Google Docs, Sheets and Slides are saved as PDF, XLSX and PDF). Without a key Google sends the file with its own name, and nothing can change that from a web page.

---

## 3. Where students' data is kept

The profile, exams and papers they made, their own links and notes, electives, syllabus ticks, the topic they are on, attendance schedule and marks, exam dates, saved and recent files, study time and theme are saved **in the browser on that device**. PDFs a student uploads are kept in the same browser's file storage.
Their own resources are never uploaded, so you cannot see them and other students cannot either.
A student can share an exam they made (with its links and notes) from **Library > the rack of that exam > Edit papers > Share file**.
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

Out of the box the theme is **Auto**: light from 6 am to 7 pm, dark from 7 pm to 6 am, switching by itself even while the app is open. It follows the clock, not the phone's own setting. On a computer or tablet the **Theme** button in the sidebar goes Auto, Light, Dark and back to Auto, and remembers the choice. On a phone there is no theme button in the top bar (that spot is the profile button), so the theme is changed under **Profile > Theme**. (Light or Dark saved by an older version is cleared once, so everyone starts on Auto.) **Profile > Theme** has Auto, Light and Dark, and Auto goes back to day and night. The saved choice lives under `shelf-theme` (no value means Auto). To change the hours, edit the two places that say `h >= 19 || h < 6`: the script at the top of `index.html` and `byClock` in `app.js`.

---

## 4. How installing works

| Phone | What happens |
|---|---|
| Android (Chrome) | After the profile is created, a banner offers to install. One-tap install appears once Chrome allows it (after a tap and about 30 seconds on the page). Until then the button shows the menu steps. |
| iPhone / iPad | Apple does not let a website button install. The app shows the Share > Add to Home Screen steps. |
| Inside Instagram, Facebook etc. | The banner asks to open the page in the real browser first. |

"Not now" hides the banner for 7 days. The **Install** button in the top bar (phones) and in the sidebar (computers) stay available. When the browser does not offer a one-tap install, the banner shows the exact steps for that device, including Chrome or Edge on a computer. Firefox on a computer cannot install web apps.

### Working without internet

- The app, every page, the icons, fonts and scene pictures are saved on the first visit (it needs internet once). After that it opens offline.
- Everything the student typed is stored on the phone, so papers, attendance, notes, uploaded PDFs, timer and profile work offline.
- The focus room's 15 sounds and 3 scene videos (about 16 MB) save themselves in the background a few seconds after the app first opens with internet, one file at a time. There is nothing to tap. It is skipped when the browser's Data Saver is on, and it carries on at the next visit if it was cut short.
- These need internet: Google Drive files, the visitor counter and sending a sign-up (it is sent the next time they are online). Outside links show a short "you are offline" message instead of failing.
- `sw.js` keeps two caches: `adhyayan:<folder>:vN` (the app, replaced on every update) and `adhyayan-media:<folder>` (sounds and videos, kept across updates). Files are fetched fresh whenever there is internet and the saved copy is only the fallback, so updates reach phones by themselves; raise the `v18` in `const CACHE` of `sw.js` only when you add or remove files, to clear old copies.

---

## Attendance

**Attendance.** Everything is stored on the device. The session start date decides where attendance begins: earlier days don't show up on the page, and the catch-up reminder only looks back to that day. The end date is optional; after it, days are left out the same way. Marks outside the dates are kept, just not counted, so changing a date back brings them back. The weekly schedule has one entry per class per weekday. A day can be marked a
**Holiday** with one tap (and undone) without touching the weekly schedule. Cancelled classes and holidays
are not counted. Changing the weekly schedule never changes days that were already marked. The student's class timetable
can be imported into the schedule with one tap.

**Kinds of class.** Every class is a **Lecture**, **Tutorial**, **Practical** or **Self-study**, picked in the "Kind of class" row when adding or editing a class in the timetable (Lecture is the default, and classes saved before this update count as lectures). Each mark remembers the kind of its class, so history survives a timetable change. Every day row shows its kind, and in **Subject by subject** a subject that has more than one kind (or a kind other than Lecture) lists each kind with its own percentage, bar and "x of y", coloured against the required percentage. A kind that has no classes marked yet shows "none". The CSV has a Type column. Schedule, marks and the required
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
attendance and progress. If they open another part of the app, they are asked to set up a profile, and **Not now** takes them back to what was shared.
Links work for files you listed in `data.js`; a file with no Drive or web link in it has nothing to open. Some web pages refuse to appear inside another site,
and for those the viewer shows an **Open** button to tap.

## Logo, lettering and app name
- The logo is `icons/icon.svg`: an archery target with one arrow stuck in the gold bullseye, on a deep indigo tile. Its colours are taken from that tile: ivory, deep indigo, periwinkle and royal blue rings around a gold centre, and an ivory arrow with gold and lilac feathers. The PNG files in `icons/` are made from it at the same sizes:
  `icon-192`, `icon-512`, `icon-maskable-512` (full-bleed for Android, the drawing sits inside the safe zone), `apple-touch-icon` and `favicon-32`. `screen-phone.png` and `screen-wide.png` are the pictures shown in the browser's install sheet.
- **Every time the site or app opens**, and whenever you tap the logo (sidebar or top bar), a full-screen night scene plays: the rings of the target open out, an arrow flies in from the top right and sticks in the bullseye (the target shudders, sparks fly), and the target grows into the rounded logo tile while the name is written out under it. It ends by itself after about five seconds, or on a tap, Enter, Space or Esc (there is no Skip button), and the app is on Home underneath. Dialogs that would open at the same moment (the welcome form, a shared file) wait until it has gone. With "reduce motion" on, the finished logo is simply shown and it closes after two seconds. The drawing lives in `sail.js` and `sail.css`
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
| soundlab.js | Made-by-code sounds: brown noise, and a backup for a recording that can't load |
| counter.js | Total visitors counter |
| CREDITS.md | Who made the videos and sounds |
| exams.js | Making, editing and importing a student's own exam |
| library.css | The Library look: the aurora backdrop, glass racks, glowing paper cards, the paper page and the course tick boxes |
| files.js | PDFs students upload (kept in the browser's file storage) |
| sail.js, sail.css | The full-screen arrow-and-target animation that becomes the logo: on every open, and when the logo is tapped |
| attendance.js, attendance.css | Attendance: the gauge, today's timeline, the week strip, subject by subject, schedule and dates |
| flip.js | The flip clock used in the focus room |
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

The repository is about 18 MB because of the focus room videos and sounds. GitHub allows this easily, but uploads in the browser can take a minute.
