# MSc Shelf

A study companion for MSc first year. It installs like an app, and every student
sets up their own profile that stays on their own phone or computer.

## What students get
- **First visit:** a short setup for name, current semester and electives
- **Home:** greeting, today's classes, exam countdown, a bookshelf of their papers, recent files, progress, notices
- **Library:** their papers only, with search, filters, saved files, preview, download, share and a syllabus checklist
- **Planner:** to-do list, own exam dates, weekly timetable
- **Focus:** study timer with daily minutes, streak and a 7 day chart
- **Profile:** change name, semester or electives; save and restore a backup
- **App features:** install to home screen, offline opening, dark mode

The subjects, files, classes and dates that come with it are **samples**. Replace them with yours.

---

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
| `SITE` | App name, your name, college. Set `demo: false` when your content is in |
| `FILES` | Single files you want searchable. `subject` is the paper's `id` |
| `TIMETABLE` | Weekly classes. Students see only their own papers |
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

The profile, electives, syllabus ticks, tasks, exam dates, saved and recent files, study
time and theme are saved **in the browser on that device**. There is no account or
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
| core.js, library.js, companion.js, profile.js, app.js | How the app works |
| pwa.js, sw.js, manifest.webmanifest, icons/ | Install and offline support |

If you add a new file to the project, add its name to the `CORE` list in `sw.js`.

## Sharing responsibly
A public repository and website mean anyone can read `data.js`, including your Drive links.
Anyone who has a link can open that file. Share only material you are allowed to share,
and keep personal documents out of those folders.
