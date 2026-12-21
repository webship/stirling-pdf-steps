/**
 * @file A tool's options and its run: choosing a method or an option, filling a field, ticking a box, pressing a
 * button of the tool, running it, and what it shows after: its result, how many results, their names, or the message
 * it raised.
 */
const { When, Then } = require('@cucumber/cucumber');
const h = require('./pdf-helpers');

/**
 * Choose an option of the open tool by its label: a choice of a group ("File Size" of "Compression Method") or a
 * method card ("Page Numbers", "Page Count", "File Size" of a split).
 *
 * Example #1: When I choose "Page Numbers" in the tool
 * Example #2: When I choose "File Size" in the tool
 * Example #3: And we choose "Page Count" in the tool
 * Example #4: When choose "Quality" in the tool
 * Example #5: Given I choose "Document Count" in the tool
 */
When(/^(?:I |we )*choose "([^"]*)" in the tool$/, async function (label) {
  const panel = h.toolPanel(this);
  const radio = panel.getByRole('radio', { name: label, exact: true });
  const card = panel.getByText(label, { exact: true });
  await h.shown(this, radio.or(card), {
    message: `The open tool offers no choice "${label}".`,
    found: async () => `the choices ${h.quoted(await h.visibleTexts(panel.getByRole('radio').or(panel.locator('p'))))}`,
    hint: 'name a choice as the tool shows it, letter case included; add a file first: the options show once the tool has a file.',
  });
  if (await radio.count()) {
    await h.setChecked(radio.first(), true, { timeout: h.waitBudget(this, 'lookup') });
  } else {
    await h.clickLocator(this.page, card, label, { world: this });
  }
  await this.smartSettle();
});

/**
 * Fill in a field of the open tool by its label (whole, or as its start: a label may end with a colon) or its
 * placeholder, typing as a person does, and leave it.
 *
 * Example #1: When I fill in "Enter pages to split on" in the tool with "1"
 * Example #2: When I fill in "Quality Adjustment" in the tool with "9"
 * Example #3: And we fill in "Enter pages to split on:" in the tool with "1,2"
 * Example #4: When fill in "Quality Adjustment" in the tool with "1"
 * Example #5: Given I fill in "Enter pages to split on" in the tool with "2n"
 */
When(/^(?:I |we )*fill in "([^"]*)" in the tool with "([^"]*)"$/, async function (label, value) {
  const field = h.toolField(this, label);
  await h.shown(this, field, {
    message: `The open tool has no field "${label}".`,
    found: async () => h.toolOffers(this),
    hint: 'some fields show only after a choice: When I choose "Page Numbers" in the tool',
  });
  await h.typeLocator(this.page, field, value, { world: this, name: label, leave: 'Tab' });
  await this.smartSettle();
});

/**
 * Tick or clear a box of the open tool by its label ("Add a bookmark for each file", "Apply Grayscale for
 * Compression"), as a person clicks it.
 *
 * Example #1: When I tick "Add a bookmark for each file" in the tool
 * Example #2: When I clear "Add a bookmark for each file" in the tool
 * Example #3: And we tick "Apply Grayscale for Compression" in the tool
 * Example #4: When tick "Linearize PDF for fast web viewing" in the tool
 * Example #5: Given I clear "Apply Grayscale for Compression" in the tool
 */
When(/^(?:I |we )*(tick|clear) "([^"]*)" in the tool$/, async function (action, label) {
  const box = h.toolPanel(this).getByRole('checkbox', { name: label, exact: true });
  await h.shown(this, box, {
    message: `The open tool has no box "${label}".`,
    found: async () => `the boxes ${h.quoted(await h.visibleTexts(h.toolPanel(this).locator('label')))}`,
    hint: 'name a box as the tool shows it, letter case included.',
  });
  await h.setChecked(box.first(), action === 'tick', { timeout: h.waitBudget(this, 'lookup') });
});

/**
 * A box of the open tool is ticked, or is not.
 *
 * Example #1: Then "Add a bookmark for each file" should be ticked in the tool
 * Example #2: Then "Apply Grayscale for Compression" should not be ticked in the tool
 * Example #3: And "Add a bookmark for each file" should not be ticked in the tool
 * Example #4: Then "Linearize PDF for fast web viewing" should be ticked in the tool
 * Example #5: But "Add a contents page listing each file" should not be ticked in the tool
 */
