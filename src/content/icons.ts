// SVG paths on a 24 x 24 grid. The classes name the small movement each icon makes once.

export const buildingIcons: Record<string, string> = {
  sup: '<path d="M3 20V9l6 4V9l6 4V4h6v16zM8 17h1M13 17h1"/>',
  cus: '<path d="M4 10v10h16V10M2 9l3-5h14l3 5M9 20v-6h6v6M2 9h20"/>',
  rep: '<circle cx="12" cy="7" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',
  off: '<path d="M5 3h14v18H5zM9 8h6M9 12h6M9 16h3"/>',
  app: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM8.5 12l2.5 2.5L16 9.5"/>',
  wh: '<path d="M3 21V9l9-6 9 6v12M7 21v-8h10v8M7 17h10"/>',
  drv: '<path d="M2 6h12v10H2zM14 10h4l4 3v3h-8"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  acc: '<path d="M3 6h18v12H3z"/><circle cx="12" cy="12" r="3"/>',
  till: '<path d="M4 12h16v8H4zM7 12V5h10v7M9.5 8h5M8 16h8"/>',
  prod: '<circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>',
  team: '<path d="M14 6a5 5 0 0 0-6 6l-5 5 4 4 5-5a5 5 0 0 0 6-6l-3 3-3-1-1-3z"/>',
}

export const personIcons: Record<string, string> = {
  rep: '<circle cx="10" cy="7" r="4"/><path d="M3 21c0-5 3-7 7-7 2 0 3.5.5 4.7 1.5"/><path class="pop" d="M19 14v7M15.5 17.5h7"/>',
  ssv: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-4.5 3-6 6.5-6s6.5 1.5 6.5 6"/><path class="pop" d="M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 14.5c2.3.8 3.5 2.5 3.5 5.5"/>',
  off: '<path d="M5 4h14v17H5zM9 2.5h6V6H9z"/><path class="dr2" pathLength="1" d="M8.5 13.5l2.5 2.5 4.5-5"/>',
  own: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/><path class="dr2" pathLength="1" d="M8.5 12l2.5 2.5L16 9.5"/>',
  wh: '<path d="M3 21V9l9-6 9 6v12"/><path class="rise" d="M8 21v-8h8v8M8 17h8"/>',
  ssu: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path class="dr2" pathLength="1" d="M8 12l3 3 5-5.5"/>',
  drv: '<g class="go2"><path d="M2 7h11v9H2zM13 10h4l4 3v3h-8"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></g>',
  till: '<path d="M3 13h18v8H3zM9 17h6"/><path class="rise" d="M7 13V4l2 1.5L12 4l3 1.5L17 4v9"/>',
  acc: '<path d="M5 3h14v18H5zM8.5 6.5h7v3h-7z"/><path class="pop" d="M9 13.5h.01M12 13.5h.01M15 13.5h.01M9 17h.01M12 17h.01M15 17h.01"/>',
  adm: '<circle cx="8" cy="8" r="4.5"/><path class="sl1" d="M11.5 11.5L20 20M16 16l2.5-2.5"/>',
  ext: '<path d="M3 21V9l9-6 9 6v12"/><path class="fall" d="M12 10v8M9 15l3 3 3-3"/>',
  cus: '<path d="M4 11v9h16v-9M3 10l2-5h14l2 5z"/><path class="rise" d="M9.5 20v-5h5v5"/>',
  sup: '<path d="M3 20V10l6 4v-4l6 4V5h5v15z"/><path class="rise" d="M17.5 2.5v-.5"/>',
}

/** The views and the button of the sidebar. */
export const shellIcons: Record<string, string> = {
  sidebar: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>',
  case: '<path d="M10 6h11M10 12h11M10 18h11"/><path class="pop" d="M4 6h.01M4 12h.01M4 18h.01" stroke-width="3"/>',
  person:
    '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-4.5 3-6 6.5-6s6.5 1.5 6.5 6"/><path class="pop" d="M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 14.6c2.3.8 3.5 2.5 3.5 5.4"/>',
  rights:
    '<rect x="4" y="10" width="16" height="11" rx="2"/><path class="rise" d="M8 10V7a4 4 0 0 1 8 0v3"/>',
}

export const groupIcons: Record<string, string> = {
  customers:
    '<path d="M4 11v9h11M3 10l2-5h12l2 5zM8 20v-5h4v5"/><path class="pop" d="M19 14v7M15.5 17.5h7"/>',
  orders: '<path d="M6 3h9l4 4v14H6zM15 3v4h4"/><path class="dr2" pathLength="1" d="M9 13.5l2.5 2.5 4.5-5"/>',
  'warehouse-and-delivery':
    '<g class="go2"><path d="M2 7h11v9H2zM13 10h4l4 3v3h-8"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></g>',
  buying: '<path d="M3 13v7h18v-7"/><path class="fall" d="M12 3v11M8 10l4 4 4-4"/>',
  stock: '<path d="M3 13h8v8H3zM13 13h8v8h-8z"/><path class="fall" d="M8 3h8v8H8z"/>',
  money:
    '<path d="M4 20h16"/><g class="flip"><circle cx="12" cy="10" r="7"/><path d="M14.5 7.5c-1-1.5-5-1.5-5 .5s5 1.5 5 3.8-4 2.2-5 .5M12 5v10"/></g>',
  'shop-counter': '<path d="M3 13h18v8H3zM9 17h6"/><path class="rise" d="M7 13V4l2 1.5L12 4l3 1.5L17 4v9"/>',
  setup:
    '<path d="M3 7h18M3 17h18"/><circle class="sl1" cx="9" cy="7" r="2.5"/><circle class="sl2" cx="15" cy="17" r="2.5"/>',
}

export const cargoIcons: Record<string, string> = {
  order: '<path d="M-6 -8H3L7 -4V8H-6zM3 -8V-4H7M-3 0H4M-3 4H4"/>',
  goods: '<path d="M-8 -4L0 -8L8 -4V5L0 9L-8 5zM-8 -4L0 0L8 -4M0 0V9"/>',
  money: '<g><circle r="8"/></g><path d="M3 -3C1 -5 -3 -4 -3 -2C-3 1 3 -1 3 2C3 4 -1 5 -3 3M0 -6V6"/>',
}
