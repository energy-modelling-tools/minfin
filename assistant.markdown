---
theme: jekyll-theme-primer
layout: sub-page
title: MINFin Assistant
permalink: /assistant/
---

<section class="bg-gray-light container-lg p-responsive py-4 py-md-6 my-lg-6 fade-in-center">
  <div class="text-center fade-in-center">
    <h2 class="alt-h2 mb-4">MINFin Assistant</h2>
  </div>

  <div class="col-lg-10 mx-auto text-left">
    <p class="lead mb-4">
      Ask how to get MINFin running, what a parameter means, how to set up a scenario or how to read your results.
    </p>

    <!-- Replace the data-endpoint value with the address of your Cloudflare Worker. -->
    <div id="minfin-assistant" data-endpoint="https://REPLACE-WITH-YOUR-WORKER.workers.dev"></div>

    <p class="text-gray content-text-md mt-4">
      The assistant answers from the MINFin user documentation. It is free to use and has a daily limit.
      For anything it cannot answer, please use the <a href="{{ '/contact' | relative_url }}">Get Involved</a> page.
    </p>
  </div>
</section>

<link rel="stylesheet" href="{{ '/assets/assistant/minfin-assistant.css' | relative_url }}">
<script src="{{ '/assets/assistant/minfin-assistant.js' | relative_url }}" defer></script>
