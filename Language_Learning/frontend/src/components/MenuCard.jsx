// src/components/MenuCard.jsx
// The café menu, so the learner knows what they can order.
// NOTE: these items and prices must match the SYSTEM_PROMPT in the script on
// your LLM device. If you change the menu there, change it here too.

const MENU = [
  { de: "Tee", en: "Tea", price: "2,50 €" },
  { de: "Kaffee", en: "Coffee", price: "3,00 €" },
  { de: "Milch", en: "Milk", price: "1,50 €" },
  { de: "Wurst", en: "Sausage", price: "4,50 €" },
  { de: "Brot", en: "Bread", price: "2,00 €" },
  { de: "Salat", en: "Salad", price: "5,50 €" },
  { de: "Zucker im Tee", en: "Sugar in tea", price: "0,50 €" },
];

// Prop: startOpen - should the menu begin unfolded? (default: yes)
export default function MenuCard({ startOpen = true }) {
  return (
    // <details> is a built-in HTML "click to open and close" box.
    <details className="menu" open={startOpen}>
      <summary>Speisekarte · Menu</summary>
      <ul className="menu-list">
        {MENU.map((item) => (
          <li key={item.de}>
            <span lang="de">
              <strong>{item.de}</strong>
            </span>
            <span className="hint">{item.en}</span>
            <span className="price">{item.price}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}