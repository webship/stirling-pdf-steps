/**
 * @file The app and its tools list: opening the app, choosing a tool from the list or the search, the tools the list
 * and the search offer, and the tools this server cannot run.
 */
const { Given, When, Then } = require('@cucumber/cucumber');
const h = require('./pdf-helpers');

/**
 * Open the PDF tools app at its start page (launchUrl) and wait until its tools list is drawn.
 *
 * Example #1: Given I am on the PDF tools
 * Example #2: When I open the PDF tools
 * Example #3: And we open the PDF tools
 * Example #4: Given am on the PDF tools
 * Example #5: When open the PDF tools
 */
Given(/^(?:I |we )*(?:am on|open) the PDF tools$/, async function () {
  await h.openApp(this);
});

/**
 * Choose a tool by its name, as the tools list shows it: from the list, or through the search when the list does not
 * show it; then wait until the tool's panel is open. A tool this server cannot run fails with that reason.
 *
 * Example #1: When I choose the "Merge" tool
 * Example #2: When I choose the "Split" tool
 * Example #3: And we choose the "Rotate" tool
 * Example #4: When I open the "Compress" tool
 * Example #5: Given I choose the "Add Page Numbers" tool
 */
When(/^(?:I |we )*(?:choose|open) the "([^"]*)" tool$/, async function (name) {
  await h.openTool(this, name);
});

/**
 * The tool named so is open in the side panel (its name heads the panel), or is not.
 *
 * Example #1: Then the "Merge" tool should be open
 * Example #2: Then the "Split" tool should not be open
 * Example #3: And the "Rotate" tool should be open
 * Example #4: Then "Compress" tool should be open
 * Example #5: But the "Merge" tool should not be open
 */
Then(/^(?:the )*"([^"]*)" tool should( not)* be open$/, async function (name, not) {
  await h.toolsListShown(this);
  const miss = {
    message: not ? `The tool "${name}" is open.` : `The tool "${name}" is not open.`,
    found: async () => `the open tool is "${await h.openToolName(this) || 'none'}"`,
    hint: not ? 'go back to the list first: When I go back to all tools' : `choose it first: When I choose the "${name}" tool`,
  };
  if (not) await h.gone(this, h.toolHeading(this, name), miss);
  else await h.shown(this, h.toolHeading(this, name), miss, 'step');
});

/**
 * Leave the open tool for the list of all tools ("Back to all tools").
 *
 * Example #1: When I go back to all tools
 * Example #2: And we go back to all tools
 * Example #3: When go back to all tools
 * Example #4: Then I go back to all tools
 * Example #5: Given I go back to all tools
 */
When(/^(?:I |we )*go back to all tools$/, async function () {
  const back = h.toolPanel(this).getByRole('button', { name: 'Back to all tools', exact: true });
  await h.shown(this, back, {
    message: 'No tool is open: the page offers no way back to all tools.',
    found: async () => `the tools ${h.quoted((await h.toolNames(this)).slice(0, 8))}`,
    hint: 'choose a tool first: When I choose the "Merge" tool',
  });
  await h.clickLocator(this.page, back, 'Back to all tools', { world: this });
  await h.shown(this, h.toolPanel(this).getByRole('button', { name: 'Search tools', exact: true }), {
    message: 'The list of all tools did not come back.',
    found: async () => `the open tool is "${await h.openToolName(this) || 'none'}"`,
    hint: 'close the tool from its panel, or open the app again: Given I am on the PDF tools',
  }, 'step');
});

/**
 * The tools list offers a tool by its name (as a tool to choose, or greyed out when this server cannot run it), or
 * does not. The list draws some groups' tools only once the group is open; the search finds every tool.
 *
 * Example #1: Then the tools list should offer "Merge"
 * Example #2: Then the tools list should offer "Rotate"
 * Example #3: And the tools list should not offer "Recognize Text (OCR)"
 * Example #4: Then tools list should offer "Compress"
 * Example #5: But the tools list should not offer "Print to Fax"
 */
