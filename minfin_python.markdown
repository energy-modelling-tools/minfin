---
theme: jekyll-theme-primer
layout: sub-page
title: MINFin in Python
permalink: /minfin-python/
---

<section class="bg-gray-light container-lg p-responsive py-4 py-md-6 my-lg-6 fade-in-center">
 <div class="text-center fade-in-center">
 <h2 class="alt-h2 mb-4">MINFin in Python</h2>
 </div>

 <div class="col-lg-10 mx-auto text-left">
 <p class="lead mb-4">
 <strong>MINFin</strong> is a Python model that reads one Excel input workbook and writes one Excel results workbook.
 It is open-source, so every calculation can be reviewed, tested and adapted.
 </p>

 <p class="text-gray content-text-md text-justify">
 MINFin solves three objectives in order. First it minimises the cost of finance, then the financing gap, then the tariffs needed.
 Within limits set by the user, it chooses the mix of financiers, the split between debt and equity, the currency of each loan,
 the grants drawn and the tariffs.
 </p>

 <div class="application-card mt-5 p-4 border border-gray-200 rounded text-center">
 <h3 class="alt-h3 mb-3">Code coming soon</h3>
 <p class="text-gray content-text-md mb-4">
 The MINFin code and an example model are being prepared for public release on GitHub.
 You can already build an empty input workbook of any size with the Input File Builder.
 Starter Data Kits, which give users a ready-made national dataset to begin from, are also upcoming.
 </p>
 <a href="{{ '/documentation/' | relative_url }}" class="btn btn-outline-primary sky-blue-accent">
 {% octicon book height:18 %} Read the equations and glossary
 </a>
 <a href="{{ '/input-builder/' | relative_url }}" class="btn btn-outline-primary sky-blue-accent">
 {% octicon table height:18 %} Build an input file
 </a>
 <a href="{{ '/assistant/' | relative_url }}" class="btn btn-outline-primary sky-blue-accent">
 {% octicon comment-discussion height:18 %} Ask the MINFin Assistant
 </a>
 </div>

 <h3 class="alt-h3 mt-5 mb-3">What you will need</h3>
 <ul class="text-gray content-text-md">
 <li>Python 3 and the packages listed with the code</li>
 <li>The free HiGHS solver, which is installed with those packages</li>
 <li>Excel, or another spreadsheet program, to fill in the input workbook</li>
 </ul>
 <p class="text-gray content-text-md text-justify">
 A national model with 17 technologies and a horizon to 2070 solves in about two minutes.
 </p>
 </div>
</section>