Then(/^"([^"]*)" should( not)* be ticked in the tool$/, async function (label, not) {
  const box = h.toolPanel(this).getByRole('checkbox', { name: label, exact: true });
  await h.shown(this, box, {
    message: `The open tool has no box "${label}".`,
    found: async () => `the boxes ${h.quoted(await h.visibleTexts(h.toolPanel(this).locator('label')))}`,
  });
  const wanted = box.and(this.page.locator(not ? ':not(:checked)' : ':checked'));
  try {
    await wanted.first().waitFor({ state: 'attached', timeout: h.waitBudget(this, 'lookup') });
  } catch (e) {
    if (!h.isTimeout(e)) throw e;
    throw h.failure(this.page, not ? `"${label}" is ticked in the tool.` : `"${label}" is not ticked in the tool.`, {
      hint: `set it first: When I ${not ? 'clear' : 'tick'} "${label}" in the tool`,
    });
  }
});

/**
 * Press a button of the open tool by its label ("Rotate Clockwise", "Rotate Counterclockwise"), as a person clicks it.
 *
 * Example #1: When I press "Rotate Clockwise" in the tool
 * Example #2: When I press "Rotate Counterclockwise" in the tool
 * Example #3: And we press "Rotate Clockwise" in the tool
 * Example #4: When press "Sort" in the tool
 * Example #5: Given I press "Rotate Clockwise" in the tool
 */
When(/^(?:I |we )*press "([^"]*)" in the tool$/, async function (label) {
  const button = h.toolPanel(this).getByRole('button', { name: label, exact: true });
  await h.shown(this, button, {
    message: `The open tool has no button "${label}".`,
    found: async () => h.toolOffers(this),
    hint: 'name a button as the tool shows it, letter case included; add a file first: the options show once the tool has a file.',
  });
  await h.clickLocator(this.page, button, label, { world: this });
});

/**
 * The run button of the open tool can be pressed (the tool has what it needs), or cannot.
 *
 * Example #1: Then the tool should be ready to run
 * Example #2: Then the tool should not be ready to run
 * Example #3: And the tool should be ready to run
 * Example #4: Then tool should be ready to run
 * Example #5: But the tool should not be ready to run
 */
Then(/^(?:the )*tool should( not)* be ready to run$/, async function (not) {
  const button = h.runButton(this);
  await h.shown(this, button, {
    message: 'No tool is open: the page shows no run button.',
    hint: 'open a tool first: When I choose the "Merge" tool',
  });
  const wanted = button.and(this.page.locator(not ? ':disabled' : ':enabled'));
  await h.shown(this, wanted, {
    message: not ? 'The tool is ready to run.' : 'The tool is not ready to run.',
    found: async () => `its button "${h.clean(await button.first().innerText())}" is ${not ? 'enabled' : 'disabled'}`,
    hint: not ? 'a tool is ready once it has its files and its options.' : 'add the files it needs and set its options first: When I choose "Page Numbers" in the tool',
  });
});

/**
 * The run button of the open tool reads a text ("Merge (2 files)", "Apply Rotation", "Split").
 *
 * Example #1: Then the run button should read "Merge (2 files)"
 * Example #2: Then the run button should read "Apply Rotation"
 * Example #3: And the run button should read "Compress"
 * Example #4: Then run button should read "Split"
 * Example #5: But the run button should read "Merge (3 files)"
 */
Then(/^(?:the )*run button should read "([^"]*)"$/, async function (text) {
  const button = h.runButton(this);
  await h.shown(this, button, {
    message: 'No tool is open: the page shows no run button.',
    hint: 'open a tool first: When I choose the "Merge" tool',
  });
  await h.shown(this, button.filter({ hasText: h.wholeText(text) }), {
    message: `The run button does not read "${text}".`,
    found: async () => `it reads "${h.clean(await button.first().innerText())}"`,
    hint: 'the button counts the files the tool works on; add them first: When I add the PDF files "…"',
  });
});

/**
 * Run the open tool (its run button) and wait until it shows its result or the app raises a message; the length of
 * the wait is worldParameters.pdfTools.runWait. A message does not fail this step: the next step says what is wanted
 * (the result, or the message).
 *
 * Example #1: When I run the tool
 * Example #2: And we run the tool
 * Example #3: When run the tool
 * Example #4: Then I run the tool
 * Example #5: Given I run the tool
 */
