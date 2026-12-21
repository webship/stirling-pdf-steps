/**
 * @file The helpers of the PDF tools steps: no step is defined here.
 *
 * Every wait takes its length from webship-js's waitBudget (worldParameters.timeouts, or the WEBSHIP_WAIT_* variables),
 * and a tool's run from this pack's own setting (worldParameters.pdfTools.runWait); every press, pick and type goes
 * through webship-js's own helpers (clickLocator, chooseOption, typeLocator, setChecked, ifShown); every failure goes
 * through failure(), so it says what was looked for, what is there, the page and the next step to try.
 *
 * The app names its parts for a person: the tools are links by their names (a tool this server cannot run is a
 * disabled button of the same name), the search box is the "Super search" combobox, a tool's panel lists its steps
 * (Files, Settings, Review) with fields and buttons by their labels, the views are radios ("Viewer", "Page Editor",
 * "Active Files"), and the settings page is a complementary region named "Settings". The few hooks of
 * tests/selectors/pdf-tools.json (named selectors a project may set to its own) say which part of the page a step is
 * in, and what the app itself says it is doing: the file list's aria-busy while files are added, the run button, the
 * review of a result.
 */
const path = require('path');
const fs = require('fs');
const os = require('os');
const { PDFDocument } = require('pdf-lib');
const {
  waitBudget, clickLocator, chooseOption, typeLocator, setChecked, oneVisible, ifShown, failure, isTimeout, excerpt,
  gotoUrl, resolveUrl, resolveAssetFile, sendRequest, pageTextLocator,
} = require('webship-js/tests/step-definitions/webship');

/** The selector preset of this pack: names a project may set to its own selectors in worldParameters.selectors.css. */
const PRESET_FILE = path.join(__dirname, '..', 'selectors', 'pdf-tools.json');
const PRESET = JSON.parse(fs.readFileSync(PRESET_FILE, 'utf8'));

/**
 * A named selector of the registry, or the preset's.
 *
 * @param {object} world - The cucumber World.
 * @param {string} name - A name of tests/selectors/pdf-tools.json, such as "tool panel".
 * @returns {string}
 */
function sel(world, name) {
  const css = world && world.__selectorsCss && world.__selectorsCss[name];
  return (typeof css === 'string' && css.trim()) ? css : PRESET.css[name];
}

/** The settings of this pack (worldParameters.pdfTools). */
function settings(world) {
  return (world && world.parameters && world.parameters.pdfTools) || {};
}

/**
 * How long a step waits for a tool's run to end, in milliseconds: PDF_TOOLS_RUN_WAIT, then
 * worldParameters.pdfTools.runWait, then the page wait of webship-js. Kept below the step timeout.
 */
function runWait(world) {
  const fromEnv = Number(process.env.PDF_TOOLS_RUN_WAIT);
  if (fromEnv > 0) return fromEnv;
  const fromConfig = Number(settings(world).runWait);
  if (fromConfig > 0) return fromConfig;
  return waitBudget(world, 'page');
}

/** Collapses white space. */
function clean(text) {
  return String(text || '').replace(/[­​]/g, '').replace(/\s+/g, ' ').trim();
}

/** A file name as the page may break it (soft breaks inside the name): every white space and soft break taken out. */
function squeeze(text) {
  return String(text || '').replace(/[\s­​]+/g, '');
}

/** A regular expression that matches a file name whole, with white space or soft breaks anywhere inside it. */
function looseName(name) {
  return new RegExp(`^\\s*${squeeze(name).split('').map((c) => escape(c)).join('[\\s\\u00ad\\u200b]*')}\\s*$`);
}

