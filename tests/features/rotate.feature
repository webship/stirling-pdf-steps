Feature: Rotate a PDF file
  Each "Rotate Clockwise" turns every page 90 degrees more; the downloaded file says how its pages are turned. A result
  can be taken back.

  Scenario: One turn clockwise
    Given I am on the PDF tools
    When I choose the "Rotate" tool
    And I add the PDF file "three-pages.pdf"
    And I press "Rotate Clockwise" in the tool
    Then the run button should read "Apply Rotation"
    When I run the tool
    Then the tool should show its result
    When I download the result
    Then the downloaded PDF should have 3 pages
    And every page of the downloaded PDF should be turned 90 degrees
    And page 2 of the downloaded PDF should measure 595 by 842 points

  Scenario: Two turns, then the result taken back
    Given I am on the PDF tools
    When I choose the "Rotate" tool
    And I add the PDF file "two-pages.pdf"
    And I press "Rotate Clockwise" in the tool
    And I press "Rotate Clockwise" in the tool
    And I run the tool
    And I download the result
    Then every page of the downloaded PDF should be turned 180 degrees
    When I undo the result
    Then the tool should not show a result
    And the file list should show "two-pages.pdf"
