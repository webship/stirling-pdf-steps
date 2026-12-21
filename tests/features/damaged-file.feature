Feature: A file the tools cannot read
  A file named .pdf that is not a PDF document is refused with a message, and the tool shows no result.

  Scenario: A damaged file is refused
    Given I am on the PDF tools
    When I choose the "Rotate" tool
    And I add the PDF file "not-a-pdf.pdf"
    And I press "Rotate Clockwise" in the tool
    And I run the tool
    Then the tool should report "damaged"
    And the tool should not show a result
