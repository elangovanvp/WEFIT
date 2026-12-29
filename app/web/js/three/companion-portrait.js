// Tara as a flat drawing: shown while the 3D loads and where there is no WebGL. It is drawn to the
// same frame as the 3D camera (104:132), so one can fade into the other. No styles, no outside files.
let copies = 0;

export function portraitSVG() {
  const id = `tara${++copies}`;
  const line = 'stroke="#241219" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"';
  const star = (x, y, r, fill, turn = 0) => {
    const k = r * 0.36;
    return `<path transform="translate(${x} ${y}) rotate(${turn})" fill="${fill}" d="M0 ${-r}L${k * 0.7} ${-k * 0.7}L${r} 0L${k * 0.7} ${k * 0.7}L0 ${r}L${-k * 0.7} ${k * 0.7}L${-r} 0L${-k * 0.7} ${-k * 0.7}Z"/>`;
  };
  const eye = (x, side) => `
    <ellipse cx="${x}" cy="249" rx="21.5" ry="27" fill="#fbf3ee"/>
    <ellipse cx="${x - side}" cy="251" rx="18.5" ry="24" fill="url(#${id}i)"/>
    <ellipse cx="${x - side}" cy="249" rx="9.5" ry="13" fill="#12070a"/>
    <ellipse cx="${x - side - 6}" cy="240" rx="7" ry="8" fill="#fff"/>
    <circle cx="${x - side + 7}" cy="259" r="3.5" fill="#fff"/>
    <path d="M${x - 22} 236Q${x} 210 ${x + 22} 236" fill="none" stroke="#2b1516" stroke-width="6.5" stroke-linecap="round"/>
    <path d="M${x + side * 20} 234q${side * 7} -2 ${side * 10} -8" fill="none" stroke="#2b1516" stroke-width="4" stroke-linecap="round"/>
    <path d="M${x - 17} 205q17 -10 33 ${side < 0 ? -1 : 2}" fill="none" stroke="#3b2020" stroke-width="5.5" stroke-linecap="round"/>`;
  const blush = (x) => `<ellipse cx="${x}" cy="278" rx="27" ry="18" fill="url(#${id}b)"/>
    <path d="M${x - 8} 274l-4 8M${x + 1} 274l-4 8M${x + 10} 274l-4 8" stroke="#c44646" stroke-opacity=".45" stroke-width="2.5" stroke-linecap="round"/>`;
  const arm = (side) => {
    const x = (d) => 189 + side * d;
    return `
    <path d="M${x(72)} 370C${x(92)} 396 ${x(102)} 426 ${x(100)} 456" fill="none" stroke="#241219" stroke-width="30" stroke-linecap="round"/>
    <path d="M${x(72)} 370C${x(92)} 396 ${x(102)} 426 ${x(100)} 456" fill="none" stroke="#c98a65" stroke-width="23" stroke-linecap="round"/>
    <ellipse cx="${x(101)}" cy="470" rx="17" ry="20" fill="#cc8f68" ${line}/>
    <path d="M${x(55)} 342C${x(80)} 345 ${x(98)} 372 ${x(103)} 392L${x(72)} 406L${x(56)} 385Z" fill="#b7a8e3" ${line}/>
    <path d="M${x(101)} 393L${x(73)} 405" stroke="#7fd1ae" stroke-width="6" stroke-linecap="round"/>
    ${side > 0 ? `<path d="M${x(87)} 446l27 -2" stroke="#7fd1ae" stroke-width="9" stroke-linecap="round"/>` : ''}`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 495" width="100%" height="100%" role="img" aria-label="Tara, your coach">
  <defs>
    <radialGradient id="${id}s" cx=".4" cy=".32" r=".8"><stop offset="0" stop-color="#d89b73"/><stop offset=".65" stop-color="#cc8f68"/><stop offset="1" stop-color="#ad6d4f"/></radialGradient>
    <linearGradient id="${id}h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4b2b35"/><stop offset=".6" stop-color="#382128"/><stop offset="1" stop-color="#2a1822"/></linearGradient>
    <linearGradient id="${id}i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#170a0b"/><stop offset=".5" stop-color="#35170f"/><stop offset="1" stop-color="#b4703c"/></linearGradient>
    <radialGradient id="${id}b"><stop offset="0" stop-color="#f05e60" stop-opacity=".55"/><stop offset="1" stop-color="#f05e60" stop-opacity="0"/></radialGradient>
  </defs>
  <path fill="url(#${id}h)" ${line} d="M250 112C272 72 340 76 364 128C388 180 366 236 352 276C344 304 352 326 374 344C336 340 312 306 318 262C322 226 334 190 320 164C306 142 276 146 262 150Z"/>
  <path fill="none" stroke="#7a5563" stroke-width="5" stroke-linecap="round" d="M282 100C320 92 352 118 356 160"/>
  <path fill="none" stroke="#b7a8e3" stroke-opacity=".55" stroke-width="3" stroke-linecap="round" d="M330 90C368 108 379 164 358 244C345 294 347 320 364 338"/>
  <path fill="#c4835f" ${line} d="M168 305h42v36h-42z"/>
  <path fill="#3a3350" ${line} d="M132 458H246L256 495H122Z"/>
  <path fill="#b7a8e3" ${line} d="M168 330C150 336 122 340 112 356C106 372 128 392 134 414L137 448H241L244 414C250 392 272 372 266 356C256 340 228 336 210 330Z"/>
  <path fill="#7fd1ae" ${line} d="M135 446H243L246 468H132Z"/>
  <path fill="none" stroke="#7fd1ae" stroke-width="8" stroke-linecap="round" d="M167 332Q189 346 211 332"/>
  ${star(189, 392, 22, '#f1ece1')}
  ${arm(-1)}${arm(1)}
  <ellipse cx="78" cy="260" rx="15" ry="20" fill="#cc8f68" ${line}/><ellipse cx="300" cy="260" rx="15" ry="20" fill="#cc8f68" ${line}/>
  <circle cx="70" cy="278" r="7.5" fill="#7fd1ae" ${line}/><circle cx="308" cy="278" r="7.5" fill="#7fd1ae" ${line}/>
  <path fill="url(#${id}s)" ${line} d="M189 128C262 128 300 178 299 236C299 254 303 266 299 282C289 312 240 327 189 327C138 327 89 312 79 282C75 266 79 254 79 236C78 178 116 128 189 128Z"/>
  ${blush(112)}${blush(266)}
  ${eye(142, -1)}${eye(236, 1)}
  <path d="M182 275q7 5 14 0" fill="none" stroke="#80422c" stroke-opacity=".6" stroke-width="4" stroke-linecap="round"/>
  <path d="M164 291Q189 314 214 291" fill="none" stroke="#5c2426" stroke-width="6" stroke-linecap="round"/>
  <path fill="url(#${id}h)" ${line} d="M82 284C68 250 66 210 80 180C98 138 138 118 190 119C248 119 292 144 307 192C316 224 312 258 298 286C288 278 282 262 286 236C268 222 244 188 228 156C206 196 156 226 100 238C90 250 88 268 82 284Z"/>
  <path fill="none" stroke="#2a1822" stroke-width="3" stroke-linecap="round" d="M225 154C190 182 140 202 92 210M230 156C245 186 268 214 291 226"/>
  <path fill="none" stroke="#7a5563" stroke-width="5" stroke-linecap="round" d="M108 172C130 146 160 134 196 134M232 137C262 145 283 163 294 190"/>
  <path fill="none" stroke="#b7a8e3" stroke-opacity=".55" stroke-width="3" stroke-linecap="round" d="M262 134C292 156 308 190 311 232C312 250 308 264 302 276"/>
  <ellipse cx="258" cy="120" rx="21" ry="12" transform="rotate(38 258 120)" fill="#7fd1ae" ${line}/>
  <g ${line}>${star(98, 164, 24, '#ff7a66', -12)}</g>
</svg>`;
}
