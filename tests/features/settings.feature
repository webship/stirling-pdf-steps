Feature: The settings kept in this browser
  This edition has no accounts: the settings are a person's own, kept in the browser (the theme, the tools shown, the
  downloads), and a run changes nothing on the server.

  Scenario: The sections of the settings
    Given I am on the PDF tools
    When I open the settings
    Then the settings should list the section "Appearance"
    And the settings should list the section "Downloads"
    And the settings should not list the section "Teams"
    And "Hide unavailable tools" should be off in the settings
    And "Auto-unzip API responses" should be on in the settings

  Scenario: The dark theme
    Given I am on the PDF tools
    When I open "Appearance" from the account menu
    And I choose the "Dark" theme
    Then the app should be drawn in dark colours
    When I choose the "Light" theme
    Then the app should be drawn in light colours

  Scenario: Hiding the tools this server cannot run
    Given I am on the PDF tools
    When I open the settings
    And I turn on "Hide unavailable tools" in the settings
    Then "Hide unavailable tools" should be on in the settings
    When I open the PDF tools
    Then the tools list should not offer "Recognize Text (OCR)"
    And the tools list should offer "Merge"
