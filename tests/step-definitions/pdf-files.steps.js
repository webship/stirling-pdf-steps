/**
 * @file The files of the work area: adding PDF files, the file list, the views of the work area, the file cards and
 * their page counts, the order of the files, and taking back a tool's result.
 */
const { When, Then } = require('@cucumber/cucumber');
const h = require('./pdf-helpers');

/**
 * Add one PDF file, or several (a list with commas or "and"), the way the "Open from computer" button does, and wait
 * until the app has taken them. Files are found in the project's tests/assets/ first (webship-js's
 * resolveAssetFile); this pack ships three-pages.pdf, one-page.pdf, two-pages.pdf, pictures.pdf and not-a-pdf.pdf.
 *
 * Example #1: When I add the PDF file "three-pages.pdf"
 * Example #2: When I add the PDF files "three-pages.pdf, one-page.pdf"
 * Example #3: And we add the PDF files "one-page.pdf and two-pages.pdf"
 * Example #4: When add the PDF file "pictures.pdf"
 * Example #5: Given I add the PDF file "not-a-pdf.pdf"
 */
When(/^(?:I |we )*add the PDF files? "([^"]*)"$/, async function (names) {
  await h.addFiles(this, h.listOf(names));
});

/**
 * The file list (the "PDF Library" at the side of the page) shows a file by its name, or does not.
 *
 * Example #1: Then the file list should show "three-pages.pdf"
 * Example #2: Then the file list should not show "report.pdf"
 * Example #3: And the file list should show "merged_three-pages.pdf"
 * Example #4: Then file list should show "one-page.pdf"
 * Example #5: But the file list should not show "three-pages.pdf"
 */
Then(/^(?:the )*file list should( not)* show "([^"]*)"$/, async function (not, name) {
  await h.ensureApp(this);
  const entry = h.fileList(this).locator(h.sel(this, 'file list name')).filter({ hasText: h.looseName(name) });
  const miss = {
    message: not ? `The file list shows "${name}".` : `The file list does not show "${name}".`,
    found: async () => `the files ${h.quoted(await h.listedFiles(this))}`,
    hint: not ? 'the list keeps the files added in this browser until they are removed.' : 'add it first: When I add the PDF file "…"',
  };
  if (not) await h.gone(this, entry, miss);
  else await h.shown(this, entry, miss, 'step');
});

/**
 * Switch the work area to one of its views: "Viewer" (one file's pages), "Page Editor" or "Active Files" (a card per
 * file, with its page count).
 *
 * Example #1: When I switch to the "Active Files" view
 * Example #2: When I switch to the "Viewer" view
 * Example #3: And we switch to the "Page Editor" view
 * Example #4: When switch to the "Active Files" view
 * Example #5: Given I switch to the "Viewer" view
 */
When(/^(?:I |we )*switch to the "([^"]*)" view$/, async function (name) {
  await h.switchView(this, name);
});

/**
 * A file of the work area has so many pages, as its card in the "Active Files" view says ("PDF file - 3 Pages").
 * The step switches to that view first.
 *
 * Example #1: Then the file "three-pages.pdf" should have 3 pages
 * Example #2: Then the file "one-page.pdf" should have 1 page
 * Example #3: And the file "three-pages_2.pdf" should have 2 pages
 * Example #4: Then file "merged_three-pages.pdf" should have 4 pages
 * Example #5: But the file "three-pages_1.pdf" should have 1 page
 */
Then(/^(?:the )*file "([^"]*)" should have (\d+) pages?$/, async function (name, count) {
  await h.switchView(this, 'Active Files');
  const card = h.fileCard(this, name);
  await h.shown(this, card, {
    message: `The work area shows no file "${name}".`,
    found: async () => `the files ${h.quoted((await h.fileCards(this)).map((c) => c.name))}`,
    hint: 'add it first, or run the tool that makes it: When I add the PDF file "…"',
  }, 'step');
  const wanted = Number(count);
  const pages = card.filter({ hasText: new RegExp(`\\b${wanted} Pages?$`, 'm') });
  await h.shown(this, pages, {
    message: `The file "${name}" does not have ${wanted} page(s).`,
    found: async () => {
      const own = (await h.fileCards(this)).find((c) => h.squeeze(c.name) === h.squeeze(name));
      return own && own.pages !== null ? `its card says ${own.pages} page(s)` : 'its card names no page count yet';
    },
    hint: 'the card counts the pages of the file as it is now; a tool\'s result replaces the file it was made from.',
  }, 'step');
});

