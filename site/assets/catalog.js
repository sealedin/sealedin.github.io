// The model list, prices, counts, limits and list date of the site come from the catalog the enclave signs and serves;
// the follower bonus terms come from the bonus service. This file is the one renderer of them. The browser runs it to
// refresh a page from the live sources; tools/sync_catalog.mjs runs it to write the same regions into the HTML pages,
// their Markdown twins and the text files. A region is the text between <!-- catalog:NAME --> and <!-- /catalog:NAME -->;
// in HTML its parent element carries data-catalog="NAME". Values reach the page as text only, never as markup.
// A region whose source lacks the value it shows renders nothing, and what the page already says stays.
(function () {
  'use strict';

  var URL = 'https://api.sealedin.ai/v1/catalog';
  var BONUS_URL = 'https://bonus.sealedin.ai/x/terms';
  var CLASS = 'class';
  var TITLES = { class: 'Two upstreams, automatic failover', chutes: 'Chutes', nearai: 'NEAR AI' };
  // UPSTREAMS are the names of the providers in a sentence.
  var UPSTREAMS = { chutes: 'Chutes', nearai: 'NEAR AI Cloud' };
  var WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
    'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  var ID = /^[A-Za-z0-9][A-Za-z0-9._\/-]*$/;
  var PRICE = /^\d+(\.\d+)?$/;
  var NAME = /^[a-z0-9-]+$/;
  var DATE = /^\d{4}-\d{2}-\d{2}$/;
  var DISPLAY = /^[A-Za-z0-9][A-Za-z0-9 ._+()-]{0,63}$/;
  var LINK = /^https:\/\/[A-Za-z0-9.-]+(\/[A-Za-z0-9._~\/-]*)?$/;
  var LIMITS = ['default_requests_per_minute', 'parallel_requests', 'request_body_bytes', 'call_timeout_seconds',
    'key_recover_window_seconds', 'upstream_reattest_seconds'];
  var MONO = "'IBM Plex Mono', monospace";

  // count tells a whole positive number of a size a page can show.
  function count(n) {
    return typeof n === 'number' && Number.isInteger(n) && n > 0 && n <= 1e12;
  }

  // checkBonus returns what is wrong with the bonus terms, or '' when they can be rendered.
  function checkBonus(t) {
    if (!t || typeof t !== 'object') return 'no terms';
    if (!(typeof t.budget_usd === 'number' && t.budget_usd > 0 && t.budget_usd <= 1e6)) return 'bad budget_usd';
    if (!count(t.max_keys)) return 'bad max_keys';
    if (!count(t.min_account_age_days) && t.min_account_age_days !== 0) return 'bad min_account_age_days';
    if (!count(t.min_followers) && t.min_followers !== 0) return 'bad min_followers';
    return '';
  }

  // check returns what is wrong with a catalog, or '' when it can be rendered.
  function check(c) {
    if (!c || !Array.isArray(c.models) || c.models.length === 0) return 'no models';
    if (c.list_sources === undefined) {
      if (!DATE.test(c.list_as_of)) return 'bad list_as_of';
    } else {
      if (!Array.isArray(c.list_sources) || c.list_sources.length === 0) return 'bad list_sources';
      for (var s = 0; s < c.list_sources.length; s++) {
        var source = c.list_sources[s];
        if (!source || !NAME.test(source.provider) || !LINK.test(source.url) || !DATE.test(source.as_of)) return 'bad list source ' + s;
      }
    }
    if (c.limits !== undefined) {
      if (!c.limits || typeof c.limits !== 'object' || Array.isArray(c.limits)) return 'bad limits';
      if (c.limits.min_purchase_usd !== undefined && !(typeof c.limits.min_purchase_usd === 'string' && PRICE.test(c.limits.min_purchase_usd))) return 'bad limit min_purchase_usd';
      for (var l = 0; l < LIMITS.length; l++) {
        if (c.limits[LIMITS[l]] !== undefined && !count(c.limits[LIMITS[l]])) return 'bad limit ' + LIMITS[l];
      }
    }
    var seen = {};
    for (var i = 0; i < c.models.length; i++) {
      var m = c.models[i];
      if (!m || !ID.test(m.id)) return 'bad id at ' + i;
      if (seen[m.id]) return 'duplicate id ' + m.id;
      seen[m.id] = true;
      if (!NAME.test(m.provider)) return 'bad provider of ' + m.id;
      if (!PRICE.test(m.input_usd_per_mtok) || !PRICE.test(m.output_usd_per_mtok)) return 'bad price of ' + m.id;
      if (m.name !== undefined && !(typeof m.name === 'string' && DISPLAY.test(m.name))) return 'bad name of ' + m.id;
      if (m.uncensored !== undefined && typeof m.uncensored !== 'boolean') return 'bad uncensored of ' + m.id;
      if (m.max_input_tokens !== undefined && !count(m.max_input_tokens)) return 'bad max_input_tokens of ' + m.id;
      if (m.max_output_tokens !== undefined && !count(m.max_output_tokens)) return 'bad max_output_tokens of ' + m.id;
      var members = m.members || [];
      if (!Array.isArray(members)) return 'bad members of ' + m.id;
      if ((m.provider === CLASS) !== (members.length > 0)) return 'members and provider disagree for ' + m.id;
      for (var j = 0; j < members.length; j++) {
        if (!members[j] || !NAME.test(members[j].provider) || !ID.test(members[j].upstream_id)) return 'bad member of ' + m.id;
      }
    }
    return '';
  }

  // label is the display name of a model: the catalog's name, else the last part of its id without the enclave suffix.
  function label(m) {
    return typeof m.name === 'string' ? m.name : m.id.split('/').pop().replace(/-TEE$/, '');
  }

  // named is the label in front of an id, left out where the id is its own label.
  function named(m, sep) {
    return label(m) === m.id ? '' : label(m) + (sep || ' ');
  }

  function price(m) {
    return m.input_usd_per_mtok + ' / ' + m.output_usd_per_mtok;
  }

  // tokens writes a token count in binary units: thousands as K (n / 1024, rounded to a whole number), and from
  // 1024K up millions as M (n / 1048576, rounded to one decimal, a trailing .0 dropped). 65536 is 64K, 262144 is 256K,
  // 1048576 is 1M. Below 1024 the number itself.
  function tokens(n) {
    if (n < 1024) return String(n);
    if (n < 1048576 - 512) return Math.round(n / 1024) + 'K';
    return String(Math.round(n / 104857.6) / 10) + 'M';
  }

  // tagged tells whether a model is to be marked uncensored next to the text shown for it, which may say so already.
  function tagged(m, shown) {
    return m.uncensored === true && !/uncensored/i.test(shown);
  }

  // facts are the limits of a model in words, and the uncensored mark where the text shown does not carry it.
  function facts(m, shown, output) {
    var parts = [];
    if (m.max_input_tokens !== undefined) parts.push('context ' + tokens(m.max_input_tokens));
    if (m.max_output_tokens !== undefined) parts.push(output + ' ' + tokens(m.max_output_tokens));
    if (tagged(m, shown)) parts.push('uncensored');
    return parts.join(', ');
  }

  // listDate is the day of the newest price list the catalog names.
  function listDate(c) {
    if (c.list_sources === undefined) return c.list_as_of;
    return c.list_sources.map(function (s) { return s.as_of; }).sort().pop();
  }

  // upstreams names the providers in the order the catalog lists them, joined for a sentence.
  function upstreams(c, last) {
    var ids = [];
    function add(p) { if (p !== CLASS && ids.indexOf(p) < 0) ids.push(p); }
    if (c.list_sources !== undefined) {
      c.list_sources.forEach(function (s) { add(s.provider); });
    } else {
      c.models.forEach(function (m) { add(m.provider); });
      c.models.forEach(function (m) { (m.members || []).forEach(function (x) { add(x.provider); }); });
    }
    var names = ids.map(function (p) { return UPSTREAMS[p] || p; });
    if (names.length < 2) return names.join('');
    return names.slice(0, -1).join(', ') + ' ' + last + ' ' + names[names.length - 1];
  }

  // uncensored counts the models the catalog marks so, or null when it does not mark any model either way.
  function uncensored(c) {
    if (!c.models.some(function (m) { return typeof m.uncensored === 'boolean'; })) return null;
    var n = c.models.filter(function (m) { return m.uncensored === true; }).length;
    return n === 0 ? null : n;
  }

  // limit reads one limit of the catalog through f, or null when the catalog does not carry it.
  function limit(name, f) {
    return function (c) {
      return c.limits && c.limits[name] !== undefined ? String(f(c.limits[name])) : null;
    };
  }

  function same(v) { return v; }
  function tenth(n) { return Math.round(n * 10) / 10; }
  function minutes(seconds) { return tenth(seconds / 60); }
  function mebibytes(bytes) { return tenth(bytes / 1048576); }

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
          el('span', "display: block; font-family: 'Big Shoulders', sans-serif; font-weight: 900; font-size: clamp(21px, 3vw, 32px); line-height: 1.1; text-transform: uppercase", [label(m)])
        ];
        // A class id is its own label, so it is not printed twice.
        if (label(m) !== m.id) {
          cell.push(el('code', 'display: block; margin-top: 4px; font: 400 12px/1.45 ' + MONO + '; overflow-wrap: anywhere', [m.id]));
        }
        if (m.provider === CLASS) {
          cell.push(el('span', 'display: block; margin-top: 4px; font-size: 13px; line-height: 1.45; overflow-wrap: anywhere', [route(m)]));
        }
        var about = facts(m, label(m), 'output up to');
        if (about !== '') {
          cell.push(el('span', 'display: block; margin-top: 4px; font-size: 13px; line-height: 1.45', [capital(about)]));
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
    var sized = c.models.some(function (m) { return m.max_input_tokens !== undefined || m.max_output_tokens !== undefined; });
    function size(n) { return n === undefined ? '' : tokens(n); }
    return groups(c).map(function (g) {
      var rows = g.models.map(function (m) {
        var name = named(m) + '`' + m.id + '`' + (tagged(m, label(m)) ? ' (uncensored)' : '') + (m.provider === CLASS ? ': ' + route(m) : '');
        var sizes = sized ? size(m.max_input_tokens) + ' | ' + size(m.max_output_tokens) + ' | ' : '';
        return '| ' + name + ' | ' + sizes + price(m) + ' |';
      });
      var head = sized ? '| Model | Context | Max output | Price |\n|---|---:|---:|---:|\n' : '| Model | Price |\n|---|---:|\n';
      return '### ' + g.title + '\n\n' + head + rows.join('\n');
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
            el('span', 'font-weight: 500; font-size: 18px; overflow-wrap: anywhere; min-width: 0', tagged(m, label(m))
              ? [label(m), el('span', 'font-weight: 400; font-size: 13px', [' uncensored'])] : [label(m)]),
            el('span', 'flex: none; font: 400 15px ' + MONO, [price(m)])
          ]);
        }))
      ]);
    });
  }

  function homeModelsMd(c) {
    return groups(c).map(function (g) {
      var rows = g.models.map(function (m) { return '| ' + label(m) + (tagged(m, label(m)) ? ' (uncensored)' : '') + ' | ' + price(m) + ' |'; });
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
        var about = facts(m, m.id, 'max output');
        if (about !== '') lines.push('  ' + about);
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

  // text is a region of plain words, the same in a page and in its twin. f answers null to leave the region as it is.
  function text(f, source) {
    return { inline: true, source: source || 'catalog', md: f, html: function (c) {
      var words = f(c);
      return words === null ? null : [words];
    } };
  }

  // bonus is a region read from the terms of the bonus service.
  function bonus(name) {
    return text(function (t) { return String(t[name]); }, 'bonus');
  }

  // Stable URLs are derived from the exact public ID, never from a mutable display name.
  function modelSlug(m) { return 'model-' + m.id.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, ''); }
  function modelPath(m) { return '/' + modelSlug(m); }
  function selected(c) { return c.models.find(function (m) { return m.id === c.page_model_id; }); }
  function abliterated(m) {
    return /abliterated/i.test(m.upstream_id || '') || (m.members || []).some(function (x) { return /abliterated/i.test(x.upstream_id); });
  }
  function modelCards(c, filter) {
    var models = c.models.filter(filter || function () { return true; });
    if (!models.length) return [el('p', '', ['No matching models are currently listed. Check the full model catalog.'])];
    return models.map(function (m) {
      return el('article', '', [
        el('p', '', [m.uncensored === true ? 'Uncensored' : 'Standard'], { class: 'eyebrow' }),
        el('h3', '', [el('a', '', [label(m)], { href: modelPath(m) })]),
        el('code', '', [m.id]),
        el('p', '', [facts(m, label(m), 'max output')]),
        el('p', '', ['$' + m.input_usd_per_mtok + ' input / $' + m.output_usd_per_mtok + ' output per 1M tokens'], { class: 'price' }),
        el('p', '', [m.provider === CLASS ? 'Ordered upstream failover. See the route details.' : title(m.provider) + ' · Attested inference'])
      ], { class: 'model-card' });
    });
  }
  function modelCardsMd(c, filter) {
    var models = c.models.filter(filter || function () { return true; });
    if (!models.length) return 'No matching models are currently listed. Check the full model catalog.';
    return models.map(function (m) {
      return '### [' + label(m) + '](' + modelPath(m) + '.md)\n\n`' + m.id + '`\n\n' +
        (m.uncensored === true ? 'Uncensored. ' : 'Standard. ') + capital(facts(m, label(m), 'max output')) +
        '\n\n$' + m.input_usd_per_mtok + ' input / $' + m.output_usd_per_mtok + ' output per 1M tokens.\n\n' +
        (m.provider === CLASS ? 'Ordered upstream failover. See the route details.' : title(m.provider) + ' · Attested inference');
    }).join('\n\n');
  }
  function detailRows(c) {
    var m = selected(c);
    if (!m) return [['Availability', 'Not in the current catalog. Choose an available model before calling the API.']];
    return [
      ['Model ID', m.id], ['Model type', m.uncensored === true ? 'Uncensored' : m.uncensored === false ? 'Standard' : 'Not specified'],
      ['Input price / 1M tokens', '$' + m.input_usd_per_mtok], ['Output price / 1M tokens', '$' + m.output_usd_per_mtok],
      ['Maximum input tokens', m.max_input_tokens === undefined ? 'Not specified' : String(m.max_input_tokens)],
      ['Maximum output tokens', m.max_output_tokens === undefined ? 'Not specified' : String(m.max_output_tokens)],
      ['Route', m.provider === CLASS ? route(m) : title(m.provider) + ' / ' + (m.upstream_id || m.id)],
      ['Price list date', listDate(c)]
    ];
  }
  function modelDetails(c) {
    return [el('dl', '', detailRows(c).map(function (row) {
      return el('div', '', [el('dt', '', [row[0]]), el('dd', '', [row[1]])]);
    }), { class: 'model-facts' })];
  }
  function modelDetailsMd(c) {
    return '| Detail | Value |\n|---|---|\n' + detailRows(c).map(function (row) { return '| ' + row.join(' | ') + ' |'; }).join('\n');
  }
  function cards(filter) { return { source: 'catalog', html: function (c) { return modelCards(c, filter); }, md: function (c) { return modelCardsMd(c, filter); } }; }

  var regions = {
    'model-directory': cards(),
    'uncensored-directory': cards(function (m) { return m.uncensored === true; }),
    'abliterated-directory': cards(abliterated),
    'model-details': { source: 'catalog', html: modelDetails, md: modelDetailsMd },
    'count': text(function (c) { return word(c.models.length); }),
    'count-cap': text(function (c) { return capital(word(c.models.length)); }),
    'list-date': text(listDate),
    'upstreams-and': text(function (c) { return upstreams(c, 'and'); }),
    'upstreams-or': text(function (c) { return upstreams(c, 'or'); }),
    'uncensored-among': text(function (c) {
      var n = uncensored(c);
      return n === null ? null : word(n) + ' of them uncensored';
    }),
    'uncensored-cap': text(function (c) {
      var n = uncensored(c);
      return n === null ? null : capital(word(n)) + ' uncensored ' + (n === 1 ? 'model' : 'models');
    }),
    'limit-min-purchase': text(limit('min_purchase_usd', same)),
    'limit-rpm': text(limit('default_requests_per_minute', same)),
    'limit-parallel': text(limit('parallel_requests', same)),
    'limit-body-mib': text(limit('request_body_bytes', mebibytes)),
    'limit-call-minutes': text(limit('call_timeout_seconds', minutes)),
    'limit-recover-minutes': text(limit('key_recover_window_seconds', minutes)),
    'limit-reattest-minutes': text(limit('upstream_reattest_seconds', minutes)),
    'bonus-usd': bonus('budget_usd'),
    'bonus-keys': bonus('max_keys'),
    'bonus-age-days': bonus('min_account_age_days'),
    'bonus-followers': bonus('min_followers'),
    'agents-models': text(agentsModels),
    'models-table': { source: 'catalog', html: modelsTable, md: modelsTableMd },
    'home-models': { source: 'catalog', html: homeModels, md: homeModelsMd },
    'model-ids': { source: 'catalog', html: modelIds, md: modelIdsMd }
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

  var SOURCES = { catalog: { url: URL, check: check }, bonus: { url: BONUS_URL, check: checkBonus } };

  // The page already holds what the last build read, so a failed fetch, a reply that does not pass its check or a
  // region the reply has no value for leaves it as it is. Each source is asked only by a page that shows it.
  function refresh() {
    var hooks = Array.prototype.slice.call(document.querySelectorAll('[data-catalog]'));
    Object.keys(SOURCES).forEach(function (name) {
      var mine = hooks.filter(function (hook) {
        var region = regions[hook.getAttribute('data-catalog')];
        return region && region.source === name;
      });
      if (mine.length === 0) return;
      fetch(SOURCES[name].url).then(function (r) {
        if (!r.ok) throw new Error(name + ' ' + r.status);
        return r.json();
      }).then(function (data) {
        if (SOURCES[name].check(data) !== '') return;
        // The buy forms read the purchase minimum from here.
        if (name === 'catalog' && typeof window !== 'undefined') {
          if (data.limits) window.sealedinLimits = data.limits;
          window.sealedinCatalog = data;
          if (typeof window.dispatchEvent === 'function' && typeof CustomEvent !== 'undefined') window.dispatchEvent(new CustomEvent('sealedin:catalog', { detail: data }));
        }
        mine.forEach(function (hook) {
          var modelId = hook.getAttribute('data-model-id');
          var context = modelId ? Object.assign({}, data, { page_model_id: modelId }) : data;
          var nodes = regions[hook.getAttribute('data-catalog')].html(context);
          if (nodes === null) return;
          hook.replaceChildren.apply(hook, nodes.map(toDOM));
        });
      }).catch(function () {});
    });
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { URL: URL, BONUS_URL: BONUS_URL, check: check, checkBonus: checkBonus, regions: regions, toHTML: toHTML, label: label, tokens: tokens, modelSlug: modelSlug, modelPath: modelPath, abliterated: abliterated };
  } else if (typeof document !== 'undefined') {
    refresh();
  }
})();
