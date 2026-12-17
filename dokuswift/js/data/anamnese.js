/* =========================================================================
   DokuSwift – clinical content (sections → groups → options)
   Every title and label below is copied verbatim into the generated text.
   Order, spelling, punctuation and spacing are output-relevant. Change them
   only with clinical sign-off; layout and styling live elsewhere.

   Structure
     section  { title, groups }    group  { title, options }
     option   { id, label, text?, suggest? }

   Option fields
     id     stable key, unique in this whole file (it is also the state key);
            identical to the checkbox id of the original page
     label  text written to the output
     text   true: the option takes a free-text value, written as label + " " + value
            (an empty label marks a pure free-text slot)
     suggest  optional, only with text: true. Quick-pick chips under the field;
            a click adds the term to the field (or removes it again), joined
            with ", ". Typing aids only: they never appear in the output unless
            clicked. Entries must be unique and must not contain a comma.

   Rules the page applies (nothing else is configurable here)
     - Order in this file is the order on screen AND in the generated text.
     - A section title is used three times: heading, left rail, output.
       A group title is both the question label and the output prefix.
     - Option kinds are derived: no text = toggle; text + label = toggle with a
       detail field; text + empty label = free-text slot; a group whose only
       option is a free-text slot becomes the wide text area (Schilderung).
     - Mistakes in this file are caught at start-up (see validate() in app.js):
       the form is then not shown, and the problems are listed instead.
   ========================================================================= */
