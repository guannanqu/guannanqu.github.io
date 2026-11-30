---
layout: archive
title: "Projects"
permalink: /projects/
author_profile: true
---

<style>
  .project-list {
    display: grid;
    gap: 1.2em;
    margin: 1em 0 2em;
  }
  .project-card {
    display: flex;
    gap: 1.2em;
    align-items: flex-start;
    padding: 1.2em 1.3em;
    border: 1px solid rgba(0, 0, 0, 0.12);
    border-radius: 14px;
  }
  .project-card__thumb {
    flex: 0 0 190px;
    width: 190px;
    height: 125px;
    display: block;
    overflow: hidden;
    border-radius: 8px;
    background: #fff;
    border: 1px solid rgba(0, 0, 0, 0.08);
  }
  .project-card__img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
  }
  .project-card__body { flex: 1 1 auto; min-width: 0; }
  .project-card__title {
    margin: 0;
    font-size: 1.15em;
    font-weight: 700;
    line-height: 1.3;
  }
  .project-card__title a { color: #8b1a1a; text-decoration: none; }
  .project-card__title a:hover { text-decoration: underline; }
  .project-card__subtitle {
    margin: 0.2em 0 0.6em;
    font-size: 0.88em;
    font-style: italic;
    color: #6b7280;
  }
  .project-card__summary,
  .project-card__funding { font-size: 0.92em; }
  .project-card__summary p,
  .project-card__funding p { margin: 0 0 0.5em; }
  .project-card__funding { color: #555; }
  .project-card__link {
    display: inline-block;
    margin-top: 0.3em;
    padding: 0.25em 0.9em;
    font-size: 0.85em;
    font-weight: 700;
    color: #8b1a1a;
    border: 1px solid rgba(139, 26, 26, 0.5);
    border-radius: 999px;
    text-decoration: none;
  }
  .project-card__link,
  .project-card__link:hover { text-decoration: none !important; }
  .project-card__link:hover { background: #8b1a1a; color: #fff; }
  @media screen and (max-width: 40em) {
    .project-card { flex-direction: column; }
    .project-card__thumb { width: 100%; flex-basis: auto; height: 190px; }
  }

  /* dark mode */
  html[data-theme="dark"] .project-card {
    border-color: rgba(216, 181, 104, 0.25);
    background: rgba(255, 255, 255, 0.03);
  }
  html[data-theme="dark"] .project-card__thumb { border-color: transparent; }
  html[data-theme="dark"] .project-card__title a,
  html[data-theme="dark"] .project-card__link { color: #d8b568; }
  html[data-theme="dark"] .project-card__link { border-color: rgba(216, 181, 104, 0.5); }
  html[data-theme="dark"] .project-card__link:hover { background: #d8b568; color: #0a1426; }
  html[data-theme="dark"] .project-card__subtitle,
  html[data-theme="dark"] .project-card__funding { color: #97a2b6; }
</style>

<div class="project-list">
  {% for p in site.data.projects %}
  {% if p.url contains '://' %}{% assign purl = p.url %}{% assign ext = true %}{% else %}{% assign purl = p.url | relative_url %}{% assign ext = false %}{% endif %}
  <div class="project-card">
    {% if p.image %}<a class="project-card__thumb" href="{{ purl }}"{% if ext %} target="_blank" rel="noopener"{% endif %}><img class="project-card__img" src="{{ '/images/' | append: p.image | relative_url }}" alt="{{ p.title }}"></a>{% endif %}
    <div class="project-card__body">
      <h2 class="project-card__title"><a href="{{ purl }}"{% if ext %} target="_blank" rel="noopener"{% endif %}>{{ p.title }}</a></h2>
      {% if p.subtitle %}<p class="project-card__subtitle">{{ p.subtitle }}</p>{% endif %}
      {% if p.summary %}<div class="project-card__summary">{{ p.summary | markdownify }}</div>{% endif %}
      {% if p.funding %}<div class="project-card__funding">{{ p.funding | markdownify }}</div>{% endif %}
      <a class="project-card__link" href="{{ purl }}"{% if ext %} target="_blank" rel="noopener"{% endif %}>Visit project website&nbsp;&rsaquo;</a>
    </div>
  </div>
  {% endfor %}
</div>
