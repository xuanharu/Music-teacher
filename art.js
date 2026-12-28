/* Watercolour filters and the painted piano and violin. Load this first inside <body>. */
document.currentScript.insertAdjacentHTML("afterend",`<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <defs>
    <filter id="wc" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="4" seed="3" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="8" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="4" seed="8"/>
      <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.7 0 0 0 .08" result="a"/>
      <feComposite in="d" in2="a" operator="in" result="p"/>
      <feMorphology in="d" operator="erode" radius="1"/>
      <feGaussianBlur stdDeviation="2.4" result="e"/>
      <feComposite in="d" in2="e" operator="out" result="rim"/>
      <feMerge><feMergeNode in="p"/><feMergeNode in="rim"/></feMerge>
    </filter>
    <filter id="soft" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="3" seed="3" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="3" seed="8"/>
      <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.5 0 0 0 .22" result="a"/>
      <feComposite in="d" in2="a" operator="in"/>
    </filter>
    <filter id="loose" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".009" numOctaves="5" seed="21" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="130" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency=".006" numOctaves="4" seed="5"/>
      <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3 0 0 0 -.75" result="a"/>
      <feComposite in="d" in2="a" operator="in" result="p"/>
      <feGaussianBlur in="d" stdDeviation="3" result="e"/>
      <feComposite in="d" in2="e" operator="out" result="rim"/>
      <feMerge><feMergeNode in="p"/><feMergeNode in="rim"/></feMerge>
    </filter>
    <filter id="edge" x="-2%" y="-6%" width="104%" height="112%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".006 .012" numOctaves="4" seed="14" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="60" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <linearGradient id="varnish" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e79a45"/><stop offset=".55" stop-color="#bd5a26"/><stop offset="1" stop-color="#7d2c22"/></linearGradient>
    <linearGradient id="lid" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5d7fa8"/><stop offset="1" stop-color="#1f2b57"/></linearGradient>
    <linearGradient id="case" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34477c"/><stop offset="1" stop-color="#151a3d"/></linearGradient>

    <symbol id="violin" viewBox="-150 -320 300 710" overflow="visible">
      <g filter="url(#wc)">
        <path fill="url(#varnish)" d="M0,0C50,-4 86,22 86,70C86,98 78,112 90,130C58,142 54,196 94,224C90,240 106,262 106,300C106,346 60,364 0,364C-60,364 -106,346 -106,300C-106,262 -90,240 -94,224C-54,196 -58,142 -90,130C-78,112 -86,98 -86,70C-86,22 -50,-4 0,0Z"/>
        <path fill="#6d2222" opacity=".45" d="M30,0C64,4 86,30 86,70C86,98 78,112 90,130C58,142 54,196 94,224C90,240 106,262 106,300C106,346 60,364 0,364C56,340 78,300 66,250C52,196 34,150 56,100C64,64 54,24 30,0Z"/>
        <path fill="#ffe2a8" opacity=".5" d="M-66,40C-78,70 -66,96 -72,112C-58,90 -44,50 -40,24ZM-88,266C-98,300 -84,330 -60,342C-74,316 -76,286 -72,256Z"/>
      </g>
      <g filter="url(#wc)">
        <path fill="#a14c25" d="M-13,-196L-11,-262C-26,-268 -28,-304 0,-308C28,-304 26,-268 11,-262L13,-196Z"/>
        <path fill="#231a35" d="M-13,-200H13L21,150H-21ZM-23,252H23L12,346H-12ZM-34,-216h22v9h-22zM12,-228h24v9h-24zM-34,-242h22v9h-22zM12,-254h24v9h-24z"/>
        <ellipse cx="-39" cy="-211" rx="7" ry="10" fill="#231a35"/><ellipse cx="40" cy="-223" rx="7" ry="10" fill="#231a35"/><ellipse cx="-39" cy="-237" rx="7" ry="10" fill="#231a35"/><ellipse cx="40" cy="-249" rx="7" ry="10" fill="#231a35"/>
        <path fill="#2a1a2e" d="M-24,336C-40,318 -92,308 -96,336C-92,364 -40,372 -20,362Z"/>
        <path fill="#f3cf92" d="M-27,212L-23,198Q0,186 23,198L27,212L17,208Q0,202 -17,208Z"/>
      </g>
      <path fill="none" stroke="#5a2018" stroke-width="3" d="M9,-282a9,9 0 1 1 -9,-9a15,15 0 1 1 -14,15"/>
      <g id="fh" fill="none" stroke="#2a1420" stroke-width="5" stroke-linecap="round"><path d="M37,172C46,160 53,172 47,196C41,220 44,236 55,226"/><path d="M42,196h11" stroke-width="2.5"/></g>
      <use href="#fh" transform="scale(-1 1)"/>
      <path stroke="#fff3d6" stroke-width="1.4" d="M-9,-198L-15,254M-3,-198L-5,254M3,-198L5,254M9,-198L15,254"/>
    </symbol>

    <symbol id="piano" viewBox="0 100 700 520" overflow="visible">
      <g filter="url(#wc)">
        <path fill="url(#lid)" d="M168,382L128,150C250,112 344,166 430,186C536,210 622,256 656,366L650,384Z"/>
        <path fill="#0f1536" opacity=".35" d="M168,382L156,310C300,300 470,300 654,368L650,384Z"/>
        <path fill="#c5dbe6" opacity=".55" d="M146,162C250,132 330,174 420,196C330,190 240,176 150,190Z"/>
      </g>
      <g filter="url(#wc)">
        <path fill="#e2a24a" d="M170,374H640L648,394H160Z"/>
        <path fill="#141838" d="M296,384L262,196L268,195L304,384Z"/>
        <path fill="url(#case)" d="M150,388H650C664,392 664,438 646,458H160L148,440H52V418L64,408H150Z"/>
        <path fill="#141838" d="M84,444h26l-8,130h-10zM330,456h26l-8,118h-10zM596,456h28l-9,118h-10zM86,574h22v10h-22zM332,574h22v10h-22zM598,574h22v10h-22zM196,456h8v92h-8zM222,456h8v92h-8zM186,546h54v10h-54z"/>
        <path fill="#141838" d="M164,384L146,336L153,333L174,384Z"/>
        <path fill="#f6f2ea" d="M156,378L141,330L150,326L168,378Z"/>
      </g>
      <path fill="#fdfcf8" stroke="#1b2147" stroke-width="1.5" d="M50,408L66,396H152V410H50Z"/>
      <path stroke="#1b2147" stroke-width="5" d="M74,397v7M86,397v7M104,397v7M116,397v7M128,397v7M146,397v7"/>
      <path stroke="#fff3d6" stroke-width="1" opacity=".8" d="M180,379H630M176,384H636M172,389H640"/>
      <path stroke="#9db8d6" stroke-width="2.5" opacity=".7" fill="none" d="M170,402H630"/>
    </symbol>
  </defs>
</svg>`);
