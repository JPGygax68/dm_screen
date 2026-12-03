# Dungeon Master Screen app

The goal of this project is to create a digital "Dungeon Master" screen for Dungeons & Dragons game masters.

## Sub-goals

- The app should remain flexible in the sense that it should never depend on internal data, even when such data is available
- The main, or ideally all, parts of the user interface should be made available as printable sheets for game masters to use when no computer is available
- Both the digital ui and printed sheets should support non-standard usage by allowing overrides and annotations at every step

## UI layout principles

- Prioritize density: reduce decorative chrome (large rounded frames/padding) in favor of compact, high-information layouts.
- If a section is not collapsible, separate it with a simple divider line and tight spacing instead of a framed panel.

## Target platforms

The application should run on:

- Tablets in landscape orientation (primary target) — the main use case is a DM tracking a campaign live at the table on a tablet.
- Smartphones 
    Contrary to initial planning, smartphones should be considered primary targets in spite of the limited display surface and input constraints, simply so as to ensure games can be played even when only a phone is available. Future versions might even support player interfaces synchronized with the main DM screen or smartphone.
- Laptops
    Laptops should be given equal treatment to smartphones and tablets, in spite of the challenges involved in adapting the interface to different input methods and screen sizes.
    Laptops should also be considered as equals to desktop computers for campaign preparation and management.
- Desktop computers
    Desktop computers should be treated as the preferred platform for campaign preparation and, in possible future versions, for online live play.