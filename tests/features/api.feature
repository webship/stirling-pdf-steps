Feature: The server's API
  The server says it serves, which release it runs, and which operations it offers.

  Scenario: Status, release and operations
    Then the server should report the status "UP"
    And the server should run the release "3.6"
    And the server should offer the operation "merge-pdfs"
    And the server should offer the operation "split-pages"
    And the server should offer the operation "rotate-pdf"
    And the server should offer the operation "compress-pdf"
    And the server should not offer the operation "ocr-pdf"
