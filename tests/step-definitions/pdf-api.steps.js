/**
 * @file The server's own API, read only: its status and release, and the operations it offers (an operation it does
 * not offer is one whose tool the app shows greyed out).
 */
const { Then } = require('@cucumber/cucumber');
const h = require('./pdf-helpers');

/**
 * The server reports a status (GET /api/v1/info/status): "UP" when it serves.
 *
 * Example #1: Then the server should report the status "UP"
 * Example #2: Then the server should report the status "DOWN"
 * Example #3: And the server should report the status "UP"
 * Example #4: Then server should report the status "UP"
 * Example #5: But the server should report the status "UP"
 */
Then(/^(?:the )*server should report the status "([^"]*)"$/, async function (status) {
  const data = await h.api(this, '/v1/info/status');
  if (String(data && data.status) !== status) {
    throw h.failure(this.page, `The server does not report the status "${status}".`, {
      found: `the status "${data && data.status}"`,
      hint: 'the status comes from GET /api/v1/info/status.',
    });
  }
});

/**
 * The server runs a release (GET /api/v1/info/status): the whole version ("3.6.2"), or its start ("3.6", "3").
 *
 * Example #1: Then the server should run the release "3.6.2"
 * Example #2: Then the server should run the release "3.6"
 * Example #3: And the server should run the release "3"
 * Example #4: Then server should run the release "3.6.2"
 * Example #5: But the server should run the release "4"
 */
Then(/^(?:the )*server should run the release "([^"]*)"$/, async function (release) {
  const data = await h.api(this, '/v1/info/status');
  const version = String((data && data.version) || '');
  if (version !== release && !version.startsWith(`${release}.`)) {
    throw h.failure(this.page, `The server does not run the release "${release}".`, {
      found: `the release "${version}"`,
      hint: 'name the release whole ("3.6.2") or by its start ("3.6").',
    });
  }
});

/**
 * The server offers an operation by its name in the API (GET /api/v1/config/endpoints-availability: "merge-pdfs",
 * "split-pages", "rotate-pdf", "compress-pdf"), or does not (an operation the server lacks the means for, such as
 * "ocr-pdf" without an OCR engine).
 *
 * Example #1: Then the server should offer the operation "merge-pdfs"
 * Example #2: Then the server should not offer the operation "ocr-pdf"
 * Example #3: And the server should offer the operation "rotate-pdf"
 * Example #4: Then server should offer the operation "compress-pdf"
 * Example #5: But the server should not offer the operation "url-to-pdf"
 */
Then(/^(?:the )*server should( not)* offer the operation "([^"]*)"$/, async function (not, name) {
  const data = (await h.api(this, '/v1/config/endpoints-availability')) || {};
  if (!Object.prototype.hasOwnProperty.call(data, name)) {
    const near = Object.keys(data).filter((k) => k.includes(name.split('-')[0])).slice(0, 8);
    throw h.failure(this.page, `The server knows no operation "${name}".`, {
      found: near.length ? `operations like it: ${h.quoted(near)}` : `${Object.keys(data).length} operations, none like it`,
      hint: 'name an operation as the API names it: "merge-pdfs", "split-pages", "rotate-pdf", "compress-pdf".',
    });
  }
  const offered = Boolean(data[name].enabled);
  if (offered === Boolean(not)) {
    throw h.failure(this.page, not ? `The server offers the operation "${name}".` : `The server does not offer the operation "${name}".`, {
      found: offered ? 'it is enabled' : `it is not enabled${data[name].reason ? ` (${data[name].reason})` : ''}`,
      hint: 'the server offers an operation when it has what the operation needs.',
    });
  }
});
