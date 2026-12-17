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

  function boot() {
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
