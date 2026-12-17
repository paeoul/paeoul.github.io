/* =========================================================================
   DokuSwift – state store and boot
   Loaded last. Builds the store, then calls each module's init() exactly once.
   Nothing is persisted: no localStorage, no sessionStorage, no cookies.
   ========================================================================= */
(function (DS) {
  "use strict";

  function deepFreeze(value) {
    if (value && typeof value === "object" && !Object.isFrozen(value)) {
      Object.values(value).forEach(deepFreeze);
      Object.freeze(value);
    }
    return value;
  }

  /* One entry per option: { on, text }.
     Listeners get { type: "change", ids, sectionIndex, groupIndex }
     or { type: "reset" } / { type: "restore" }. */
  function createStore(sections) {
    const state = {};
    const index = {};
    const listeners = [];

    sections.forEach(function (section, si) {
      section.groups.forEach(function (group, gi) {
        group.options.forEach(function (option) {
          state[option.id] = { on: false, text: "" };
          index[option.id] = { sectionIndex: si, groupIndex: gi, option: option };
        });
      });
    });

    function emit(event) {
      listeners.forEach(function (fn) {
        fn(event);
      });
    }

    function set(id, patch) {
      const entry = state[id];
      if (!entry) return;
      if ("on" in patch) entry.on = Boolean(patch.on);
      if ("text" in patch) entry.text = String(patch.text);
      emit({
        type: "change",
        ids: [id],
        sectionIndex: index[id].sectionIndex,
        groupIndex: index[id].groupIndex,
      });
    }

    function snapshot() {
      const copy = {};
      Object.keys(state).forEach(function (id) {
        copy[id] = { on: state[id].on, text: state[id].text };
      });
      return copy;
    }

    function fill(source) {
      Object.keys(state).forEach(function (id) {
        const from = source && source[id];
        state[id].on = Boolean(from && from.on);
        state[id].text = from ? String(from.text) : "";
      });
    }

    return {
      state: state, // read-only for consumers; write through set()
      index: index,
      get: function (id) {
        return state[id];
      },
      set: set,
      snapshot: snapshot,
      isPristine: function () {
        return Object.keys(state).every(function (id) {
          return !state[id].on && state[id].text === "";
        });
      },
      reset: function () {
        fill(null);
        emit({ type: "reset" });
      },
      restore: function (snap) {
        fill(snap);
        emit({ type: "restore" });
      },
      subscribe: function (fn) {
        listeners.push(fn);
      },
    };
  }

  /* ------------------------------ data check ------------------------------ */
  /* Runs before anything starts. A form that is only partly right (two options
     sharing one state, a dropped text field) would write a wrong record, so any
     problem stops the start and is shown instead. */
  const ALLOWED_KEYS = {
    section: ["title", "groups"],
    group: ["title", "options"],
    option: ["id", "label", "text", "suggest"],
  };

  function validate(sections) {
    if (!Array.isArray(sections) || sections.length === 0) {
      return ["Keine Daten: dokuswift/js/data/anamnese.js fehlt, ist leer oder enthält einen Syntaxfehler."];
    }

    const problems = [];
    const seen = {};

    function checkKeys(obj, kind, where) {
      Object.keys(obj).forEach(function (key) {
        if (ALLOWED_KEYS[kind].indexOf(key) === -1) {
          problems.push(where + ": unbekannter Schlüssel «" + key + "»");
        }
      });
    }

    function checkList(value, name, where) {
      if (!Array.isArray(value) || value.length === 0) {
        problems.push(where + ": «" + name + "» fehlt oder ist leer");
        return false;
      }
      return true;
    }

    sections.forEach(function (section, si) {
      let where = "Abschnitt " + (si + 1);
      if (!section || typeof section !== "object") {
        problems.push(where + ": kein Objekt");
        return;
      }
      if (typeof section.title !== "string" || section.title === "") {
        problems.push(where + ": «title» fehlt oder ist leer");
      } else {
        where += " «" + section.title + "»";
      }
      checkKeys(section, "section", where);
      if (!checkList(section.groups, "groups", where)) return;

      section.groups.forEach(function (group, gi) {
        let gWhere = where + ", Gruppe " + (gi + 1);
        if (!group || typeof group !== "object") {
          problems.push(gWhere + ": kein Objekt");
          return;
        }
        if (typeof group.title !== "string" || group.title === "") {
          problems.push(gWhere + ": «title» fehlt oder ist leer");
        } else {
          gWhere += " «" + group.title + "»";
        }
        checkKeys(group, "group", gWhere);
        if (!checkList(group.options, "options", gWhere)) return;

        group.options.forEach(function (option, oi) {
          const oWhere = gWhere + ", Option " + (oi + 1);
          if (!option || typeof option !== "object") {
            problems.push(oWhere + ": kein Objekt");
            return;
          }
          checkKeys(option, "option", oWhere);
          if (typeof option.id !== "string" || option.id === "") {
            problems.push(oWhere + ": «id» fehlt oder ist leer");
          } else if (seen[option.id]) {
            problems.push(oWhere + ": doppelte id «" + option.id + "»");
          } else {
            seen[option.id] = true;
          }
          if (typeof option.label !== "string") {
            problems.push(oWhere + ": «label» fehlt oder ist kein Text");
          }
          if ("text" in option && option.text !== true) {
            problems.push(oWhere + ": «text» darf nur true sein");
          }
          if (option.label === "" && option.text !== true) {
            problems.push(oWhere + ": leeres «label» ohne «text: true» (unsichtbare Option)");
          }
          if ("suggest" in option) {
            if (option.text !== true) {
              problems.push(oWhere + ": «suggest» ist nur mit «text: true» erlaubt");
            }
            if (!Array.isArray(option.suggest) || option.suggest.length === 0) {
              problems.push(oWhere + ": «suggest» muss eine nicht leere Liste sein");
            } else {
              const terms = {};
              option.suggest.forEach(function (term) {
                if (typeof term !== "string" || term.trim() === "") {
                  problems.push(oWhere + ": «suggest» enthält einen leeren Eintrag oder keinen Text");
                } else if (term !== term.trim() || term.indexOf(",") !== -1) {
                  problems.push(oWhere + ": «suggest»-Eintrag «" + term + "» enthält Komma oder Leerraum am Rand");
                } else if (terms[term]) {
                  problems.push(oWhere + ": «suggest»-Eintrag «" + term + "» doppelt");
                } else {
                  terms[term] = true;
                }
              });
            }
          }
        });
      });
    });

    return problems;
  }

  function showDataError(problems) {
    console.error("DokuSwift: Formulardaten fehlerhaft\n" + problems.join("\n"));

    const box = document.createElement("div");
    box.className = "data-error";
    box.setAttribute("role", "alert");
    const heading = document.createElement("h2");
    heading.textContent = "Formulardaten fehlerhaft – bitte nicht verwenden";
    const list = document.createElement("ul");
    problems.forEach(function (problem) {
      const item = document.createElement("li");
      item.textContent = problem;
      list.appendChild(item);
    });
    box.append(heading, list);

    document.getElementById("form").appendChild(box);
    document.getElementById("result-textarea").readOnly = true;
  }

  function boot() {
    const problems = validate(DS.SECTIONS);
    if (problems.length) {
      showDataError(problems);
      return;
    }

    const sections = deepFreeze(DS.SECTIONS);
    const store = createStore(sections);
    DS.store = store;

    DS.form.init({ sections: sections, store: store });
    DS.nav.init({ sections: sections });
    DS.panel.init({
      sections: sections,
      store: store,
      onReset: function () {
        DS.nav.scrollToStart();
      },
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})((window.DS = window.DS || {}));
