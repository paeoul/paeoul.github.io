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

// The recommendation set for level + option + allergy. Levels with a "default"
// key (CAP) hold one set per option; flat levels (UTI) hold the sets directly.
// Shared by matrix highlighting and therapy panel so they cannot diverge.
function getActiveRecommendations() {
  if (!selectedSeverityLevel || !recommendationsData) return null;
  const levelData = recommendationsData[selectedSeverityLevel];
  if (!levelData) return null;
  const sets = levelData.default
    ? levelData[selectedVariant] || levelData.default
    : levelData;
  return sets[getActiveAllergyKey()] || null;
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

  // 2. Get the data for the selected level, option and allergy toggles
  const recommendations = getActiveRecommendations() || {};
  const primary = recommendations.primary_recommendation || [];
  const secondary = recommendations.secondary_recommendation || [];
  const tertiary = recommendations.tertiary_recommendation || [];
  // Combination partner of the primary tier (CAP: macrolide), "+" or "±"
  const addon = recommendations.primary_recommendation_addon || [];
  const addonRequired = isAddonRequired(recommendations);

  // 3. Apply the highlight classes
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
  const recommendations = getActiveRecommendations();
  if (!recommendations || !isAddonRequired(recommendations)) return [];
  if (!(recommendations.primary_recommendation || []).includes(antibiotic)) {
    return [];
  }
  return (recommendations.primary_recommendation_addon || []).filter(
    (name) => name && name !== antibiotic,
  );
}
