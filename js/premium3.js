/* Premium sheets, set three: every sheet has its own arrangement of boxes and its own background.
   A page is written as a tree: w = wide photo, t = upright photo, x = place for the words; (A|B) side by side, (A/B) stacked.
   Photos keep their own shape (no cut); with more or fewer photos the same tree gets or loses places. */
const Tree3 = (() => {
  const AR = { w: 1.5, t: 2 / 3 };
  function parse(s) {
    let i = 0; const node = () => { if (s[i] !== '(') return { k: s[i++] }; i++; const A = node(), H = s[i++] === '|', B = node(); i++; return { A, B, H }; }; return node();
  }
  const leaves = (n, o = []) => { if (n.k) o.push(n); else { leaves(n.A, o); leaves(n.B, o); } return o; }, clone = n => n.k ? { k: n.k } : { A: clone(n.A), B: clone(n.B), H: n.H };
  function solve(n, g) {   // height = a * width + b
    if (n.k) { n.a = 1 / n.ar; n.b = 0; return n; } const A = solve(n.A, g), B = solve(n.B, g);
    if (!n.H) { n.a = A.a + B.a; n.b = A.b + B.b + g; } else { const T = 1 / A.a + 1 / B.a; n.a = 1 / T; n.b = (A.b / A.a + B.b / B.a - g) / T; } return n;
  }
  function put(n, x, y, w, g, o) {
    const h = n.a * w + n.b; if (n.k) { o.push({ x, y, w, h, l: n }); return o; }
    if (!n.H) { put(n.A, x, y, w, g, o); put(n.B, x, y + n.A.a * w + n.A.b + g, w, g, o); } else { const wa = (h - n.A.b) / n.A.a; put(n.A, x, y, wa, g, o); put(n.B, x + wa + g, y, w - wa - g, g, o); } return o;
  }
  /* places of one page; null when it can not be done */
  function fit(t, box, g) {
    const x = leaves(t).find(l => l.k === 'x'); let w = box.w;
    if (x) {
      const at = r => { x.ar = 1 / r; solve(t, g); return t.a * box.w + t.b; }; let lo = .1, hi = 8; if (at(lo) > box.h || at(hi) < box.h) return null;
      for (let i = 0; i < 20; i++) { const m = Math.sqrt(lo * hi); if (at(m) > box.h) hi = m; else lo = m; } at(lo);
    } else { solve(t, g); if (t.a * w + t.b > box.h) w = (box.h - t.b) / t.a; }
    if (!(w > 0)) return null; const h = t.a * w + t.b, c = put(t, box.x + (box.w - w) / 2, box.y + (box.h - h) / 2, w, g, []); return c.some(o => !(o.w > .4 && o.h > .4)) ? null : c;
  }
  /* one place more / less */
  function more(t, R) { const l = leaves(t).filter(n => n.k !== 'x'), n = l[Math.floor(R() * l.length)], k = n.k; delete n.k; n.A = { k }; n.B = { k }; n.H = k === 't' ? R() < .8 : R() < .4; return t; }
  function less(t, R) {
    const o = []; (function go(n) { if (n.k) return; for (const [a, b] of [['A', 'B'], ['B', 'A']]) if (n[a].k && n[a].k !== 'x' && leaves(n[b]).some(l => l.k !== 'x')) o.push([n, b]); go(n.A); go(n.B); })(t); if (!o.length) return null;
    const [n, b] = o[Math.floor(R() * o.length)], s = n[b]; delete n.k; if (s.k) { delete n.A; delete n.B; delete n.H; n.k = s.k; } else { n.H = s.H; const { A, B } = s; n.A = A; n.B = B; } return t;
  }
  return { AR, parse, leaves, clone, solve, fit, more, less };
})();