When(/^(?:I |we )*run the tool$/, async function () {
  await h.runTool(this);
});

/**
 * The open tool shows the result of its run (its "Review" step), or does not.
 *
 * Example #1: Then the tool should show its result
 * Example #2: Then the tool should not show a result
 * Example #3: And the tool should show its result
 * Example #4: Then tool should show its result
 * Example #5: But the tool should not show a result
 */
Then(/^(?:the )*tool should( not)* show (?:its|a) result$/, async function (not) {
  const run = this.pdfTools && this.pdfTools.run;
  const miss = {
    message: not ? 'The tool shows a result.' : 'The tool shows no result.',
    found: async () => {
      if (run && !run.ok) return `the run ended with the message "${run.message}"`;
      return `the open tool is "${await h.openToolName(this) || 'none'}"`;
    },
    hint: not ? 'take it back first: When I undo the result' : 'run the tool first: When I run the tool',
  };
  if (not) await h.gone(this, h.review(this), miss);
  else await h.shown(this, h.review(this), miss);
});

/**
 * The open tool made so many files (a split makes one per part; the review counts them: "1 of 2").
 *
 * Example #1: Then the tool should show 2 results
 * Example #2: Then the tool should show 1 result
 * Example #3: And the tool should show 3 results
 * Example #4: Then tool should show 2 results
 * Example #5: But the tool should show 1 result
 */
Then(/^(?:the )*tool should show (\d+) results?$/, async function (count) {
  await h.shown(this, h.review(this), {
    message: 'The tool shows no result.',
    hint: 'run the tool first: When I run the tool',
  });
  const wanted = Number(count);
  const counter = h.toolPanel(this).getByText(new RegExp(`^\\d+ of ${wanted}$`));
  if (wanted === 1) {
    const { total } = await h.reviewState(this);
    if (total === 1) return;
  } else {
    try {
      await counter.first().waitFor({ state: 'visible', timeout: h.waitBudget(this, 'lookup') });
      return;
    } catch (e) {
      if (!h.isTimeout(e)) throw e;
    }
  }
  const { total } = await h.reviewState(this);
  throw h.failure(this.page, `The tool does not show ${wanted} result(s).`, {
    found: `${total} result(s)`,
    hint: 'a tool that makes several files counts them in its review ("1 of 2").',
  });
});

/**
 * The result the review shows is named so ("merged_three-pages.pdf", "three-pages_1.pdf").
 *
 * Example #1: Then the result should be named "merged_three-pages.pdf"
 * Example #2: Then the result should be named "three-pages_1.pdf"
 * Example #3: And the result should be named "three-pages.pdf"
 * Example #4: Then result should be named "pictures.pdf"
 * Example #5: But the result should be named "one-page.pdf"
 */
Then(/^(?:the )*result should be named "([^"]*)"$/, async function (name) {
  await h.shown(this, h.review(this), {
    message: 'The tool shows no result.',
    hint: 'run the tool first: When I run the tool',
  });
  await h.shown(this, h.review(this).getByText(h.looseName(name)), {
    message: `The result is not named "${name}".`,
    found: async () => `it is named "${(await h.reviewState(this)).name}"`,
    hint: 'a tool names its result after the file it was made from.',
  });
});

/**
 * The app raised a message that holds a text (a failed run, a file it cannot read), or did not.
 *
 * Example #1: Then the tool should report "damaged"
 * Example #2: Then the tool should not report "damaged"
 * Example #3: And the tool should report "This PDF is damaged and can't be opened."
 * Example #4: Then tool should report "can't be opened"
 * Example #5: But the tool should not report "error"
 */
Then(/^(?:the )*tool should( not)* report "([^"]*)"$/, async function (not, text) {
  const message = h.alerts(this).filter({ hasText: text });
  const miss = {
    message: not ? `The app reports "${text}".` : `The app does not report "${text}".`,
    found: async () => `the messages ${h.quoted(await h.alertTexts(this))}`,
    hint: not ? 'the message stays until it is closed or the page changes.' : 'run the tool first: When I run the tool',
  };
  if (not) await h.gone(this, message, miss, 'lookup');
  else await h.shown(this, message, miss, 'step');
});
