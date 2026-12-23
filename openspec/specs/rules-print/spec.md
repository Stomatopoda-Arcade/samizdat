# rules-print Specification

## Purpose

Lets players bring the Samizdat rules to the table on paper by generating a printable PDF of the complete rules from `docs/rules.md`, the same source the app's Rules tab uses.

## Requirements

### Requirement: Rules PDF command
The tooling SHALL provide a command, `npm run rules:pdf`, that writes the rules in `docs/rules.md` as a PDF. By default it SHALL write `dist/samizdat-rules.pdf`, creating the folder if needed, and SHALL print the path it wrote and the rules version.

#### Scenario: Default output
- **WHEN** a maintainer runs `npm run rules:pdf`
- **THEN** `dist/samizdat-rules.pdf` is written and the command prints its path and the rules version

#### Scenario: Custom output
- **WHEN** a maintainer runs `npm run rules:pdf -- --out print/rules.pdf`
- **THEN** the PDF is written to `print/rules.pdf`

### Requirement: Rules PDF paper size
The rules PDF command SHALL accept `--paper a4` or `--paper letter`, defaulting to A4, and SHALL reject any other value or unknown option with a usage message and exit status 2, writing nothing.

#### Scenario: US Letter
- **WHEN** a maintainer runs the command with `--paper letter`
- **THEN** every page of the rules PDF is 8.5 × 11 inches

#### Scenario: Unknown paper size
- **WHEN** a maintainer runs the command with `--paper a3`
- **THEN** it prints its usage, exits with status 2 and writes no file

### Requirement: Complete rules content
The rules PDF SHALL contain every section of `docs/rules.md` in order, with its headings, paragraphs, ordered and unordered lists (nested lists indented), bold, italic and inline code, and SHALL show the rules version from the front matter on its first page. Markdown syntax SHALL NOT appear as literal characters.

#### Scenario: Version shown
- **WHEN** `docs/rules.md` has front matter `version: 1.7.0`
- **THEN** the first page of the rules PDF shows "Rules version 1.7.0"

#### Scenario: Bold text
- **WHEN** a rules paragraph contains `**Leader**`
- **THEN** the PDF shows "Leader" in bold without asterisks

#### Scenario: Numbered setup steps
- **WHEN** the rules list the pre-duel setup as an ordered list
- **THEN** the PDF shows the steps numbered 1, 2, 3 and so on, in order

### Requirement: Rules PDF uses the print style
The rules PDF SHALL use the shared print style, with each top-level rules section except the Quick Reference starting with a numbered key-badge heading.

#### Scenario: Styled rules
- **WHEN** a player opens the rules PDF
- **THEN** it shows the Samizdat logo and wordmark on the first page, the typewriter face throughout, and key-badge section headings

### Requirement: Quick Reference page
The rules PDF SHALL show the Quick Reference by itself on a single last page, unnumbered, opening with the same full header as the first page (logo, wordmark, title and rules version) in place of the running header.

#### Scenario: Printing only the quick reference
- **WHEN** a player prints only the last page of the rules PDF
- **THEN** they get the complete Quick Reference with its own full header, and no other section

### Requirement: Rules PDF keeps headings with their content
The rules PDF SHALL NOT leave a heading as the last line on a page: a heading that would not fit with at least its next line SHALL start on the next page.

#### Scenario: Heading near a page end
- **WHEN** a section heading would fall at the very bottom of a page
- **THEN** the heading moves to the next page together with the text that follows it

### Requirement: Invalid rules source
When `docs/rules.md` lacks front matter or a version, the rules PDF command SHALL print the problem, exit with status 1, and write no file.

#### Scenario: Missing version
- **WHEN** `docs/rules.md` has front matter without a version
- **THEN** the command reports that the rules front matter needs a version, exits with status 1 and writes no PDF
