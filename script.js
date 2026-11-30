// =====================================================================
// Kleiderspende DGVS – Formularlogik und Bestätigungsseite
// =====================================================================

// PLZ der Geschäftsstelle. Eine Abholung ist nur möglich, wenn die
// ersten beiden Ziffern der Abhol-PLZ übereinstimmen (Anforderung h).
const PLZ_GESCHAEFTSSTELLE = "14550";
const ADRESSE_GESCHAEFTSSTELLE =
  "Geschäftsstelle, Spenderstraße 123, 14550 Berlin";

// Hilfsfunktionen für Datum und Uhrzeit im lokalen Format
const zweistellig = (zahl) => String(zahl).padStart(2, "0");
const isoDatum = (d) =>
  `${d.getFullYear()}-${zweistellig(d.getMonth() + 1)}-${zweistellig(d.getDate())}`;
const isoUhrzeit = (d) =>
  `${zweistellig(d.getHours())}:${zweistellig(d.getMinutes())}`;

/**
 * Prüft, ob die PLZ in der Nähe der Geschäftsstelle liegt.
 * Gibt eine Fehlermeldung zurück oder einen leeren String, wenn alles passt.
 */
function pruefePlz(plz) {
  if (!/^[0-9]{5}$/.test(plz)) {
    return "Bitte eine gültige 5-stellige PLZ eingeben.";
  }
  if (plz.slice(0, 2) !== PLZ_GESCHAEFTSSTELLE.slice(0, 2)) {
    return `Abholung leider nicht möglich: Ihre PLZ liegt nicht in der Nähe der Geschäftsstelle (PLZ ${PLZ_GESCHAEFTSSTELLE.slice(0, 2)}…). Bitte wählen Sie „Übergabe an der Geschäftsstelle“.`;
  }
  return "";
}

// ---------------------------------------------------------------------
// Registrierungsformular auf der Startseite
// ---------------------------------------------------------------------
function initFormular() {
  const modal = document.getElementById("spendeModal");
  const formular = document.getElementById("spendeFormular");
  if (!modal || !formular) return;

  const radios = formular.querySelectorAll('input[name="option"]');
  const optionFeedback = formular.querySelector(".option-feedback");
  const abholFelder = document.getElementById("abholFelder");
  const hinweisUebergabe = document.getElementById("hinweis-uebergabe");
  const plz = document.getElementById("plz");
  const plzFeedback = document.getElementById("plz-feedback");
  const datum = document.getElementById("datum");
  const registriert = document.getElementById("registriert");

  // Abholdatum: frühestens morgen
  const morgen = new Date();
  morgen.setDate(morgen.getDate() + 1);
  datum.min = isoDatum(morgen);

  // Abholfelder je nach gewählter Option ein- oder ausblenden
  function zeigeOption(option) {
    const istAbholung = option === "abholung";
    abholFelder.disabled = !istAbholung;
    abholFelder.classList.toggle("d-none", !istAbholung);
    hinweisUebergabe.classList.toggle("d-none", option !== "uebergabe");
    optionFeedback.classList.remove("d-block");
  }

  radios.forEach((radio) =>
    radio.addEventListener("change", () => zeigeOption(radio.value)),
  );

  // Button auf der Karte wählt die passende Option vor
  modal.addEventListener("show.bs.modal", (event) => {
    const option = event.relatedTarget?.dataset.option;
    if (option) {
      document.getElementById(`option-${option}`).checked = true;
      zeigeOption(option);
    }
  });

  // PLZ bei jeder Eingabe prüfen und passende Meldung setzen
  plz.addEventListener("input", () => {
    const fehler = pruefePlz(plz.value.trim());
    plz.setCustomValidity(fehler);
    plzFeedback.textContent = fehler || "PLZ ist in Ordnung.";
  });

  // Absenden: prüfen; bei Erfolg Zeitstempel ergänzen und zur
  // Bestätigungsseite weiterleiten
  formular.addEventListener("submit", (event) => {
    const option = formular.querySelector('input[name="option"]:checked');

    if (option?.value === "abholung") {
      const fehler = pruefePlz(plz.value.trim());
      plz.setCustomValidity(fehler);
      plzFeedback.textContent = fehler;
    }

    if (!formular.checkValidity()) {
      event.preventDefault();
      event.stopPropagation();
      optionFeedback.classList.toggle("d-block", !option);
      formular.classList.add("was-validated");
      return;
    }

    const jetzt = new Date();
    registriert.value = `${isoDatum(jetzt)}T${isoUhrzeit(jetzt)}`;
  });

  // Beim Schließen alles zurücksetzen
  modal.addEventListener("hidden.bs.modal", () => {
    formular.reset();
    formular.classList.remove("was-validated");
    plz.setCustomValidity("");
    zeigeOption(null);
    hinweisUebergabe.classList.add("d-none");
  });
}

