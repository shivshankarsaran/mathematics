# MSc Shelf

A self-study companion. It installs like an app, and every student sets up their own
profile that stays on their own phone or computer.

There is one **default course** that you manage in `data.js` (your MSc content). Students
can also **pick another exam, make their own exam with their own papers, and add their own
links, YouTube videos and notes**. Everything a student adds stays on their device.

## What students get
- **First visit:** three short steps: name, the exam they are studying for, and their papers (semester and electives for your MSc course, or their own paper list for an exam they make)
- **Exams:** switch between exams from the home screen. Add an official exam you listed, make a new one, edit its papers, or import one a friend shared as a file
- **Own resources:** in the Library, **Add resource** saves a link (Google Drive, YouTube or any web page) or a typed note under any paper. They can edit or delete them. YouTube links play inside the app
- **Own topics:** in an exam they made, students add their own topics to each paper and tick them off, with a progress ring
- **Home:** greeting, today's classes, exam countdown, a bookshelf of their papers, recent files, progress, notices
- **Library:** their papers only, with search, filters, saved files, preview, download, share and a syllabus checklist
- **Planner:** to-do list, own exam dates, and a weekly timetable. Students can **add their own entries** (study hours, tuition, gym) beside the class timetable, repeat them on several days, edit and remove them
- **Reminders:** give a to-do a date and a start and/or end time and the app reminds the student about 1 hour before it starts and 1 hour before it ends (they can pick 15 min, 30 min, 1 hour or 2 hours). Optional reminders for classes too
- **Attendance:** one tab for every paper in every exam. Set the weekly schedule once, mark each class Present, Absent or Cancelled, change a single day (add or remove classes, or call it a holiday), and read the report: overall and per subject, a required percentage, how many classes can still be missed or must be attended, a month calendar and a CSV download
- **Focus room:** full-screen study timer with nine scenes (five real rain, city and snow videos), real recorded sounds you can mix, thunder with lightning, plus daily minutes, streak and a 7 day chart
- **Footer:** a total visitors counter
- **Profile:** change name, semester or electives; manage "My exams"; save and restore a backup
- **App features:** install to home screen, offline opening, dark mode

The subjects, files, classes and dates that come with it are **samples**. Replace them with yours.

---

## The focus room

Press **Start focusing** on the home page, or **Enter focus room** on the Focus page.

- **Computer:** opens full screen. Keys: Space (start or pause), M (mute), F (full screen), S (scenes), A (sound), left and right arrows (change scene), Esc (close).
- **Android phone:** opens full screen in landscape.
- **iPhone:** Safari does not let a website go full screen or lock rotation, so the room turns itself sideways. Added to the Home Screen, it has no browser bars. The flip button turns it the other way.
- **Scenes** (open the drawer with **Scenes**): Neon rain, Skyline rain, Autumn porch, Zen garden and Snowy cabin are real video loops. Campfire, Sunset sea, Northern lights and Deep space are drawn live by code (`scenes.js`). You can also **dim** any scene.
- **Sounds** (**Sound** in the drawer): rain on glass, roof and leaves, thunder, campfire, fireplace, ocean, wind, crickets, birds, stream, café murmur, deep hum and brown noise. Each scene starts with a good mix; add or remove sounds and change levels. The mix is remembered per scene. In the rain scenes, thunder rolls in now and then, a moment after a lightning flash (switched off for people who ask their device for reduced motion).
- **Rounds:** 15, 25, 50 or 90 minutes, with a break after each and a breathing guide during the break.

The timer keeps counting if you leave the room. Videos use more battery and data than the drawn scenes; switch **Moving background** off in the drawer if needed. The sounds and videos load when first used, so the first time in each scene needs internet. Sounds you have already played work offline afterwards; videos always need internet.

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

1. Unzip the download. Open the `msc-shelf` folder.
2. Sign in at github.com and create a **new repository** (for example `msc-shelf`).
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
database, and you cannot see any of it.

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

---

## 4. How installing works

| Phone | What happens |
|---|---|
| Android (Chrome) | After the profile is created, a banner offers to install. One-tap install appears once Chrome allows it (after a tap and about 30 seconds on the page). Until then the button shows the menu steps. |
| iPhone / iPad | Apple does not let a website button install. The app shows the Share > Add to Home Screen steps. |
| Inside Instagram, Facebook etc. | The banner asks to open the page in the real browser first. |

"Not now" hides the banner for 7 days. The install button in the top bar stays available.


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

**Attendance.** Everything is stored on the device. The weekly schedule has one entry per class per weekday. A day that
differs gets its own list (or is marked a holiday) without touching the weekly schedule. Cancelled classes and holidays
are not counted. Changing the weekly schedule never changes days that were already marked. The student's class timetable
(and their own timetable entries) can be imported into the schedule with one tap. Schedule, marks and the required
percentage are included in **Profile > Save backup**.

---

## Changing the app name or icon
- Name: change `SITE.name` in `data.js`, and also `manifest.webmanifest` and the
  `<title>` and `apple-mobile-web-app-title` lines in `index.html`
- Icon: replace the PNG files in `icons/` using the same sizes
- The two `screen-*.png` files appear in Android's install window; replace them with your own screenshots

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
| attendance.js | Weekly schedule, marking, one-day changes, report |
| core.js, library.js, companion.js, profile.js, app.js | How the app works |
| pwa.js, sw.js, manifest.webmanifest, icons/ | Install and offline support |

If you add a new file to the project, add its name to the `CORE` list in `sw.js`.

## Total visitors counter

The footer shows "visitors so far". Each phone or computer is counted once, by a free public counter
(abacus.jasoncameron.dev). It needs no account and stores no names. Things to know:

- It starts counting only on the real `https://` address, not when you open `index.html` from your computer.
- The counter's name comes from the site address, so a second copy of the app gets its own number.
  To pick your own name, set `counter: { namespace: "my-msc-shelf", key: "visitors" }` in `data.js`
  (3 to 64 letters, numbers, dots, dashes).
- Anyone who knows the name could add to it. Treat the number as friendly, not as exact analytics.
- If the service is down or blocked, the number is simply hidden. `counter: false` turns it off.

## Sharing responsibly
A public repository and website mean anyone can read `data.js`, including your Drive links.
Anyone who has a link can open that file. Share only material you are allowed to share,
and keep personal documents out of those folders.

The repository is about 17 MB because of the focus room videos and sounds. GitHub allows this easily, but uploads in the browser can take a minute.