if (typeof DESIGNS !== 'undefined') (() => {
  // [name, look (number in PM2_LOOKS: background, ink, flowers), left page, right page]
  const LIST = [
    ['Sunlit Window', 4, '((w/w)|t)', '(((w|x)/w)|t)'],
    ['Blue Sky', 26, '(((t|w)/x)|(t/t))', 'w'],
    ['Rose Garden', 16, '(((w|w)/w)|t)', '(((t/t)|t)|(x/w))'],
    ['Olive Leaves', 36, '((t|w)/((w|w)|w))', '((t|(w|t))/(w|x))'],
    ['Royal Marble', 11, '((t|t)|(t/t))', '(((w|w)/w)|(x/w))'],
    ['Rainbow Boho', 41, '(t|(((w/w)|t)/x))', '((w|w)/(w|w))'],
    ['Mint Breeze', 28, '((w/x)|((w/w)/w))', '((w|w)/(t|(w|t)))'],
    ['Lemon Morning', 17, '(t|((t/t)|t))', '(((x/w)|(t/t))|t)'],
    ['Blush Gold', 51, '((t/t)|((x/w)|t))', '(((t|x)|t)/(w|w))'],
    ['Palm Resort', 19, '((w|(t|x))/(w|w))', '((w/w)|t)'],
    ['Peach Shadows', 62, 'w', '((x/(w|t))|(t/t))'],
    ['Lavender Field', 27, '(((t|t)|w)/(w|x))', '((t|w)/((w|w)|w))'],
    ['Golden Petals', 15, '(((w|x)/w)|t)', '((w/w)|(x/(t|t)))'],
    ['Green Waves', 57, '(((w|w)/w)|(x/w))', '((w|w)/(t|(w|t)))'],
    ['Pink Shadows', 32, '(t|(((w/w)|t)/x))', '(((w|w)/w)|t)'],
    ['Coffee Cream', 22, '(t|((t/t)|t))', '((w/x)|((w/w)/w))'],
    ['Emerald Silk', 7, '(((t/t)|t)|(x/w))', '((t|t)|(t/t))'],
    ['Desert Sun', 49, '(((x/w)|(t/t))|t)', '((w|w)/(w|w))'],
    ['White Marble Lines', 39, '(((t|w)/x)|(t/t))', '((t/t)|((x/w)|t))'],
    ['Rose Paper', 64, '((w/w)|t)', '((x/(w|t))|(t/t))'],
    ['Hanging Vines', 61, '(((t|t)|w)/(w|x))', 'w'],
    ['Peach Garden', 10, '((t|w)/((w|w)|w))', '((w|(t|x))/(w|w))'],
    ['Leaf Shade', 37, '(((w|x)/w)|t)', '((t|(w|t))/(w|x))'],
    ['Spring Corners', 13, '((w/w)|(x/(t|t)))', '(((t|x)|t)/(w|w))'],
    // sheets on the photo backdrops, and more drawn ones: the background is written out here
    ['Misty Garden', ['Misty Garden', 'pb_00', 'green', [], 'pk_el29', 0], 'w', '((w|(w/w))/(w|(w|x)))'],
    ['Palm Mist', ['Palm Mist', 'pb_02', 'green', [], 'pk_el23', 1], '((w/x)|((w|w)/w))', '(t|(w/x))'],
    ['Blue Berry', ['Blue Berry', 'pb_03', 'blue', [], 'pk_el46', 2, 1], '(t|(w/(w|x)))', '((w/w)|(w/(t|x)))'],
    ['Poppy Field', ['Poppy Field', 'pb_04', 'peach', [], 'pk_el17', 3, 1], '((w|(w/w))/(w|(x|w)))', '(t|(x/(t|t)))'],
    ['Moon Branch', ['Moon Branch', 'pb_05', 'grey', [], 'pk_el20', 4, 1], '((w/w)|(w/x))', '((w|(w/w))/(x|(w|w)))'],
    ['Sun Meadow', ['Sun Meadow', 'pb_06', 'green', [], 'pk_el41', 5, 1], '(t|(w/(t|(t|t))))', 'w'],
    ['Indigo Bloom', ['Indigo Bloom', 'pb_07', 'blue', [], 'pk_el24', 0, 1], '((w|w)/(w|x))', '((w|x)/(t|(w|w)))'],
    ['Olive Curve', ['Olive Curve', 'pb_09', 'green', ['pk_el53'], 'pk_el29', 1, 1], '(t|(w/(w|x)))', '(t|(x/(t|(w/w))))'],
    ['Red Hibiscus', ['Red Hibiscus', 'pb_10', 'pink', [], 'pk_el21', 2], '(t|((w|t)/(t|x)))', '(t|((w/t)|(t/t)))'],
    ['Soft Linen', ['Soft Linen', 'pb_11', 'beige', ['pk_el27', 'pk_el57'], 'pk_el14', 3], '(t|((t/t)|(w/t)))', '(t|((w|t)/(x|t)))'],
    ['Pebble Love', ['Pebble Love', 'pb_14', 'beige', [], 'pk_el23', 4, 1], 'w', '((w/t)|(t|(t/t)))'],
    ['Golden Sand', ['Golden Sand', 'pb_15', 'beige', ['pk_el60', 'pk_el19'], 'pk_el24', 5], '(t|(w/x))', '(t|((t|w)/(t|x)))'],
    ['Clay Paper', ['Clay Paper', 'pb_18', 'peach', [], 'pk_el17', 0, 1], '(t|((t|w)/(x|t)))', '(t|((w|t)/(x|t)))'],
    ['Flower Shadow', ['Flower Shadow', 'pb_19', 'grey', ['pk_el35'], 'pk_el20', 1], '(t|((w|w)/(t|(w/x))))', '((w/x)|((w|w)/w))'],
    ['Ginkgo Lace', ['Ginkgo Lace', 'pb_22', 'green', [], 'pk_el41', 2], '((w|x)/(w|(w|w)))', '(t|((w|w)/((w|w)/x)))'],
    ['Green Sunrise', ['Green Sunrise', 'pb_24', 'green', [], 'pk_el23', 3, 1], '(t|((w|w)/((w|t)/x)))', 'w'],
    ['Sage Wave', ['Sage Wave', 'pb_26', 'green', ['pk_el04'], 'pk_el29', 4, 1], '((w/x)|(w/(t|t)))', '(t|((w|t)/(t|x)))'],
    ['Little Leaf', ['Little Leaf', 'pb_27', 'green', [], 'pk_el41', 5], '((w|x)/(w|(w|t)))', '((w/x)|((t|t)/w))'],
    ['Daisy Autumn', ['Daisy Autumn', 'pb_29', 'peach', [], 'pk_el14', 0], '((w|x)/(w|(w|t)))', '(t|((w|w)/((t|w)/x)))'],
    ['Brown Fern', ['Brown Fern', 'pb_31', 'beige', [], 'pk_el24', 1, 1], '(t|((w|t)/(t|(w/x))))', '((w|x)/(w|(t|w)))'],
    ['Terracotta Arch', ['Terracotta Arch', 'pb_33', 'peach', ['pk_el50'], 'pk_el46', 2, 1], 'w', '(t|((w|t)/(t|(x/w))))'],
    ['Balloon Tree', ['Balloon Tree', 'pb_34', 'green', [], 'pk_el21', 3, 1], '((w/x)|(w/(t|t)))', '((w|x)/(t|(w|w)))'],
    ['Warm Clouds', ['Warm Clouds', 'pb_35', 'beige', ['pk_el45'], 'pk_el29', 4], '((w/w)|(w/(t|x)))', '((w|x)/(w|(t|t)))'],
    ['Magnolia', ['Magnolia', 'pb_36', 'green', [], 'pk_el23', 5, 1], '(t|((w|t)/(x|(w/w))))', '((w/w)|(w/(x|t)))'],
    ['Kraft Paper', ['Kraft Paper', 'pb_39', 'beige', ['pk_el05', 'pk_el54'], 'pk_el24', 0], '((w|x)/(w|(t|t)))', '(t|((w|t)/((w|w)/x)))'],
    ['Forest Mist', ['Forest Mist', 'pb_40', 'green', ['pk_el39'], 'pk_el20', 1], '(t|((w|x)/(t|(w/w))))', 'w'],
    ['Autumn Leaf', ['Autumn Leaf', 'pb_41', 'peach', [], 'pk_el17', 2, 1], '((w|w)/(w|(x|t)))', '((w/w)|(w/(x|t)))'],
    ['Palm Sand', ['Palm Sand', 'pb_43', 'beige', ['pk_el31'], 'pk_el14', 3], '((w/w)|(w/x))', '((w|w)/(t|(w|x)))'],
    ['Gold Twig', ['Gold Twig', 'pb_44', 'beige', [], 'pk_el24', 4], '(t|(w/x))', '(t|((t|w)/(t|(w/x))))'],
    ['Rose Water', ['Rose Water', 2, 'pink', ['pk_el52'], 'pk_el21', 5], '(t|((t|w)/(t|(x/w))))', '(t|(w/(w|x)))'],
    ['Mint Fern', ['Mint Fern', 17, 'green', [], 'pk_el41', 0], 'w', '(t|((t|w)/(x|(w/w))))'],
    ['Blush Leaves', ['Blush Leaves', 20, 'pink', ['pk_el63a', 'pk_el63b'], 'pk_el17', 1], '((w/w)|(w/x))', '(t|(x/(t|t)))'],
    ['Meadow Grass', ['Meadow Grass', 22, 'green', [], 'pk_el29', 2, 1], '((w/w)|(w/x))', '(t|((t|w)/(x|t)))'],
    ['Sky Fern', ['Sky Fern', 24, 'blue', [], 'pk_el46', 3], '(t|((t|w)/((w|w)/x)))', '((w|w)/(w|x))'],
    ['Berry Fern', ['Berry Fern', 25, 'pink', [], 'pk_el21', 4, 1], '(t|(x/(t|(w/w))))', '(t|((t/t)|((t|t)/x)))'],
    ['Mint Rings', ['Mint Rings', 39, 'green', ['pk_el47'], 'pk_el23', 5], '(t|((t|x)/(t|(t|t))))', 'w'],
    ['Lilac Ribbon', ['Lilac Ribbon', 48, 'lilac', ['pk_el45'], 'pk_el46', 0], '(t|((w|t)/(t|x)))', '(t|((t|w)/(t|x)))'],
    ['Peach Fern', ['Peach Fern', 28, 'peach', [], 'pk_el14', 1], '((w|x)/(w|(t|w)))', '(t|((w|t)/(x|t)))'],
    ['Blue Torn Paper', ['Blue Torn Paper', 57, 'blue', ['pk_el01'], 'pk_el20', 2], '(t|((t|w)/(t|x)))', '(t|((x|w)/(t|(w/w))))'],
    ['Sage Frame', ['Sage Frame', 78, 'green', ['pk_el55a', 'pk_el55b'], 'pk_el41', 3], '(t|((x|t)/(t|(t|t))))', '(t|((t|w)/(x|t)))'],
    // 'pm4 list': own styles with covers and strokes (STY below); every arrangement of boxes is used once
    ['Morning Mist', ['Morning Mist', 'pb_00', 'green', ['pk_el02', 'pk_el12'], 'pk_el29', 0, 1], '(t|(w/(w|w)))', '(((w|x)/w)|t)', 'mat'],
    ['Fern Window', ['Fern Window', 'pb_02', 'green', ['pk_el16'], 'pk_el23', 1, 1], '(t|((w|x)/(t|t)))', '(t|((t/w)|(w/t)))', 'stroke'],
    ['Blueberry Lane', ['Blueberry Lane', 'pb_03', 'blue', [], 'pk_el46', 2, 1], '(t|(t|(t/x)))', '(((w|w)/w)|t)', 'one'],
    ['Poppy Song', ['Poppy Song', 'pb_04', 'peach', [], 'pk_el17', 3, 1], '(t|(w/w))', '((w/x)|t)', 'half'],
    ['Quiet Moon', ['Quiet Moon', 'pb_05', 'grey', ['pk_el35'], 'pk_el20', 4, 1], '((x/w)|t)', '(t|((t/t)|t))', 'shift'],
    ['Green Sun', ['Green Sun', 'pb_06', 'green', [], 'pk_el41', 5, 1], 'w', '(t|(w/x))', 'bleed'],
    ['Indigo Leaf', ['Indigo Leaf', 'pb_07', 'blue', [], 'pk_el24', 0, 1], '(t|(t|(t/t)))', '(t|((x/t)|t))', 'mat'],
    ['Olive Hills', ['Olive Hills', 'pb_09', 'green', ['pk_el61'], 'pk_el29', 1, 1], '((w|x)/(w|t))', '(t|t)', 'side'],
    ['Hibiscus Letter', ['Hibiscus Letter', 'pb_10', 'pink', [], 'pk_el21', 2, 1], '((x/w)|t)', '((t/t)|(t|t))', 'half'],
    ['Linen Story', ['Linen Story', 'pb_11', 'beige', ['pk_el57', 'pk_el04'], 'pk_el14', 3, 1], '(t|((w/w)|(t/t)))', '(((x|w)/w)|t)', 'band'],
    ['Pebble Path', ['Pebble Path', 'pb_14', 'beige', ['pk_el37'], 'pk_el23', 4, 1], '((x/w)|(w/w))', '((w/w)|(t|(t/t)))', 'mat'],
    ['Honey Wash', ['Honey Wash', 'pb_15', 'gold', ['pk_el19', 'pk_el31'], 'pk_el24', 5, 1], 'w', '((w/(w|x))|t)', 'bleed'],
    ['Clay Canyon', ['Clay Canyon', 'pb_18', 'peach', ['pk_el50'], 'pk_el17', 0, 1], '((w/w)|((t/t)|t))', '(((w|t)/(t|x))|t)', 'one'],
    ['Petal Shade', ['Petal Shade', 'pb_19', 'grey', ['pk_el52'], 'pk_el20', 1, 1], '((w/(x|t))|t)', '((w/w)|t)', 'side'],
    ['Ginkgo Letter', ['Ginkgo Letter', 'pb_22', 'green', [], 'pk_el41', 2, 1], '((t/t)|((w/x)|t))', '(t|((t|w)/(t|w)))', 'shift'],
    ['Evening Meadow', ['Evening Meadow', 'pb_24', 'green', [], 'pk_el23', 3, 1], '(t|((t/t)|t))', '(((t|w)/(x|t))|t)', 'one'],
    ['Sage River', ['Sage River', 'pb_26', 'green', ['pk_el47'], 'pk_el29', 4, 1], '(t|(x/(t|t)))', '((w/(w|w))|t)', 'half'],
    ['White Leaf', ['White Leaf', 'pb_27', 'green', ['pk_el06'], 'pk_el41', 5, 1], '((t/t)|(t|(w/x)))', '((w/w)|((w|w)/w))', 'band'],
    ['Daisy Basket', ['Daisy Basket', 'pb_29', 'peach', [], 'pk_el14', 0, 1], '(((w|w)/w)|(w/w))', '(t|((t/t)|(w/x)))', 'mat'],
    ['Cocoa Fern', ['Cocoa Fern', 'pb_31', 'beige', [], 'pk_el24', 1, 1], '((w/(w|w))|(x/w))', '((w|w)/(w|(w|w)))', 'shift'],
    ['Terracotta Bow', ['Terracotta Bow', 'pb_33', 'peach', ['pk_el26'], 'pk_el46', 2, 1], 'w', '(t|(w/(w|x)))', 'bleed'],
    ['Lollipop Tree', ['Lollipop Tree', 'pb_34', 'green', [], 'pk_el21', 3, 1], '(((t|w)/(w|t))|t)', '(t|((w|w)/(x|t)))', 'mat'],
    ['Sandy Cloud', ['Sandy Cloud', 'pb_35', 'beige', ['pk_el60'], 'pk_el29', 4, 1], '(t|((x/t)|(w/t)))', '((t/w)|(t|(t/w)))', 'stroke'],
    ['Magnolia Porch', ['Magnolia Porch', 'pb_36', 'green', [], 'pk_el23', 5, 1], '(((w|w)/(x|t))|t)', '((t/t)|((w/w)|t))', 'one'],
    ['Torn Letter', ['Torn Letter', 'pb_39', 'beige', ['pk_el54'], 'pk_el24', 0, 1], '(t|(w/(t|t)))', '(t|((x|t)/w))', 'side'],
    ['Rainforest', ['Rainforest', 'pb_40', 'green', ['pk_el39'], 'pk_el20', 1, 1], '((t/x)|(t|(w/t)))', '((t/w)|(w/(w|w)))', 'stroke'],
    ['Autumn Hills', ['Autumn Hills', 'pb_41', 'peach', [], 'pk_el17', 2, 1], '((w/t)|((x/t)|t))', '((w/w)|(w/w))', 'half'],
    ['Palm Dune', ['Palm Dune', 'pb_43', 'beige', ['pk_el05'], 'pk_el14', 3, 1], '((w/(w/w))|((t/t)|t))', '((x/w)|((w|w)/w))', 'band'],
    ['Golden Twig', ['Golden Twig', 'pb_44', 'gold', [], 'pk_el24', 4, 1], 'w', '(((t|x)/(w|w))|t)', 'bleed'],
    ['Rose Milk', ['Rose Milk', 2, 'pink', ['pk_el63a', 'pk_el63b'], 'pk_el21', 5, 1], '((w/(t|t))|(w/x))', '(((w|w)/(t|(w/w)))|t)', 'shift'],
    ['Mint Garden', ['Mint Garden', 17, 'green', ['pk_el53'], 'pk_el41', 0, 1], 'w', '(t|((t|x)/(w|w)))', 'bleed'],
    ['Blush Fern', ['Blush Fern', 20, 'pink', ['pk_el45'], 'pk_el17', 1, 1], '(t|((w/t)|(x/t)))', '(((w|w)/w)|(t/w))', 'stroke'],
    ['Wild Grass', ['Wild Grass', 22, 'green', ['pk_el11'], 'pk_el29', 2, 1], '(((t|t)/w)|(x/w))', '(((t|t)/w)|(w/(w|w)))', 'mat'],
    ['Sky Leaf', ['Sky Leaf', 24, 'blue', ['pk_el01'], 'pk_el46', 3, 1], '(t|(((w/w)|t)/(w|w)))', '((w/(w|x))|(w/w))', 'band'],
    ['Berry Leaf', ['Berry Leaf', 25, 'pink', [], 'pk_el21', 4, 1], '((t/x)|(t|(w/t)))', '((w|w)/(w|(w|w)))', 'half'],
    ['Peach Garland', ['Peach Garland', 28, 'peach', ['pk_el25'], 'pk_el14', 5, 1], '((w/t)|(x/w))', '((w|(w|w))/(w|t))', 'side'],
    ['Mint Hoops', ['Mint Hoops', 39, 'green', ['pk_el22'], 'pk_el23', 0, 1], '((t/w)|(t|(w/t)))', '((t/w)|((x/t)|t))', 'stroke'],
    ['Lilac Waves', ['Lilac Waves', 48, 'lilac', ['pk_el52', 'pk_el45'], 'pk_el46', 1, 1], '((x/w)|(t/w))', '(t|((t/w)|(t/t)))', 'side'],
    ['Blue Letter', ['Blue Letter', 57, 'blue', ['pk_el02'], 'pk_el20', 2, 1], '(((x|w)/w)|(w/w))', '((t/t)|((w/(t|t))|t))', 'shift'],
    ['Sage Card', ['Sage Card', 78, 'green', ['pk_el55a', 'pk_el55b'], 'pk_el41', 3, 1], '((t/t)|((w/(t|t))|t))', '((x|(w|w))/(w|w))', 'band'],
  ];
  /* Styles of the third part of the list: where the photos of the two pages may stand (fractions of the sheet height)
     and what is drawn behind them. c = soft colour, d = its deeper tone; both come from the background. */
  const TONE = { green: ['#e4ead9', '#9db083'], beige: ['#f3e9d8', '#cdb08a'], pink: ['#f9e6e4', '#dba9a6'], blue: ['#e0ebf2', '#8fb2c9'], gold: ['#faf1d2', '#d6ba68'], peach: ['#fce8da', '#e2ab8b'], lilac: ['#ebe4f6', '#b19bd2'], grey: ['#eceae6', '#b3aea5'] };
  /* flowers beside the words when the sheet has none in its corners (a bold background) */
  const LEAF = { green: ['pk_el55a', 'pk_el47', 'pk_el04', 'pk_el39', 'pk_el22'], beige: ['pk_el60', 'pk_el27', 'pk_el35', 'pk_el57'], pink: ['pk_el52', 'pk_el45', 'pk_el63a'], blue: ['pk_el01', 'pk_el02'], gold: ['pk_el19', 'pk_el31'], peach: ['pk_el25', 'pk_el26', 'pk_el50', 'pk_el45'], lilac: ['pk_el52'], grey: ['pk_el35', 'pk_el18'] };
  const pg = (W, H, l, r, y, y2 = y) => [{ x: l[0] * H, y: y * H, w: W / 2 - (l[0] + l[1]) * H, h: H * (1 - y - y2) }, { x: W / 2 + r[1] * H, y: y * H, w: W / 2 - (r[0] + r[1]) * H, h: H * (1 - y - y2) }];
  const hug = (cs, p) => { const x = Math.min(...cs.map(c => c.x)), y = Math.min(...cs.map(c => c.y)); return { x: x - p, y: y - p, w: Math.max(...cs.map(c => c.x + c.w)) - x + 2 * p, h: Math.max(...cs.map(c => c.y + c.h)) - y + 2 * p }; };
  const pan = (r, color, o = {}) => ({ id: uid(), kind: 'block', ...r, rot: 0, color, shape: 'rect', opacity: 1, fix: true, back: true, ...o });
  const STY = {
    /* a paper cover with a line behind the photos of each page */
    mat: { box: (W, H) => pg(W, H, [.115, .085], [.115, .085], .115), back: (P, H, c, d) => P.map(p => pan(hug(p, H * .058), c, { line: H * .004, lgap: H * .01, lineColor: d })) },
    /* a colour band across the sheet, photos stand over its edges */
    band: { box: (W, H) => pg(W, H, [.07, .04], [.07, .04], .085), back: (P, H, c, d, W) => [pan({ x: 0, y: H * .2, w: W, h: H * .6 }, d, { opacity: .85 }), pan({ x: 0, y: H * .17, w: W, h: H * .008 }, d), pan({ x: 0, y: H * .822, w: W, h: H * .008 }, d)], line: ['#ffffff', .006] },
    /* one page in colour up to the edge, the other on the background */
    half: { box: (W, H) => pg(W, H, [.1, .1], [.06, .05], .075), back: (P, H, c, d, W) => [pan({ x: 0, y: 0, w: W / 2, h: H }, c), pan({ x: H * .035, y: H * .035, w: W / 2 - H * .07, h: H * .93 }, c, { line: H * .004, lgap: H * .0001, lineColor: d })] },
    /* one long cover over both pages */
    one: { box: (W, H) => pg(W, H, [.125, .04], [.125, .04], .125), back: (P, H, c, d, W) => [pan({ x: H * .05, y: H * .05, w: W - H * .1, h: H * .9 }, c, { line: H * .006, lgap: H * .014, lineColor: d, opacity: .92 })] },
    /* no cover: each photo has a stroke in the colour of the sheet */
    stroke: { box: (W, H) => pg(W, H, [.06, .045], [.06, .045], .06), back: (P, H, c, d) => P.map(p => pan(hug(p, H * .03), 'transparent', { line: H * .005, lgap: H * .01, lineColor: d })), line: ['d', .009] },
    /* the cover is moved out to a corner, like a second sheet of paper */
    shift: { box: (W, H) => pg(W, H, [.1, .07], [.1, .07], .1), back: (P, H, c, d) => P.flatMap((p, i) => { const b = hug(p, 0), k = H * .05, s = i ? 1 : -1; return [pan({ ...b, x: b.x + s * k, y: b.y + s * k }, d, { opacity: .8 }), pan(hug(p, H * .012), '#ffffff')]; }) },
    /* one photo fills its page, the other page has a cover */
    bleed: { box: (W, H) => { const b = pg(W, H, [.1, .1], [.11, .1], .11); b[0] = { x: 0, y: 0, w: W / 2, h: H }; return b; }, back: (P, H, c, d) => [pan(hug(P[1], H * .055), c, { line: H * .004, lgap: H * .01, lineColor: d })], full: true },
    /* upright colour strips at the outer edges */
    side: { box: (W, H) => pg(W, H, [.2, .045], [.2, .045], .07), back: (P, H, c, d, W) => [0, 1].flatMap(i => [pan({ x: i ? W - H * .27 : 0, y: 0, w: H * .27, h: H }, d, { opacity: .85 }), pan({ x: i ? W - H * .29 : H * .284, y: 0, w: H * .006, h: H }, d)]), line: ['#ffffff', .005] },
  };
  const lookOf = l => Array.isArray(l) ? l : PM2_LOOKS[l], memo = new Map();
  const turn = (t, R) => { const o = []; (function go(n) { if (n.k) return; o.push(n); go(n.A); go(n.B); })(t); if (!o.length) return 0; const n = o[Math.floor(R() * o.length)]; n.H = !n.H; return .15; };
  /* the best way to put these photos in the two page trees: pages filled, nothing tiny, the highlighted photo biggest */
  /* the sheets with a cover: no narrow strip for the words, no very small photo */
  const tight = (cs, least) => Math.max(0, .024 - least) * 120 + cs.filter(o => o.l.k === 'x').reduce((s, o) => { const r = o.w / o.h; return s + Math.max(0, .8 - r) * 4 + Math.max(0, r - 3.6) + Math.max(0, 2.6 - o.w) * 1.5 + Math.max(0, 1.6 - o.h) * 2; }, 0);
  const POOL = LIST.flatMap(l => [l[2], l[3]]).filter(t => t.length > 1).map(t => ({ t, x: t.includes('x'), n: t.replace(/[^wt]/g, '').length }));
  function arrange(li, list, W, H, hero, v) {
    const key = JSON.stringify([li, list.map(p => [p.id, +p.ar.toFixed(3)]), W, H, hero, v]); if (memo.has(key)) return memo.get(key);
    const [, look, a, b] = LIST[li], gold = /Gold Frame/.test(lookOf(look)[0]), m = H * (gold ? .085 : .055), mid = H * .035, g = H * .012, half = W / 2, R = Smart.rnd(li * 977 + 13 + (v >> 2) * 101), base = [Tree3.parse(a), Tree3.parse(b)];
    const st = STY[LIST[li][4]], box = st ? st.box(W, H) : [{ x: m, y: m, w: half - m - mid, h: H - 2 * m }, { x: half + mid, y: m, w: half - m - mid, h: H - 2 * m }], n = list.length, k0 = base.map(t => Tree3.leaves(t).filter(l => l.k !== 'x').length), k = k0[0] + k0[1], empty = list.every(p => p.id == null);
    let best = null; if (n < 2) return null;
    for (let q = 0; q < (empty ? 1 : st ? 900 : 520); q++) {
      const T = base.map(Tree3.clone), c = [...k0]; let ok = true, other = 0;
      if (st && q >= 200 && (q % 2 || !best || best.s > 1.6)) {   // photos that do not suit this sheet: a page of another sheet, in the style of this one
        const i = st.full ? 1 : Math.floor(R() * 2), near = POOL.filter(o => Math.abs(c[1 - i] + o.n - n) < 2 && (o.x || i === 0)); if (near.length) { const o = near[Math.floor(R() * near.length)]; T[i] = Tree3.parse(o.t); c[i] = o.n; other = .45; }
      }
      const k1 = [...c], kk = k1[0] + k1[1], keep = st && st.full && n > 2 ? 1 : 0;   // keep: the page with one photo stays so
      for (let d = kk; d < n; d++) { const s = keep || c[0] / k1[0] >= c[1] / k1[1] && !(c[0] / k1[0] === c[1] / k1[1] && R() < .5) ? 1 : 0; Tree3.more(T[s], R); c[s]++; }
      for (let d = kk; d > n && ok; d--) { const s = c[0] >= c[1] ? 0 : 1; ok = c[s] > 1 && !!Tree3.less(T[s], R); c[s]--; } if (!ok) continue;
      const bent = q > 200 && q % 2 ? turn(T[Math.floor(R() * 2)], R) : 0;   // photos of other shapes than the places: one part of the tree is turned
      const ls = T.map(t => Tree3.leaves(t).filter(l => l.k !== 'x')), pages = [list.slice(0, c[0]), list.slice(c[0])]; let far = 0;
      if (empty) ls.flat().forEach((l, i) => { l.ar = Tree3.AR[l.k]; l.id = null; });
      else {   // wide photos to wide places, upright ones to upright places; photos stay on their page when they can
        if (q % 4 === 3) { const i = Math.floor(R() * c[0]), j = Math.floor(R() * c[1]); [pages[0][i], pages[1][j]] = [pages[1][j], pages[0][i]]; far = .06; }
        ls.forEach((L2, s) => { const left = pages[s].map(p => ({ p, r: R() })).sort((x, y) => x.r - y.r).map(x => x.p); L2.forEach(l => { let i = left.findIndex(p => (p.ar >= 1) === (l.k === 'w')); if (i < 0) i = 0; const p = left.splice(i, 1)[0]; l.ar = p.ar; l.id = p.id; }); });
      }
      const C = T.map((t, s) => Tree3.fit(t, box[s], g)); if (!C[0] || !C[1]) continue;
      const cs = [...C[0], ...C[1]], ph = cs.filter(o => o.l.k !== 'x'), ar = ph.map(o => o.w * o.h), mean = ar.reduce((x, y) => x + y, 0) / n, mx = Math.max(...ar), me = hero == null ? mx : ar[ph.findIndex(o => o.l.id === hero)] || mx;
      const cov = C.map((p, s) => p.reduce((x, o) => x + o.w * o.h, 0) / (box[s].w * box[s].h)), xa = cs.filter(o => o.l.k === 'x').reduce((x, o) => Math.max(x, o.w * o.h / (half * H)), 0);
      const s = (1 - Math.min(...cov)) * 3 + (2 - cov[0] - cov[1]) + Math.max(0, .45 - Math.min(...ar) / mean) * 4 + Math.max(0, xa - .3) * 5 + (1 - me / mx) * 9 + far + bent + other + (st ? tight(cs, Math.min(...ar) / (W * H)) : 0); if (!best || s < best.s) best = { s, cs, cov };
    }
    if (best) best.cs = best.cs.map(o => ({ x: o.x, y: o.y, w: o.w, h: o.h, id: o.l.id, title: o.l.k === 'x' }));
    if (best && st && st.full) { const a = best.cs.filter(o => o.x + o.w / 2 < half), k = a.length === 1 && a[0].w / a[0].h / (half / H); if (k && Math.abs(Math.log(k)) < .22) Object.assign(a[0], box[0]); }
    if (memo.size > 300) memo.clear(); memo.set(key, best); return best;
  }
  LIST.forEach(([name, look, , , sty], li) => { DESIGNS[(sty ? 'pm4_' : 'pm3_') + name.toLowerCase().replace(/\W+/g, '')] = { name, ...(li > 23 && !sty ? { hidden: true } : {}), basic: (LIST[li][2] + LIST[li][3]).replace(/[^wt]/g, '').length, premium: true, exact: true, build({ list, W, H, v = 0, hero = null, sp = null }) {
    const q = Math.abs(v), mine = sp && sp.items.some(i => i.user && i.kind === 'photo');
    const l = list.map(p => ({ id: p.id, ar: p.ar })), o = mine ? null : arrange(li, l, W, H, hero, q);
    if (!o || Math.min(...o.cov) < (sty ? .4 : .5)) return Smart.build({ list, W, H, v: q + li % 5, hero, sp, skin: look });   // one photo, or your own layout on a page
    const [, bd, tone, corner = [], line] = lookOf(look), c = PM2_INK[tone] || tone, half = W / 2, under = [], ph = [], top = [], D = Smart.deco;
    if (typeof bd === 'number') under.push(D({ asset: null, bd, bdesign: true, x: 0, y: 0, w: W, h: H }));
    else under.push(D({ asset: bd, cover: true, bdesign: true, x: 0, y: 0, w: half, h: H }), D({ asset: bd, cover: true, bdesign: true, flip: true, x: half, y: 0, w: half, h: H }));
    const flowers = () => { if (corner[0]) { Smart.element(under, corner[0], 0, 0, H * .3, false, false); Smart.element(under, corner[1] || corner[0], W, H, H * .3, true, true); } }; if (!sty) flowers();
    const st = STY[sty], [soft, deep] = TONE[tone] || TONE.beige; let ti = 0;
    if (st) {
      const at = o.cs.map(r => ({ ...r, x: q & 1 ? W - r.x - r.w : r.x, y: q & 2 ? H - r.y - r.h : r.y })), P = [0, 1].map(i => o.cs.map((r, k) => [r, at[k]]).filter(([r]) => (r.x + r.w / 2 >= half) === !!i).map(p => p[1])), B = st.back(P, H, soft, deep, W);
      under.push(...(sty === 'half' && q & 1 ? B.map(b => ({ ...b, x: W - b.x - b.w })) : B));
      flowers();
    }
    for (const r of o.cs) {
      const x = q & 1 ? W - r.x - r.w : r.x, y = q & 2 ? H - r.y - r.h : r.y, e = { x, y, w: r.w, h: r.h };   // Layout ▶: turned round
      if (r.title) { if (lookOf(look)[6]) under.push({ id: uid(), kind: 'block', ...e, rot: 0, color: '#fffdf8', shape: 'rect', opacity: .82, fix: true });   // a bold background: light paper behind the words
        const lf = LEAF[tone] || LEAF.beige; Smart.titleIn(e, { W, H, corner: sty && !corner[0] ? [lf[li % lf.length]] : corner, ...(sty ? { leaf: .34 } : {}), line, c, words: Smart.WORDS[(li + ti++ * 5) % Smart.WORDS.length], under, top }); continue; }
      ph.push({ id: uid(), kind: 'photo', ...e, rot: 0, photo: r.id, px: .5, py: .5, zoom: 1, shape: 'rect', border: 0, borderColor: '#ffffff', shadow: H * .003, bw: false, fade: 0, blur: 0, opacity: 1, cell: { ...e } });
      if (st && st.line) Object.assign(ph[ph.length - 1], { border: H * st.line[1], borderColor: st.line[0] === 'd' ? deep : st.line[0], shadow: 0 });
    }
    return { bg: '#ffffff', items: [...under, ...ph, ...top], exact: true };
  } }; });
})();