(function (DS) {
  "use strict";

  DS.SECTIONS = [
    {
      title: "Aktuelle Anamnese",
      groups: [
        {
          title: "Vorstellung",
          options: [
            { id: "Vorstellung_A", label: "rettungsdienstliche Zubringung" },
            { id: "Vorstellung_B", label: "in Notarztbegleitung" },
            { id: "Vorstellung_C", label: "Rettungsdienst verständigt durch", text: true },
            { id: "Vorstellung_D", label: "selbstständig" },
            { id: "Vorstellung_E", label: "in Begleitung von", text: true },
            { id: "Vorstellung_F", label: "mit hausärztlicher Einweisung", text: true },
            { id: "Vorstellung_G", label: "mit Einweisung von", text: true }
          ]
        },
        {
          title: "Vorstellungsgrund",
          options: [
            { id: "Vorstellungsgrund_A", label: "Dyspnoe" },
            { id: "Vorstellungsgrund_B", label: "thorakaler Schmerz" },
            { id: "Vorstellungsgrund_C", label: "abdominaler Schmerz" },
            { id: "Vorstellungsgrund_D", label: "Übelkeit" },
            { id: "Vorstellungsgrund_E", label: "Erbrechen" },
            { id: "Vorstellungsgrund_F", label: "AZ-Minderung" },
            { id: "Vorstellungsgrund_G", label: "Fieber" },
            { id: "Vorstellungsgrund_H", label: "", text: true },
            { id: "Vorstellungsgrund_I", label: "Beschwerden bestehend seit", text: true }
          ]
        },
        {
          title: "Schilderung",
          options: [
            { id: "Schilderung_A", label: "", text: true }
          ]
        },
        {
          title: "Schmerzen",
          options: [
            { id: "Schmerzen_A", label: "keine" },
            { id: "Schmerzen_B", label: "", text: true },
            { id: "Schmerzen_C", label: "Schmerzcharakter:", text: true },
            { id: "Schmerzen_D", label: "Beginn:", text: true },
            { id: "Schmerzen_E", label: "Verlauf:", text: true },
            { id: "Schmerzen_F", label: "Ausstrahlung:", text: true },
            { id: "Schmerzen_G", label: "Trigger:", text: true },
            { id: "Schmerzen_H", label: "", text: true }
          ]
        },
        {
          title: "Dyspnoe",
          options: [
            { id: "Dyspnoe_A", label: "keine" },
            { id: "Dyspnoe_B", label: "Belastungsdyspnoe" },
            { id: "Dyspnoe_C", label: "Ruhedyspnoe" },
            { id: "Dyspnoe_D", label: "Sprechdyspnoe" },
            { id: "Dyspnoe_E", label: "Tachypnoe", text: true },
            { id: "Dyspnoe_F", label: "", text: true }
          ]
        },
        {
          title: "AP-Beschwerden",
          options: [
            { id: "AP-Beschwerden_A", label: "keine" },
            { id: "AP-Beschwerden_B", label: "bei leichter Belastung", text: true },
            { id: "AP-Beschwerden_C", label: "bei schwerer Belastung", text: true },
            { id: "AP-Beschwerden_D", label: "in Ruhe" },
            { id: "AP-Beschwerden_E", label: "Ausstrahlung", text: true }
          ]
        },
        {
          title: "Husten",
          options: [
            { id: "Husten_A", label: "kein" },
            { id: "Husten_B", label: "trocken" },
            { id: "Husten_C", label: "produktiv, Sputumfarbe", text: true },
            { id: "Husten_D", label: "", text: true }
          ]
        },
        {
          title: "Reiseanamnese",
          options: [
            { id: "Reiseanamnese_A", label: "leer" },
            { id: "Reiseanamnese_B", label: "", text: true }
          ]
        },
        {
          title: "Eigenanamnese",
          options: [
            { id: "Eigenanamnese_A", label: "problemlos möglich" },
            { id: "Eigenanamnese_B", label: "erschwert bei Sprachbarriere" },
            { id: "Eigenanamnese_C", label: "Muttersprache:", text: true,
              suggest: ["Türkisch", "Arabisch", "Russisch", "Ukrainisch", "Polnisch", "Rumänisch", "Englisch"] },
            { id: "Eigenanamnese_D", label: "Übersetzung durch", text: true },
            { id: "Eigenanamnese_E", label: "erschwert durch", text: true },
            { id: "Eigenanamnese_F", label: "unmöglich aufgrund von", text: true },
            { id: "Eigenanamnese_G", label: "Fremdanamnese durch", text: true }
          ]
        },
        {
          title: "Orientierung",
          options: [
            { id: "Orientierung_A", label: "4-fach orientiert" },
            { id: "Orientierung_B", label: "voll orientiert zu", text: true },
            { id: "Orientierung_C", label: "teilorientiert zu", text: true },
            { id: "Orientierung_D", label: "nicht orientiert zu", text: true },
            { id: "Orientierung_E", label: "nicht prüfbar", text: true }
          ]
        }
      ]
    },
    {
      title: "Vorgeschichte",
      groups: [
        {
          title: "Vorerkrankungen",
          options: [
            { id: "Vorerkrankungen_A", label: "keine Vorerkrankungen" },
            { id: "Vorerkrankungen_B", label: "Arterielle Hypertonie" },
            { id: "Vorerkrankungen_C", label: "Diabetes mellitus Typ 2, OAD", text: true },
            { id: "Vorerkrankungen_D", label: "Diabetes mellitus Typ 2, Insulintherapie", text: true },
            { id: "Vorerkrankungen_E", label: "KHK", text: true },
            { id: "Vorerkrankungen_F", label: "COPD", text: true },
            { id: "Vorerkrankungen_G", label: "COPD mit LTOT", text: true },
            { id: "Vorerkrankungen_H", label: "siehe Vorbrief(e)", text: true },
            { id: "Vorerkrankungen_I", label: "", text: true,
              suggest: ["Herzinsuffizienz", "Vorhofflimmern", "chronische Niereninsuffizienz", "Z.n. Schlaganfall", "Hyperlipidämie", "Hypothyreose"] }
          ]
        },
        {
          title: "Voroperationen",
          options: [
            { id: "Voroperationen_A", label: "keine Voroperationen" },
            { id: "Voroperationen_B", label: "Z.n. Cholezystektomie", text: true },
            { id: "Voroperationen_C", label: "Z.n. Appendektomie", text: true },
            { id: "Voroperationen_D", label: "", text: true },
            { id: "Voroperationen_E", label: "", text: true }
          ]
        },
        {
          title: "Endoskopie-Historie",
          options: [
            { id: "Endoskopie_A", label: "noch nie Gastroskopie" },
            { id: "Endoskopie_B", label: "noch nie Coloskopie" },
            { id: "Endoskopie_C", label: "letzte Gastroskopie:", text: true },
            { id: "Endoskopie_D", label: "letzte Coloskopie:", text: true },
            { id: "Endoskopie_E", label: "", text: true }
          ]
        },
        {
          title: "Dauermedikation",
          options: [
            { id: "Dauermedikation_A", label: "keine Dauermedikation" },
            { id: "Dauermedikation_B", label: "siehe Medikamentenplan anbei" },
            { id: "Dauermedikation_C", label: "Antikoagulation mit", text: true,
              suggest: ["Apixaban", "Rivaroxaban", "Edoxaban", "Dabigatran", "Phenprocoumon"] },
            { id: "Dauermedikation_D", label: "Grund der AK:", text: true,
              suggest: ["Vorhofflimmern", "Lungenembolie", "tiefe Beinvenenthrombose", "Herzklappenersatz"] },
            { id: "Dauermedikation_E", label: "Medikamentenplan nicht dabei" },
            { id: "Dauermedikation_F", label: "", text: true }
          ]
        },
        {
          title: "Allergien",
          options: [
            { id: "Allergien_A", label: "keine Medikamentenallergien bekannt" },
            { id: "Allergien_B", label: "Penicillin", text: true },
            { id: "Allergien_C", label: "Kontrastmittel", text: true },
            { id: "Allergien_D", label: "", text: true },
            { id: "Allergien_E", label: "Reaktion:", text: true,
              suggest: ["Exanthem", "Urtikaria", "Angioödem", "Dyspnoe", "Anaphylaxie"] }
          ]
        }
      ]
    },
    {
      title: "Vegetative Anamnese",
      groups: [
        {
          title: "Fieber",
          options: [
            { id: "Fieber_A", label: "keines" },
            { id: "Fieber_B", label: "", text: true },
            { id: "Fieber_C", label: "seit", text: true },
            { id: "Fieber_D", label: "", text: true }
          ]
        },
        {
          title: "Nachtschweiß",
          options: [
            { id: "Nachtschweiß_A", label: "nein" },
            { id: "Nachtschweiß_B", label: "ja", text: true },
            { id: "Nachtschweiß_C", label: "mit Wäschewechsel", text: true },
            { id: "Nachtschweiß_D", label: "seit", text: true },
            { id: "Nachtschweiß_E", label: "", text: true }
          ]
        },
        {
          title: "Aktuelles Gewicht",
          options: [
            { id: "AktuellesGewicht_A", label: "", text: true },
            { id: "AktuellesGewicht_B", label: "nicht bekannt" },
            { id: "AktuellesGewicht_C", label: "", text: true }
          ]
        },
        {
          title: "Gewichtsverlauf",
          options: [
            { id: "Gewichtsverlust_A", label: "stabil" },
            { id: "Gewichtsverlust_B", label: "Gewichtsverlust: -", text: true },
            { id: "Gewichtsverlust_C", label: "Gewichtszunahme: +", text: true },
            { id: "Gewichtsverlust_D", label: "in", text: true },
            { id: "Gewichtsverlust_E", label: "", text: true }
          ]
        },
        {
          title: "Miktion",
          options: [
            { id: "Miktion_A", label: "unauffällig" },
            { id: "Miktion_B", label: "Algurie", text: true },
            { id: "Miktion_C", label: "Makrohämaturie", text: true },
            { id: "Miktion_D", label: "Harninkontinenz", text: true },
            { id: "Miktion_E", label: "", text: true }
          ]
        },
        {
          title: "Trinkmenge",
          options: [
            { id: "Trinkmenge_A", label: "täglich circa", text: true },
            { id: "Trinkmenge_B", label: "nicht bekannt" },
            { id: "Trinkmenge_C", label: "", text: true }
          ]
        },
        {
          title: "Stuhlgang",
          options: [
            { id: "Stuhlgang_A", label: "unauffällig" },
            { id: "Stuhlgang_B", label: "Diarrhoe", text: true },
            { id: "Stuhlgang_C", label: "Obstipation", text: true },
            { id: "Stuhlgang_D", label: "Obstipationsneigung", text: true },
            { id: "Stuhlgang_E", label: "Teerstuhl (Meläna)", text: true },
            { id: "Stuhlgang_F", label: "frisches Blut im Stuhl (Hämatochezie)", text: true },
            { id: "Stuhlgang_G", label: "letzter Stuhlgang:", text: true },
            { id: "Stuhlgang_H", label: "", text: true }
          ]
        }
      ]
    },
    {
      title: "Suchtanamnese",
      groups: [
        {
          title: "Alkoholkonsum",
          options: [
            { id: "Alkohol_A", label: "verneint" },
            { id: "Alkohol_B", label: "selten" },
            { id: "Alkohol_C", label: "gelegentlich" },
            { id: "Alkohol_D", label: "täglich", text: true },
            { id: "Alkohol_E", label: "", text: true }
          ]
        },
        {
          title: "Nikotinkonsum",
          options: [
            { id: "Nikotin_A", label: "verneint" },
            { id: "Nikotin_B", label: "Zigaretten/d circa:", text: true },
            { id: "Nikotin_C", label: "Nikotinkonsum bis:", text: true },
            { id: "Nikotin_D", label: "p.y. kumulativ circa:", text: true },
            { id: "Nikotin_E", label: "", text: true }
          ]
        },
        {
          title: "Weitere Drogen",
          options: [
            { id: "weitereDrogenA", label: "keine" },
            { id: "weitereDrogenB", label: "", text: true }
          ]
        }
      ]
    },
    {
      title: "Gyn-Anamnese",
      groups: [
        {
          title: "Orale Kontrazeption",
          options: [
            { id: "OraleKontrazeption_A", label: "nein" },
            { id: "OraleKontrazeption_B", label: "ja", text: true }
          ]
        },
        {
          title: "Schwangerschaften",
          options: [
            { id: "Schwangerschaften_A", label: "Nulligravida, Nullipara" },
            { id: "Schwangerschaften_B", label: "", text: true }
          ]
        }
      ]
    },
    {
      title: "Familien-/Sozialanamnese",
      groups: [
        {
          title: "Wohnsituation",
          options: [
            { id: "Wohnsituation_A", label: "alleine lebend" },
            { id: "Wohnsituation_B", label: "lebt mit Ehefrau/Partnerin" },
            { id: "Wohnsituation_C", label: "lebt mit Ehemann/Partner" },
            { id: "Wohnsituation_D", label: "lebt mit Familie" },
            { id: "Wohnsituation_E", label: "lebt in betreutem Wohnen" },
            { id: "Wohnsituation_F", label: "lebt in Pflegeheim" },
            { id: "Wohnsituation_G", label: "lebt in Männerwohnheim" },
            { id: "Wohnsituation_H", label: "ohne festen Wohnsitz" },
            { id: "Wohnsituation_I", label: "", text: true }
          ]
        },
        {
          title: "Versorgungssituation",
          options: [
            { id: "Versorgungssituation_A", label: "selbstversorgend" },
            { id: "Versorgungssituation_B", label: "Pflege durch Partner/Familie" },
            { id: "Versorgungssituation_C", label: "Pflegedienst" },
            { id: "Versorgungssituation_D", label: "Pflegesituation als unzureichend geschildert" },
            { id: "Versorgungssituation_E", label: "", text: true }
          ]
        },
        {
          title: "Beruf",
          options: [
            { id: "Beruf_A", label: "tätig als", text: true },
            { id: "Beruf_B", label: "momentan nicht berufstätig" },
            { id: "Beruf_C", label: "Student/-in" },
            { id: "Beruf_D", label: "im Ruhestand" },
            { id: "Beruf_E", label: "", text: true }
          ]
        },
        {
          title: "Familie",
          options: [
            { id: "Familie_A", label: "alleinstehend", text: true },
            { id: "Familie_B", label: "verheiratet" },
            { id: "Familie_C", label: "hat Partner/in" },
            { id: "Familie_D", label: "verwitwet" },
            { id: "Familie_E", label: "Kinder: keine" },
            { id: "Familie_F", label: "Kinder:", text: true },
            { id: "Familie_G", label: "", text: true }
          ]
        },
        {
          title: "Betreuung/Vorsorge",
          options: [
            { id: "BetreuungVorsorge_A", label: "gesetzliche Betreuung besteht nicht" },
            { id: "BetreuungVorsorge_B", label: "PV/VVM nicht vorhanden" },
            { id: "BetreuungVorsorge_C", label: "gesetzliche Betreuung durch", text: true },
            { id: "BetreuungVorsorge_D", label: "PV/VVM vorhanden" },
            { id: "BetreuungVorsorge_E", label: "Dokumente in Kopie anbei" },
            { id: "BetreuungVorsorge_F", label: "Dokumente nicht vorliegend" },
            { id: "BetreuungVorsorge_G", label: "", text: true },
            { id: "BetreuungVorsorge_H", label: "Therapielimitation:", text: true }
          ]
        }
      ]
    }
  ];
})((window.DS = window.DS || {}));
