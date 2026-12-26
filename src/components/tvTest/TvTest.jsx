// Hidden diagnostics page (/tv-test, not linked anywhere): shows which browser a
// TV uses and which events its remote sends, so remote problems can be fixed
// from a photo of the screen.
import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";

const MAX_EVENTS = 12;

// The main bundle's file name changes with every deploy, so it identifies the version.
const siteVersion = () => {
  const script = [...document.scripts].find((s) => /\/static\/js\/main\./.test(s.src));
  return script ? script.src.split("/").pop() : "development";
};

const describeKey = (e) =>
  `key: ${JSON.stringify(e.key)}   code: ${JSON.stringify(e.code)}   keyCode: ${e.keyCode}`;

function TvTest() {
  const [events, setEvents] = useState([]);

  useEffect(() => {
    const log = (text) =>
      setEvents((list) => [`${new Date().toLocaleTimeString()}  ${text}`, ...list].slice(0, MAX_EVENTS));
    const onKey = (e) => log(`TASTER   ${describeKey(e)}`);
    const onPointer = (e) => log(`DODIR/KURSOR   ${e.type}   pointerType: ${e.pointerType || "-"}`);
    const onClick = (e) =>
      log(`KLIK   na: ${e.target.dataset.name || e.target.tagName.toLowerCase()}`);

    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("click", onClick);
    };
  }, []);

  const info = [
    ["Verzija sajta", siteVersion()],
    ["Pregledač", navigator.userAgent],
    ["Ekran", `${window.innerWidth} × ${window.innerHeight} (gustina ${window.devicePixelRatio})`],
    ["Dodir", "ontouchstart" in window ? "da" : "ne"],
    ["Kursor", window.matchMedia?.("(pointer: fine)").matches ? "precizan (miš/pokazivač)" : "nema / grub"],
  ];

  return (
    <div className="min-h-screen bg-white text-gray-900 p-6 md:p-10 text-xl">
      <Helmet>
        <title>TV test</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <h1 className="text-3xl font-semibold mb-2">Test za TV</h1>
      <p className="mb-6 text-gray-600">
        Pritisni na daljinskom redom: strelica levo, strelica desno, OK. Zatim pomeri
        izbor na dugmad ispod i pritisni OK na svakom. Na kraju fotografiši ekran i pošalji sliku.
      </p>

      <table className="mb-6">
        <tbody>
          {info.map(([label, value]) => (
            <tr key={label} className="align-top">
              <td className="pr-6 py-1 text-gray-500 whitespace-nowrap">{label}</td>
              <td className="py-1 break-all">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex gap-4 mb-6">
        {["Dugme 1", "Dugme 2", "Dugme 3"].map((name) => (
          <button
            key={name}
            type="button"
            data-name={name}
            className="px-6 py-3 rounded-lg bg-gray-200 hover:bg-gray-300 focus:outline focus:outline-4 focus:outline-blue-600"
          >
            {name}
          </button>
        ))}
      </div>

      <h2 className="text-2xl font-semibold mb-2">Poslednji događaji</h2>
      <ol className="font-mono text-lg bg-gray-100 rounded-lg p-4 min-h-[8rem]">
        {events.length === 0 && <li className="text-gray-500">Još ništa, pritisni neko dugme na daljinskom.</li>}
        {events.map((line, i) => (
          <li key={i} className="whitespace-pre-wrap">{line}</li>
        ))}
      </ol>
    </div>
  );
}

export default TvTest;
