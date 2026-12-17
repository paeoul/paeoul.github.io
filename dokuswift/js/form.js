/* =========================================================================
   DokuSwift – form
   Renders DS.SECTIONS once into #form and keeps the controls in step with
   the store. All listeners are delegated and bound once in init().

   Option kinds (derived from the data, never stored in it)
     toggle     no text field                → chip
     qualifier  label + text field           → chip; detail row below while selected
     free       empty label + text field     → inline field; selected while not empty
     narrative  the only option of its group, free → wide field (Schilderung)
   ========================================================================= */
(function (DS) {
  "use strict";

  const FREE_PLACEHOLDER = "Freitext";
  const supportsFieldSizing =
    window.CSS && CSS.supports && CSS.supports("field-sizing", "content");

  let store = null;
  const refs = {}; // option id → { kind, chip, checkbox, input, detail }

  function kindOf(option, group) {
    if (!option.text) return "toggle";
    if (option.label !== "") return "qualifier";
    return group.options.length === 1 ? "narrative" : "free";
  }

  function make(tag, className, attrs) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (attrs) {
      Object.keys(attrs).forEach(function (name) {
        node.setAttribute(name, attrs[name]);
      });
    }
    return node;
  }

  function textField(option, role, className, extra) {
    return make(
      "input",
      className,
      Object.assign(
        {
          type: "text",
          id: option.id + "Text",
          "data-opt": option.id,
          "data-role": role,
          autocomplete: "off",
        },
        extra || {}
      )
    );
  }

  function renderOption(option, group, opts, details) {
    const kind = kindOf(option, group);
    const ref = { kind: kind };
    refs[option.id] = ref;

    if (kind === "toggle" || kind === "qualifier") {
      const chip = make("label", kind === "qualifier" ? "opt opt--qual" : "opt");
      const checkbox = make("input", "opt-input", {
        type: "checkbox",
        id: option.id,
        "data-opt": option.id,
        autocomplete: "off",
      });
      const mark = make("span", "opt-mark", { "aria-hidden": "true" });
      const label = make("span", "opt-label");
      label.textContent = option.label;
      if (kind === "qualifier") {
        // Inside the label, so it follows the last word even when the label wraps
        label.appendChild(make("span", "opt-more", { "aria-hidden": "true" })).textContent = "…";
      }
      chip.append(checkbox, mark, label);
      opts.appendChild(chip);
      ref.chip = chip;
      ref.checkbox = checkbox;

      if (kind === "qualifier") {
        const detail = make("div", "detail", { "data-detail": option.id });
        detail.hidden = true;
        const detailLabel = make("label", "detail-label", { for: option.id + "Text" });
        detailLabel.textContent = option.label;
        const input = textField(option, "detail", "detail-input");
        detail.append(detailLabel, input);
        details.appendChild(detail);
        ref.detail = detail;
        ref.input = input;
      }
      return;
    }

    if (kind === "free") {
      const chip = make("label", "opt opt--free");
      const input = textField(option, "free", "free-input", {
        placeholder: FREE_PLACEHOLDER,
        "aria-label": group.title + " – " + FREE_PLACEHOLDER,
      });
      chip.appendChild(input);
      opts.appendChild(chip);
      ref.chip = chip;
      ref.input = input;
      return;
    }

    // narrative
    const wrap = make("label", "narrative-wrap");
    const area = make("textarea", "narrative", {
      id: option.id + "Text",
      "data-opt": option.id,
      "data-role": "narrative",
      rows: "2",
      autocomplete: "off",
      placeholder: FREE_PLACEHOLDER,
      "aria-label": group.title,
    });
    wrap.appendChild(area);
    opts.appendChild(wrap);
    ref.chip = wrap;
    ref.input = area;
  }

  function render(root, sections) {
    const fragment = document.createDocumentFragment();

    sections.forEach(function (section, si) {
      const sectionEl = make("section", "section", {
        id: "s-" + si,
        "aria-labelledby": "s-" + si + "-title",
      });
      const heading = make("h2", "section-title", { id: "s-" + si + "-title" });
      heading.textContent = section.title;
      sectionEl.appendChild(heading);

      section.groups.forEach(function (group, gi) {
        const key = si + "-" + gi;
        const groupEl = make("div", "group", {
          role: "group",
          "aria-labelledby": "g-" + key + "-title",
        });
        const title = make("h3", "group-title", { id: "g-" + key + "-title" });
        title.textContent = group.title;
        const body = make("div", "group-body");
        const opts = make("div", "opts");
        const details = make("div", "details");

        group.options.forEach(function (option) {
          renderOption(option, group, opts, details);
        });

        body.appendChild(opts);
        if (details.childElementCount) body.appendChild(details);
        groupEl.append(title, body);
        sectionEl.appendChild(groupEl);
      });

      fragment.appendChild(sectionEl);
    });

    root.appendChild(fragment);
  }

  /* --------------------------- store → controls --------------------------- */
  function growNarrative(area) {
    if (supportsFieldSizing) return;
    area.style.height = "auto";
    area.style.height = area.scrollHeight + 2 + "px";
  }

  function sync(id) {
    const ref = refs[id];
    const entry = store.get(id);
    if (ref.checkbox && ref.checkbox.checked !== entry.on) ref.checkbox.checked = entry.on;
    if (ref.input && ref.input.value !== entry.text) {
      ref.input.value = entry.text;
      if (ref.kind === "narrative") growNarrative(ref.input);
    }
    ref.chip.classList.toggle("is-on", entry.on);
    if (ref.detail) ref.detail.hidden = !entry.on;
  }

  function onStoreChange(event) {
    if (event.type === "change") event.ids.forEach(sync);
    else Object.keys(refs).forEach(sync);
  }

  /* --------------------------- controls → store --------------------------- */

  /* Same rule Chrome applies to text typed or pasted into <input type=text>:
     trailing line breaks are dropped, every other CRLF, CR or LF becomes a space. */
  function singleLine(text) {
    let end = text.length;
    while (end > 0 && (text[end - 1] === "\n" || text[end - 1] === "\r")) end--;
    return text.slice(0, end).replace(/\r\n/g, " ").replace(/[\r\n]/g, " ");
  }

  function onChange(event) {
    const target = event.target;
    if (target.type !== "checkbox" || !target.dataset.opt) return;
    const id = target.dataset.opt;
    store.set(id, { on: target.checked });
    const ref = refs[id];
    if (target.checked && ref.kind === "qualifier") ref.input.focus();
  }

  function onInput(event) {
    const target = event.target;
    const id = target.dataset.opt;
    const role = target.dataset.role;
    if (!id || !role) return;

    if (role === "detail") {
      store.set(id, { text: target.value });
      return;
    }
    if (role === "narrative") {
      // Safety net for insertions that bypass beforeinput (e.g. drag and drop)
      if (/[\r\n]/.test(target.value)) {
        const caret = target.selectionStart;
        target.value = target.value.replace(/\r\n|[\r\n]/g, " ");
        target.setSelectionRange(caret, caret);
      }
      growNarrative(target);
    }
    // free and narrative: selected exactly while the field is not empty
    store.set(id, { on: target.value !== "", text: target.value });
  }

  function onBeforeInput(event) {
    const target = event.target;
    if (target.dataset.role !== "narrative") return;
    const type = event.inputType;

    if (type === "insertLineBreak" || type === "insertParagraph") {
      event.preventDefault();
      return;
    }
    if (type !== "insertText" && type !== "insertFromPaste" && type !== "insertReplacementText") return;

    const data = event.dataTransfer ? event.dataTransfer.getData("text/plain") : event.data;
    if (data == null || !/[\r\n]/.test(data)) return;
    event.preventDefault();
    // Re-inserted as one edit, so the field's own undo still works
    document.execCommand("insertText", false, singleLine(data));
  }

  function onKeyDown(event) {
    const target = event.target;
    const role = target.dataset && target.dataset.role;
    if (event.isComposing) return;

    if (role === "detail" && (event.key === "Enter" || event.key === "Escape")) {
      event.preventDefault();
      refs[target.dataset.opt].checkbox.focus();
    } else if (role === "narrative" && event.key === "Enter") {
      event.preventDefault();
    }
  }

  function init(options) {
    store = options.store;
    const root = document.getElementById("form");
    render(root, options.sections);

    root.addEventListener("change", onChange);
    root.addEventListener("input", onInput);
    root.addEventListener("beforeinput", onBeforeInput);
    root.addEventListener("keydown", onKeyDown);
    store.subscribe(onStoreChange);
  }

  DS.form = { init: init };
})((window.DS = window.DS || {}));
