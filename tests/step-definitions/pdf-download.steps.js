/**
 * @file The result a tool gives back: downloading it (kept where webship-js's own download steps read it, so its
 * file name and zip archive steps work on it too), and checking the PDF that came back: its pages, their turn and
 * size, and its size against the file it was made from.
 */
const { When, Then } = require('@cucumber/cucumber');
const h = require('./pdf-helpers');

/**
 * Download the result of the open tool (its "Download" button) and keep the file the browser receives. A tool that
 * made several files sends a zip archive of them.
 *
 * Example #1: When I download the result
 * Example #2: And we download the result
 * Example #3: When download the result
 * Example #4: Then I download the result
 * Example #5: Given I download the result
 */
When(/^(?:I |we )*download the result$/, async function () {
  await h.downloadResult(this);
});

/**
 * The downloaded PDF has so many pages.
 *
 * Example #1: Then the downloaded PDF should have 4 pages
 * Example #2: Then the downloaded PDF should have 1 page
 * Example #3: And the downloaded PDF should have 3 pages
 * Example #4: Then downloaded PDF should have 2 pages
 * Example #5: But the downloaded PDF should have 3 pages
 */
Then(/^(?:the )*downloaded PDF should have (\d+) pages?$/, async function (count) {
  const pdf = await h.downloadedPdf(this);
  const pages = pdf.doc.getPageCount();
  if (pages !== Number(count)) {
    throw h.failure(this.page, `The downloaded PDF "${pdf.filename}" does not have ${count} page(s).`, {
      found: `${pages} page(s)`,
      hint: 'a merge adds the pages of every file; a split sends each part as its own file.',
    });
  }
});

/**
 * A page of the downloaded PDF (counted from 1), or every page of it, is turned so many degrees clockwise (0, 90, 180
 * or 270), as a PDF reader shows it.
 *
 * Example #1: Then page 1 of the downloaded PDF should be turned 90 degrees
 * Example #2: Then every page of the downloaded PDF should be turned 90 degrees
 * Example #3: And page 2 of the downloaded PDF should be turned 0 degrees
 * Example #4: Then every page of the downloaded PDF should be turned 180 degrees
 * Example #5: But page 3 of the downloaded PDF should be turned 270 degrees
 */
Then(/^(?:every page|page (\d+)) of the downloaded PDF should be turned (\d+) degrees$/, async function (number, degrees) {
  const pdf = await h.downloadedPdf(this);
  const wanted = Number(degrees) % 360;
  const pages = number ? [Number(number)] : Array.from({ length: pdf.doc.getPageCount() }, (_, i) => i + 1);
  const wrong = pages.filter((n) => ((h.pdfPage(this, pdf, n).getRotation().angle % 360) + 360) % 360 !== wanted);
  if (wrong.length) {
    throw h.failure(this.page, `${number ? `Page ${number}` : 'Not every page'} of the downloaded PDF "${pdf.filename}" is ${number ? 'not ' : ''}turned ${wanted} degrees.`, {
      found: wrong.map((n) => `page ${n}: ${h.describePage(h.pdfPage(this, pdf, n))}`).join('; '),
      hint: 'each "Rotate Clockwise" turns the pages 90 degrees more.',
    });
  }
});

/**
 * A page of the downloaded PDF (counted from 1) measures so many points wide by so many high (A4 is 595 by 842,
 * US Letter 612 by 792), the size of the page before any turn. A merge keeps each page's size, so the sizes say which
 * file each page came from.
 *
 * Example #1: Then page 1 of the downloaded PDF should measure 595 by 842 points
 * Example #2: Then page 4 of the downloaded PDF should measure 612 by 792 points
 * Example #3: And page 2 of the downloaded PDF should measure 595 by 420 points
 * Example #4: Then page 1 of the downloaded PDF should measure 612 by 792 points
 * Example #5: But page 3 of the downloaded PDF should measure 595 by 842 points
 */
Then(/^page (\d+) of the downloaded PDF should measure (\d+) by (\d+) points$/, async function (number, width, height) {
  const pdf = await h.downloadedPdf(this);
  const page = h.pdfPage(this, pdf, Number(number));
  const size = page.getSize();
  if (Math.round(size.width) !== Number(width) || Math.round(size.height) !== Number(height)) {
    throw h.failure(this.page, `Page ${number} of the downloaded PDF "${pdf.filename}" does not measure ${width} by ${height} points.`, {
      found: `page ${number}: ${h.describePage(page)}`,
      hint: 'the size is the page\'s own, before its turn; a turn of 90 degrees does not swap it.',
    });
  }
});

/**
 * The downloaded PDF is at most so many percent of the size of a file of the project (the file the result was made
 * from, found as "I add the PDF file" finds it): a compression shrank it so much.
 *
 * Example #1: Then the downloaded PDF should be at most 50% the size of "pictures.pdf"
 * Example #2: Then the downloaded PDF should be at most 100% the size of "three-pages.pdf"
 * Example #3: And the downloaded PDF should be at most 20% the size of "pictures.pdf"
 * Example #4: Then downloaded PDF should be at most 90% the size of "pictures.pdf"
 * Example #5: But the downloaded PDF should be at most 10% the size of "pictures.pdf"
 */
Then(/^(?:the )*downloaded PDF should be at most (\d+)% the size of "([^"]*)"$/, async function (percent, name) {
  const pdf = await h.downloadedPdf(this);
  const original = require('fs').statSync(h.assetFile(this, name)).size;
  const share = Math.round((pdf.size / original) * 1000) / 10;
  if (share > Number(percent)) {
    throw h.failure(this.page, `The downloaded PDF "${pdf.filename}" is not at most ${percent}% the size of "${name}".`, {
      found: `${pdf.size} bytes against ${original}: ${share}%`,
      hint: 'a higher compression level shrinks pictures more: When I fill in "Quality Adjustment" in the tool with "9"',
    });
  }
});
