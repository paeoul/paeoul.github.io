/* =========================================================================
   DokuSwift – text generator (pure, no DOM)
   A direct port of updateResult() from the original single-file page.
   The generated plain text must stay byte-identical to the original:
     section title, "\n", one line per group with a selection
     group line  = group title + ": " + selected options joined by ", "
     option      = label, or label + " " + value for options with a text field
     sections    = joined by a blank line ("\n\n")
   Values are never trimmed; labels keep their trailing spaces.
   ========================================================================= */
(function (DS) {
  "use strict";

  // state: { [optionId]: { on: boolean, text: string } }

  function groupLine(group, state) {
    const checkedOptions = group.options
      .map(function (option) {
        const entry = state[option.id];
        if (entry && entry.on) {
          return option.text
            ? `${option.label} ${entry.text}`
            : `${option.label}`;
        }
        return "";
      })
      .filter(Boolean)
      .join(", ");

    return checkedOptions ? `${group.title}: ${checkedOptions}` : "";
  }

  function build(sections, state) {
    return sections
      .map(function (section) {
        const aspectText = section.groups
          .map(function (group) {
            return groupLine(group, state);
          })
          .filter(Boolean)
          .join("\n");

        return aspectText ? `${section.title}\n${aspectText}` : "";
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

  DS.text = { build: build, groupLine: groupLine, locate: locate };
})((window.DS = window.DS || {}));
