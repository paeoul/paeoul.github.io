// ABS – shared global state (classic script; loaded before all other ABS scripts).

// State variables
let selectedSeverityLevel = null; // Track the selected severity level
let selectedVariant = "default"; // Option under the selected level ("default" = none chosen)
let penicillinAllergy = false; // Track the penicillin allergy toggle state
let bLactamAllergy = false;
let selectedDisease = null; // Currently selected disease
let currentSeverityImage = null; // Variable to store the current disease's severity image path

// Global data variables
let diseaseConfig = {};
let antibioticsData = {};
let diseasePrevalenceData = {};
let prevalenceDisplayData = {}; // bacterium -> label shown in the Häufigkeit row (display only)
let prevalenceBasis = null; // what the Häufigkeit values are a share of, shown under the label
let recommendationsData = {};
let focusAntibioticsData = {};
let highFocusAntibioticsData = {};
let severityInfoData = {};
let severityLevels = [];
let severityVariants = {}; // level -> [{ key, label }] options shown under that level
let variantInfoData = {}; // explanations behind the (i) on an option row, by info key
let antibioticDosingData = {};
let sourcesData = {}; // source registry (sources.json), by id
let sourceMapData = {}; // which sources cover which part of a diagnosis
let filterMode = 1;
// 0 => no filter, 1 => focus, 2 => highFocus

// References into the rendered matrix (reset on every rebuild)
let bacteriumHeaderCells = {};
let dataCellsByBacterium = {};
let antibioticNameCells = {};
let globalAntibioticsList = []; // visible rows
let globalBacteriaList = []; // visible columns, in display order

// Matrix selection: { antibiotic?, bacterium? } or null
let pinnedFocus = null;
let hoverFocus = null;

// View options
let spotlightEnabled = true; // dim antibiotics that carry no recommendation mark