// ---------------------------------------------------------------------
// Bestätigungsseite: liest die übergebenen Daten aus der URL
// ---------------------------------------------------------------------
function initBestaetigung() {
  const ziel = document.getElementById("bestaetigung");
  if (!ziel) return;

  const daten = new URLSearchParams(window.location.search);
  const option = daten.get("option");
  const kleidung = daten.get("kleidung");
  const region = daten.get("region");
  const registriert = daten.get("registriert");

  // Ohne gültige Daten Hinweis zeigen
  if (
    !["uebergabe", "abholung"].includes(option) ||
    !kleidung ||
    !region ||
    !registriert
  ) {
    document.getElementById("keine-daten").classList.remove("d-none");
    return;
  }

  const datumDeutsch = (iso) =>
    new Date(`${iso}T00:00`).toLocaleDateString("de-DE", {
      weekday: "long",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });

  const [regDatum, regUhrzeit] = registriert.split("T");
  const zeilen = [
    [
      "Art der Spende",
      option === "abholung"
        ? "Abholung durch Sammelfahrzeug"
        : "Übergabe an der Geschäftsstelle",
    ],
    ["Art der Kleidung", kleidung],
    ["Krisengebiet", region],
  ];

  if (option === "abholung") {
    zeilen.push(
      ["Datum (Abholung)", datumDeutsch(daten.get("datum"))],
      ["Uhrzeit (Abholung)", `${daten.get("uhrzeit")} Uhr`],
      [
        "Ort (Abholadresse)",
        `${daten.get("strasse")}, ${daten.get("plz")} ${daten.get("ort")}`,
      ],
      ["Registriert am", `${datumDeutsch(regDatum)}, ${regUhrzeit} Uhr`],
    );
  } else {
    zeilen.push(
      ["Datum", datumDeutsch(regDatum)],
      ["Uhrzeit", `${regUhrzeit} Uhr`],
      ["Ort", ADRESSE_GESCHAEFTSSTELLE],
    );
  }

  // textContent statt innerHTML: Eingaben werden nie als HTML ausgeführt
  const tabelle = document.getElementById("bestaetigung-daten");
  zeilen.forEach(([bezeichnung, wert]) => {
    const zeile = tabelle.insertRow();
    const th = document.createElement("th");
    th.scope = "row";
    th.textContent = bezeichnung;
    zeile.appendChild(th);
    zeile.insertCell().textContent = wert;
  });

  document.getElementById("bestaetigung-text").textContent =
    option === "abholung"
      ? "Vielen Dank! Ihre Abholung ist registriert. Unser Sammelfahrzeug kommt zum gewünschten Termin."
      : "Vielen Dank! Ihre Spende ist registriert. Bitte geben Sie die Kleidung jetzt am Empfang ab.";

  ziel.classList.remove("d-none");
}

document.addEventListener("DOMContentLoaded", () => {
  initFormular();
  initBestaetigung();
});
