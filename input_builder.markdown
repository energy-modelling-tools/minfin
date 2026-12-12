---
theme: jekyll-theme-primer
layout: sub-page
title: Input File Builder
permalink: /input-builder/
---

<section class="bg-gray-light container-lg p-responsive py-4 py-md-6 my-lg-6 fade-in-center">
  <div class="text-center fade-in-center">
    <h2 class="alt-h2 mb-4">Input File Builder</h2>
  </div>

  <div class="col-lg-10 mx-auto text-left">
    <p class="lead mb-3">
      Build an empty MINFin input workbook of the size you need. Choose how many technologies, currencies, financiers and so on your model has, and the builder lays out every sheet and row for you.
    </p>
    <p class="text-gray content-text-md mb-4">
      The names go on the SETS sheet. Every row on the other sheets reads its names from there by formula, so you can rename anything on SETS later and the rows follow.
      The file is built in your browser. Nothing is uploaded.
    </p>

    <div id="minfin-input-builder"></div>

    <p class="text-gray content-text-md mt-4">
      Not sure what to enter? The <a href="{{ '/assistant/' | relative_url }}">MINFin Assistant</a> can explain each set and parameter, and the
      <a href="{{ '/documentation/' | relative_url }}">Documentation</a> page has the full glossary.
    </p>
  </div>
</section>

<link rel="stylesheet" href="{{ '/assets/input-builder/input-builder.css' | relative_url }}">
<script src="{{ '/assets/input-builder/guide.js' | relative_url }}" defer></script>
<script src="{{ '/assets/input-builder/parameter-index.js' | relative_url }}" defer></script>
<script src="{{ '/assets/input-builder/builder-core.js' | relative_url }}" defer></script>
<script src="{{ '/assets/input-builder/input-builder.js' | relative_url }}" defer></script>
