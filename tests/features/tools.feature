Feature: The tools list
  The app lists its tools by group; a tool this server cannot run is greyed out. A tool opens from the list, or from
  the search box.

  Scenario: The list offers the tools this server runs, and greys out the others
    Given I am on the PDF tools
    Then the tools list should offer "Merge"
    And the "Merge" tool should be available
    And the "Split" tool should be available
    And the "Recognize Text (OCR)" tool should be unavailable
    And the tools list should not offer "Print to Fax"

  Scenario: A tool opens from the list, and the list comes back
    Given I am on the PDF tools
    When I choose the "Rotate" tool
    Then the "Rotate" tool should be open
    When I go back to all tools
    Then the "Rotate" tool should not be open
    And the tools list should offer "Compress"

  Scenario: The search finds a tool and opens it
    Given I am on the PDF tools
    When I search the tools for "rota"
    Then the tool search should offer "Rotate"
    And the tool search should not offer "Merge"
    When I choose "Rotate" from the tool search
    Then the "Rotate" tool should be open
