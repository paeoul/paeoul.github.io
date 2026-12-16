// ABS – severity buttons, right sidebar and header.

function createSeverityButtons() {
  const container = d3.select("#severity-container");
  container.html("");

  // 1. Create the Header Row Container
  const headerRow = container
    .append("div")
    .attr("class", "severity-header-row");

  // 2. Add the Header: "EINTEILUNG"
  headerRow
    .append("h3")
    .attr("class", "sidebar-section-header")
    .style("margin", "0") // Reset margin so it aligns with the link
    .text("EINTEILUNG");

  // 3. Add the Link: "(i) Info" (Only if image exists)
  if (currentSeverityImage) {
    headerRow
      .append("a")
      .attr("href", "#")
      .attr("id", "einteilung-link") // Keeping ID same preserves event logic below
      .attr("class", "einteilung-link")
      .html("<span class='info-icon-small'>i</span> Info");
  }

  container
    .selectAll(".severity-button")
    .data(severityLevels)
    .enter()
    .append("button")
    .attr("class", "severity-button")
    .html((d) => d)
    .on("click", function (event, d) {
      if (selectedSeverityLevel === d) {
        selectedSeverityLevel = null;
        d3.select(this).classed("pressed", false);
        updateRightSidebar(null);
      } else {
        container.selectAll(".severity-button").classed("pressed", false);
        selectedSeverityLevel = d;
        d3.select(this).classed("pressed", true);
        updateRightSidebar(d);
      }
      updateRecommendationsHighlighting();
    });

  const einteilungLink = document.getElementById("einteilung-link");
  const modal = document.getElementById("image-modal");
  const modalImg = document.getElementById("modal-image");
  const captionText = document.getElementById("caption");
  const closeBtn = document.getElementsByClassName("close")[0];

  if (einteilungLink) {
    einteilungLink.onclick = function (event) {
      event.preventDefault();
      if (currentSeverityImage) {
        modal.style.display = "block";
        modalImg.src = currentSeverityImage;
        captionText.innerHTML = "Einteilung";
      } else {
        alert("Keine Schweregradeinteilung verfügbar.");
      }
    };
  }

  if (closeBtn) {
    closeBtn.onclick = function () {
      modal.style.display = "none";
    };
  }

  window.onclick = function (event) {
    if (event.target == modal) {
      modal.style.display = "none";
    }
  };

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      modal.style.display = "none";
    }
  });
}

function updateRightSidebar(severityLevel) {
  const sidebarContent = d3.select("#sidebar-content");
  sidebarContent.selectAll("*").remove();

  if (severityLevel && severityInfoData[severityLevel]) {
    sidebarContent
      .append("div")
      .attr("class", "sidebar-tag")
      .text("Leitlinienempfehlung");

    const info = severityInfoData[severityLevel];

    sidebarContent
      .append("h3")
      .attr("class", "right-sidebar-title")
      .text(info.title);

    sidebarContent
      .append("div")
      .attr("class", "right-sidebar-content")
      .html(info.content);

    if (info.image) {
      sidebarContent
        .append("img")
        .attr("src", info.image)
        .attr("alt", info.title)
        .attr("class", "right-sidebar-image");
    }

    if (info.table) {
      const table = sidebarContent
        .append("table")
        .attr("class", "right-sidebar-table");
      const thead = table.append("thead");
      const headerRow = thead.append("tr");
      headerRow
        .selectAll("th")
        .data(info.table.headers)
        .enter()
        .append("th")
        .text((d) => d);

      const tbody = table.append("tbody");
      info.table.rows.forEach((rowData) => {
        const row = tbody.append("tr");
        row
          .selectAll("td")
          .data(rowData)
          .enter()
          .append("td")
          .text((d) => d);
      });
    }
  } else {
    sidebarContent.selectAll("*").remove();
  }
}

function updateHeader() {
  const header = d3.select("#dynamic-header");
  if (selectedDisease) {
    header.text("Filter: " + selectedDisease);
  } else {
    header.text("Antibiotikaresistenztabelle");
  }
}
