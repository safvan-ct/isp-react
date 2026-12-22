# Islamic Study Portal, website: guide for AI agents

Read this before changing code. It describes the structure, the API that the site reads, the styles and the traps.

**If code and this file disagree, the code is right: fix this file in the same change.** See [section 12](#12-keep-this-file-true).

## 1. What this is

The public website of the portal ("Al-Athar", الأثار): a React 19 single-page app with Vite 8, React Router 7 and axios. Plain JavaScript (`.jsx`), no TypeScript, no state library. The React Compiler is on, so `useMemo` and `useCallback` are rarely needed for speed.

It has three areas: **Quran**, **Hadith** and **Courses**. Visitors do not log in. All content is read from the API of the sister project `../isp-cms` (Laravel, its own git repository), which also has the staff panel where the content is edited.

## 2. Commands and working rules

```bash
npm install
npm run dev                      # development server
npx eslint src/path/File.jsx     # check the changed files
npm run build                    # writes dist/ (not in git); ask first
```

`.env` holds one setting, `VITE_API_URL`: the base URL of the API with `/api/v1`. Without it, `http://127.0.0.1:8000/api/v1` is used. Vite reads it at start and at build time, so restart or rebuild after a change. `npm run build` takes it from `.env.production` (the live API), which wins over `.env` (your local API). Everything that starts with `VITE_` ends up in the browser: **never put a key or password there**.

**Working rules, set by the project owner:**

- **No browser checks.** No headless browser, screenshots or click-throughs. Say in your report that the screens were not opened.
- **Ask before any test or build**, and wait for a yes. It counts for that run only. There are no automated tests in this project.
- **ESLint on the changed files is fine.** The code already has about 30 errors and 7 warnings. Do not add new ones, and do not clean up the old ones in an unrelated change.
- **Do not commit or push until asked.**
- **The API is not yours to change from here.** If a page needs a field that the API does not send, say so and let the owner decide.

## 3. Folder map

```
index.html                         loads Bootstrap, Bootstrap Icons and the fonts from a CDN
src/app/AppRouter.jsx              all routes
src/components/                    Layout, Navbar, BottomNav, ListSearch, Footer, BrandLogo, HomePage with
                                   AyahOfTheDay, and AudioPlayerBar (in Layout, on every page)
src/components/appNavigation.js    main links, and title and back link of each screen
src/features/{quran,hadith,courses}/
    pages/                         one file per screen
    components/                    parts shared by the pages of one area (Hadith and Courses)
    hooks/                         loading state and paging (Quran and Hadith only)
    services/                      API calls: the only place that uses apiClient
src/hooks/useScrollToTop.js        scrolls up when the page changes
src/hooks/useSavedNumber.js        a number remembered in the browser (text sizes)
src/hooks/useAudioPlayer.js        what that player is doing
src/services/apiClient.js          the axios instance
src/services/siteLanguage.js       the language of the visitor
src/services/translateText.js      machine translation in the browser (section 7)
src/services/siteVersion.js        the time of the build, shown in the footer and the "More" sheet
src/services/siteUpdate.js         finds a newer build online; useSiteUpdate.js loads it at the start or at a page change
src/services/audioPlayer.js        the one player of recitations; it goes on when the page changes
src/services/mockData.js           fixed texts for the track pages
src/styles/global.css              all styles
public/manifest.webmanifest, icons/  make the site installable; there is no service worker
public/.htaccess                   live server: index.html for all pages, and never an old copy of it
public/v2/                         HTML design drafts; the app does not load them
```

## 4. The pattern

```
route → page → hook → service → apiClient → API
```

| Layer | Does | Does not |
|---|---|---|
| Page | Layout, filters, buttons, loading / error / empty states | Call axios or `apiClient` |
| Hook | `loading`, `loadingMore`, `error`, `nextCursor`, `loadMore` | Build URLs |
| Service | Parameters, URL, unpacking the answer | Keep state |

**Copy from Quran.** It is the cleanest area: `quranApi.js` turns an API answer into simple objects, `useQuran.js` keeps the state, `QuranPage.jsx` shows it.

- Course pages have no hooks: they call `coursesApi.js` directly. Keep that style for a small change there; give a new screen a hook.
- Services catch an error only to log it, and then throw it again. The hook or page shows the message.
- Most files use tabs and double quotes; some older ones use two spaces and single quotes. Follow the file you are in, and never reformat a whole file.

## 5. Routes

| URL | Page | Data |
|---|---|---|
| `/` | `HomePage` | Fixed text; audio of the one verse from `the-quran-project.github.io` |
| `/quran` | `QuranPage` | API |
| `/quran/:surahSlug` | `SurahPage` | API, audio from `the-quran-project.github.io` |
| `/hadith` | `HadithCollectionsPage` | API |
| `/hadith/collection/:type/:collectionSlug` | `HadithBooksPage`: the books of one collection | API; the same slug can exist in two types |
| `/hadith/:bookSlug`, `/hadith/:bookSlug/:chapterSlug` | `HadithDetailPage`: all hadiths of a book; with a chapter it opens there | API |
| `/courses` | `CoursesPage` | API |
| `/courses/:trackId` | `TrackPage` | `mockData.js`: `tajweed`, `tafsir`, `arabic`, `hadith-seerah` |
| `/course/:courseId` | `CourseDetailsPage` | API; `courseId` is the **slug** of the course |
| `/course/:courseId/:lessonSlug`, `/learn/:courseId`, `/learn/:courseId/:lessonSlug` | `LearningPage` | API |
| anything else | goes to `/` | – |

`/courses/…` (tracks) and `/course/…` (one course) are different pages. Because unknown addresses go to the home page, a wrong link never shows an error: check that a new link has a route.

## 6. API

The full contract (parameters, fields, errors, limits) is section 8 of `../isp-cms/AGENTS.md`; exact fields are in `../isp-cms/app/Http/Resources/Api/`. Read them before you use a field. GET only, 60 requests per minute per visitor.

| Service function | Endpoint |
|---|---|
| `getChapters(cursor, chapterName, revelation)` | `/quran/chapters` |
| `getMinimalChapters()` | `/quran/chapters?all=1&minimal=1` |
| `getVerses(chapterSlug, cursor)` | `/quran/chapters/{slug}/verses` |
| `getVerse(chapterSlug, number)` | `/quran/chapters/{slug}/verses/{number}` |
| `getHadithCollections(type)` | `/hadith/collections`, all pages; leaves out collections without books |
| `getHadithBooks(type, collectionSlug)` | `/hadith/books?type=…&collection=…`, all pages |
| `getHadithChapters(bookSlug)` | `/hadith/books/{slug}/chapters?all=1`, in all languages: the Arabic name and introduction are in the `ar` translation |
| `getBookHadiths(bookSlug, cursor, perPage)` | `/hadith/books/{slug}/hadiths`, in all languages: the Arabic name of the book is its `ar` translation |
| `getHadith(bookSlug, number)` | `/hadith/books/{slug}/hadiths/{number}` |
| `findHadith(collection, number, bookSlug)` | `/hadith/collections/{type}/{slug}/hadiths/{number}?book=…`: from any book of the collection |
| `getCourses({cursor, translation, search, type})` | `/courses` |
| `getCourseDetails(slug)` | `/courses/{slug}` |
| `getLessonDetails(slug)` | `/lessons/{slug}`: text, key points, references and quiz questions |

- **Paging is by cursor.** Pass `meta.next_cursor` as `cursor`. There is no page number and no total. Pages load more on scroll. When you add a batch, drop items whose `id` is already there.
- A filter in the browser sees only what is loaded so far. Filter through the API where it has a parameter, as `QuranPage` does (with a 300 ms pause while typing). `CoursesPage` filters in the browser. So do the lists of hadith collections and books, which load everything first.
- **Lists nest differently**: `data` for Quran chapters, hadith books and courses; `chapters.data` for hadith chapters; `verses.data` for verses and hadiths. Hadiths and verses also bring `book` and `chapter`. A single hadith is an array with one item.
- **Quran and Hadith items have `translations`** (an array, empty when the language is missing). **Course items have `translation`** (one object); a course or lesson without the language is left out, or gives 404. `coursesApi.js` then asks again in English, and `LanguageNote` tells the visitor.
- With `minimal=1` the name is in `title` and `translation` instead of `translations`.
- A link can open a page at one place, through the state of the router: `{ verseNumber }` for `/quran/:surahSlug`, `{ hadithId }` for `/hadith/:bookSlug`. The page loads on until it is there. The popup of a lesson source does this (`SourceDialog`, content from `lessonSources.js`).
- `translations` of a lesson reference is a list: `{lang, title, text}`.
- The slug of a hadith book is `{type}-{collection}-{number}`, such as `sunnah-bukhari-1`. `getScreen()` reads the collection from it for the back arrow.
- The order on the site is collection → book → hadiths. Chapters are only headings inside the list of a book, because most hold one or two hadiths and many books have none. `useBookHadiths().loadUntil(test)` loads on until a hadith is there, for jumps to a chapter or number.
- `hadithApi.js` turns answers into simple objects (`number`, `chapterId`, `translation`), as `quranApi.js` does. Add a new field there.
- `narrator` of a hadith is filled only where the source has it as a field, mainly HadithAPI. For Sunnah.com it is the opening phrase of the English text: `splitNarrator.js` takes it out where that is clear, and leaves the text whole where it is not. It is a phrase ("It was narrated from ... that:"), not a name.
- `hadith_number` and `chapter_number` are **text** (`8 a`, `5B`), can repeat in a book, and `hadith_number` can be null. Use `id` as React key and `slug` in links. Never do arithmetic with them.
- `status` of a hadith is its grading, such as "Sahih".
- A "module" of a course is a chapter, with `lessons` in it.

## 7. Language

- `localStorage.site_language`: `en` (default), `ml` or `hi`. Always use `getSiteLanguage()` and `setSiteLanguage()` from `siteLanguage.js`. The selector is in the footer on desktop, and under "More" in the tab bar on phones and tablets (`BottomNav.jsx`).
- `apiClient` adds `translation=<language>` to every request. A service needs to pass it only to ask for another language, or `translation: null` for all languages.
- `setSiteLanguage()` sends the event `siteLanguageChange` **and reloads the page**.
- Show a text in this order: language of the visitor, English, first one available, the Arabic name.
- Courses and lessons that the API has not got in the language of the visitor come in English, with a note (`LanguageNote`). On the course list, Google then translates titles and descriptions into the language of the visitor.
- On the lesson page, "From the Quran and Sunnah" and "Test yourself" are accordions (`LessonCard collapsible`, a native `<details>`), closed at the start of every lesson (`key={slug}`).
- Buttons and headings are English only. There is no translation file.
- The language buttons on `CoursesPage` and `HadithDetailPage` are something else: they send texts from the browser to the free Google Translate address (`translate.googleapis.com`). That is a machine translation, separate from the translations in the API, and `translateText.js` does it for both. Both pages start in the language of the site, and a text that the API already has in that language is not sent to Google. On the hadith page, hadiths and chapter headings use the hook `useMachineTranslation`, which translates a card only when it comes near the screen; `CoursesPage` translates title and description of all loaded courses, because its search looks in them. The popup of a lesson source translates a hadith that is not there in the language of the site, and says so.

## 8. Styles

- **Bootstrap 5.3 CSS and Bootstrap Icons** (`bi bi-…`) from a CDN. The JavaScript of Bootstrap is **not** loaded: `data-bs-toggle` does nothing, so open and close menus, modals and accordions with React state, or for an accordion a native `<details>` (`LessonCard collapsible`). For a modal use `<dialog>` with `showModal()`, as `SourceDialog` does.
- There is no Tailwind. Some classes in the code look like it (`space-y-3`, `gap-1.5`, `max-w-md`) and may do nothing.
- Colours are variables in `global.css`. Use them, not new hex values: `--desert-sand` (page), `--desert-sand-card`, `--desert-dune` (borders), `--desert-gold`, `--desert-gold-hover`, `--desert-terracotta` (accent), `--desert-night` (text), `--desert-muted`.
- Fonts come from Google (`index.html`): Plus Jakarta Sans, Noto Sans Malayalam and Noto Sans Devanagari (Hindi), all three in `--font-body`, and Amiri for Arabic.
- Arabic text: `className="font-quranic"` (or `var(--font-quranic)`) with `dir="rtl"`.
- Buttons: `btn-desert-primary`, `btn-desert-outline`.
- `global.css` is one file with a section per page, such as "QURAN-VS" for the surah page and "LMS LEARNING" for the lesson page. All rules are global, and some classes are defined more than once (`.search-input-group`, `.filter-btn`): search for a class before you change or reuse it.
- The navbar is fixed at the top of the page, and the bars below it have their own `top` and `z-index`. On desktop its height is `--nav-h`: use `top: var(--nav-h)` for a bar below it, not a number.
- **Below 992px the site looks like an app**: an app bar with title and back arrow (`Navbar`), a tab bar (`BottomNav`), no footer and no breadcrumbs. Its styles are the section "APP SHELL", which must stay **last** in `global.css`.
  - On Home the app bar holds only the logo and slogan, and scrolls away with the page (`.navbar-home`); on all other screens it stays.
  - Place bars with `var(--app-bar-h)` and `var(--tab-bar-h)`; they exist only below 992px and include the safe area of the phone. A fixed item at the bottom must sit above the tab bar, and above the audio player: add `var(--player-h)`, which is 0 while it is closed (also on desktop).
  - Layers: page bars 1040, tab bar 1045, app bar 1060, sheets and lesson drawer 1065.
  - `.surah-select-dropdown` and `.settings-dropdown` are dropdowns on desktop and sheets on phones and tablets.
  - The surah page (`.surah-reader`) and the page of a hadith book (`.hadith-reader`) share `.reader-page`: the reader bar lies over the app bar, right of the back arrow (layer 1061). Both show a small heading in place of the banner, and their text as a list without cards.
  - The Quran, Hadees and Courses lists have their search (`ListSearch`) over the app bar, right of the title (layer 1061), and their filters in a sticky bar, `app-list-bar`. Their banner and its search field show on desktop only, with the same state.
- The version line (`.site-version`) is the time of `npm run build`, set by `define` in `vite.config.js`. When an installed app shows an older time than the website, it runs an old build.
- Every page must work on a phone.

## 9. Saved in the browser

| `localStorage` key | Content |
|---|---|
| `site_language` | Language code |
| `quran_arabic_size`, `quran_translation_size`, `hadith_arabic_size`, `hadith_translation_size` | Text size in px, through `useSavedNumber` |
| `completed_lessons_{courseId}` | Array of lesson slugs |
| `saved_notes_{courseId}` | Array of `{id, lessonSlug, lessonTitle, text, time}` |

`courseId` is the slug of the course; read and save both through `progress.js` in `src/features/courses/services/`. Nothing is sent to a server. Visitors have data under these names: do not rename or reshape them without reading the old form.

## 10. Looks real, but is not

Do not build on these as if they worked, and do not describe them as finished.

| Screen | What it really does |
|---|---|
| Bookmarks (Quran) | Lost when the page is left |
| Tafsir (`SurahPage`) | The API has none: a "coming soon" text under the heading "Tafsir Ibn Kathir". The button is switched off in the code |
| Donations (navbar) | No payment and no `/donate` page. The course page has no donation box until there is one |
| Track pages | Fixed text from `mockData.js` |

## 11. Checklists

**New page**
1. Service function → hook → page in `src/features/{area}/`
2. Route in `AppRouter.jsx`; title and back link in `getScreen()` and, for a main area, `MAIN_LINKS` (both in `appNavigation.js`)
3. Loading, error and empty state
4. Phone width, Arabic with `dir="rtl"`
5. Styles in a section of `global.css`, with the colour variables

**New field from the API**
1. Check that the resource in `../isp-cms/app/Http/Resources/Api/` sends it
2. Quran: add it to the object that `quranApi.js` builds, or it never reaches the page
3. Handle null and a missing translation

**Before you finish**
- ESLint on the changed files shows no new problem
- Every new link has a route
- No key or password in the code or in a `VITE_` setting
- The report says that no browser check was done, and whether a build was run

## 12. Keep this file true

| You changed | Update |
|---|---|
| A folder, library or command | Sections 1, 2, 3 |
| A route | Section 5, and `getScreen()` in `appNavigation.js` |
| A service function, or the API contract | Section 6 |
| Language handling | Section 7 |
| A shared class or colour | Section 8 |
| Something in `localStorage` | Section 9 |
| Made a placeholder real | Section 10 |
| Fixed a known issue | Remove it from section 13 |

## 13. Known issues

Do not fix these silently: ask the owner first.

**Links and data**
- `/donate` (navbar, "More" sheet) and `/courses/view/…` (track page) have no route and lead to the home page.
- `LearningPage` opens a lesson by its slug alone. Slugs are unique only inside a chapter, so a repeated one can show the lesson of another course.

**Code**
- `dangerouslySetInnerHTML` shows the course objectives and the lesson notes as raw HTML; the API cleans both (`CleanHtml`). Never use it for other input.
- Repeated code: choosing a translation, loading more on scroll, the language listener.
- Unused: `fetchMockData` in `apiClient.js`, `coursesCatalog` and `courseModules` in `mockData.js`. `README.md` is the text of the Vite template.
