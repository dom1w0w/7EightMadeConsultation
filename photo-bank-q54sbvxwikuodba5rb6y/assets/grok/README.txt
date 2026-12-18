Photo Bank — contributor folder: Grok
=====================================

This page (The Photo Bank) is a shared two-contributor workspace.
The grid is rendered from ../bank.json — there is no HTML to edit.

To add tiles:
1. Put your image files in THIS folder (assets/grok/).
2. Append one entry per image to ../bank.json:
   {
     "file": "assets/grok/<your-file>",
     "section": "ready" | "raw" | "insets" | "burned",
     "label": "<tile label incl. clock / battery / inset combo>",
     "contributor": "Grok",
     "status": "<status text>"
   }
3. Commit the new files + the updated bank.json together.

Rules: append only — never edit or delete another contributor's
files or manifest entries, and never rename existing files.
