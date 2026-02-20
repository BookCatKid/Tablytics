(function() {
  'use strict';

  const MAX_NODES = 10000;

  const allNodes = document.querySelectorAll('*');
  if (allNodes.length > MAX_NODES) {
    return;
  }

  const data = {
    tags: {},
    nodeCount: allNodes.length,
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

  allNodes.forEach(el => {
    const tag = el.tagName.toLowerCase();
    data.tags[tag] = (data.tags[tag] || 0) + 1;
  });

  data.maxDepth = getMaxDepth(document.body);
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

  function getMaxDepth(node, depth = 0) {
    if (!node || !node.children || !node.children.length) {
      return depth;
    }
    let max = depth;
    for (const child of node.children) {
      max = Math.max(max, getMaxDepth(child, depth + 1));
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
    const html = document.documentElement.outerHTML;

    if (document.querySelector('[data-reactroot]') ||
        document.querySelector('[data-reactid]') ||
        html.includes('__NEXT_DATA__') ||
        html.includes('__REACT_DEVTOOLS') ||
        document.getElementById('__next')) {
      tech.react = true;
    }

    if (document.querySelector('[data-v-]') ||
        html.includes('__VUE__') ||
        document.querySelector('[class*="vue-"]')) {
      tech.vue = true;
    }

    if (document.querySelector('[ng-app]') ||
        document.querySelector('[ng-version]') ||
        document.querySelector('[ng-binding]') ||
        window.ng) {
      tech.angular = true;
    }

    if (document.querySelector('[class*="svelte-"]')) {
      tech.svelte = true;
    }

    if (html.includes('wp-content') ||
        html.includes('wp-includes') ||
        document.querySelector('#wpadminbar') ||
        document.querySelector('[class*="wp-"]')) {
      tech.wordpress = true;
    }

    if (html.includes('Shopify') ||
        window.Shopify ||
        document.querySelector('[class*="shopify"]')) {
      tech.shopify = true;
    }

    if (html.includes('webflow') ||
        document.querySelector('[data-wf-]') ||
        document.querySelector('[class*="w-"]')) {
      tech.webflow = true;
    }

    const classList = [];
    document.querySelectorAll('[class]').forEach(el => {
      if (typeof el.className === 'string') {
        classList.push(...el.className.split(' '));
      }
    });
    const classes = classList.join(' ');

    if (classes.includes('tw-') ||
        (classes.includes('flex') && classes.includes('bg-') && classes.includes('px-'))) {
      tech.tailwind = true;
    }

    if (classes.includes('btn-') ||
        classes.includes('container-') ||
        classes.includes('row-') ||
        document.querySelector('[class*="bootstrap"]')) {
      tech.bootstrap = true;
    }

    return tech;
  }
})();
