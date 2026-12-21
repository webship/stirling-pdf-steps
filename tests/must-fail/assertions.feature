@must-fail
Feature: Assertions that must fail
  Each scenario asserts what the test site is not, at its last step. tests/check-must-fail.js runs them and checks
  that each one fails with the message of its description, a hint and the page, so that a step that would pass
  anywhere is caught. They keep nothing on the server: the files they add stay in the browser.

  Scenario: The list does not offer a tool that is not there
    Fails with: The tools list does not offer "Print to Fax".
    Given I am on the PDF tools
    Then the tools list should offer "Print to Fax"

  Scenario: The list offers its tools
    Fails with: The tools list offers "Merge".
    Given I am on the PDF tools
    Then the tools list should not offer "Merge"

  Scenario: A tool this server runs is not unavailable
    Fails with: The tool "Merge" is available, not unavailable.
    Given I am on the PDF tools
    Then the "Merge" tool should be unavailable

  Scenario: A tool this server cannot run is not available
    Fails with: The tool "Recognize Text (OCR)" is unavailable, not available.
    Given I am on the PDF tools
    Then the "Recognize Text (OCR)" tool should be available

  Scenario: A tool this server cannot run does not open
    Fails with: The tool "Recognize Text (OCR)" is not available on this server.
    Given I am on the PDF tools
    When I choose the "Recognize Text (OCR)" tool

  Scenario: A tool that is not there does not open
    Fails with: The tools list has no tool "Print to Fax".
    Given I am on the PDF tools
    When I choose the "Print to Fax" tool

  Scenario: Another tool is open
    Fails with: The tool "Merge" is not open.
    Given I am on the PDF tools
    When I choose the "Rotate" tool
    Then the "Merge" tool should be open

  Scenario: The tool is open
    Fails with: The tool "Rotate" is open.
    Given I am on the PDF tools
    When I choose the "Rotate" tool
    Then the "Rotate" tool should not be open

  Scenario: The search does not find what it was not asked for
    Fails with: The tool search does not offer "Merge".
    Given I am on the PDF tools
    When I search the tools for "rota"
    Then the tool search should offer "Merge"

  Scenario: The search finds what it was asked for
    Fails with: The tool search offers "Rotate".
    Given I am on the PDF tools
    When I search the tools for "rota"
    Then the tool search should not offer "Rotate"

  Scenario: The file list does not show a file that was not added
    Fails with: The file list does not show "report.pdf".
    Given I am on the PDF tools
    When I add the PDF file "one-page.pdf"
    Then the file list should show "report.pdf"

  Scenario: The file list shows an added file
    Fails with: The file list shows "one-page.pdf".
    Given I am on the PDF tools
    When I add the PDF file "one-page.pdf"
    Then the file list should not show "one-page.pdf"

  Scenario: A file has the pages it has
    Fails with: The file "three-pages.pdf" does not have 5 page(s).
    Given I am on the PDF tools
    When I choose the "Merge" tool
    And I add the PDF files "three-pages.pdf, one-page.pdf"
    Then the file "three-pages.pdf" should have 5 pages

  Scenario: The files come in the order they were added
    Fails with: The files do not come in the order "one-page.pdf", "three-pages.pdf".
    Given I am on the PDF tools
    When I choose the "Merge" tool
    And I add the PDF files "three-pages.pdf, one-page.pdf"
    Then the files should come in the order "one-page.pdf, three-pages.pdf"

  Scenario: A split without a method is not ready
    Fails with: The tool is not ready to run.
    Given I am on the PDF tools
    When I choose the "Split" tool
    And I add the PDF file "three-pages.pdf"
    Then the tool should be ready to run

  Scenario: A rotation with a file is ready
    Fails with: The tool is ready to run.
    Given I am on the PDF tools
    When I choose the "Rotate" tool
    And I add the PDF file "one-page.pdf"
    Then the tool should not be ready to run

  Scenario: The run button counts the files
    Fails with: The run button does not read "Merge (3 files)".
    Given I am on the PDF tools
    When I choose the "Merge" tool
    And I add the PDF files "three-pages.pdf, one-page.pdf"
    Then the run button should read "Merge (3 files)"

  Scenario: A tool that has not run shows no result
    Fails with: The tool shows no result.
    Given I am on the PDF tools
    When I choose the "Rotate" tool
    And I add the PDF file "one-page.pdf"
    Then the tool should show its result

  Scenario: A tool that ran shows its result
    Fails with: The tool shows a result.
    Given I am on the PDF tools
    When I choose the "Rotate" tool
    And I add the PDF file "one-page.pdf"
    And I run the tool
    Then the tool should not show a result

  Scenario: A rotation makes one result
    Fails with: The tool does not show 2 result(s).
    Given I am on the PDF tools
    When I choose the "Rotate" tool
    And I add the PDF file "one-page.pdf"
    And I run the tool
    Then the tool should show 2 results

  Scenario: The result keeps the name of its file
    Fails with: The result is not named "rotated.pdf".
    Given I am on the PDF tools
    When I choose the "Rotate" tool
    And I add the PDF file "one-page.pdf"
    And I run the tool
    Then the result should be named "rotated.pdf"

  Scenario: A good file raises no message
    Fails with: The app does not report "damaged".
    Given I am on the PDF tools
    When I choose the "Rotate" tool
    And I add the PDF file "one-page.pdf"
    And I run the tool
    Then the tool should report "damaged"

  Scenario: A damaged file raises a message
    Fails with: The app reports "damaged".
    Given I am on the PDF tools
    When I choose the "Rotate" tool
    And I add the PDF file "not-a-pdf.pdf"
    And I run the tool
    Then the tool should not report "damaged"

  Scenario: Nothing to download before a run
    Fails with: The tool offers no result to download.
    Given I am on the PDF tools
    When I choose the "Rotate" tool
    And I add the PDF file "one-page.pdf"
    And I download the result

  Scenario: The downloaded PDF has the pages it has
    Fails with: The downloaded PDF "one-page.pdf" does not have 2 page(s).
    Given I am on the PDF tools
    When I choose the "Rotate" tool
    And I add the PDF file "one-page.pdf"
    And I run the tool
    And I download the result
    Then the downloaded PDF should have 2 pages

  Scenario: A rotation without a turn leaves the pages as they were
    Fails with: Not every page of the downloaded PDF "one-page.pdf" is turned 90 degrees.
    Given I am on the PDF tools
    When I choose the "Rotate" tool
    And I add the PDF file "one-page.pdf"
    And I run the tool
    And I download the result
    Then every page of the downloaded PDF should be turned 90 degrees

  Scenario: A page keeps its size
    Fails with: Page 1 of the downloaded PDF "one-page.pdf" does not measure 595 by 842 points.
    Given I am on the PDF tools
    When I choose the "Rotate" tool
    And I add the PDF file "one-page.pdf"
    And I run the tool
    And I download the result
    Then page 1 of the downloaded PDF should measure 595 by 842 points

  Scenario: A page that is not there
    Fails with: The downloaded PDF "one-page.pdf" has no page 3.
    Given I am on the PDF tools
    When I choose the "Rotate" tool
    And I add the PDF file "one-page.pdf"
    And I run the tool
    And I download the result
    Then page 3 of the downloaded PDF should be turned 0 degrees

  Scenario: The lowest level does not shrink a file of pictures by nine tenths
    Fails with: The downloaded PDF "pictures.pdf" is not at most 10% the size of "pictures.pdf".
    Given I am on the PDF tools
    When I choose the "Compress" tool
    And I add the PDF file "pictures.pdf"
    And I fill in "Quality Adjustment" in the tool with "1"
    And I run the tool
    And I download the result
    Then the downloaded PDF should be at most 10% the size of "pictures.pdf"

  Scenario: A zip archive is not a PDF
    Fails with: The downloaded file "split_results.zip" is not a PDF document.
    Given I am on the PDF tools
    When I choose the "Split" tool
    And I add the PDF file "three-pages.pdf"
    And I choose "Page Numbers" in the tool
    And I fill in "Enter pages to split on" in the tool with "1"
    And I run the tool
    And I download the result
    Then the downloaded PDF should have 3 pages

  Scenario: A tool has the fields it has
    Fails with: The open tool has no field "Password".
    Given I am on the PDF tools
    When I choose the "Split" tool
    And I add the PDF file "three-pages.pdf"
    And I fill in "Password" in the tool with "secret"

  Scenario: A box starts clear
    Fails with: "Apply Grayscale for Compression" is not ticked in the tool.
    Given I am on the PDF tools
    When I choose the "Compress" tool
    And I add the PDF file "pictures.pdf"
    Then "Apply Grayscale for Compression" should be ticked in the tool

  Scenario: The settings of this edition have no teams
    Fails with: The settings do not list the section "Teams".
    Given I am on the PDF tools
    When I open the settings
    Then the settings should list the section "Teams"

  Scenario: The settings list their sections
    Fails with: The settings list the section "Appearance".
    Given I am on the PDF tools
    When I open the settings
    Then the settings should not list the section "Appearance"

  Scenario: A theme that is not there
    Fails with: The settings offer no theme "Sepia".
    Given I am on the PDF tools
    When I open the settings
    And I choose the "Sepia" theme

  Scenario: The light theme is not dark
    Fails with: The app is not drawn in dark colours.
    Given I am on the PDF tools
    When I open the settings
    And I choose the "Light" theme
    Then the app should be drawn in dark colours

  Scenario: A switch starts off
    Fails with: "Hide unavailable tools" is not on in the settings.
    Given I am on the PDF tools
    When I open the settings
    Then "Hide unavailable tools" should be on in the settings

  Scenario: A switch that is not there
    Fails with: The settings have no switch "Send usage data".
    Given I am on the PDF tools
    When I open the settings
    And I turn on "Send usage data" in the settings

  Scenario: The server serves
    Fails with: The server does not report the status "DOWN".
    Then the server should report the status "DOWN"

  Scenario: The server runs its own release
    Fails with: The server does not run the release "4".
    Then the server should run the release "4"

  Scenario: The server offers what it has the means for
    Fails with: The server offers the operation "merge-pdfs".
    Then the server should not offer the operation "merge-pdfs"

  Scenario: The server lacks an OCR engine
    Fails with: The server does not offer the operation "ocr-pdf".
    Then the server should offer the operation "ocr-pdf"

  Scenario: An operation that is not there
    Fails with: The server knows no operation "fax-pdf".
    Then the server should offer the operation "fax-pdf"
