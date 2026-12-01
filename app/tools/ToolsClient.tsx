'use client';

import { useMemo, useState } from 'react';

/* ------------------------------------------------------------------ */
/* helpers                                                            */
/* ------------------------------------------------------------------ */

/** Java's String.hashCode() — this is what Minecraft Java uses to turn
 *  a text seed like "Notch" into a number. */
function javaHashCode(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  }
  return h;
}

/** Random 64-bit seed, printed the way Minecraft expects (plain integer). */
function randomSeed64(): string {
  const buf = new Uint32Array(2);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(buf);
  } else {
    buf[0] = Math.floor(Math.random() * 0xffffffff);
    buf[1] = Math.floor(Math.random() * 0xffffffff);
  }
  const v = ((BigInt(buf[0]) & BigInt(0x7fffffff)) << BigInt(32)) | BigInt(buf[1]);
  return v.toString();
}

/** +X = East, +Z = South, -Z = North in Minecraft. */
function compass(dx: number, dz: number): string {
  const deg = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
  const dirs = [
    'North',
    'North-East',
    'East',
    'South-East',
    'South',
    'South-West',
    'West',
    'North-West'
  ];
  return dirs[Math.round(deg / 45) % 8];
}

const num = (v: string) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const fmt = (n: number) =>
  Number.isInteger(n) ? n.toLocaleString('en-US') : n.toLocaleString('en-US', { maximumFractionDigits: 1 });

/* ------------------------------------------------------------------ */
/* component                                                          */
/* ------------------------------------------------------------------ */

