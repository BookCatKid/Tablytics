(function() {
  'use strict';

  const MAX_NODES = 10000;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const data = {
    tags: {},
    nodeCount: 0,
    maxDepth: 0,
    scriptCount: 0,
    stylesheetCount: 0,
    iframeCount: 0,
    images: {
      formats: {},
      dimensions: [],
      total: 0
    },
    techStack: {}
  };

  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_ELEMENT,
    {
      acceptNode(node) {
        return NodeFilter.FILTER_ACCEPT;
      }
    }
  );

  let node;
  while ((node = walker.nextNode())) {
    data.nodeCount++;

    if (data.nodeCount > MAX_NODES) {
      return;
    }

    if (node.namespaceURI === SVG_NS) {
      continue;
    }

    const tag = node.localName;
    data.tags[tag] = (data.tags[tag] || 0) + 1;
  }

  data.maxDepth = calculateMaxDepth(document.body);
  data.scriptCount = document.querySelectorAll('script').length;
  data.stylesheetCount = document.querySelectorAll('link[rel="stylesheet"]').length;
  data.iframeCount = document.querySelectorAll('iframe').length;

  const images = document.querySelectorAll('img');
  data.images.total = images.length;

  images.forEach(img => {
    const src = img.src || '';
    const format = getFormat(src);
    if (format) {
      data.images.formats[format] = (data.images.formats[format] || 0) + 1;
    }

    if (img.naturalWidth && img.naturalHeight) {
      data.images.dimensions.push({
        width: img.naturalWidth,
        height: img.naturalHeight,
        ratio: (img.naturalWidth / img.naturalHeight).toFixed(2)
      });
    }
  });

  data.techStack = detectTechStack();

  chrome.runtime.sendMessage({
    type: 'STRUCTURAL_DATA',
    payload: data
  });

  function calculateMaxDepth(node, depth = 1) {
    if (!node || !node.childNodes || node.childNodes.length === 0) {
      return depth;
    }

    let max = depth;

    for (let i = 0; i < node.childNodes.length; i++) {
      const child = node.childNodes[i];

      if (child.nodeType === Node.ELEMENT_NODE && child.namespaceURI !== SVG_NS) {
        const childDepth = calculateMaxDepth(child, depth + 1);
        if (childDepth > max) {
          max = childDepth;
        }
      }
    }

    return max;
  }

  function getFormat(src) {
    if (!src) return null;

    if (src.startsWith('data:')) {
      const match = src.match(/data:image\/([^;]+)/);
      return match ? match[1] : null;
    }

    const match = src.match(/\.([a-z]+)(\?|$)/i);
    return match ? match[1].toLowerCase() : null;
  }

  function detectTechStack() {
    const tech = {};

    if (document.querySelector('[data-reactroot]') ||
        document.querySelector('[data-reactid]') ||
        document.getElementById('__next') ||
        window.React) {
      tech.react = true;
    }

    if (document.querySelector('[data-v-]') || window.Vue) {
      tech.vue = true;
    }

    if (document.querySelector('[ng-app]') ||
        document.querySelector('[ng-version]') ||
        window.ng) {
      tech.angular = true;
    }

    if (document.querySelector('[class*="svelte-"]')) {
      tech.svelte = true;
    }

    if (document.querySelector('#wpadminbar') ||
        document.querySelector('[class*="wp-"]')) {
      tech.wordpress = true;
    }

    if (window.Shopify) {
      tech.shopify = true;
    }

    if (document.querySelector('[data-wf-]')) {
      tech.webflow = true;
    }

    for (const el of document.querySelectorAll('[class]')) {
      const cls = el.className;
      if (typeof cls !== 'string') continue;

      if (!tech.tailwind && (cls.includes('tw-') ||
          (cls.includes('flex') && cls.includes('bg-') && cls.includes('px-')))) {
        tech.tailwind = true;
      }

      if (!tech.bootstrap && (cls.includes('btn-') || cls.includes('container-'))) {
        tech.bootstrap = true;
      }

      if (tech.tailwind && tech.bootstrap) break;
    }

    return tech;
  }
})();
