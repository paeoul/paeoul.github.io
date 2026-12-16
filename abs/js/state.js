// ABS – shared global state (classic script; loaded before all other ABS scripts).

// State variables
let selectedSeverityLevel = null; // Track the selected severity level
let penicillinAllergy = false; // Track the penicillin allergy toggle state
let bLactamAllergy = false;
let selectedDisease = null; // Currently selected disease
let currentSeverityImage = null; // Variable to store the current disease's severity image path

// Global data variables
let diseaseConfig = {};
let antibioticsData = {};
let diseasePrevalenceData = {};
let recommendationsData = {};
let focusAntibioticsData = {};
let highFocusAntibioticsData = {};
let severityInfoData = {};
let severityLevels = [];
let diseaseRecommendations = {};
let antibioticDosingData = {};
let filterMode = 1;
// 0 => no filter, 1 => focus, 2 => highFocus

// Maps to store references
// CHANGED to 'let' so we can reset them on resize
let bacteriumHeaderCells = {};
let dataCellsByBacterium = {};
let antibioticNameCells = {};
let lockedAntibiotic = null;

let globalAntibioticsList = [];
