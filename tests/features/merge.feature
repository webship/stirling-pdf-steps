Feature: Merge PDF files
  Two files join into one, in the order of the work area; each page keeps its size, so the sizes say which file a page
  came from (three-pages.pdf is A4, one-page.pdf is US Letter).

  Scenario: Two files join into one in the order they were added
    Given I am on the PDF tools
    When I choose the "Merge" tool
    And I add the PDF files "three-pages.pdf, one-page.pdf"
    Then the run button should read "Merge (2 files)"
    And the files should come in the order "three-pages.pdf, one-page.pdf"
    When I run the tool
    Then the tool should show its result
    And the result should be named "merged_three-pages.pdf"
    When I download the result
    Then the downloaded file name should be "merged_three-pages.pdf"
    And the downloaded PDF should have 4 pages
    And page 1 of the downloaded PDF should measure 595 by 842 points
    And page 4 of the downloaded PDF should measure 612 by 792 points

  Scenario: Sorting the files sets the order of the merge
    Given I am on the PDF tools
    When I choose the "Merge" tool
    And I add the PDF files "three-pages.pdf, one-page.pdf"
    And I sort the files by "File Name" in ascending order
    Then the files should come in the order "one-page.pdf, three-pages.pdf"
    When I run the tool
    And I download the result
    Then the downloaded PDF should have 4 pages
    And page 1 of the downloaded PDF should measure 612 by 792 points
    And page 2 of the downloaded PDF should measure 595 by 842 points
