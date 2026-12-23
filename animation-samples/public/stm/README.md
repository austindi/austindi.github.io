# STM images for the scan sample

The scan scene (sample 3) draws the images listed in `index.json`, one per pass of the tip.
If the list is empty, it draws a generated surface instead.

To add an image:

1. Save it in this folder as a PNG or JPG. Bright means high, dark means low.
2. Add an entry to `index.json` with its `file` name and a one-line `label` (shown under the scan).

What makes a good image:

- The bare STM only: no axes, scale bars, panel letters, or overlaid molecules or shapes. Anything
  drawn on top becomes a bump in the surface.
- Roughly square. Wider or taller images are cropped to their centre square.
- 256 to 512 pixels on a side. Larger images are scaled down.