/** Escapes a text for a regular expression. */
function escape(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** A regular expression that matches a whole text, white space collapsed. */
function wholeText(text) {
  return new RegExp(`^\\s*${escape(String(text).trim()).replace(/\s+/g, '\\s+')}\\s*$`);
}

/** A regular expression that matches a text at the start of a name, as a whole word or words. */
function startsWith(text) {
  return new RegExp(`^\\s*${escape(String(text).trim()).replace(/\s+/g, '\\s+')}(?:\\s|$)`);
}

/** Quotes a list of texts for a message: "a", "b", "c". */
function quoted(list) {
  return list.length ? list.map((t) => `"${excerpt(t, 80)}"`).join(', ') : 'none';
}

/** Splits a list a step names: "a.pdf, b.pdf and c.pdf". */
function listOf(text) {
  return String(text).split(/\s*,\s*|\s+and\s+/).map((t) => t.trim()).filter(Boolean);
}

/** The texts of the visible matches of a locator, white space collapsed, each once. */
async function visibleTexts(locator) {
  const texts = await locator.evaluateAll((els) => els
    .filter((e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden')
    .map((e) => (e.innerText || e.textContent || '').replace(/[­​]/g, '').replace(/\s+/g, ' ').trim())
    .filter(Boolean));
  return [...new Set(texts)];
}

/**
 * Waits for a locator to show, or fails with a message of the step's own.
 *
 * @param {object} world - The cucumber World.
 * @param {import('playwright').Locator} locator - What must show.
 * @param {object} miss - { message, found (a function returning the text), hint }.
 * @param {string|number} [kind] - The wait length: 'lookup' (default), 'step' or 'page', or milliseconds.
 */
async function shown(world, locator, miss, kind = 'lookup') {
  try {
    await locator.first().waitFor({ state: 'visible', timeout: typeof kind === 'number' ? kind : waitBudget(world, kind) });
  } catch (e) {
    if (!isTimeout(e)) throw e;
    throw failure(world.page, miss.message, {
      found: miss.found ? await miss.found() : undefined,
      hint: miss.hint,
    });
  }
}

/**
 * Waits for a locator to be gone (detached or hidden), or fails with a message of the step's own.
 *
 * @param {object} world - The cucumber World.
 * @param {import('playwright').Locator} locator - What must go.
 * @param {object} miss - { message, found, hint }.
 * @param {string} [kind] - The wait length: 'step' (default).
 */
async function gone(world, locator, miss, kind = 'step') {
  try {
    await locator.first().waitFor({ state: 'hidden', timeout: waitBudget(world, kind) });
  } catch (e) {
    if (!isTimeout(e)) throw e;
    throw failure(world.page, miss.message, {
      found: miss.found ? await miss.found() : undefined,
      hint: miss.hint,
    });
  }
}

// ---------------------------------------------------------------------------
// The app and its tools
// ---------------------------------------------------------------------------

/** The panel of the tools list, and of the open tool (the same place of the page). */
function toolPanel(world) {
  return world.page.locator(sel(world, 'tool panel'));
}

/** The search box at the top of the app ("Super search"), which also finds the tools. */
function searchBox(world) {
  return world.page.getByRole('combobox', { name: 'Super search', exact: true });
}

/** A tool of the tools list by its name: the link of a tool the server runs, or the disabled button of one it cannot. */
function toolEntry(world, name) {
  const panel = toolPanel(world);
  return panel.getByRole('link', { name, exact: true }).or(panel.getByRole('button', { name, exact: true, disabled: true }));
}

/** The names of the tools the tools list shows now (the list draws a group's tools once the group is open). */
async function toolNames(world) {
  const panel = toolPanel(world);
  return visibleTexts(panel.getByRole('link').or(panel.getByRole('button', { disabled: true })));
}

/** The tools list is shown (the app's start page or "Back to all tools"). */
async function toolsListShown(world) {
  await shown(world, toolPanel(world).getByRole('link', { name: 'Merge', exact: true })
    .or(toolPanel(world).getByRole('button', { name: 'Back to all tools', exact: true })), {
    message: 'The page shows no list of PDF tools.',
    found: async () => `the page starts with "${excerpt(await world.page.locator('body').innerText(), 80)}"`,
    hint: 'check launchUrl: it is the address of the PDF tools app (its port 8080, or the site in front of it).',
  }, 'page');
}

/**
 * Opens the app at its start page (launchUrl + path, "/" by default) and waits until its tools list is drawn.
 *
 * @param {object} world - The cucumber World.
 * @param {string} [route] - A path of the app, such as "/merge" or "/settings".
 */
async function openApp(world, route = '/') {
  await gotoUrl(world.page, resolveUrl(world.parameters.launchUrl, route));
  await toolsListShown(world);
  await world.smartSettle();
}

/** Opens the app when the page is not on it yet (a scenario's first step may be a tool's). */
async function ensureApp(world) {
  const url = world.page.url();
  if (url && url.startsWith(new URL(world.parameters.launchUrl).origin)) return;
  await openApp(world);
}

/** The open tool's heading: the group the tool panel names after the tool. */
function toolHeading(world, name) {
  return toolPanel(world).getByRole('group', { name, exact: true });
}

/** The name of the open tool, or '' when the tools list is shown. */
async function openToolName(world) {
  const group = toolPanel(world).getByRole('group').first();
  if (!await group.count()) return '';
  return clean(await group.getAttribute('aria-label') || await group.innerText());
}

/**
 * Opens a tool by its name: from the tools list when it shows the tool, else through the search box (the list draws
 * some groups' tools only once they are open, and a search finds every tool).
 *
 * @param {object} world - The cucumber World.
 * @param {string} name - The tool's name as the list shows it ("Merge", "Split", "Rotate", "Compress").
 */
async function openTool(world, name) {
  await ensureApp(world);
  await toolsListShown(world);
  // The panel is drawn (the list or a tool, waited for above): it shows a tool when it offers the way back.
  const back = toolPanel(world).getByRole('button', { name: 'Back to all tools', exact: true });
  if (await back.filter({ visible: true }).count()) {
    if (await toolHeading(world, name).count()) return;
    await clickLocator(world.page, back, 'Back to all tools', { world });
  }
  const entry = toolEntry(world, name);
  const listed = await ifShown(entry, world, async () => {});
  if (listed) {
    const disabled = toolPanel(world).getByRole('button', { name, exact: true, disabled: true });
    if (await disabled.count()) {
      throw failure(world.page, `The tool "${name}" is not available on this server.`, {
        found: 'its entry in the tools list is greyed out',
        hint: `the server lacks what the tool needs; check it with: Then the "${name}" tool should be unavailable`,
      });
    }
    await clickLocator(world.page, toolPanel(world).getByRole('link', { name, exact: true }), name, { world });
  } else {
    await searchTools(world, name);
    await chooseOption(world.page, searchBox(world), startsWith(name), {
      world, name: 'the tool search', type: null, hint: 'name a tool as the tools list shows it, letter case included.',
    }).catch(async (e) => {
      throw failure(world.page, `The tools list has no tool "${name}".`, {
        found: `the tools ${quoted(await toolNames(world))}`,
        hint: 'name a tool as the tools list shows it, letter case included; search for it first: When I search the tools for "…"',
      });
    });
  }
  await shown(world, toolHeading(world, name), {
    message: `The tool "${name}" did not open.`,
    found: async () => `the open tool is "${await openToolName(world) || 'none'}"`,
    hint: 'a tool opens in the panel at the side of the page; check its name in the tools list.',
  }, 'step');
  await world.smartSettle();
}

/** Opens the search box with its "Tools" filter, and types a text into it. */
async function searchTools(world, text) {
  await ensureApp(world);
  const button = toolPanel(world).getByRole('button', { name: 'Search tools', exact: true });
  if (!await ifShown(button, world, async (b) => clickLocator(world.page, b, 'Search tools', { world }))) {
    const back = toolPanel(world).getByRole('button', { name: 'Back to all tools', exact: true });
    await clickLocator(world.page, back, 'Back to all tools', { world });
    await clickLocator(world.page, button, 'Search tools', { world });
  }
  await typeLocator(world.page, searchBox(world), text, { world, name: 'the search box', leave: null });
}

/** The tools the search box offers now: their names (an option's first line). */
async function searchedTools(world) {
  const options = world.page.getByRole('group', { name: 'Tools', exact: true }).getByRole('option');
  const texts = await options.evaluateAll((els) => els
    .filter((e) => e.getClientRects().length > 0)
    .map((e) => (e.firstChild && e.firstChild.textContent ? e.firstChild.textContent : e.innerText.split('\n')[0]).trim()));
  return [...new Set(texts.filter(Boolean))];
}

// ---------------------------------------------------------------------------
// Files
// ---------------------------------------------------------------------------

/** The pack's own PDF files (three-pages.pdf, one-page.pdf, two-pages.pdf, pictures.pdf, not-a-pdf.pdf). */
const PACK_ASSETS = path.join(__dirname, '..', 'assets');

/**
 * A file a step names: found as webship-js's resolveAssetFile finds it (the project's tests/assets/, the project
 * root, webship-js's own files), then among the pack's own PDF files, so the pack's features run in a project as they
 * are. webship-js has no way yet for a pack to add its folder to that lookup (webship/webship-js#799); this falls
 * back only when the project has no file of that name.
 *
 * @param {object} world - The cucumber World.
 * @param {string} name - The file's name, or its path from the project root.
 * @returns {string} The absolute path.
 */
function assetFile(world, name) {
  try {
    return resolveAssetFile(world, name);
  } catch (e) {
    const own = path.join(PACK_ASSETS, String(name).trim());
    if (!path.isAbsolute(String(name).trim()) && fs.existsSync(own) && fs.statSync(own).isFile()) return own;
    throw e;
  }
}

/** The list of the files added in this browser (the "PDF Library" at the side). */
function fileList(world) {
  return world.page.locator(sel(world, 'file list'));
}

/** The names of the files the file list shows. */
async function listedFiles(world) {
  return fileList(world).locator(sel(world, 'file list name')).evaluateAll((els) => els
    .filter((e) => e.getClientRects().length > 0)
    .map((e) => e.textContent.replace(/[\s­​]+/g, '')));
}

/**
 * Adds files to the app, the way the "Open from computer" button does, and waits until the app has taken them all
 * (the file list says it is busy while it stores them).
 *
 * @param {object} world - The cucumber World.
 * @param {string[]} names - File names, found by webship-js's resolveAssetFile (the project's tests/assets/ first).
 */
async function addFiles(world, names) {
  await ensureApp(world);
  const files = names.map((name) => assetFile(world, name));
  const input = world.page.locator(sel(world, 'file input')).first();
  try {
    await input.waitFor({ state: 'attached', timeout: waitBudget(world, 'lookup') });
  } catch (e) {
    if (!isTimeout(e)) throw e;
    throw failure(world.page, 'The page offers no way to add files.', {
      hint: 'open the app first: Given I am on the PDF tools',
    });
  }
  await input.setInputFiles(files);
  const idle = fileList(world).and(world.page.locator('[aria-busy="false"]'));
  await shown(world, idle, {
    message: `The app did not finish taking ${quoted(names)}.`,
    found: async () => `the files ${quoted(await listedFiles(world))}`,
    hint: 'a large file takes longer: set worldParameters.timeouts.page (WEBSHIP_WAIT_PAGE).',
  }, 'page');
  await world.smartSettle();
}

/** The card of a file in the "Active Files" view, by its name. */
function fileCard(world, name) {
  return world.page.locator(sel(world, 'file card')).filter({ has: world.page.getByText(looseName(name)) });
}

/** The names and page counts of the file cards: [{ name, pages }]. */
async function fileCards(world) {
  return world.page.locator(sel(world, 'file card')).evaluateAll((cards) => cards
    .filter((c) => c.getClientRects().length > 0)
    .map((c) => {
      const lines = c.innerText.split('\n').map((l) => l.trim()).filter(Boolean);
      const meta = lines.find((l) => / - \d+ Pages?$/.test(l)) || '';
      const pages = (meta.match(/(\d+) Pages?$/) || [])[1];
      return { name: lines.filter((l) => !/^v\d+$/.test(l) && l !== meta && !/^Page \d+ of \d+$/.test(l)).pop() || '', pages: pages ? Number(pages) : null };
    }));
}

/**
 * Chooses a segment of a segmented choice by its label (the views of the work area, the theme of the settings): the
 * radio of a segment is drawn hidden under its label, so a person reads and clicks the label. Then waits until the
 * segment's radio is the checked one.
 *
 * @param {object} world - The cucumber World.
 * @param {string} name - The segment's label.
 * @param {object} miss - { message, hint } when no segment has that label.
 */
async function chooseSegment(world, name, miss) {
  const label = world.page.locator(sel(world, 'segment label'), { hasText: wholeText(name) });
  await shown(world, label, {
    message: miss.message,
    found: async () => `the choices ${quoted(await visibleTexts(world.page.locator(sel(world, 'segment label'))))}`,
    hint: miss.hint,
  });
  const radio = world.page.getByRole('radio', { name, exact: true });
  if (await radio.first().isChecked()) return;
  await clickLocator(world.page, label, name, { world });
  try {
    await radio.and(world.page.locator(':checked')).first().waitFor({ state: 'attached', timeout: waitBudget(world, 'lookup') });
  } catch (e) {
    if (!isTimeout(e)) throw e;
    throw failure(world.page, `"${name}" was clicked but is not chosen.`, { hint: 'a choice may wait for the page to finish its work; try again once it has.' });
  }
  await world.smartSettle();
}

/** Switches the work area to a view by its label: "Viewer", "Page Editor" or "Active Files". */
async function switchView(world, name) {
  await chooseSegment(world, name, {
    message: `The page offers no view "${name}".`,
    hint: 'add a file first (the views show once a file is open): When I add the PDF file "…"',
  });
}

// ---------------------------------------------------------------------------
// A tool's run
// ---------------------------------------------------------------------------

/** The run button of the open tool. */
function runButton(world) {
  return toolPanel(world).locator(sel(world, 'run button'));
}

/** The review of a tool's result. */
function review(world) {
  return world.page.locator(sel(world, 'review'));
}

/** A message the app raises (a failed run, a file it cannot read). */
function alerts(world) {
  return world.page.getByRole('alert');
}

/** The texts of the app's messages shown now. */
async function alertTexts(world) {
  return visibleTexts(alerts(world));
}

/** The labels of the fields, buttons and choices of the open tool, for a message. */
async function toolOffers(world) {
  const panel = toolPanel(world);
  const buttons = await visibleTexts(panel.getByRole('button'));
  const fields = await panel.locator('input:visible, textarea:visible').evaluateAll((els) => els.map((e) => {
    const label = e.labels && e.labels[0] ? e.labels[0].textContent : (e.getAttribute('aria-label') || e.placeholder || '');
    return label.replace(/\s+/g, ' ').trim();
  }).filter(Boolean));
  return `the fields ${quoted([...new Set(fields)])} and the buttons ${quoted(buttons)}`;
}

/**
 * A field of the open tool by its label, whole or as its start (a label may end with a colon or carry a help text),
 * then by its placeholder.
 */
function toolField(world, label) {
  const panel = toolPanel(world);
  const name = label.replace(/:$/, '');
  return panel.getByRole('textbox', { name: label, exact: true })
    .or(panel.getByRole('textbox', { name: new RegExp(`^${escape(name)}:?(?:\\s|$)`) }))
    .or(panel.getByRole('spinbutton', { name: new RegExp(`^${escape(name)}:?(?:\\s|$)`) }))
    .or(panel.getByPlaceholder(label, { exact: true }));
}

/**
 * Presses the run button of the open tool, then waits until the tool shows its result or the app raises a message.
 * The outcome is kept on the World (pdfTools.run): { ok, message }.
 *
 * @param {object} world - The cucumber World.
 */
async function runTool(world) {
  const button = runButton(world);
  await shown(world, button, {
    message: 'No tool is open: the page shows no run button.',
    found: async () => `the open tool is "${await openToolName(world) || 'none'}"`,
    hint: 'open a tool first: When I choose the "Merge" tool',
  });
  try {
    await button.and(world.page.locator(':enabled')).first().waitFor({ state: 'visible', timeout: waitBudget(world, 'step') });
  } catch (e) {
    if (!isTimeout(e)) throw e;
    throw failure(world.page, `The tool "${await openToolName(world)}" is not ready to run: its button "${clean(await button.first().innerText())}" stays disabled.`, {
      found: await toolOffers(world),
      hint: 'add the files it needs and set its options first: When I add the PDF file "…", When I choose "…" in the tool',
    });
  }
  const before = await alertTexts(world);
  await clickLocator(world.page, button, clean(await button.first().innerText()), { world });
  const newAlert = alerts(world).filter({ hasNotText: before.length ? new RegExp(before.map(escape).join('|')) : /$^/ });
  try {
    await review(world).or(newAlert).first().waitFor({ state: 'visible', timeout: runWait(world) });
  } catch (e) {
    if (!isTimeout(e)) throw e;
    throw failure(world.page, `The tool "${await openToolName(world)}" ran for ${Math.round(runWait(world) / 1000)} s and showed neither a result nor a message.`, {
      found: `the button reads "${clean(await button.first().innerText().catch(() => ''))}"`,
      hint: 'a large file takes longer: set worldParameters.pdfTools.runWait (PDF_TOOLS_RUN_WAIT).',
    });
  }
  const ok = await review(world).first().isVisible();
  world.pdfTools = { run: { ok, message: ok ? '' : (await visibleTexts(newAlert)).join(' | ') } };
  await world.smartSettle();
}

/** The names of the results the review shows: the shown one first, then the count ("1 of 2"). */
async function reviewState(world) {
  const box = review(world).first();
  const lines = (await box.innerText()).split('\n').map((l) => clean(l)).filter(Boolean);
  const counter = await toolPanel(world).getByText(/^\d+ of \d+$/).first().innerText().catch(() => '');
  const total = counter ? Number(counter.split(' of ')[1]) : 1;
  return { name: lines[0] || '', total };
}

// ---------------------------------------------------------------------------
// The downloaded result
// ---------------------------------------------------------------------------

/** The folder a downloaded result is kept in (one per process, as webship-js keeps its downloads). */
function downloadDir() {
  const dir = path.join(os.tmpdir(), `webship-dl-${process.pid}`);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/**
 * Presses the open tool's "Download" button and keeps the file the browser receives where webship-js's own download
 * steps read it (this._lastDownload: { path, filename, content }).
 *
 * @param {object} world - The cucumber World.
 */
async function downloadResult(world) {
  const button = toolPanel(world).getByRole('button', { name: 'Download', exact: true });
  await shown(world, button, {
    message: 'The tool offers no result to download.',
    found: async () => {
      const run = world.pdfTools && world.pdfTools.run;
      if (run && !run.ok) return `the run ended with the message "${run.message}"`;
      return `the open tool is "${await openToolName(world) || 'none'}"`;
    },
    hint: 'run the tool first: When I run the tool',
  });
  let download;
  try {
    [download] = await Promise.all([
      world.page.waitForEvent('download', { timeout: waitBudget(world, 'step') }),
      clickLocator(world.page, button, 'Download', { world }),
    ]);
  } catch (e) {
    if (!isTimeout(e)) throw e;
    throw failure(world.page, 'The browser received no file after "Download" was pressed.', {
      hint: 'the result may still be on its way; run the tool again, or set worldParameters.timeouts.step (WEBSHIP_WAIT_STEP).',
    });
  }
  const filename = download.suggestedFilename();
  const file = path.join(downloadDir(), filename);
  await download.saveAs(file);
  world._lastDownload = { path: file, filename, content: fs.readFileSync(file) };
}

/** The downloaded file, read as a PDF: { doc, filename, size }, or a failure that says what came instead. */
async function downloadedPdf(world) {
  const last = world._lastDownload;
  if (!last) {
    throw failure(world.page, 'No file has been downloaded in this scenario.', { hint: 'download it first: When I download the result' });
  }
  try {
    const doc = await PDFDocument.load(last.content, { updateMetadata: false, ignoreEncryption: true });
    return { doc, filename: last.filename, size: last.content.length };
  } catch (e) {
    throw failure(world.page, `The downloaded file "${last.filename}" is not a PDF document.`, {
      found: `${last.content.length} bytes starting with "${excerpt(last.content.subarray(0, 40).toString('latin1'), 40)}"`,
      hint: 'a tool that makes several files sends a zip archive; check it with: Then the downloaded file should be a zip archive containing the following files named:',
    });
  }
}

/** One page of the downloaded PDF (counted from 1), or a failure that names the page count. */
function pdfPage(world, pdf, number) {
  const count = pdf.doc.getPageCount();
  if (number < 1 || number > count) {
    throw failure(world.page, `The downloaded PDF "${pdf.filename}" has no page ${number}.`, {
      found: `${count} page(s)`,
      hint: `count its pages first: Then the downloaded PDF should have ${count} pages`,
    });
  }
  return pdf.doc.getPage(number - 1);
}

/** A page's turn and size, for a message: "90°, 595 x 842". */
function describePage(page) {
  const { width, height } = page.getSize();
  return `${page.getRotation().angle}°, ${Math.round(width)} x ${Math.round(height)}`;
}

// ---------------------------------------------------------------------------
// The settings
// ---------------------------------------------------------------------------

/** The settings page (its side list of sections is a region named "Settings"). */
function settingsNav(world) {
  return world.page.getByRole('complementary', { name: 'Settings', exact: true });
}

/** The settings page is shown. */
async function settingsShown(world) {
  await shown(world, settingsNav(world), {
    message: 'The settings did not open.',
    found: async () => `the page starts with "${excerpt(await world.page.locator('body').innerText(), 80)}"`,
    hint: 'open them first: When I open the settings',
  }, 'step');
}

/** A switch of the settings by its label: the switch whose name starts with the label (it carries its help text too). */
function settingSwitch(world, label) {
  return world.page.getByRole('switch', { name: startsWith(label) });
}

/** The labels of the switches the settings show, for a message. */
async function switchLabels(world) {
  const names = await world.page.getByRole('switch').evaluateAll((els) => els
    .map((e) => {
      const id = e.getAttribute('id');
      const label = id ? document.querySelector(`label[for="${id}"]`) : null;
      return (label ? label.textContent : e.getAttribute('aria-label') || '').trim();
    }).filter(Boolean));
  return [...new Set(names)];
}

// ---------------------------------------------------------------------------
// The server's API
// ---------------------------------------------------------------------------

/**
 * Reads a path of the server's API (under /api) as JSON.
 *
 * @param {object} world - The cucumber World.
 * @param {string} apiPath - Such as "/v1/info/status".
 * @returns {Promise<*>}
 */
async function api(world, apiPath) {
  const url = resolveUrl(world.parameters.launchUrl, `/api${apiPath}`);
  const answer = await sendRequest(world, { method: 'GET', url });
  if (answer.status !== 200) {
    throw failure(world.page, `The server's API answered GET /api${apiPath} with the status ${answer.status}.`, {
      hint: 'check launchUrl: it is the address of the PDF tools app (its port 8080, or the site in front of it).',
    });
  }
  return answer.data;
}

module.exports = {
  // webship-js
  waitBudget, clickLocator, chooseOption, typeLocator, setChecked, oneVisible, ifShown, failure, isTimeout, excerpt,
  gotoUrl, resolveUrl, resolveAssetFile, pageTextLocator,
  // this pack
  PRESET, sel, settings, runWait, clean, squeeze, looseName, escape, wholeText, startsWith, quoted, listOf, visibleTexts, shown, PACK_ASSETS, assetFile,
  gone, toolPanel, searchBox, toolEntry, toolNames, toolsListShown, openApp, ensureApp, toolHeading, openToolName,
  openTool, chooseSegment, searchTools, searchedTools, fileList, listedFiles, addFiles, fileCard, fileCards, switchView, runButton,
  review, alerts, alertTexts, toolOffers, toolField, runTool, reviewState, downloadDir, downloadResult, downloadedPdf,
  pdfPage, describePage, settingsNav, settingsShown, settingSwitch, switchLabels, api,
};
