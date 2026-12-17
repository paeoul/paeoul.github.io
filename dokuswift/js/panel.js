/* =========================================================================
   DokuSwift – documentation panel
   Live text, manual-edit guard, copy, reset with undo, line kept in view,
   and a close warning while the text has not been copied.
   The textarea always holds exactly the text that will be copied.
   ========================================================================= */
(function (DS) {
  "use strict";

  const LABEL_COPY = "Kopieren";
  const LABEL_COPIED = "Kopiert ✓";
  const MSG_COPIED = "In Zwischenablage kopiert";
  const MSG_COPY_FAILED = "Kopieren nicht möglich – Text ist markiert, bitte Strg+C drücken.";
  const LABEL_SECTION_COPIED = "Kopiert ✓";
  const MSG_SECTION_COPIED = "Abschnitt kopiert: ";
  const MSG_SECTION_FAILED = "Kopieren nicht möglich – bitte Gesamttext kopieren.";
  const TITLE_SECTION_MANUAL = "Vorschau manuell bearbeitet – mit „Neu erzeugen“ wieder möglich";
  const MSG_RESET = "Zurückgesetzt";
  const LABEL_UNDO = "Rückgängig";
  const COPIED_MS = 1600;
  const TOAST_MS = 6000;
  // Local previews reload on every save (Go Live), so no close warning there
  const LOCAL_PREVIEW = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);

  let sections = null;
  let store = null;
  let onReset = null;
  let el = {};

  let manual = false; // the user has typed in the textarea; live updates pause
  let uncopied = false; // text changed since the last successful copy
  let copyTimer = 0;
  const sectionTimers = {}; // section index → timer of its "Kopiert ✓" feedback
  let toastTimer = 0;
  let toastAction = null;

  function generated() {
    return DS.text.build(sections, store.state);
  }

  function isEmpty() {
    return el.output.value.trim() === "";
  }

  function refresh() {
    const empty = isEmpty();
    if (empty) uncopied = false;
    el.copy.disabled = empty;
    el.reset.disabled = empty && store.isPristine();
    el.note.hidden = !manual;
    refreshSectionButtons();
  }

  /* A section copy takes its text from the state, so it is only offered while the
     preview is not hand-edited (the preview is what the main button copies). */
  function refreshSectionButtons() {
    el.sectionButtons.forEach(function (button, index) {
      const hasText = DS.text.sectionText(sections[index], store.state) !== "";
      button.disabled = manual || !hasText;
      if (manual) button.title = TITLE_SECTION_MANUAL;
      else button.removeAttribute("title");
    });
  }

  function show(text) {
    if (el.output.value !== text) {
      el.output.value = text;
      uncopied = true;
    }
    refresh();
  }

  /* ------------------------------ line in view ---------------------------- */
  const MIRROR_PROPS = [
    "fontFamily", "fontSize", "fontWeight", "fontStyle", "letterSpacing", "wordSpacing",
    "lineHeight", "textTransform", "textIndent", "tabSize", "wordBreak", "overflowWrap",
    "paddingTop", "paddingRight", "paddingBottom", "paddingLeft",
  ];

  function offsetTopAt(index) {
    el.mirror.textContent = "";
    const marker = document.createElement("span");
    marker.textContent = "​";
    el.mirror.append(document.createTextNode(el.output.value.slice(0, index)), marker);
    return marker.offsetTop;
  }

  function keepInView(sectionIndex, groupIndex) {
    const output = el.output;
    if (output.scrollHeight <= output.clientHeight) return;
    const range = DS.text.locate(sections, store.state, sectionIndex, groupIndex);
    if (!range) return;

    const style = getComputedStyle(output);
    MIRROR_PROPS.forEach(function (prop) {
      el.mirror.style[prop] = style[prop];
    });
    el.mirror.style.width = output.clientWidth + "px";

    const lineHeight = parseFloat(style.lineHeight) || 20;
    const top = offsetTopAt(range.start);
    const bottom = offsetTopAt(range.end) + lineHeight;
    const viewTop = output.scrollTop;
    const viewBottom = viewTop + output.clientHeight;
    if (top >= viewTop && bottom <= viewBottom) return;

    // Bring the whole line in, about a third from the top
    const spare = Math.max(0, output.clientHeight - (bottom - top));
    output.scrollTop = Math.max(0, top - spare / 3);
  }

  /* --------------------------------- store -------------------------------- */
  function onStoreChange(event) {
    if (event.type === "change") hideToast();
    if (manual) {
      refresh();
      return;
    }
    show(generated());
    if (event.type === "change") keepInView(event.sectionIndex, event.groupIndex);
    else el.output.scrollTop = 0;
  }

  /* --------------------------------- manual ------------------------------- */
  function onManualInput() {
    manual = true;
    uncopied = true;
    hideToast();
    refresh();
  }

  function regenerate() {
    manual = false;
    show(generated());
    el.output.scrollTop = 0;
  }

  /* ---------------------------------- copy -------------------------------- */
  // Selects and copies the field's whole text, then puts selection and focus back
  function legacyCopy(field) {
    const previous = document.activeElement;
    const start = field.selectionStart;
    const end = field.selectionEnd;
    field.focus();
    field.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (err) {
      ok = false;
    }
    field.setSelectionRange(start, end);
    if (previous && previous !== field && typeof previous.focus === "function") previous.focus();
    return ok;
  }

  // Clipboard API first, then the old way through a field. `field` is the visible
  // preview for the main copy; without it a hidden temporary field carries the text.
  async function writeClipboard(text, field) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (err) {
        // falls through to the old way
      }
    }
    if (field) return legacyCopy(field);

    const temp = document.createElement("textarea");
    temp.value = text;
    temp.setAttribute("readonly", "");
    temp.setAttribute("aria-hidden", "true");
    temp.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;";
    document.body.appendChild(temp);
    const ok = legacyCopy(temp);
    temp.remove();
    return ok;
  }

  function announce(message) {
    el.live.textContent = "";
    requestAnimationFrame(function () {
      el.live.textContent = message;
    });
  }

  async function copy() {
    const text = el.output.value;
    if (text.trim() === "") return;

    const ok = await writeClipboard(text, el.output);

    if (!ok) {
      el.output.focus();
      el.output.select();
      showToast(MSG_COPY_FAILED, null, null);
      return;
    }

    uncopied = false;
    el.copy.classList.add("is-done");
    el.copy.textContent = LABEL_COPIED;
    announce(MSG_COPIED);
    clearTimeout(copyTimer);
    copyTimer = setTimeout(function () {
      el.copy.classList.remove("is-done");
      el.copy.textContent = LABEL_COPY;
    }, COPIED_MS);
  }

  /* A section copy does not touch `uncopied`: the full text still has not been copied. */
  async function copySection(event) {
    const button = event.target.closest("[data-copy-section]");
    if (!button || button.disabled || manual) return;
    const index = Number(button.dataset.copySection);
    const text = DS.text.sectionText(sections[index], store.state);
    if (text === "") return;

    const ok = await writeClipboard(text, null);
    if (!ok) {
      showToast(MSG_SECTION_FAILED, null, null);
      return;
    }

    announce(MSG_SECTION_COPIED + sections[index].title);
    button.classList.add("is-done");
    button.textContent = LABEL_SECTION_COPIED;
    clearTimeout(sectionTimers[index]);
    sectionTimers[index] = setTimeout(function () {
      button.classList.remove("is-done");
      button.textContent = button.dataset.label;
    }, COPIED_MS);
  }

  /* --------------------------------- reset -------------------------------- */
  function restore(snap) {
    manual = false;
    store.restore(snap.state);
    manual = snap.manual;
    el.output.value = snap.text;
    uncopied = snap.uncopied;
    refresh();
  }

  function reset() {
    const snap = {
      state: store.snapshot(),
      text: el.output.value,
      manual: manual,
      uncopied: uncopied,
    };
    const hadFocus = document.activeElement === el.reset;

    manual = false;
    store.reset();
    if (onReset) onReset();
    showToast(MSG_RESET, LABEL_UNDO, function () {
      restore(snap);
    });
    if (hadFocus) el.toastAction.focus();
  }

  /* --------------------------------- toast -------------------------------- */
  function showToast(message, actionLabel, action) {
    el.toastText.textContent = message;
    toastAction = action;
    el.toastAction.hidden = !actionLabel;
    if (actionLabel) el.toastAction.textContent = actionLabel;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, TOAST_MS);
  }

  function hideToast() {
    if (el.toast.hidden) return;
    const hadFocus = el.toast.contains(document.activeElement);
    clearTimeout(toastTimer);
    el.toast.hidden = true;
    toastAction = null;
    if (hadFocus) el.output.focus();
  }

  function onToastAction() {
    const action = toastAction;
    hideToast();
    if (action) action();
  }

  /* --------------------------------- close -------------------------------- */
  function onBeforeUnload(event) {
    if (!uncopied || isEmpty()) return;
    event.preventDefault();
    event.returnValue = "";
  }

  function init(options) {
    sections = options.sections;
    store = options.store;
    onReset = options.onReset;
    el = {
      output: document.getElementById("result-textarea"),
      note: document.getElementById("manual-note"),
      regenerate: document.getElementById("regen-btn"),
      copy: document.getElementById("copy-btn"),
      reset: document.getElementById("reset-btn"),
      toast: document.getElementById("toast"),
      toastText: document.getElementById("toast-text"),
      toastAction: document.getElementById("toast-action"),
      live: document.getElementById("live"),
      form: document.getElementById("form"),
      sectionButtons: Array.from(document.querySelectorAll("[data-copy-section]")),
      mirror: document.createElement("div"),
    };
    el.sectionButtons.forEach(function (button) {
      button.dataset.label = button.textContent;
    });
    el.mirror.className = "output-mirror";
    el.mirror.setAttribute("aria-hidden", "true");
    document.body.appendChild(el.mirror);

    store.subscribe(onStoreChange);
    el.output.addEventListener("input", onManualInput);
    el.regenerate.addEventListener("click", regenerate);
    el.copy.addEventListener("click", copy);
    el.reset.addEventListener("click", reset);
    el.form.addEventListener("click", copySection);
    el.toastAction.addEventListener("click", onToastAction);
    if (!LOCAL_PREVIEW) window.addEventListener("beforeunload", onBeforeUnload);

    show(generated());
    uncopied = false;
  }

  DS.panel = { init: init };
})((window.DS = window.DS || {}));
