# Agentic Software Factory visual identity

**English** · [Português do Brasil](identidade.md)

<p><img src="vidro-grafite.png" width="132" alt="Yellow factory with a chimney and three white squares on graphite glass"> &nbsp; <img src="fabio.png" width="128" alt="Fábio in a yellow hard hat and teal work shirt, holding a wrench"></p>

The primary mark is a yellow factory on graphite glass. Use **Agentic Software Factory** for the product, **Agentic Factory** for the Windows shortcut and **Doctor** for diagnostics.

## Fábio in the CLI

[Fábio](fabio.png) wears a yellow hard hat, turquoise sleeves and work gloves. A 16 × 16 pixel grid keeps his face, boots and wrench readable at terminal sizes. He walks in a three-pose cycle, smiles at rest, then crouches to turn the wrench around a fixed point. The text labels carry the task status.

In the true-color opening, Fábio walks to the building, crouches, turns the wrench twice and steps inside. The door closes and three white squares rise from the chimney. **Space** skips the opening. The HTML preview reuses the same sprite grid for the opening and the walking strip. Settings use the larger portrait.

The native CLI starts with a two-row adaptation made from terminal blocks and symbols. **O → 5 → S** switches to the detailed sprite when space allows. [Runtime events](../src/lib/doctor/afk-view.mts) select [17 reactions](../src/lib/doctor/afk-art.mts). A handoff brings an envelope, waiting for CI brings an hourglass, and a pause brings a coffee break. The confirmation needs a recorded delivery and a passing check at the target. A synchronous command may briefly stop the animation.

Hints use local diagnostic data. **E** opens the suggested tab. A high-risk review points to planned checks. The presence of a test directory or a skill on disk leaves actual usage unverified. Privacy, risk, pause and authorization notices remain visible when Fábio is hidden.

## Assets and sizes

| Surface | Source | Treatment |
| --- | --- | --- |
| Windows | [Multi-resolution icon](../motor/ui/agentic-factory.ico) | 16, 20, 24, 32, 40, 48, 64, 128 and 256 px |
| Dashboard and demo | [Glass mark](vidro-grafite.png) | Embedded 64 px PNG for header and browser tab |
| Small vector | [Flat mark](factory.svg) | Background `#090C12`, building `#FFDF00`, white chimney and squares |
| CLI | [Opening](../src/lib/doctor/splash.mts) | Two pixel rows per cell, with a compact 12 × 10 alternative |
| Mascot | [Portrait](fabio.png) and [terminal frames](../src/lib/doctor/companion.mts) | Compact two-row strip, detailed 16 × 16 pixels in eight rows or 16 × 12 in six rows |

Use **O** to change the terminal appearance. The dashboard retains its status palette and text labels.

## Dashboard colors

| Meaning | Light theme | Contrast | Dark theme | Contrast |
| --- | --- | ---: | --- | ---: |
| In progress | `#1249CC` on `#E8F0FF` | 6.43∶1 | `#90C0FF` on `#182F5A` | 7.01∶1 |
| Confirmed | `#00675E` on `#DCF5EF` | 5.92∶1 | `#75E3CF` on `#123837` | 8.29∶1 |
| Attention | `#874A00` on `#FFF3D6` | 6.33∶1 | `#FFCF82` on `#443118` | 8.54∶1 |

An approval retains its reviewer's name. A missing review, a request for changes and a human decision each have distinct wording. The same distinctions survive monochrome output and copying into a plain text file.

## Further reading

- [Nintendo interview with Shigeru Miyamoto](https://www.nintendo.com/en-gb/Iwata-Asks/Iwata-Asks-New-Super-Mario-Bros-Wii/Volume-1/2-The-Reason-Mario-Wears-Overalls/2-The-Reason-Mario-Wears-Overalls-210759.html) on proportions, sleeve contrast and three-frame legibility.
- [Microsoft Windows app icons](https://learn.microsoft.com/en-us/windows/apps/design/iconography/app-icon-design) on small silhouettes and simplified details.
- [Carbon Design System](https://www.carbondesignsystem.com/building-blocks/foundations/color/overview) on colors by role across themes.
- W3C guidance on [use of color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) and [text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
