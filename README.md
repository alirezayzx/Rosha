# Rosha patient chat — interactive prototype

Nobexa · Rosha (روشا) patient chat page. Three surfaces (patient-app tab, Instagram bio-link page, site widget), three identity states, five clinic skins, 38 states. All data is fictional.

## Run

Open `index.html` in a browser. No build step and no network: fonts are in `fonts/`.

## Files

- `index.html` — the whole prototype. Three parts:
  - `<style>` — all visual rules (CSS variables `--p`, `--pr`, `--onp`, `--bg`, `--sf`, `--tx`, `--tx2`, `--bd` come from the clinic theme).
  - `<template id="tpl">` — markup. `{{name}}` = value, `<sc-if value>` = show when true, `<sc-for list as>` = repeat, `onClick="{{fn}}"` = handler.
  - `class Component` — state, themes, the 38 states (`STATES()`), and `renderVals()` that feeds the template.
- `fonts/` — Vazirmatn 400/500/600/700 (OFL).

## Use

This is the reference for layout, colour, copy and behaviour. It is not production code: inline styles, no components. Build the product screens with the project's own components and tokens.

Rules and tokens: Nobexa design system, section «گفتگوی پذیرش آنلاین» (`8-rosha-chat.md`).
