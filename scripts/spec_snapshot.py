"""Shared DOM spec extraction used by the reference oracle and the delivery snapshot.

A spec is the numeric description of a state: for every visible node inside a root it keeps
the tag, the class list, the box and the typographic/colour declarations. Comparing specs says
*what* differs (line-height 20 vs 21, token A vs token B); comparing pixels only says *that*
something differs.
"""
from __future__ import annotations

SPEC_JS = r"""
(rootSelector) => {
  const root = document.querySelector(rootSelector) || document.body;
  const style = getComputedStyle(root);
  const nodes = [];
  const walk = (el) => {
    const rect = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (rect.width > 0 && rect.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.01) {
      const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ').trim();
      nodes.push({
        tag: el.tagName.toLowerCase(),
        cls: typeof el.className === 'string' ? el.className : '',
        text: own.slice(0, 80),
        rect: [Math.round(rect.left * 10) / 10, Math.round(rect.top * 10) / 10, Math.round(rect.width * 10) / 10, Math.round(rect.height * 10) / 10],
        font: [cs.fontSize, cs.lineHeight, cs.fontWeight, cs.fontFamily.split(',')[0].replace(/["']/g, '').trim()],
        color: cs.color,
        bg: cs.backgroundColor,
        bgImage: cs.backgroundImage === 'none' ? 'none' : cs.backgroundImage.slice(0, 120),
        box: [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft, cs.marginTop, cs.marginLeft,
              cs.borderTopLeftRadius, cs.gap, cs.borderTopWidth, cs.boxShadow === 'none' ? 'none' : 'shadow'],
        radius: [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius],
        borderColor: cs.borderTopColor,
        pseudo: ['::before', '::after'].map((slot) => {
          const ps = getComputedStyle(el, slot);
          if (ps.content === 'none' || ps.display === 'none') return null;
          const background = ps.backgroundColor !== 'rgba(0, 0, 0, 0)' ? ps.backgroundColor
            : (ps.backgroundImage !== 'none' ? ps.backgroundImage.slice(0, 80) : null);
          if (!background) return null;
          return {slot, background, radius: ps.borderTopLeftRadius, size: [ps.width, ps.height]};
        }).filter(Boolean),
      });
    }
    for (const child of el.children) walk(child);
  };
  walk(root);
  return {
    root: rootSelector,
    viewport: [window.innerWidth, window.innerHeight],
    theme: document.documentElement.dataset.theme || (document.body.dataset.theme || 'light'),
    fontFamily: style.fontFamily,
    fontSize: style.fontSize,
    nodeCount: root.querySelectorAll('*').length,
    nodes,
  };
}
"""


def extract(page, root_selector: str) -> dict:
    """Return the spec of one page state; `page` is a Playwright Page."""
    return page.evaluate(SPEC_JS, root_selector)
