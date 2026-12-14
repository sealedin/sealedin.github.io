// The model list, prices, count and list date of the site come from the catalog the enclave signs and serves.
// This file is the one renderer of them. The browser runs it to refresh a page from the live catalog;
// tools/sync_catalog.mjs runs it to write the same regions into the HTML pages and their Markdown twins.
// A region is the text between <!-- catalog:NAME --> and <!-- /catalog:NAME -->; in HTML its parent
// element carries data-catalog="NAME". Catalog values reach the page as text only, never as markup.
(function () {
  'use strict';

  var URL = 'https://api.sealedin.ai/v1/catalog';
  var CLASS = 'class';
  var TITLES = { class: 'Two upstreams, automatic failover', chutes: 'Chutes', nearai: 'NEAR AI' };
  var WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
    'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  var ID = /^[A-Za-z0-9][A-Za-z0-9._\/-]*$/;
  var PRICE = /^\d+(\.\d+)?$/;
  var NAME = /^[a-z0-9-]+$/;
  var DATE = /^\d{4}-\d{2}-\d{2}$/;
  var MONO = "'IBM Plex Mono', monospace";

  // check returns what is wrong with a catalog, or '' when it can be rendered.
  function check(c) {
    if (!c || !Array.isArray(c.models) || c.models.length === 0) return 'no models';
    if (!DATE.test(c.list_as_of)) return 'bad list_as_of';
    var seen = {};
    for (var i = 0; i < c.models.length; i++) {
      var m = c.models[i];
      if (!m || !ID.test(m.id)) return 'bad id at ' + i;
      if (seen[m.id]) return 'duplicate id ' + m.id;
      seen[m.id] = true;
      if (!NAME.test(m.provider)) return 'bad provider of ' + m.id;
      if (!PRICE.test(m.input_usd_per_mtok) || !PRICE.test(m.output_usd_per_mtok)) return 'bad price of ' + m.id;
      var members = m.members || [];
      if (!Array.isArray(members)) return 'bad members of ' + m.id;
      if ((m.provider === CLASS) !== (members.length > 0)) return 'members and provider disagree for ' + m.id;
      for (var j = 0; j < members.length; j++) {
        if (!members[j] || !NAME.test(members[j].provider) || !ID.test(members[j].upstream_id)) return 'bad member of ' + m.id;
      }
    }
    return '';
  }

  // NAMES are the display names of the ids we know. They are the site's wording, not a catalog fact:
  // an id that is not here is shown under the name derived from it, so a new model needs no edit.
  var NAMES = {
    'qwen3.8-27b': 'Qwen3.8-27B',
    'qwen3.8-27b-uncensored': 'Qwen3.8-27B Uncensored',
    'deepseek-v4.1-flash-uncensored': 'DeepSeek-V4.1-Flash Uncensored',
    'chutes/moonshotai/Kimi-K3-TEE': 'Kimi-K3',
    'chutes/zai-org/GLM-5.2-TEE': 'GLM-5.2',
    'chutes/Amazon-FMR/Ergo-TEE': 'Ergo',
    'chutes/dealignai/GLM-5.3-Flash-UNCENSORED-TEE': 'GLM-5.3-Flash Uncensored',
    'chutes/coder3101/gemma-4-31B-it-heretic-TEE': 'Gemma-4-31B Heretic',
    'chutes/Qwen/Qwen4-35B-A3B-TEE': 'Qwen4-35B',
    'chutes/google/gemma-4-26B-A4B-it-TEE': 'Gemma-4-26B',
    'chutes/google/gemma-4-31B-turbo-TEE': 'Gemma-4-31B Turbo',
    'chutes/thinkingmachines/Inkling-2-Mini-TEE': 'Inkling-2-Mini',
    'nearai/deepseek-ai/DeepSeek-V4.1-Flash-1017': 'DeepSeek-V4.1-Flash',
    'nearai/z-ai/glm-5.3-flash': 'GLM-5.3-Flash'
  };

  // label is the display name of a model: the known name, else the last part of its id without the enclave suffix.
  function label(m) {
    return Object.prototype.hasOwnProperty.call(NAMES, m.id) ? NAMES[m.id] : m.id.split('/').pop().replace(/-TEE$/, '');
  }

  // named is the label in front of an id, left out where the id is its own label.
  function named(m, sep) {
    return label(m) === m.id ? '' : label(m) + (sep || ' ');
  }

  function price(m) {
    return m.input_usd_per_mtok + ' / ' + m.output_usd_per_mtok;
  }

  function title(provider) {
    return TITLES[provider] || provider;
  }

  // route names the upstreams of a class in the order they are tried.
  function route(m) {
    return m.members.map(function (x) { return title(x.provider) + ' ' + x.upstream_id; }).join(', then ');
  }

  // groups puts the classes first, then each provider in the order the catalog first names it.
  function groups(c) {
    var order = [CLASS];
    c.models.forEach(function (m) { if (order.indexOf(m.provider) < 0) order.push(m.provider); });
    return order.map(function (p) {
      return { title: title(p), models: c.models.filter(function (m) { return m.provider === p; }) };
    }).filter(function (g) { return g.models.length > 0; });
  }

  function word(n) {
    return n < WORDS.length ? WORDS[n] : String(n);
  }

  function capital(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function el(tag, style, children, attrs) {
    return { tag: tag, style: style, attrs: attrs || {}, children: children };
  }

  function modelsTable(c) {
    var rows = [];
    groups(c).forEach(function (g) {
      rows.push(el('tr', 'border-top: 3px solid #1A1714', [
        el('th', "padding: 22px 0 8px; font-family: 'Barlow Condensed', sans-serif; font-weight: 700; font-size: 14px; letter-spacing: 0.14em; text-transform: uppercase; color: #7A5A1E; text-align: left",
          [g.title], { colspan: '2', scope: 'colgroup' })
      ]));
      g.models.forEach(function (m) {
        var cell = [
          el('span', "display: block; font-family: 'Big Shoulders Stencil', sans-serif; font-weight: 900; font-size: clamp(21px, 3vw, 32px); line-height: 1.1; text-transform: uppercase", [label(m)])
        ];
        // A class id is its own label, so it is not printed twice.
        if (label(m) !== m.id) {
          cell.push(el('code', 'display: block; margin-top: 4px; font: 400 12px/1.45 ' + MONO + '; overflow-wrap: anywhere', [m.id]));
        }
        if (m.provider === CLASS) {
          cell.push(el('span', 'display: block; margin-top: 4px; font-size: 13px; line-height: 1.45; overflow-wrap: anywhere', [route(m)]));
        }
        rows.push(el('tr', 'border-top: 1px solid #1A1714', [
          el('td', 'padding: 14px 8px 14px 0', cell),
          el('td', 'padding: 14px 0 14px 8px; text-align: right; white-space: nowrap; vertical-align: top; font: 400 clamp(14px, 2vw, 22px) ' + MONO, [price(m)])
        ]));
      });
    });
    return rows;
  }

  function modelsTableMd(c) {
    return groups(c).map(function (g) {
      var rows = g.models.map(function (m) {
        var name = named(m) + '`' + m.id + '`' + (m.provider === CLASS ? ': ' + route(m) : '');
        return '| ' + name + ' | ' + price(m) + ' |';
      });
      return '### ' + g.title + '\n\n| Model | Price |\n|---|---:|\n' + rows.join('\n');
    }).join('\n\n');
  }

  function homeModels(c) {
    return groups(c).map(function (g) {
      return el('div', 'min-width: 0', [
        el('div', 'display: flex; align-items: center; height: 18px', [
          el('span', 'width: 14px; height: 18px; background: #D9B518; border: 1px solid #1A1714; box-sizing: border-box', []),
          el('span', 'flex: 1; height: 8px; background: repeating-linear-gradient(90deg, #F3D02B 0 4px, #D9B518 4px 6px)', [])
        ], { 'aria-hidden': 'true' }),
        el('h3', "margin: 14px 0 10px; font-family: 'Big Shoulders', sans-serif; font-weight: 900; font-size: 32px; line-height: 1.1; text-transform: uppercase", [g.title]),
        el('ul', 'margin: 0; padding: 0; list-style: none; border-bottom: 1px solid #1A1714', g.models.map(function (m) {
          return el('li', 'display: flex; justify-content: space-between; align-items: baseline; gap: 16px; padding: 12px 0; border-top: 1px solid #1A1714', [
            el('span', 'font-weight: 500; font-size: 18px; overflow-wrap: anywhere; min-width: 0', [label(m)]),
            el('span', 'flex: none; font: 400 15px ' + MONO, [price(m)])
          ]);
        }))
      ]);
    });
  }

  function homeModelsMd(c) {
    return groups(c).map(function (g) {
      var rows = g.models.map(function (m) { return '| ' + label(m) + ' | ' + price(m) + ' |'; });
      return '### ' + g.title + '\n\n| Model | Price |\n|---|---:|\n' + rows.join('\n');
    }).join('\n\n');
  }

  // agentsModels is the plain list of agents.html and agents.md, the same characters in both.
  function agentsModels(c) {
    var width = Math.max.apply(null, c.models.map(function (m) { return m.id.length; }));
    var lines = [];
    groups(c).forEach(function (g) {
      g.models.forEach(function (m) {
        lines.push(m.id + new Array(width - m.id.length + 4).join(' ') + price(m));
        if (m.provider === CLASS) lines.push('  class: ' + route(m));
      });
    });
    return lines.join('\n');
  }

  function modelIds(c) {
    var items = [];
    groups(c).forEach(function (g) {
      g.models.forEach(function (m) {
        items.push(el('li', 'margin-bottom: 8px', [named(m, ': '), el('code', 'font: 400 14px ' + MONO + '; overflow-wrap: anywhere', [m.id])]));
      });
    });
    return items;
  }

  function modelIdsMd(c) {
    var lines = [];
    groups(c).forEach(function (g) {
      g.models.forEach(function (m) { lines.push('- ' + named(m, ': ') + '`' + m.id + '`'); });
    });
    return lines.join('\n');
  }

  function text(f) {
    return { inline: true, html: function (c) { return [f(c)]; }, md: f };
  }

  var regions = {
    'count': text(function (c) { return word(c.models.length); }),
    'count-cap': text(function (c) { return capital(word(c.models.length)); }),
    'list-date': text(function (c) { return c.list_as_of; }),
    'agents-models': text(agentsModels),
    'models-table': { html: modelsTable, md: modelsTableMd },
    'home-models': { html: homeModels, md: homeModelsMd },
    'model-ids': { html: modelIds, md: modelIdsMd }
  };

  function escape(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // toHTML writes a node as markup, with every text and attribute value escaped.
  function toHTML(node) {
    if (typeof node === 'string') return escape(node);
    var attrs = Object.keys(node.attrs).map(function (k) { return ' ' + k + '="' + escape(node.attrs[k]) + '"'; }).join('');
    return '<' + node.tag + attrs + ' style="' + escape(node.style) + '">' + node.children.map(toHTML).join('') + '</' + node.tag + '>';
  }

  function toDOM(node) {
    if (typeof node === 'string') return document.createTextNode(node);
    var e = document.createElement(node.tag);
    Object.keys(node.attrs).forEach(function (k) { e.setAttribute(k, node.attrs[k]); });
    e.style.cssText = node.style;
    node.children.forEach(function (child) { e.appendChild(toDOM(child)); });
    return e;
  }

  // The page already holds the catalog of the last build, so a failed fetch or a catalog that
  // does not pass the check leaves it as it is.
  function refresh() {
    var hooks = document.querySelectorAll('[data-catalog]');
    if (hooks.length === 0) return;
    fetch(URL).then(function (r) {
      if (!r.ok) throw new Error('catalog ' + r.status);
      return r.json();
    }).then(function (c) {
      if (check(c) !== '') return;
      hooks.forEach(function (hook) {
        var region = regions[hook.getAttribute('data-catalog')];
        if (!region) return;
        var nodes = region.html(c).map(toDOM);
        hook.replaceChildren.apply(hook, nodes);
      });
    }).catch(function () {});
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { URL: URL, check: check, regions: regions, toHTML: toHTML, label: label };
  } else if (typeof document !== 'undefined') {
    refresh();
  }
})();
