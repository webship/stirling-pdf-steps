# Changelog

## 2.0.0 (2026-12-21)

- First release: 43 steps for the web PDF toolkit Stirling-PDF (3.6, the open-source ultra-lite edition: no login),
  in six files: the tools list and its search, the tools this server cannot run, adding PDF files and the work area
  (views, page counts, the order of the files, sorting, undo), a tool's options (a method, a field, a box, a button),
  running it and its result or message, downloading the result and checking the PDF (pages, turn, size, how much it
  shrank), the settings kept in the browser (sections, theme, switches), and the server's own API (status, release,
  operations).
- Small PDF files of the pack's own (`site/make-fixtures.js`, pdf-lib), found when a project has none of that name
  (webship/webship-js#799 proposes a webship-js helper for that lookup).
- A test site built with DDEV (the official ultra-lite image 3.6.2, 1 GB caps) and CI on Node.js 24 and 26: the suite
  twice with the server's counts compared, and 43 assertions that must fail.
