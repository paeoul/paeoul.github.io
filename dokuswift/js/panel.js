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
  function legacyCopy() {
    const output = el.output;
    const previous = document.activeElement;
    const start = output.selectionStart;
    const end = output.selectionEnd;
    output.focus();
    output.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (err) {
      ok = false;
    }
    output.setSelectionRange(start, end);
    if (previous && previous !== output && typeof previous.focus === "function") previous.focus();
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

    let ok = false;
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch (err) {
        ok = false;
      }
    }
    if (!ok) ok = legacyCopy();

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
      mirror: document.createElement("div"),
    };
    el.mirror.className = "output-mirror";
    el.mirror.setAttribute("aria-hidden", "true");
    document.body.appendChild(el.mirror);

    store.subscribe(onStoreChange);
    el.output.addEventListener("input", onManualInput);
    el.regenerate.addEventListener("click", regenerate);
    el.copy.addEventListener("click", copy);
    el.reset.addEventListener("click", reset);
    el.toastAction.addEventListener("click", onToastAction);
    if (!LOCAL_PREVIEW) window.addEventListener("beforeunload", onBeforeUnload);

    show(generated());
    uncopied = false;
  }

  DS.panel = { init: init };
})((window.DS = window.DS || {}));
