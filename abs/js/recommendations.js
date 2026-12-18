// ABS – recommendation highlighting incl. allergy-key selection. CLINICAL LOGIC: do not edit without clinical review.

// Which recommendation set applies for the current allergy toggles.
// Shared by the matrix highlighting and the therapy panel so they cannot diverge.
function getActiveAllergyKey() {
  let allergyKey = "no_penicillin_allergy";

  if (penicillinAllergy && !bLactamAllergy) {
    allergyKey = "penicillin_allergy";
  } else if (!penicillinAllergy && bLactamAllergy) {
    allergyKey = "b_lactam_allergy";
  } else if (penicillinAllergy && bLactamAllergy) {
    allergyKey = "b_lactam_allergy";
  }

  return allergyKey;
}

function updateRecommendationsHighlighting() {
  // 1. Define the D3 reference at the top
  const allergyContainer = d3.select("#allergy-toggle-container");
  const legendContainer = d3.select("#recommendation-legend"); // Select the container
  if (!selectedSeverityLevel) {
    // --- RESET STATE (No Selection) ---
    d3.selectAll(".antibiotic-name")
      .classed("primary-recommendation", false)
      .classed("secondary-recommendation", false)
      .classed("tertiary-recommendation", false)
      .classed("addon-recommendation", false)
      .classed("addon-required", false)
      .classed("addon-optional", false);

    // ANIMATE OUT (Slide Up)
    allergyContainer.classed("visible", false);
    legendContainer.classed("visible", false);
    return;
  } else {
    // ANIMATE IN (Slide Down)
    allergyContainer.classed("visible", true);
    legendContainer.classed("visible", true);
  }

  // --- HIGHLIGHT LOGIC (Selection Exists) ---

  // 2. Determine which allergy key to use
  const allergyKey = getActiveAllergyKey();

  // 3. Get the data
  const recommendations =
    recommendationsData[selectedSeverityLevel][allergyKey];
  const primary = recommendations.primary_recommendation || [];
  const secondary = recommendations.secondary_recommendation || [];
  const tertiary = recommendations.tertiary_recommendation || [];
  // Combination partner of the primary tier (CAP: macrolide), "+" or "±"
  const addon = recommendations.primary_recommendation_addon || [];
  const addonRequired = isAddonRequired(recommendations);

  // 4. Apply the highlight classes
  d3.selectAll(".antibiotic-name")
    .classed("primary-recommendation", function () {
      const antibiotic = d3.select(this).datum();
      return primary.includes(antibiotic);
    })
    .classed("secondary-recommendation", function () {
      const antibiotic = d3.select(this).datum();
      return secondary.includes(antibiotic);
    })
    .classed("tertiary-recommendation", function () {
      const antibiotic = d3.select(this).datum();
      return tertiary.includes(antibiotic);
    })
    .classed("addon-recommendation", function () {
      return addon.includes(d3.select(this).datum());
    })
    .classed("addon-required", function () {
      return addonRequired && addon.includes(d3.select(this).datum());
    })
    .classed("addon-optional", function () {
      return !addonRequired && addon.includes(d3.select(this).datum());
    });
}

// Only "required" means a mandatory combination; anything else is optional.
function isAddonRequired(recommendations) {
  return recommendations.primary_recommendation_addon_mode === "required";
}

// Required combination partners of a primary antibiotic (CAP schwer: the
// macrolide with each β-lactam). Optional add-ons have no partners here.
function getCombinationPartners(antibiotic) {
  if (!selectedSeverityLevel || !recommendationsData) return [];
  const levelData = recommendationsData[selectedSeverityLevel];
  const recommendations = levelData && levelData[getActiveAllergyKey()];
  if (!recommendations || !isAddonRequired(recommendations)) return [];
  if (!(recommendations.primary_recommendation || []).includes(antibiotic)) {
    return [];
  }
  return (recommendations.primary_recommendation_addon || []).filter(
    (name) => name && name !== antibiotic,
  );
}