/**
 * The files of the "Active Files" view come in this order (a list with commas or "and"): the order a merge joins
 * them in. The step switches to that view first.
 *
 * Example #1: Then the files should come in the order "one-page.pdf, three-pages.pdf"
 * Example #2: Then the files should come in the order "three-pages.pdf, one-page.pdf"
 * Example #3: And the files should come in the order "one-page.pdf and two-pages.pdf"
 * Example #4: Then files should come in the order "three-pages.pdf, two-pages.pdf"
 * Example #5: But the files should come in the order "two-pages.pdf, one-page.pdf"
 */
Then(/^(?:the )*files should come in the order "([^"]*)"$/, async function (list) {
  await h.switchView(this, 'Active Files');
  const wanted = h.listOf(list).map(h.squeeze);
  const cards = this.page.locator(h.sel(this, 'file card'));
  await h.shown(this, cards, {
    message: 'The work area shows no files.',
    hint: 'add them first: When I add the PDF files "…"',
  }, 'step');
  const order = (await h.fileCards(this)).map((c) => h.squeeze(c.name));
  if (order.join('|') !== wanted.join('|')) {
    throw h.failure(this.page, `The files do not come in the order ${h.quoted(h.listOf(list))}.`, {
      found: `the order ${h.quoted((await h.fileCards(this)).map((c) => c.name))}`,
      hint: 'set the order a merge uses first: When I sort the files by "File Name"',
    });
  }
});

/**
 * Sort the files of the open tool (the "Sort Files" step of a merge) by "File Name" or "Date Modified", in
 * ascending order or in descending order, and press "Sort".
 *
 * Example #1: When I sort the files by "File Name"
 * Example #2: When I sort the files by "File Name" in descending order
 * Example #3: And we sort the files by "Date Modified" in ascending order
 * Example #4: When sort the files by "File Name" in ascending order
 * Example #5: Given I sort the files by "Date Modified"
 */
When(/^(?:I |we )*sort the files by "([^"]*)"(?: in (ascending|descending) order)*$/, async function (by, direction) {
  const panel = h.toolPanel(this);
  const select = panel.getByRole('textbox', { name: 'Sort By', exact: true });
  await h.shown(this, select, {
    message: 'The open tool offers no way to sort its files.',
    found: async () => h.toolOffers(this),
    hint: 'choose a tool that joins files first, and add two files: When I choose the "Merge" tool',
  });
  if ((await select.inputValue()) !== by) {
    await h.chooseOption(this.page, select, by, { world: this, name: 'Sort By', type: null });
  }
  const wanted = direction === 'descending' ? 'Descending' : 'Ascending';
  const toggle = panel.getByRole('button', { name: /^(Ascending|Descending)$/ });
  await h.shown(this, toggle, { message: 'The sort offers no direction.', found: async () => h.toolOffers(this) });
  if (h.clean(await toggle.first().getAttribute('aria-label') || await toggle.first().innerText()) !== wanted) {
    await h.clickLocator(this.page, toggle, wanted, { world: this });
    await h.shown(this, panel.getByRole('button', { name: wanted, exact: true }), {
      message: `The sort did not turn to the ${direction} order.`,
      found: async () => h.toolOffers(this),
    });
  }
  await h.clickLocator(this.page, panel.getByRole('button', { name: 'Sort', exact: true }), 'Sort', { world: this });
});

/**
 * Take back the last result of the open tool ("Undo"): the files come back as they were before the run.
 *
 * Example #1: When I undo the result
 * Example #2: And we undo the result
 * Example #3: When undo the result
 * Example #4: Then I undo the result
 * Example #5: Given I undo the result
 */
When(/^(?:I |we )*undo the result$/, async function () {
  const undo = h.toolPanel(this).getByRole('button', { name: 'Undo', exact: true });
  await h.shown(this, undo, {
    message: 'The open tool has no result to undo.',
    found: async () => `the open tool is "${await h.openToolName(this) || 'none'}"`,
    hint: 'run the tool first: When I run the tool',
  });
  await h.clickLocator(this.page, undo, 'Undo', { world: this });
  await h.gone(this, h.review(this), {
    message: 'The result is still shown after "Undo" was pressed.',
    found: async () => `the alerts ${h.quoted(await h.alertTexts(this))}`,
    hint: 'a result can be taken back once, right after the run.',
  });
});
