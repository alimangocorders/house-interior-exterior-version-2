"use client";

import { useEffect, useState, type Ref } from "react";

// the front of the house in lines, and when each line is drawn: from 0 (start of loading) to 1 (ready)
const lines: [number, string][] = [
  [0, "M4 158H316"], [.05, "M38 158V126H236V158"], [.14, "M60 126V62M206 126V62"], [.2, "M48 62V46H218V62Z"], [.28, "M104 46V26H166V46M98 26H172"],
  [.34, "M218 74H296V82H206M288 82V158"], [.4, "M118 126V62M132 126V62M190 126V62"], [.46, "M98 126V76H112V126"], [.5, "M66 84H90V112H66ZM78 84V112"], [.54, "M140 78H182V114H140ZM154 78V114M168 78V114"],
  [.6, "M84 158V132H112V158M84 138H112M84 145H112M84 152H112"], [.64, "M140 158V132H214V158M140 141H214M140 150H214"], [.7, "M236 158V138H316M244 138V158M280 138V158"], [.74, "M22 158C24 130 20 112 24 92M24 92C14 84 6 88 2 98M24 92C18 76 10 74 4 78M24 92C26 76 34 72 42 76M24 92C34 84 42 88 46 98"],
];

/** Covers the page while the 3D house loads. Progress arrives in the CSS variable --p, set by Walk. */
export function Opening({ cover, percent, done, onSkip }: { cover: Ref<HTMLDivElement>; percent: Ref<HTMLSpanElement>; done: boolean; onSkip: () => void }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => { const t = window.setTimeout(() => setSlow(true), 12000); return () => clearTimeout(t); }, []);
  return (
    <div className="opening" ref={cover} data-done={done} aria-hidden={done}>
      <noscript><style>{".opening{display:none!important}"}</style></noscript>
      <svg viewBox="0 0 320 166" aria-hidden="true">
        <g className="lights"><path d="M66 84H90V112H66Z" /><path d="M140 78H182V114H140Z" /></g>
        {lines.map(([from, d]) => <path key={d} d={d} pathLength={1} style={{ "--from": from } as React.CSSProperties} />)}
      </svg>
      <p role="status">Opening the house</p>
      <p className="count" aria-hidden="true"><span ref={percent}>0</span>%</p>
      <button type="button" data-on={slow && !done} disabled={!slow || done} onClick={onSkip}>Show the page now</button>
    </div>
  );
}
