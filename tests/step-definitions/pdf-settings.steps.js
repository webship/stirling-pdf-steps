/**
 * @file The settings of the app, the ones a person keeps in this browser: opening them from the account menu, their
 * sections, the theme, and the switches (hide unavailable tools, auto-unzip).
 */
const { When, Then } = require('@cucumber/cucumber');
const h = require('./pdf-helpers');

/**
 * Open an item of the account menu (the button at the foot of the side bar): "Settings", "Appearance" or "Keyboard
 * Shortcuts", each a section of the settings page; then wait until the settings show.
 *
 * Example #1: When I open "Settings" from the account menu
 * Example #2: When I open "Appearance" from the account menu
 * Example #3: And we open "Keyboard Shortcuts" from the account menu
 * Example #4: When open "Settings" from the account menu
 * Example #5: Given I open "Appearance" from the account menu
 */
When(/^(?:I |we )*open "([^"]*)" from the account menu$/, async function (item) {
  await h.ensureApp(this);
  const account = this.page.getByRole('button', { name: /- Account$/ });
  await h.shown(this, account, {
    message: 'The page shows no account menu.',
    hint: 'open the app first: Given I am on the PDF tools',
  }, 'page');
  await h.clickLocator(this.page, account, 'the account menu', { world: this });
  const entry = this.page.getByRole('menuitem', { name: item, exact: true });
  await h.shown(this, entry, {
    message: `The account menu has no item "${item}".`,
    found: async () => `the items ${h.quoted(await h.visibleTexts(this.page.getByRole('menuitem')))}`,
    hint: 'name an item as the menu shows it, letter case included.',
  });
  await h.clickLocator(this.page, entry, item, { world: this });
  await h.settingsShown(this);
  await this.smartSettle();
});

/**
 * Open the settings of the app from the account menu, and wait until they show.
 *
 * Example #1: When I open the settings
 * Example #2: And we open the settings
 * Example #3: When open the settings
 * Example #4: Given I open the settings
 * Example #5: Then I open the settings
 */
When(/^(?:I |we )*open the settings$/, async function () {
  await h.ensureApp(this);
  const account = this.page.getByRole('button', { name: /- Account$/ });
  await h.shown(this, account, {
    message: 'The page shows no account menu.',
    hint: 'open the app first: Given I am on the PDF tools',
  }, 'page');
  await h.clickLocator(this.page, account, 'the account menu', { world: this });
  await h.clickLocator(this.page, this.page.getByRole('menuitem', { name: 'Settings', exact: true }), 'Settings', { world: this });
  await h.settingsShown(this);
  await this.smartSettle();
});

/**
 * The settings list a section by its name ("Appearance", "Editor defaults", "Downloads"), or do not.
 *
 * Example #1: Then the settings should list the section "Appearance"
 * Example #2: Then the settings should list the section "Downloads"
 * Example #3: And the settings should not list the section "Teams"
 * Example #4: Then settings should list the section "Editor defaults"
 * Example #5: But the settings should not list the section "Billing"
 */
Then(/^(?:the )*settings should( not)* list the section "([^"]*)"$/, async function (not, name) {
  await h.settingsShown(this);
  const link = h.settingsNav(this).getByRole('link', { name, exact: true });
  const miss = {
    message: not ? `The settings list the section "${name}".` : `The settings do not list the section "${name}".`,
    found: async () => `the sections ${h.quoted(await h.visibleTexts(h.settingsNav(this).getByRole('link')))}`,
    hint: 'this edition has no accounts, so the settings of accounts, teams and the server are not offered.',
  };
  if (not) await h.gone(this, link, miss, 'lookup');
  else await h.shown(this, link, miss);
});

/**
 * Choose the theme of the app in the settings: "Light", "Dark" or "System".
 *
 * Example #1: When I choose the "Dark" theme
 * Example #2: When I choose the "Light" theme
 * Example #3: And we choose the "System" theme
 * Example #4: When choose the "Dark" theme
 * Example #5: Given I choose the "Light" theme
 */
When(/^(?:I |we )*choose the "([^"]*)" theme$/, async function (name) {
  await h.settingsShown(this);
  await h.chooseSegment(this, name, {
    message: `The settings offer no theme "${name}".`,
    hint: 'the themes are "Light", "Dark" and "System"; open them first: When I open "Appearance" from the account menu',
  });
});

/**
 * The app is drawn in its light or its dark colours.
 *
 * Example #1: Then the app should be drawn in dark colours
 * Example #2: Then the app should be drawn in light colours
 * Example #3: And the app should be drawn in dark colours
 * Example #4: Then app should be drawn in light colours
 * Example #5: But the app should be drawn in light colours
 */
Then(/^(?:the )*app should be drawn in (light|dark) colours$/, async function (scheme) {
  const root = this.page.locator(`html[data-mantine-color-scheme="${scheme}"]`);
  await h.shown(this, root, {
    message: `The app is not drawn in ${scheme} colours.`,
    found: async () => `the page's colour scheme is "${await this.page.locator('html').getAttribute('data-mantine-color-scheme')}"`,
    hint: `choose it first: When I choose the "${scheme === 'dark' ? 'Dark' : 'Light'}" theme`,
  }, 'step');
});

/**
 * Turn a switch of the settings on or off by its label ("Hide unavailable tools", "Auto-unzip API responses"), as a
 * person clicks it. The settings are kept in this browser.
 *
 * Example #1: When I turn on "Hide unavailable tools" in the settings
 * Example #2: When I turn off "Auto-unzip API responses" in the settings
 * Example #3: And we turn off "Hide unavailable tools" in the settings
 * Example #4: When turn on "Hide unavailable conversions" in the settings
 * Example #5: Given I turn on "Auto-unzip API responses" in the settings
 */
When(/^(?:I |we )*turn (on|off) "([^"]*)" in the settings$/, async function (state, label) {
  await h.settingsShown(this);
  const toggle = h.settingSwitch(this, label);
  await h.shown(this, toggle, {
    message: `The settings have no switch "${label}".`,
    found: async () => `the switches ${h.quoted(await h.switchLabels(this))}`,
    hint: 'name a switch as the settings show it, letter case included.',
  });
  await h.setChecked(toggle.first(), state === 'on', { timeout: h.waitBudget(this, 'lookup') });
});

/**
 * A switch of the settings is on, or off.
 *
 * Example #1: Then "Hide unavailable tools" should be on in the settings
 * Example #2: Then "Hide unavailable tools" should be off in the settings
 * Example #3: And "Auto-unzip API responses" should be on in the settings
 * Example #4: Then "Hide unavailable conversions" should be off in the settings
 * Example #5: But "Auto-unzip API responses" should be off in the settings
 */
Then(/^"([^"]*)" should be (on|off) in the settings$/, async function (label, state) {
  await h.settingsShown(this);
  const toggle = h.settingSwitch(this, label);
  await h.shown(this, toggle, {
    message: `The settings have no switch "${label}".`,
    found: async () => `the switches ${h.quoted(await h.switchLabels(this))}`,
    hint: 'name a switch as the settings show it, letter case included.',
  });
  const wanted = toggle.and(this.page.locator(state === 'on' ? ':checked' : ':not(:checked)'));
  try {
    await wanted.first().waitFor({ state: 'attached', timeout: h.waitBudget(this, 'lookup') });
  } catch (e) {
    if (!h.isTimeout(e)) throw e;
    throw h.failure(this.page, `"${label}" is not ${state} in the settings.`, {
      found: `it is ${state === 'on' ? 'off' : 'on'}`,
      hint: `set it first: When I turn ${state} "${label}" in the settings`,
    });
  }
});