Then(/^(?:the )*tools list should( not)* offer "([^"]*)"$/, async function (not, name) {
  await h.ensureApp(this);
  await h.toolsListShown(this);
  const entry = h.toolEntry(this, name);
  const miss = {
    message: not ? `The tools list offers "${name}".` : `The tools list does not offer "${name}".`,
    found: async () => `the tools ${h.quoted(await h.toolNames(this))}`,
    hint: not
      ? 'a tool this server cannot run is shown greyed out, unless the setting "Hide unavailable tools" is on.'
      : 'name a tool as the list shows it, letter case included; go back to the list first: When I go back to all tools',
  };
  if (not) await h.gone(this, entry, miss);
  else await h.shown(this, entry, miss);
});

/**
 * A tool of the list can be chosen on this server (it is a link), or is greyed out because the server lacks what it
 * needs (an OCR engine, a converter).
 *
 * Example #1: Then the "Merge" tool should be available
 * Example #2: Then the "Recognize Text (OCR)" tool should be unavailable
 * Example #3: And the "Split" tool should be available
 * Example #4: Then "Auto Rotate" tool should be unavailable
 * Example #5: But the "Compress" tool should be available
 */
Then(/^(?:the )*"([^"]*)" tool should be (available|unavailable)$/, async function (name, state) {
  await h.ensureApp(this);
  await h.toolsListShown(this);
  const panel = h.toolPanel(this);
  await h.shown(this, h.toolEntry(this, name), {
    message: `The tools list does not offer "${name}".`,
    found: async () => `the tools ${h.quoted(await h.toolNames(this))}`,
    hint: 'name a tool as the list shows it; the setting "Hide unavailable tools" takes unavailable tools out of the list.',
  });
  const available = await panel.getByRole('link', { name, exact: true }).filter({ visible: true }).count() > 0;
  if (available !== (state === 'available')) {
    throw h.failure(this.page, `The tool "${name}" is ${available ? 'available' : 'unavailable'}, not ${state}.`, {
      found: available ? 'its entry is a link to the tool' : 'its entry is greyed out',
      hint: 'the server offers a tool when it has what the tool needs; read the operations it offers: Then the server should offer the operation "…"',
    });
  }
});

/**
 * Search the tools: open the search box with its "Tools" filter and type a text, as a person looks a tool up.
 *
 * Example #1: When I search the tools for "rotate"
 * Example #2: When I search the tools for "merge"
 * Example #3: And we search the tools for "compr"
 * Example #4: When search the tools for "page numbers"
 * Example #5: Given I search the tools for "split"
 */
When(/^(?:I |we )*search the tools for "([^"]*)"$/, async function (text) {
  await h.searchTools(this, text);
});

/**
 * The search box offers a tool by its name among its results, or does not.
 *
 * Example #1: Then the tool search should offer "Rotate"
 * Example #2: Then the tool search should not offer "Merge"
 * Example #3: And the tool search should offer "Auto Rotate"
 * Example #4: Then tool search should offer "Compress"
 * Example #5: But the tool search should not offer "Split"
 */
Then(/^(?:the )*tool search should( not)* offer "([^"]*)"$/, async function (not, name) {
  const option = this.page.getByRole('group', { name: 'Tools', exact: true }).getByRole('option', { name: h.startsWith(name) });
  const miss = {
    message: not ? `The tool search offers "${name}".` : `The tool search does not offer "${name}".`,
    found: async () => `the tools found ${h.quoted(await h.searchedTools(this))}`,
    hint: 'search first: When I search the tools for "…"',
  };
  if (not) await h.gone(this, option, miss);
  else await h.shown(this, option, miss, 'step');
});

/**
 * Choose a tool among the results of the search box, and wait until its panel is open.
 *
 * Example #1: When I choose "Rotate" from the tool search
 * Example #2: When I choose "Merge" from the tool search
 * Example #3: And we choose "Compress" from the tool search
 * Example #4: When choose "Split" from the tool search
 * Example #5: Given I choose "Add Page Numbers" from the tool search
 */
When(/^(?:I |we )*choose "([^"]*)" from the tool search$/, async function (name) {
  await h.chooseOption(this.page, h.searchBox(this), h.startsWith(name), {
    world: this, name: 'the tool search', type: null,
    hint: 'search first: When I search the tools for "…"; name a tool as the results show it.',
  });
  await h.shown(this, h.toolHeading(this, name), {
    message: `The tool "${name}" did not open.`,
    found: async () => `the open tool is "${await h.openToolName(this) || 'none'}"`,
    hint: 'a result of the search opens its tool in the side panel.',
  }, 'step');
  await this.smartSettle();
});
