<p align="center"><img src="https://raw.githubusercontent.com/webship/stirling-pdf-steps/2.0.x/assets/logo.svg" alt="Stirling-PDF logo" width="120"></p>

# stirling-pdf-steps

[![Test](https://github.com/webship/stirling-pdf-steps/actions/workflows/test.yml/badge.svg)](https://github.com/webship/stirling-pdf-steps/actions/workflows/test.yml)

<!-- links:start -->
**Links:** [npm](https://www.npmjs.com/package/@webship-js/stirling-pdf-steps) · [GitHub](https://github.com/webship/stirling-pdf-steps) · [Issues](https://github.com/webship/stirling-pdf-steps/issues) · [Changelog](https://github.com/webship/stirling-pdf-steps/blob/2.0.x/CHANGELOG.md) · [Webship-js](https://webship.co/docs/webship-js/2.0.x)
<!-- links:end -->

Cucumber step definitions for testing the web PDF toolkit Stirling-PDF (3.6), with
[webship-js](https://webship.co/docs/webship-js/2.0.x), a BDD browser automation harness built on Playwright and
Cucumber-js. The pack covers what a person does with the toolkit in a browser:

- **the tools list**: the tools it offers, the ones this server cannot run (greyed out), the search box, choosing a
  tool;
- **files**: adding PDF files, the file list, the views of the work area, each file's page count, the order of the
  files;
- **a tool's options and its run**: a method (split at page numbers), a field (the pages, the compression level), a
  box, a button (rotate clockwise), running the tool, its result or the message it raised, taking a result back;
- **the result**: downloading it, then checking the PDF that came back: its pages, how each is turned, its size, how
  much smaller it is than the file it was made from; a zip archive of several results through webship-js's own steps;
- **the settings** a person keeps in the browser: their sections, the theme, the switches;
- **the server's own API**: its status, its release, the operations it offers.

Each step waits for what a person waits for (the file list done taking the files, the run button enabled, the review
of the result or the app's message, the download), through webship-js's own helpers. No step waits on the clock.

No step phrase names the system: a scenario reads `When I choose the "Merge" tool` and
`Then the downloaded PDF should have 4 pages`.

## Licence of the system, and what is tested

The toolkit's core is under the MIT licence; some folders of its repository (`app/proprietary/`, `app/saas/`,
`engine/` and some of the web app's) are under the vendor's own licence and hold the paid and login features. The pack
tests the **official ultra-lite image** (`stirlingtools/stirling-pdf:3.6.2-ultra-lite`), which is built without those
additional features: it has **no login, no accounts and no server-side file storage**. So:

- only the open-source tools are tested (merge, split, rotate, compress, and the tools list and settings around them);
- no licence key, trial, account or vendor service is used; analytics and the update check are turned off;
- the files a scenario adds stay in the browser; the server keeps a run's files only while it runs.

The pack holds none of the toolkit's code; it drives the app in a browser and reads its API.

CI builds the pack's test site with [DDEV](https://ddev.com) on the runner, runs the whole suite against it twice on
every push and pull request (Node.js 24 and 26), checks after each run that the server holds what it held before, then
runs the assertions that must fail. See [The test site](#the-test-site) and
[`.github/workflows/test.yml`](.github/workflows/test.yml).

## Opening the app first

This edition has no accounts, so a scenario starts by opening the app, not by signing in:

| Step | What it does |
| --- | --- |
| `Given I am on the PDF tools` / `When I open the PDF tools` | Opens the app at `launchUrl` and waits until its tools list is drawn |
| `When I choose the "Merge" tool` | Opens a tool from the list (or through the search when the list does not show it) |
| `When I add the PDF files "three-pages.pdf, one-page.pdf"` | Adds files as "Open from computer" does, and waits until the app has taken them |

```gherkin
Scenario: One turn clockwise
  Given I am on the PDF tools
  When I choose the "Rotate" tool
  And I add the PDF file "three-pages.pdf"
  And I press "Rotate Clockwise" in the tool
  And I run the tool
  And I download the result
  Then every page of the downloaded PDF should be turned 90 degrees
```

## From nothing to a green run

What the machine needs: Docker, [DDEV](https://ddev.com), git, and Node.js 24 or later with npm. The site runs in one
DDEV project of two containers (nginx and the app), each capped at 1 GB; about 350 MB in use.

**1. The site.** Either way makes the same site: the toolkit 3.6.2 (ultra-lite, no login), see
[The test site](#the-test-site).

The pack's own build script (the one CI runs) makes it in a DDEV project:

```bash
git clone https://github.com/webship/stirling-pdf-steps.git
SITE_DIR="$PWD/stirling-pdf-site" stirling-pdf-steps/.github/scripts/build-ddev-site.sh
```

The site answers at `https://stirlingpdfsteps.ddev.site`.

In the [Webship Workspace](https://github.com/webship/workspace) (container-based, DDEV by default), its plugin for this
toolkit builds the same site in a sites folder and wires this pack into the testing setup of the site. A new workspace
has the `dev/` sites folder:

```bash
bash core/scripts/plugins.sh --require @webship.co/workspace-stirling-pdf --with-needs
bash core/scripts/plugins.sh --activate stirling-pdf --with-needs
bash core/scripts/plugins.sh --install stirling-pdf
bash dev/cmd-stirling-pdf-project.sh stirlingpdfsite --install
bash dev/cmd-tools-testing.sh stirlingpdfsite --run
```

That site answers at `https://stirlingpdfsite.ddev.site`. Neither way has accounts.

**2. A test project.**

```bash
mkdir pdf-tests && cd pdf-tests
npm init -y
npm install --save-dev webship-js @webship-js/stirling-pdf-steps
npx init-webship-js
```

**3. `cucumber.js`.** Add the pack's step definitions after webship-js's own, and give the world its parameters:

```javascript
requireModule: ['tsx/cjs'],
require: [
  'node_modules/webship-js/tests/step-definitions/**/*.js',
  'node_modules/@webship-js/stirling-pdf-steps/tests/step-definitions/**/*.js',
],
tags: process.env.CUCUMBER_TAGS || 'not @wip and not @must-fail',
worldParameters: {
  launchUrl: process.env.LAUNCH_URL || 'https://stirlingpdfsteps.ddev.site',
  // The app asks the server for a few things this edition does not have (the usage of the tools, the reports of a
  // run) and the server answers 404, so the browser logs "Failed to load resource ... 404"; a damaged file is logged
  // as an error too, besides the message the app shows.
  javascript: { mode: 'warn', levels: ['error'], ignore: 'Failed to load resource|status of 404|damaged|processFiles|Invalid PDF|PDF header|InvalidPDFException' },
  // The waits of the pack's steps, in milliseconds: an element about to be used, what a step waits to see after an
  // action, a page to load. WEBSHIP_WAIT_LOOKUP, WEBSHIP_WAIT_STEP and WEBSHIP_WAIT_PAGE win.
  timeouts: { lookup: 5000, step: 15000, page: 30000 },
  // How long a step waits for a tool's run to end, in milliseconds (PDF_TOOLS_RUN_WAIT wins); below the step timeout.
  pdfTools: { runWait: 40000 },
  // … webship-js's own parameters (minWaitTime, screenshot …)
},
```

This repository's own [`cucumber.js`](cucumber.js) is a whole example.

**4. A feature, and its files.** Copy one of the pack's features (they ship in
`node_modules/@webship-js/stirling-pdf-steps/tests/features/`) into your `tests/features/`, or write one. The PDF files
a step adds are looked up in your project's `tests/assets/` first, then in the pack's own (`three-pages.pdf`,
`one-page.pdf`, `two-pages.pdf`, `pictures.pdf`, `not-a-pdf.pdf`), so the pack's features run as they are:

```gherkin
@merge
Feature: Merge PDF files
  Scenario: Two files join into one in the order they were added
    Given I am on the PDF tools
    When I choose the "Merge" tool
    And I add the PDF files "three-pages.pdf, one-page.pdf"
    Then the run button should read "Merge (2 files)"
    When I run the tool
    And I download the result
    Then the downloaded PDF should have 4 pages
    And page 4 of the downloaded PDF should measure 612 by 792 points
```

**5. Run.** Set `LAUNCH_URL` to the site's address (the default is the build script's), and run:

```bash
LAUNCH_URL=https://stirlingpdfsteps.ddev.site npx cucumber-js
LAUNCH_URL=https://stirlingpdfsite.ddev.site npx cucumber-js   # the Workspace's site
npx cucumber-js tests/features/split.feature                   # one feature
CUCUMBER_TAGS=@merge npx cucumber-js                           # one tag
```

## Install

```bash
npm install --save-dev webship-js @webship-js/stirling-pdf-steps
```

Then add its steps to `cucumber.js`, after those of webship-js, as in [From nothing to a green run](#from-nothing-to-a-green-run).
The pack depends on [pdf-lib](https://github.com/Hopding/pdf-lib) (MIT) to read the downloaded PDF.

The pack shares no phrase with webship-js, and loads beside the visual comparison pack (`@webship-js/diffy-steps`).
Three packs for other systems use some of the same words (`I open the settings`, `the file list should show "…"`,
`I switch to the "…" view`): a project that tests two systems loads each pack in a profile of its own.

In the [Webship Workspace](https://webship.co/docs/webship-workspace/1.0.x) (container-based, DDEV by default), the
[`@webship.co/workspace-stirling-pdf`](https://github.com/webship/workspace-stirling-pdf) plugin builds the site and
wires this pack into its tests: see [its Install section](https://github.com/webship/workspace-stirling-pdf#install).

## Steps

Each step's JSDoc in [`tests/step-definitions/`](tests/step-definitions) gives five ways to write it and what it says
when it fails.

### The tools list

| Step | What it does |
| --- | --- |
| `When I choose the "Split" tool` / `When I open the "Split" tool` | From the list, or through the search; a greyed-out tool fails with that reason |
| `Then the "Split" tool should be open` / `should not be open` | The tool that heads the side panel |
| `When I go back to all tools` | "Back to all tools" |
| `Then the tools list should offer "Merge"` / `should not offer` | A tool of the list, available or greyed out |
| `Then the "Recognize Text (OCR)" tool should be unavailable` / `should be available` | Greyed out because the server lacks what it needs, or not |
| `When I search the tools for "rota"` | The search box with its "Tools" filter |
| `Then the tool search should offer "Rotate"` / `should not offer` | A result of the search |
| `When I choose "Rotate" from the tool search` | Opens a result |

### Files

| Step | What it does |
| --- | --- |
| `When I add the PDF file "three-pages.pdf"` / `… files "a.pdf, b.pdf"` | Adds files and waits until the app has taken them |
| `Then the file list should show "three-pages.pdf"` / `should not show` | The list of files added in this browser |
| `When I switch to the "Active Files" view` | "Viewer", "Page Editor", "Active Files" |
| `Then the file "three-pages_2.pdf" should have 2 pages` | The page count of a file's card ("Active Files") |
| `Then the files should come in the order "one-page.pdf, three-pages.pdf"` | The order a merge joins them in |
| `When I sort the files by "File Name" in descending order` | "Sort Files" of a merge: "File Name" or "Date Modified" |
| `When I undo the result` | Takes the last result back |

### A tool's options and its run

| Step | What it does |
| --- | --- |
| `When I choose "Page Numbers" in the tool` | A method card or a choice of a group ("File Size") |
| `When I fill in "Enter pages to split on" in the tool with "1"` | A field by its label (whole or its start) or placeholder, typed as a person types |
| `When I tick "Add a bookmark for each file" in the tool` / `When I clear …` | A box |
| `Then "Apply Grayscale for Compression" should be ticked in the tool` / `should not be ticked` | A box's state |
| `When I press "Rotate Clockwise" in the tool` | A button of the tool |
| `Then the tool should be ready to run` / `should not be ready to run` | The run button enabled or not |
| `Then the run button should read "Merge (2 files)"` | The run button's words |
| `When I run the tool` | Runs it and waits for the result or a message (`pdfTools.runWait`) |
| `Then the tool should show its result` / `should not show a result` | The review of the result |
| `Then the tool should show 2 results` | How many files it made ("1 of 2") |
| `Then the result should be named "merged_three-pages.pdf"` | The name of the result shown |
| `Then the tool should report "damaged"` / `should not report` | A message of the app |

### The result

| Step | What it does |
| --- | --- |
| `When I download the result` | "Download"; the file is kept where webship-js's own download steps read it |
| `Then the downloaded PDF should have 4 pages` | Its page count |
| `Then every page of the downloaded PDF should be turned 90 degrees` / `page 2 of …` | 0, 90, 180, 270 |
| `Then page 4 of the downloaded PDF should measure 612 by 792 points` | A page's own size (A4 595 x 842, US Letter 612 x 792) |
| `Then the downloaded PDF should be at most 20% the size of "pictures.pdf"` | Against a file of the project |

webship-js's own steps read the same download: `Then the downloaded file name should be "…"`, and
`Then the downloaded file should be a zip archive containing the following files named:` for a tool that made several
files.

### The settings

| Step | What it does |
| --- | --- |
| `When I open the settings` / `When I open "Appearance" from the account menu` | The account menu at the foot of the side bar |
| `Then the settings should list the section "Downloads"` / `should not list` | A section of the settings |
| `When I choose the "Dark" theme` | "Light", "Dark", "System" |
| `Then the app should be drawn in dark colours` / `… light colours` | The colour scheme of the page |
| `When I turn on "Hide unavailable tools" in the settings` / `turn off` | A switch, by the start of its label |
| `Then "Hide unavailable tools" should be on in the settings` / `should be off` | A switch's state |

### The server's API

| Step | What it does |
| --- | --- |
| `Then the server should report the status "UP"` | `/api/v1/info/status` |
| `Then the server should run the release "3.6"` | Whole, or its start |
| `Then the server should offer the operation "merge-pdfs"` / `should not offer` | `/api/v1/config/endpoints-availability` |

## Rules of a suite

- **The suite keeps nothing on the server.** The files it adds stay in the browser and go with it; the settings it
  changes are the browser's own. CI compares the server's status, operations, settings files and file storage before
  and after each run.
- **The files are the pack's own,** made by [`site/make-fixtures.js`](site/make-fixtures.js) (`npm run fixtures`) with
  pdf-lib: small, and the same at every run of the script (CI checks that).

## What the app does that a suite meets

- A tool's panel lists its steps: Files, then Settings (or Choose Method, Sort Files), then Review once it has run.
  Its run button stays disabled until the tool has what it needs (a split needs a method).
- The views and the theme are segmented choices whose radios are drawn hidden under their labels: the steps click the
  label, as a person does.
- The tools list draws a few groups (Removal, Automation, General, …) only once they are opened; the search finds
  every tool, and `I choose the "…" tool` uses it when the list does not show the tool.
- A tool's result replaces the file it was made from in the work area; "Undo" brings the file back.
- A split's download is a zip archive (`split_results.zip`); with "Auto-unzip API responses" on (the default), the work
  area shows each part as a file of its own.
- The ultra-lite image has no OCR engine, Ghostscript or qpdf: "Recognize Text (OCR)", "Auto Rotate", "PDF
  accessibility" and a few conversions are greyed out. Compression scales the pictures down in Java; a file without
  large pictures barely shrinks.
- The app asks the server for the usage of the tools and the reports of a run, which this edition does not have
  (404).

## The test site

The build script [`.github/scripts/build-ddev-site.sh`](.github/scripts/build-ddev-site.sh) makes the site in a DDEV
project of type `php` (nginx, no database container), Node.js 24, with one more service
([`site/ddev/docker-compose.stirlingpdf.yaml`](site/ddev/docker-compose.stirlingpdf.yaml)), each container capped at
1 GB:

1. `stirlingpdf`: the app from its official ultra-lite image (`stirlingtools/stirling-pdf:3.6.2-ultra-lite`), one
   Java process serving the web app and its API on port 8080; login off, analytics, the update check and URL-to-PDF
   off, English. Its settings live in a volume of the project. The Java heap follows the memory cap;
2. nginx ([`site/ddev/nginx-site.conf`](site/ddev/nginx-site.conf)) sends the project's address to it, with uploads up
   to 64 MB.

Settings: `PROJECT_NAME`, `SITE_DIR`, `APP_VERSION`, `MEMORY_LIMIT`, `START_LOCK`; `COUNTS_ONLY=1` prints what the
server holds that a run could change (status and release, the operations offered, the settings files, the file
storage).

The flows come from the app as it is, explored in a browser, and from reading the app's own end-to-end tests
(Playwright, MIT), which wait on the same signals: the file list's busy state, the run button, the review of a result.
Nothing of them is copied.

## Not covered

- The features of the vendor's own licence: login and accounts, teams, server-side file storage, shared signing, the
  admin settings, SSO, the paid tiers; anything of its cloud service.
- Tools that need the full image (OCR, conversions through LibreOffice, Ghostscript and qpdf), the PDF text editor,
  the viewer's annotate and redact, automation pipelines, the desktop app, other languages than English.

## Licence

MIT, see [LICENSE](LICENSE).

---

Logo: the Stirling-PDF favicon (`app/core/src/main/resources/static/favicon.svg` of the 3.6.2 release, in the MIT part
of its repository), unmodified.
