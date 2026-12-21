Feature: Split a PDF file
  A file splits after the pages a person names; each part is a file of its own, and the download is a zip archive of
  the parts.

  Scenario: The tool needs a method before it runs
    Given I am on the PDF tools
    When I choose the "Split" tool
    And I add the PDF file "three-pages.pdf"
    Then the tool should not be ready to run
    When I choose "Page Numbers" in the tool
    And I fill in "Enter pages to split on" in the tool with "1"
    Then the tool should be ready to run

  Scenario: Splitting after page 1 gives two files
    Given I am on the PDF tools
    When I choose the "Split" tool
    And I add the PDF file "three-pages.pdf"
    And I choose "Page Numbers" in the tool
    And I fill in "Enter pages to split on" in the tool with "1"
    And I run the tool
    Then the tool should show 2 results
    And the file "three-pages_1.pdf" should have 1 page
    And the file "three-pages_2.pdf" should have 2 pages
    When I download the result
    Then the downloaded file should be a zip archive containing the following files named:
      | three-pages_1.pdf |
      | three-pages_2.pdf |
