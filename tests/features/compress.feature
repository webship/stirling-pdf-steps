Feature: Compress a PDF file
  The quality level sets how far the pictures of a file are scaled down; pictures.pdf holds two pictures far finer than
  a page needs, so a high level shrinks it a lot.

  Scenario: The highest level shrinks a file of pictures
    Given I am on the PDF tools
    When I choose the "Compress" tool
    And I add the PDF file "pictures.pdf"
    Then "Apply Grayscale for Compression" should not be ticked in the tool
    When I fill in "Quality Adjustment" in the tool with "9"
    And I run the tool
    Then the tool should show its result
    And the result should be named "pictures.pdf"
    When I download the result
    Then the downloaded PDF should have 2 pages
    And the downloaded PDF should be at most 20% the size of "pictures.pdf"