export default function ToolsClient() {
  /* --- seed decoder --- */
  const [seedText, setSeedText] = useState('');
  const decoded = useMemo(() => {
    const t = seedText.trim();
    return t ? javaHashCode(t) : null;
  }, [seedText]);

  /* --- distance --- */
  const [from, setFrom] = useState({ x: '0', z: '0' });
  const [to, setTo] = useState({ x: '1000', z: '1000' });

  const distance = useMemo(() => {
    const x1 = num(from.x);
    const z1 = num(from.z);
    const x2 = num(to.x);
    const z2 = num(to.z);
    const dx = x2 - x1;
    const dz = z2 - z1;
    return {
      dx,
      dz,
      dist: Math.hypot(dx, dz),
      blocks: Math.max(Math.abs(dx), Math.abs(dz)),
      dir: compass(dx, dz),
      netherFrom: { x: x1 / 8, z: z1 / 8 },
      netherTo: { x: x2 / 8, z: z2 / 8 },
      chunkFrom: { x: Math.floor(x1 / 16), z: Math.floor(z1 / 16) },
      chunkTo: { x: Math.floor(x2 / 16), z: Math.floor(z2 / 16) }
    };
  }, [from, to]);

  /* --- random seed --- */
  const [randomSeed, setRandomSeed] = useState('');

  /* --- copy feedback --- */
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(key);
    window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 1600);
  }

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  return (
    <main className="tools-page">
      <header className="tools-hero">
        <span className="badge">🛠️ Free tools</span>
        <h1>
          Minecraft <span>Seed Tools</span>
        </h1>
        <p>
          Handy utilities that run entirely in your browser — no account needed. Decode a text seed,
          measure the distance between two coordinates, convert Overworld ↔ Nether positions, and
          roll a fresh random seed.
        </p>
      </header>

      <div className="tools-grid">
        {/* ---------------- Seed decoder ---------------- */}
        <section className="tool-card" aria-labelledby="tool-decoder">
          <h2 id="tool-decoder">🔢 Seed Decoder</h2>
          <p className="tool-desc">
            Minecraft Java turns a text seed into a number using Java&apos;s{' '}
            <code>String.hashCode()</code>. Paste a word like <em>Notch</em> to see the numeric seed
            behind it.
          </p>

          <label className="tool-label" htmlFor="seed-input">
            Text seed
          </label>
          <input
            id="seed-input"
            className="tool-input"
            type="text"
            placeholder="e.g. Notch, glacier, my-world"
            value={seedText}
            onChange={(e) => setSeedText(e.target.value)}
            autoComplete="off"
          />

          {decoded !== null ? (
            <div className="tool-result">
              <span className="tool-result-label">Numeric seed (Java)</span>
              <div className="tool-result-row">
                <code className="tool-result-value">{decoded}</code>
                <button
                  type="button"
                  className="tool-copy"
                  onClick={() => copy(String(decoded), 'decoded')}
                >
                  {copied === 'decoded' ? '✅ Copied' : 'Copy'}
                </button>
              </div>
              <p className="tool-note">
                Bedrock converts text seeds differently, so use this value on Java Edition. Numeric
                seeds work on both editions.
              </p>
            </div>
          ) : (
            <p className="tool-note">Type a word above to decode it.</p>
          )}
        </section>

        {/* ---------------- Distance / Nether ---------------- */}
        <section className="tool-card" aria-labelledby="tool-distance">
          <h2 id="tool-distance">📏 Distance &amp; Nether Calculator</h2>
          <p className="tool-desc">
            Measure the gap between two spots and see where the same place sits in the Nether
            (Overworld ÷ 8).
          </p>

          <div className="coord-grid">
            <div>
              <span className="tool-label">From</span>
              <div className="coord-row">
                <input
                  className="tool-input"
                  type="number"
                  aria-label="From X"
                  placeholder="X"
                  value={from.x}
                  onChange={(e) => setFrom({ ...from, x: e.target.value })}
                />
                <input
                  className="tool-input"
                  type="number"
                  aria-label="From Z"
                  placeholder="Z"
                  value={from.z}
                  onChange={(e) => setFrom({ ...from, z: e.target.value })}
                />
              </div>
            </div>
            <button type="button" className="tool-swap" onClick={swap} aria-label="Swap points">
              ⇄
            </button>
            <div>
              <span className="tool-label">To</span>
              <div className="coord-row">
                <input
                  className="tool-input"
                  type="number"
                  aria-label="To X"
                  placeholder="X"
                  value={to.x}
                  onChange={(e) => setTo({ ...to, x: e.target.value })}
                />
                <input
                  className="tool-input"
                  type="number"
                  aria-label="To Z"
                  placeholder="Z"
                  value={to.z}
                  onChange={(e) => setTo({ ...to, z: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="tool-stats">
            <div>
              <span>Distance</span>
              <strong>{fmt(Math.round(distance.dist))} blocks</strong>
            </div>
            <div>
              <span>Direction</span>
              <strong>{distance.dir}</strong>
            </div>
            <div>
              <span>ΔX / ΔZ</span>
              <strong>
                {fmt(distance.dx)} / {fmt(distance.dz)}
              </strong>
            </div>
          </div>

          <div className="tool-result">
            <span className="tool-result-label">Nether coordinates</span>
            <div className="tool-result-row">
              <code className="tool-result-value">
                From {fmt(Math.round(distance.netherFrom.x))}, {fmt(Math.round(distance.netherFrom.z))}
                {'  →  '}
                To {fmt(Math.round(distance.netherTo.x))}, {fmt(Math.round(distance.netherTo.z))}
              </code>
              <button
                type="button"
                className="tool-copy"
                onClick={() =>
                  copy(
                    `${Math.round(distance.netherFrom.x)}, ${Math.round(distance.netherFrom.z)} -> ${Math.round(distance.netherTo.x)}, ${Math.round(distance.netherTo.z)}`,
                    'nether'
                  )
                }
              >
                {copied === 'nether' ? '✅ Copied' : 'Copy'}
              </button>
            </div>
            <p className="tool-note">
              Chunks — From: {distance.chunkFrom.x}, {distance.chunkFrom.z} · To: {distance.chunkTo.x},{' '}
              {distance.chunkTo.z}
            </p>
          </div>
        </section>

        {/* ---------------- Random seed ---------------- */}
        <section className="tool-card" aria-labelledby="tool-random">
          <h2 id="tool-random">🎲 Random Seed Generator</h2>
          <p className="tool-desc">
            Roll a fresh 64-bit seed for a new world. Every press gives a different one.
          </p>

          {randomSeed ? (
            <div className="tool-result">
              <span className="tool-result-label">Your seed</span>
              <div className="tool-result-row">
                <code className="tool-result-value">{randomSeed}</code>
                <button
                  type="button"
                  className="tool-copy"
                  onClick={() => copy(randomSeed, 'random')}
                >
                  {copied === 'random' ? '✅ Copied' : 'Copy'}
                </button>
              </div>
            </div>
          ) : (
            <p className="tool-note">Press the button to generate one.</p>
          )}

          <button
            type="button"
            className="tool-primary"
            onClick={() => setRandomSeed(randomSeed64())}
          >
            {randomSeed ? '🎲 Roll again' : '🎲 Generate seed'}
          </button>
        </section>
      </div>

      <section className="tools-explainer">
        <h2>How these tools work</h2>
        <ul>
          <li>
            <strong>Seed decoder.</strong> Java Edition accepts words as seeds and hashes them with{' '}
            <code>String.hashCode()</code> into a 32-bit number. This tool reproduces that exact
            calculation, so you can share a numeric seed that behaves the same way.
          </li>
          <li>
            <strong>Distance &amp; Nether.</strong> Distance uses straight-line (X/Z) geometry, and
            the direction assumes the usual Minecraft axes: +X is East, +Z is South. Nether
            coordinates are the Overworld position divided by eight, which is how portal linking
            works.
          </li>
          <li>
            <strong>Random seed.</strong> Generated locally with your browser&apos;s crypto
            randomness — nothing is sent to a server.
          </li>
        </ul>
        <p>
          Looking for a seed with specific biomes or structures? Use the{' '}
          <a href="/">AI seed finder</a> or browse the <a href="/seed-guides">seed guides</a>.
        </p>
      </section>
    </main>
  );
}
