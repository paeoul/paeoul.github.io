/* =========================================================================
   DokuSwift – text generator (pure, no DOM)
   Ported from updateResult() of the original single-file page, with one
   approved difference: the output has no trailing or double spaces.
     section title, "\n", one line per group with a selection
     group line  = group title + ": " + selected options joined by ", "
     option      = label, or label + " " + value for options with a text field;
                   runs of spaces become one space, both ends are trimmed
     sections    = joined by a blank line ("\n\n")
   ========================================================================= */
(function (DS) {
  "use strict";

  // state: { [optionId]: { on: boolean, text: string } }

  function groupLine(group, state) {
    const checkedOptions = group.options
      .map(function (option) {
        const entry = state[option.id];
        if (!entry || !entry.on) return "";
        const part = option.text ? `${option.label} ${entry.text}` : option.label;
        return part.replace(/ {2,}/g, " ").trim();
      })
      .filter(Boolean)
      .join(", ");

    return checkedOptions ? `${group.title}: ${checkedOptions}` : "";
  }

  /* One section's block exactly as it appears inside build(), or "" */
  function sectionText(section, state) {
    const aspectText = section.groups
      .map(function (group) {
        return groupLine(group, state);
      })
      .filter(Boolean)
      .join("\n");

    return aspectText ? `${section.title}\n${aspectText}` : "";
  }

  function build(sections, state) {
    return sections
      .map(function (section) {
        return sectionText(section, state);
      })
      .filter(Boolean)
      .join("\n\n");
  }

  /* Character range of one group's line inside build(sections, state),
     or null when the group has no line. Used only to keep the edited line
     in view; it never changes the text. */
  function locate(sections, state, sectionIndex, groupIndex) {
    let offset = 0;
    let first = true;

    for (let si = 0; si < sections.length; si++) {
      const section = sections[si];
      const lines = section.groups.map(function (group) {
        return groupLine(group, state);
      });
      if (!lines.some(Boolean)) {
        if (si === sectionIndex) return null;
        continue;
      }

      if (!first) offset += 2; // "\n\n" between sections
      first = false;

      let lineStart = offset + section.title.length + 1; // title + "\n"
      for (let gi = 0; gi < lines.length; gi++) {
        if (!lines[gi]) {
          if (si === sectionIndex && gi === groupIndex) return null;
          continue;
        }
        if (si === sectionIndex && gi === groupIndex) {
          return { start: lineStart, end: lineStart + lines[gi].length };
        }
        lineStart += lines[gi].length + 1; // line + "\n"
      }
      offset = lineStart - 1; // no "\n" after a section's last line
    }
    return null;
  }

  DS.text = { build: build, sectionText: sectionText, groupLine: groupLine, locate: locate };
})((window.DS = window.DS || {}));
