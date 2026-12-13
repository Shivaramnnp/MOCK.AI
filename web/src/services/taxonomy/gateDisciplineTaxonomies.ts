/**
 * MOCK.AI — Universal GATE Discipline Taxonomies (All 30 Disciplines)
 * Authoritative syllabus hierarchies for all 30 GATE disciplines.
 */

import type { SubjectTaxonomy, ExamTaxonomy } from './topicTaxonomy';

export const GATE_AG_SUBJECT: SubjectTaxonomy = {
  id: 'agricultural_engineering',
  name: 'Agricultural Engineering',
  sectionAliases: ["ag", "agricultural_engineering", "agricultural engineering", "gate_ag", "ag_core", "gate-ag"],
  topics: [
    {
      id: 'ag_engineering_mathematics',
      name: 'Engineering Mathematics',
      keywords: ["mathematics", "calculus", "differential", "probability", "statistics"],
    },
    {
      id: 'ag_farm_machinery',
      name: 'Farm Machinery',
      keywords: ["tractor", "tillage", "plow", "machinery", "harvester", "seeder", "sprayer"],
    },
    {
      id: 'ag_soil_water',
      name: 'Soil and Water Conservation Engineering',
      keywords: ["soil", "water conservation", "erosion", "drainage", "runoff", "watershed"],
    },
    {
      id: 'ag_irrigation',
      name: 'Irrigation and Drainage Engineering',
      keywords: ["irrigation", "drainage", "canal", "pump", "water distribution", "sprinkler", "drip"],
    },
    {
      id: 'ag_processing',
      name: 'Agricultural Processing and Food Engineering',
      keywords: ["food", "processing", "grain", "drying", "storage", "milling"],
    },
  ],
};

export const GATE_AR_SUBJECT: SubjectTaxonomy = {
  id: 'architecture_planning',
  name: 'Architecture and Planning',
  sectionAliases: ["ar", "architecture_planning", "architecture and planning", "gate_ar", "ar_core", "gate-ar"],
  topics: [
    {
      id: 'ar_part_a',
      name: 'Architecture and Planning (Part A - Common)',
      keywords: ["architecture", "planning", "urban design", "housing", "building services", "landscape", "vernacular", "sustainability", "settlement", "master plan", "zoning"],
    },
    {
      id: 'ar_part_b1',
      name: 'Part B1: Architecture',
      keywords: ["architectural history", "building construction", "structural systems", "hvac", "acoustics", "lighting", "fire safety", "bim", "cladding"],
    },
    {
      id: 'ar_part_b2',
      name: 'Part B2: Planning',
      keywords: ["regional planning", "transport planning", "infrastructure planning", "gis in planning", "demography", "land use", "traffic analysis", "urdpfi"],
    },
  ],
};

export const GATE_BM_SUBJECT: SubjectTaxonomy = {
  id: 'biomedical_engineering',
  name: 'Biomedical Engineering',
  sectionAliases: ["bm", "biomedical_engineering", "biomedical engineering", "gate_bm", "bm_core", "gate-bm"],
  topics: [
    {
      id: 'bm_engineering_mathematics',
      name: 'Engineering Mathematics',
      keywords: ["linear algebra", "calculus", "differential equations", "probability", "statistics", "numerical methods", "complex analysis"],
    },
    {
      id: 'bm_electrical_electronics',
      name: 'Electrical Circuits and Bio-signals',
      keywords: ["circuit", "amplifier", "filter", "ECG", "EEG", "EMG", "biopotential"],
    },
    {
      id: 'bm_medical_instrumentation',
      name: 'Medical Instrumentation',
      keywords: ["instrumentation", "sensor", "transducer", "imaging", "MRI", "CT", "ultrasound", "X-ray"],
    },
    {
      id: 'bm_human_physiology',
      name: 'Human Anatomy and Physiology',
      keywords: ["physiology", "anatomy", "heart", "lung", "brain", "neuron", "blood flow", "respiration"],
    },
    {
      id: 'bm_signal_processing',
      name: 'Signals, Image and Video Processing',
      keywords: ["signal", "image processing", "FFT", "filter", "sampling", "digital signal"],
    },
    {
      id: 'bm_biomechanics',
      name: 'Biomechanics and Rehabilitation',
      keywords: ["biomechanics", "prosthetics", "orthotics", "gait", "rehabilitation", "force"],
    },
    {
      id: 'bm_biomedical_materials',
      name: 'Biomedical Materials',
      keywords: ["biomaterial", "implant", "polymer", "metal", "ceramic", "biocompatibility", "tissue engineering"],
    },
  ],
};

export const GATE_BT_SUBJECT: SubjectTaxonomy = {
  id: 'biotechnology',
  name: 'Biotechnology',
  sectionAliases: ["bt", "biotechnology", "biotechnology", "gate_bt", "bt_core", "gate-bt"],
  topics: [
    {
      id: 'bt_engineering_mathematics',
      name: 'Engineering Mathematics',
      keywords: ["linear algebra", "calculus", "differential equations", "probability", "statistics", "numerical methods", "complex analysis"],
    },
    {
      id: 'bt_general_biology',
      name: 'General Biology',
      keywords: ["cell", "nucleus", "organelle", "eukaryote", "prokaryote", "metabolism", "enzyme", "protein"],
    },
    {
      id: 'bt_genetics_molecular',
      name: 'Genetics and Molecular Biology',
      keywords: ["genetics", "gene", "DNA", "RNA", "PCR", "cloning", "transcription", "translation", "mutation", "plasmid"],
    },
    {
      id: 'bt_biochemistry',
      name: 'Biochemistry',
      keywords: ["biochemistry", "amino acid", "protein structure", "enzyme kinetics", "carbohydrate", "lipid", "cofactor"],
    },
    {
      id: 'bt_microbiology',
      name: 'Microbiology',
      keywords: ["microbiology", "bacteria", "virus", "fungi", "culture", "fermentation", "sterilization"],
    },
    {
      id: 'bt_bioprocess',
      name: 'Bioprocess Engineering and Technology',
      keywords: ["bioreactor", "fermentation", "downstream", "upstream", "batch", "fed-batch", "yield"],
    },
    {
      id: 'bt_plant_biology',
      name: 'Plant Biology',
      keywords: ["plant", "photosynthesis", "transpiration", "phytohormone", "germination"],
    },
    {
      id: 'bt_animal_biology',
      name: 'Animal Cell Biology',
      keywords: ["animal cell", "immunology", "antibody", "antigen", "vaccine", "cell culture"],
    },
  ],
};

export const GATE_CH_SUBJECT: SubjectTaxonomy = {
  id: 'chemical_engineering',
  name: 'Chemical Engineering',
  sectionAliases: ["ch", "chemical_engineering", "chemical engineering", "gate_ch", "ch_core", "gate-ch"],
  topics: [
    {
      id: 'ch_engineering_mathematics',
      name: 'Engineering Mathematics',
      keywords: ["linear algebra", "calculus", "differential equations", "probability", "statistics", "numerical methods", "complex analysis"],
    },
    {
      id: 'ch_process_calculations',
      name: 'Process Calculations and Thermodynamics',
      keywords: ["thermodynamics", "enthalpy", "entropy", "Gibbs", "heat of reaction", "mole balance", "energy balance"],
    },
    {
      id: 'ch_fluid_mechanics',
      name: 'Fluid Mechanics and Mechanical Operations',
      keywords: ["fluid", "flow", "viscosity", "Reynolds", "Bernoulli", "pump", "compressor", "filtration", "sedimentation"],
    },
    {
      id: 'ch_heat_transfer',
      name: 'Heat Transfer',
      keywords: ["heat transfer", "conduction", "convection", "radiation", "heat exchanger", "LMTD", "NTU"],
    },
    {
      id: 'ch_mass_transfer',
      name: 'Mass Transfer',
      keywords: ["mass transfer", "distillation", "absorption", "extraction", "diffusion", "Fick", "HETP"],
    },
    {
      id: 'ch_chemical_reaction',
      name: 'Chemical Reaction Engineering',
      keywords: ["reaction", "kinetics", "CSTR", "PFR", "batch reactor", "rate constant", "conversion", "yield"],
    },
    {
      id: 'ch_instrumentation',
      name: 'Instrumentation and Process Control',
      keywords: ["control", "PID", "controller", "feedback", "transfer function", "Laplace", "stability"],
    },
    {
      id: 'ch_plant_design',
      name: 'Plant Design and Economics',
      keywords: ["plant design", "economics", "cost", "break-even", "NPV", "payback"],
    },
  ],
};

export const GATE_CY_SUBJECT: SubjectTaxonomy = {
  id: 'chemistry',
  name: 'Chemistry',
  sectionAliases: ["cy", "chemistry", "chemistry", "gate_cy", "cy_core", "gate-cy"],
  topics: [
    {
      id: 'cy_physical',
      name: 'Physical Chemistry',
      keywords: ["quantum chemistry", "spectroscopy", "schrodinger", "chemical kinetics", "thermodynamics", "entropy", "gibbs", "electrochemistry", "surface chemistry", "statistical thermodynamics", "rate constant"],
    },
    {
      id: 'cy_inorganic',
      name: 'Inorganic Chemistry',
      keywords: ["transition elements", "coordination compounds", "crystal field", "organometallic", "bioinorganic", "lanthanides", "main group elements", "ligand", "spin state"],
    },
    {
      id: 'cy_organic',
      name: 'Organic Chemistry',
      keywords: ["reaction mechanisms", "organic synthesis", "stereochemistry", "enantiomer", "diastereomer", "pericyclic", "photochemistry", "heterocyclic", "reagents", "sn1", "sn2", "nmr spectrum"],
    },
  ],
};

export const GATE_ES_SUBJECT: SubjectTaxonomy = {
  id: 'environmental_science',
  name: 'Environmental Science & Engineering',
  sectionAliases: ["es", "environmental_science", "environmental science & engineering", "gate_es", "es_core", "gate-es"],
  topics: [
    {
      id: 'es_math',
      name: 'Mathematics Foundation',
      keywords: ["differential equations", "laplace transform", "fourier transform", "probability"],
    },
    {
      id: 'es_env_chem',
      name: 'Environmental Chemistry',
      keywords: ["stoichiometry", "chemical equilibria", "acid-base", "solubility", "atmospheric chemistry", "photochemical smog", "greenhouse gas"],
    },
    {
      id: 'es_env_micro',
      name: 'Environmental Microbiology',
      keywords: ["prokaryotic", "microbial metabolism", "coliform", "pathogen", "biological wastewater", "enzymes"],
    },
    {
      id: 'es_water_res',
      name: 'Water Resources & Environmental Hydraulics',
      keywords: ["fluid mechanics", "pipe flow", "open channel", "hydrologic cycle", "hydrograph", "groundwater", "aquifer", "darcy law"],
    },
    {
      id: 'es_treatment',
      name: 'Water & Wastewater Treatment and Management',
      keywords: ["sedimentation", "coagulation", "filtration", "activated sludge", "bod", "cod", "disinfection", "aerobic digestion", "anaerobic digestion"],
    },
    {
      id: 'es_air_qual',
      name: 'Air Quality & Control',
      keywords: ["particulate matter", "cyclone separator", "electrostatic precipitator", "scrubber", "air pollution dispersion", "gaussian plume"],
    },
    {
      id: 'es_solid_waste',
      name: 'Solid & Hazardous Waste Management',
      keywords: ["landfill", "incineration", "composting", "hazardous waste", "leachate", "pyrolysis", "solid waste"],
    },
    {
      id: 'es_global_issues',
      name: 'Global & Regional Environmental Issues',
      keywords: ["climate change", "global warming", "ozone depletion", "acid rain", "eutrophication", "carbon footprint"],
    },
    {
      id: 'es_management',
      name: 'Environmental Management & Sustainable Development',
      keywords: ["eia", "environmental impact assessment", "iso 14000", "audit", "life cycle assessment", "sustainability"],
    },
  ],
};

export const GATE_EY_SUBJECT: SubjectTaxonomy = {
  id: 'ecology_evolution',
  name: 'Ecology and Evolution',
  sectionAliases: ["ey", "ecology_evolution", "ecology and evolution", "gate_ey", "ey_core", "gate-ey"],
  topics: [
    {
      id: 'ey_ecology',
      name: 'Ecology',
      keywords: ["population ecology", "community ecology", "ecosystem", "trophic level", "carrying capacity", "niche", "biodiversity", "competition", "predation", "island biogeography", "succession"],
    },
    {
      id: 'ey_evolution',
      name: 'Evolution',
      keywords: ["natural selection", "speciation", "phylogeny", "cladistics", "genetic drift", "hardy weinberg", "adaptation", "macroevolution", "fossils", "molecular evolution"],
    },
    {
      id: 'ey_math_stat',
      name: 'Mathematics & Statistics in Biology',
      keywords: ["linear models", "hypothesis testing", "lotka volterra", "matrices in biology", "diversity index"],
    },
    {
      id: 'ey_behaviour',
      name: 'Behavioural Ecology',
      keywords: ["foraging", "mating systems", "kin selection", "altruism", "eusociality", "animal communication", "sexual selection"],
    },
  ],
};

export const GATE_GE_SUBJECT: SubjectTaxonomy = {
  id: 'geomatics_engineering',
  name: 'Geomatics Engineering',
  sectionAliases: ["ge", "geomatics_engineering", "geomatics engineering", "gate_ge", "ge_core", "gate-ge"],
  topics: [
    {
      id: 'ge_part_a',
      name: 'Part A: Common',
      keywords: ["remote sensing", "gnss", "gps", "gis", "electromagnetic spectrum", "spectral reflectance", "spatial resolution", "geodesy", "coordinate system", "map projection"],
    },
    {
      id: 'ge_part_b1',
      name: 'Part B: Section I (Surveying and Mapping)',
      keywords: ["land surveying", "total station", "theodolite", "leveling", "traverse", "photogrammetry", "stereo pair", "orthophoto", "cartography", "lidar"],
    },
    {
      id: 'ge_part_b2',
      name: 'Part B: Section II (Image Processing and Analysis)',
      keywords: ["digital image processing", "supervised classification", "unsupervised classification", "filtering", "histogram equalization", "ndvi", "spatial analysis", "spatial autocorrelation"],
    },
  ],
};

export const GATE_GG_SUBJECT: SubjectTaxonomy = {
  id: 'geology_geophysics',
  name: 'Geology and Geophysics',
  sectionAliases: ["gg", "geology_geophysics", "geology and geophysics", "gate_gg", "gg_core", "gate-gg"],
  topics: [
    {
      id: 'gg_part_a',
      name: 'Part A: Common (Geology and Geophysics)',
      keywords: ["earth system", "plate tectonics", "fault", "fold", "structural geology", "crystallography", "mineralogy", "stratigraphy", "weathering", "paleomagnetism"],
    },
    {
      id: 'gg_part_b1',
      name: 'Part B: Section 1 (Geology)',
      keywords: ["igneous petrology", "sedimentary petrology", "metamorphic petrology", "economic geology", "ore deposits", "hydrogeology", "groundwater", "invertebrate paleontology", "geochemistry"],
    },
    {
      id: 'gg_part_b2',
      name: 'Part B: Section 2 (Geophysics)',
      keywords: ["seismology", "gravity method", "magnetic method", "electrical resistivity", "electromagnetic prospecting", "well logging", "seismic reflection", "refraction", "apparent resistivity"],
    },
  ],
};

export const GATE_IN_SUBJECT: SubjectTaxonomy = {
  id: 'instrumentation_engineering',
  name: 'Instrumentation Engineering',
  sectionAliases: ["in", "instrumentation_engineering", "instrumentation engineering", "gate_in", "in_core", "gate-in"],
  topics: [
    {
      id: 'in_engineering_mathematics',
      name: 'Engineering Mathematics',
      keywords: ["linear algebra", "calculus", "differential equations", "probability", "statistics", "numerical methods", "complex analysis"],
    },
    {
      id: 'in_electricity_magnetism',
      name: 'Electricity and Magnetism',
      keywords: ["electric", "magnetic", "capacitor", "inductor", "field", "charge"],
    },
    {
      id: 'in_electrical_circuits',
      name: 'Electrical Circuits and Machines',
      keywords: ["circuit", "Thevenin", "Norton", "transformer", "motor", "amplifier"],
    },
    {
      id: 'in_signals_systems',
      name: 'Signals and Systems',
      keywords: ["signal", "system", "LTI", "Fourier", "Laplace", "z-transform"],
    },
    {
      id: 'in_control_systems',
      name: 'Control and Instrumentation Systems',
      keywords: ["control", "PID", "feedback", "stability", "transfer function", "controller"],
    },
    {
      id: 'in_analog_digital',
      name: 'Analog and Digital Electronics',
      keywords: ["op-amp", "ADC", "DAC", "logic", "amplifier", "filter"],
    },
    {
      id: 'in_measurements',
      name: 'Measurements',
      keywords: ["measurement", "sensor", "transducer", "bridge", "precision", "accuracy", "error"],
    },
    {
      id: 'in_communications',
      name: 'Communications and Industrial Automation',
      keywords: ["communication", "SCADA", "PLC", "fieldbus", "automation"],
    },
  ],
};

export const GATE_MA_SUBJECT: SubjectTaxonomy = {
  id: 'mathematics',
  name: 'Mathematics',
  sectionAliases: ["ma", "mathematics", "mathematics", "gate_ma", "ma_core", "gate-ma"],
  topics: [
    {
      id: 'ma_calculus',
      name: 'Calculus',
      keywords: ["calculus", "limit", "continuity", "derivative", "integral", "Taylor", "sequence", "series convergence"],
    },
    {
      id: 'ma_linear_algebra',
      name: 'Linear Algebra',
      keywords: ["matrix", "eigenvalue", "vector space", "linear transformation", "inner product", "norm"],
    },
    {
      id: 'ma_real_analysis',
      name: 'Real Analysis',
      keywords: ["real analysis", "metric space", "uniform continuity", "compactness", "Riemann integral", "Lebesgue", "measure"],
    },
    {
      id: 'ma_complex_analysis',
      name: 'Complex Analysis',
      keywords: ["complex", "analytic", "holomorphic", "Cauchy", "residue", "contour integral", "Laurent"],
    },
    {
      id: 'ma_algebra',
      name: 'Algebra',
      keywords: ["group", "ring", "field", "ideal", "homomorphism", "isomorphism", "quotient group", "Galois"],
    },
    {
      id: 'ma_functional_analysis',
      name: 'Functional Analysis',
      keywords: ["functional analysis", "Banach space", "Hilbert space", "operator", "bounded linear"],
    },
    {
      id: 'ma_numerical_analysis',
      name: 'Numerical Analysis',
      keywords: ["numerical method", "interpolation", "Newton-Raphson", "Euler method", "Runge-Kutta", "finite difference", "error analysis"],
    },
    {
      id: 'ma_ode_pde',
      name: 'ODE and PDE',
      keywords: ["ODE", "PDE", "differential equation", "heat equation", "wave equation", "Laplace equation", "Fourier series", "boundary value"],
    },
    {
      id: 'ma_probability',
      name: 'Probability and Statistics',
      keywords: ["probability", "statistics", "random variable", "distribution", "expectation", "normal", "hypothesis test"],
    },
    {
      id: 'ma_topology',
      name: 'Topology',
      keywords: ["topology", "open set", "closed set", "compact", "connected", "homeomorphism", "continuity"],
    },
  ],
};

export const GATE_MN_SUBJECT: SubjectTaxonomy = {
  id: 'mining_engineering',
  name: 'Mining Engineering',
  sectionAliases: ["mn", "mining_engineering", "mining engineering", "gate_mn", "mn_core", "gate-mn"],
  topics: [
    {
      id: 'mn_math',
      name: 'Engineering Mathematics',
      keywords: ["calculus", "linear algebra", "probability", "differential equations"],
    },
    {
      id: 'mn_geomechanics',
      name: 'Geomechanics and Ground Control',
      keywords: ["rock mechanics", "rock mass classification", "rmr", "q-system", "stress-strain", "failure criteria", "mohr coulomb", "subsidence", "rock bolting", "strata control"],
    },
    {
      id: 'mn_methods',
      name: 'Mining Methods and Machinery',
      keywords: ["surface mining", "underground coal mining", "board and pillar", "longwall", "stoping", "opencast", "dragline", "shovel", "haul truck", "continuous miner"],
    },
    {
      id: 'mn_ventilation',
      name: 'Surface Environment, Mine Ventilation and Underground Hazards',
      keywords: ["mine ventilation", "airflow", "ventilation network", "mine fires", "spontaneous combustion", "methane drainage", "mine gases", "dust suppression"],
    },
    {
      id: 'mn_planning',
      name: 'Mine Economics, Mine Planning, Systems Engineering',
      keywords: ["mine planning", "cut-off grade", "ore reserve estimation", "net present value", "mine safety", "operations research in mining", "blasting", "explosives"],
    },
  ],
};

export const GATE_MT_SUBJECT: SubjectTaxonomy = {
  id: 'metallurgical_engineering',
  name: 'Metallurgical Engineering',
  sectionAliases: ["mt", "metallurgical_engineering", "metallurgical engineering", "gate_mt", "mt_core", "gate-mt"],
  topics: [
    {
      id: 'mt_math',
      name: 'Engineering Mathematics',
      keywords: ["linear algebra", "calculus", "differential equations"],
    },
    {
      id: 'mt_thermo',
      name: 'Thermodynamics and Rate Processes',
      keywords: ["ellipsometric", "ellingham diagram", "gibbs energy", "activity", "phase rule", "diffusion", "fick law", "heat mass transfer"],
    },
    {
      id: 'mt_extractive',
      name: 'Extractive Metallurgy',
      keywords: ["mineral dressing", "flotation", "pyrometallurgy", "blast furnace", "iron making", "steel making", "hydrometallurgy", "electrometallurgy"],
    },
    {
      id: 'mt_physical',
      name: 'Physical Metallurgy',
      keywords: ["crystal structure", "phase diagrams", "iron carbon", "ttt diagram", "cct diagram", "heat treatment", "hardening", "annealing", "martensite", "grain boundaries", "dislocations"],
    },
    {
      id: 'mt_mechanical',
      name: 'Mechanical Metallurgy',
      keywords: ["stress-strain", "plastic deformation", "slip", "twinning", "creep", "fatigue", "fracture mechanics", "hardness test", "tensile test"],
    },
    {
      id: 'mt_manufacturing',
      name: 'Manufacturing Processes',
      keywords: ["casting", "solidification", "forging", "rolling", "extrusion", "welding", "powder metallurgy", "non-destructive testing"],
    },
  ],
};

export const GATE_NM_SUBJECT: SubjectTaxonomy = {
  id: 'naval_architecture',
  name: 'Naval Architecture and Marine Engineering',
  sectionAliases: ["nm", "naval_architecture", "naval architecture and marine engineering", "gate_nm", "nm_core", "gate-nm"],
  topics: [
    {
      id: 'nm_math',
      name: 'Engineering Mathematics',
      keywords: ["calculus", "vector calculus", "ordinary differential equations"],
    },
    {
      id: 'nm_structures',
      name: 'Applied Mechanics and Marine Structures',
      keywords: ["ship structures", "bending moment", "shear force", "longitudinal strength", "stiffened plates", "buckling"],
    },
    {
      id: 'nm_hydrostatics',
      name: 'Hydrostatics and Stability',
      keywords: ["buoyancy", "flotation", "metacentric height", "transverse stability", "intact stability", "damage stability", "lines plan", "hydrostatic curves"],
    },
    {
      id: 'nm_hydrodynamics',
      name: 'Hydrodynamics and Marine Hydrodynamics',
      keywords: ["ship resistance", "propulsion", "propeller", "fouling", "wave making resistance", "frictional resistance", "seakeeping", "maneuvering"],
    },
    {
      id: 'nm_machinery',
      name: 'Marine Machinery and Systems',
      keywords: ["marine diesel engines", "steam turbine", "gas turbine", "auxiliary machinery", "shafting", "piping systems"],
    },
    {
      id: 'nm_production',
      name: 'Ship Production and Management',
      keywords: ["shipyard layout", "modular construction", "block fabrication", "welding in shipbuilding", "ship repair"],
    },
  ],
};

export const GATE_PE_SUBJECT: SubjectTaxonomy = {
  id: 'petroleum_engineering',
  name: 'Petroleum Engineering',
  sectionAliases: ["pe", "petroleum_engineering", "petroleum engineering", "gate_pe", "pe_core", "gate-pe"],
  topics: [
    {
      id: 'pe_exploration',
      name: 'Petroleum Exploration',
      keywords: ["petroleum geology", "source rock", "reservoir rock", "traps", "basin analysis", "migration", "seismic stratigraphy"],
    },
    {
      id: 'pe_drilling',
      name: 'Oil and Gas Well Drilling',
      keywords: ["drilling fluids", "mud weight", "casing design", "cementing", "directional drilling", "blowout preventer", "drill bit", "hydraulics"],
    },
    {
      id: 'pe_reservoir',
      name: 'Reservoir Engineering',
      keywords: ["porosity", "permeability", "fluid saturation", "pvt properties", "darcy equation", "material balance equation", "decline curve analysis", "well testing"],
    },
    {
      id: 'pe_production',
      name: 'Petroleum Production Operations',
      keywords: ["well completion", "perforation", "artificial lift", "esp", "gas lift", "inflow performance", "tubing performance", "separator"],
    },
    {
      id: 'pe_offshore',
      name: 'Offshore Drilling and Production',
      keywords: ["offshore platforms", "jacket", "subsea production", "risers", "mooring systems"],
    },
    {
      id: 'pe_evaluation',
      name: 'Petroleum Formation Evaluation',
      keywords: ["well logging", "sp log", "resistivity log", "neutron log", "density log", "sonic log", "core analysis"],
    },
    {
      id: 'pe_eor',
      name: 'Enhanced Oil Recovery',
      keywords: ["water flooding", "polymer flooding", "surfactant flooding", "thermal recovery", "miscible gas displacement", "co2 injection"],
    },
  ],
};

export const GATE_PH_SUBJECT: SubjectTaxonomy = {
  id: 'physics',
  name: 'Physics',
  sectionAliases: ["ph", "physics", "physics", "gate_ph", "ph_core", "gate-ph"],
  topics: [
    {
      id: 'ph_mathematical_physics',
      name: 'Mathematical Physics',
      keywords: ["tensor", "vector calculus", "Fourier", "Laplace", "Green function", "linear ODE", "complex analysis"],
    },
    {
      id: 'ph_classical_mechanics',
      name: 'Classical Mechanics',
      keywords: ["Lagrangian", "Hamiltonian", "Newton", "momentum", "angular momentum", "central force", "rigid body", "oscillation"],
    },
    {
      id: 'ph_electromagnetic_theory',
      name: 'Electromagnetic Theory',
      keywords: ["Maxwell", "electromagnetic", "electric field", "magnetic field", "wave", "radiation", "Poynting"],
    },
    {
      id: 'ph_quantum_mechanics',
      name: 'Quantum Mechanics',
      keywords: ["quantum", "Schrodinger", "wave function", "eigenstate", "operator", "uncertainty", "hydrogen atom", "perturbation"],
    },
    {
      id: 'ph_thermodynamics',
      name: 'Thermodynamics and Statistical Physics',
      keywords: ["thermodynamics", "entropy", "Gibbs", "Boltzmann", "partition function", "statistical mechanics", "ensemble"],
    },
    {
      id: 'ph_atomic_molecular',
      name: 'Atomic and Molecular Physics',
      keywords: ["atomic", "spectroscopy", "laser", "selection rule", "Zeeman", "Stark", "molecular spectra"],
    },
    {
      id: 'ph_solid_state',
      name: 'Solid State Physics',
      keywords: ["solid state", "crystal", "Brillouin", "phonon", "semiconductor", "superconductor", "band gap", "Fermi"],
    },
    {
      id: 'ph_nuclear',
      name: 'Nuclear and Particle Physics',
      keywords: ["nuclear", "radioactivity", "decay", "fission", "fusion", "particle", "quark", "meson", "baryon"],
    },
    {
      id: 'ph_electronics',
      name: 'Electronics and Devices',
      keywords: ["transistor", "diode", "op-amp", "amplifier", "oscillator", "logic gate", "ADC", "DAC"],
    },
  ],
};

export const GATE_PI_SUBJECT: SubjectTaxonomy = {
  id: 'production_industrial',
  name: 'Production and Industrial Engineering',
  sectionAliases: ["pi", "production_industrial", "production and industrial engineering", "gate_pi", "pi_core", "gate-pi"],
  topics: [
    {
      id: 'pi_math',
      name: 'Engineering Mathematics',
      keywords: ["calculus", "linear algebra", "probability and statistics", "numerical methods"],
    },
    {
      id: 'pi_general',
      name: 'General Engineering',
      keywords: ["engineering materials", "applied mechanics", "mechanisms", "fluid mechanics", "heat transfer"],
    },
    {
      id: 'pi_manufacturing',
      name: 'Manufacturing Processes',
      keywords: ["metal casting", "metal forming", "metal joining", "welding", "machining", "tool life", "taylor equation", "cnc", "non-traditional machining", "edm", "ecm", "additive manufacturing"],
    },
    {
      id: 'pi_quality',
      name: 'Quality and Reliability',
      keywords: ["sqc", "control charts", "x-bar chart", "acceptance sampling", "reliability", "six sigma", "process capability", "tqm"],
    },
    {
      id: 'pi_industrial',
      name: 'Industrial Engineering',
      keywords: ["work design", "method study", "time study", "facility layout", "line balancing", "production planning and control", "inventory control", "eoq", "mrp"],
    },
    {
      id: 'pi_or',
      name: 'Operations Research and Operations Management',
      keywords: ["linear programming", "simplex", "duality", "transportation model", "assignment problem", "network analysis", "cpm", "pert", "queuing theory", "dynamic programming"],
    },
  ],
};

export const GATE_ST_SUBJECT: SubjectTaxonomy = {
  id: 'statistics',
  name: 'Statistics',
  sectionAliases: ["st", "statistics", "statistics", "gate_st", "st_core", "gate-st"],
  topics: [
    {
      id: 'st_calculus_matrix',
      name: 'Calculus and Matrix Theory',
      keywords: ["sequences", "series", "eigenvalues", "positive definite", "quadratic form", "singular value", "rank", "matrix inverse"],
    },
    {
      id: 'st_prob_theory',
      name: 'Probability Theory',
      keywords: ["probability space", "random vectors", "joint distribution", "conditional expectation", "characteristic function", "inequalities", "chebyshev", "borel cantelli", "convergence in probability", "clt"],
    },
    {
      id: 'st_stochastic',
      name: 'Stochastic Processes',
      keywords: ["markov chains", "transition probability", "stationary distribution", "poisson process", "pure birth process", "branching process"],
    },
    {
      id: 'st_inference',
      name: 'Estimation and Hypothesis Testing',
      keywords: ["unbiasedness", "consistency", "efficiency", "sufficiency", "mle", "umvue", "cramer rao", "neyman pearson", "likelihood ratio test", "confidence intervals"],
    },
    {
      id: 'st_nonparametric',
      name: 'Non-parametric Statistics',
      keywords: ["wilcoxon", "mann whitney", "kolmogorov smirnov", "kruskal wallis", "sign test", "run test"],
    },
    {
      id: 'st_multivariate_regression',
      name: 'Multivariate Analysis & Regression',
      keywords: ["multivariate normal", "wishart distribution", "hotelling t2", "principal components", "canonical correlation", "linear regression", "ols", "multicollinearity", "heteroscedasticity"],
    },
  ],
};

export const GATE_TF_SUBJECT: SubjectTaxonomy = {
  id: 'textile_engineering',
  name: 'Textile Engineering and Fibre Science',
  sectionAliases: ["tf", "textile_engineering", "textile engineering and fibre science", "gate_tf", "tf_core", "gate-tf"],
  topics: [
    {
      id: 'tf_math',
      name: 'Engineering Mathematics',
      keywords: ["calculus", "linear algebra", "differential equations"],
    },
    {
      id: 'tf_fibres',
      name: 'Textile Fibres',
      keywords: ["natural fibres", "cotton", "wool", "silk", "synthetic fibres", "polyester", "nylon", "viscose", "polymerization", "spinning of fibres", "fibre structure", "crystallinity"],
    },
    {
      id: 'tf_yarn',
      name: 'Yarn Manufacture, Yarn Structure and Properties',
      keywords: ["blowroom", "carding", "combing", "drawing", "roving", "ring spinning", "rotor spinning", "yarn twist", "yarn count", "yarn hairiness"],
    },
    {
      id: 'tf_fabric',
      name: 'Fabric Manufacture, Structure and Properties',
      keywords: ["winding", "warping", "sizing", "weaving", "shuttleless loom", "knitting", "nonwovens", "fabric geometry", "crimp"],
    },
    {
      id: 'tf_testing',
      name: 'Textile Testing',
      keywords: ["fibre testing", "afis", "hvi", "tensile testing", "evenness tester", "fabric strength", "tear strength", "air permeability"],
    },
    {
      id: 'tf_chemical',
      name: 'Chemical Processing',
      keywords: ["desizing", "scouring", "bleaching", "mercerization", "dyeing", "printing", "finishing", "reactive dyes", "disperse dyes"],
    },
  ],
};

export const GATE_XE_SUBJECT: SubjectTaxonomy = {
  id: 'engineering_sciences',
  name: 'Engineering Sciences',
  sectionAliases: ["xe", "engineering_sciences", "engineering sciences", "gate_xe", "xe_core", "gate-xe"],
  topics: [
    {
      id: 'xe_sec_a',
      name: 'Section A: Engineering Mathematics (Compulsory)',
      aliases: ['xe_a', 'xe_engineering_mathematics'],
      keywords: ["calculus", "linear algebra", "differential equations", "complex variables", "probability and statistics", "numerical methods"],
    },
    {
      id: 'xe_sec_b',
      name: 'Section B: Fluid Mechanics',
      keywords: ["fluid statics", "bernoulli", "navier stokes", "boundary layer", "pipe flow", "potential flow", "turbulent flow", "drag and lift", "dimensional analysis"],
    },
    {
      id: 'xe_sec_c',
      name: 'Section C: Materials Science',
      keywords: ["crystal structure", "phase equilibria", "diffusion", "mechanical properties", "heat treatment", "polymers", "ceramics", "semiconductors"],
    },
    {
      id: 'xe_sec_d',
      name: 'Section D: Solid Mechanics',
      keywords: ["stress-strain", "axial loading", "torsion", "bending of beams", "shear stress", "deflection of beams", "mohr circle", "energy methods", "columns buckling"],
    },
    {
      id: 'xe_sec_e',
      name: 'Section E: Thermodynamics',
      keywords: ["first law", "second law", "entropy", "exergy", "refrigeration cycles", "steam cycles", "rankine", "carnot", "air standard cycles", "psychrometry"],
    },
    {
      id: 'xe_sec_f',
      name: 'Section F: Polymer Science & Engineering',
      keywords: ["polymerization kinetics", "molar mass determination", "rheology", "viscoelasticity", "extrusion", "injection molding", "polymer degradation"],
    },
    {
      id: 'xe_sec_g',
      name: 'Section G: Food Technology',
      keywords: ["food chemistry", "food microbiology", "thermal processing", "pasteurization", "sterilization", "drying", "refrigeration and freezing", "food packaging"],
    },
    {
      id: 'xe_sec_h',
      name: 'Section H: Atmospheric and Oceanic Sciences',
      keywords: ["geostrophic wind", "coriolis force", "monsoon dynamics", "thermohaline circulation", "el nino", "atmospheric boundary layer", "rossby waves"],
    },
  ],
};

export const GATE_XH_SUBJECT: SubjectTaxonomy = {
  id: 'humanities_social_sciences',
  name: 'Humanities and Social Sciences',
  sectionAliases: ["xh", "humanities_social_sciences", "humanities and social sciences", "gate_xh", "xh_core", "gate-xh"],
  topics: [
    {
      id: 'xh_sec_b1',
      name: 'Section B1: Reasoning and Comprehension (Compulsory)',
      keywords: ["reading comprehension", "critical reasoning", "argument analysis", "logical consistency", "analogies", "narrative structure", "inference"],
    },
    {
      id: 'xh_sec_c1',
      name: 'Section C1: Economics',
      keywords: ["microeconomics", "consumer theory", "producer theory", "game theory", "macroeconomics", "is-lm model", "fiscal policy", "monetary policy", "growth models", "solow", "econometrics"],
    },
    {
      id: 'xh_sec_c2',
      name: 'Section C2: English',
      keywords: ["english literature", "literary theory", "poetry", "drama", "novel", "postcolonial studies", "cultural studies", "stylistics"],
    },
    {
      id: 'xh_sec_c3',
      name: 'Section C3: Linguistics',
      keywords: ["phonetics", "phonology", "morphology", "syntax", "semantics", "pragmatics", "sociolinguistics", "historical linguistics"],
    },
    {
      id: 'xh_sec_c4',
      name: 'Section C4: Philosophy',
      keywords: ["classical indian philosophy", "nyaya", "vedanta", "buddhism", "jainism", "western philosophy", "epistemology", "metaphysics", "ethics", "kant", "utilitarianism"],
    },
    {
      id: 'xh_sec_c5',
      name: 'Section C5: Psychology',
      keywords: ["learning", "memory", "cognition", "perception", "motivation", "emotion", "personality", "psychological assessment", "social psychology", "biological bases of behaviour"],
    },
    {
      id: 'xh_sec_c6',
      name: 'Section C6: Sociology',
      keywords: ["sociological theory", "marx", "weber", "durkheim", "social stratification", "caste in india", "gender studies", "social change", "research methodology in sociology"],
    },
  ],
};

export const GATE_XL_SUBJECT: SubjectTaxonomy = {
  id: 'life_sciences',
  name: 'Life Sciences',
  sectionAliases: ["xl", "life_sciences", "life sciences", "gate_xl", "xl_core", "gate-xl"],
  topics: [
    {
      id: 'xl_sec_p',
      name: 'Section P: Chemistry (Compulsory)',
      keywords: ["atomic structure", "periodic properties", "chemical bonding", "reaction kinetics", "thermodynamics", "coordination chemistry", "organic reaction mechanisms", "biomolecules"],
    },
    {
      id: 'xl_sec_q',
      name: 'Section Q: Biochemistry',
      keywords: ["proteins", "enzymes", "enzyme kinetics", "michaelis menten", "bioenergetics", "glycolysis", "krebs cycle", "oxidative phosphorylation", "dna replication", "transcription", "translation"],
    },
    {
      id: 'xl_sec_r',
      name: 'Section R: Botany',
      keywords: ["plant taxonomy", "plant anatomy", "plant physiology", "photosynthesis", "c3 c4 cam", "plant hormones", "auxin", "gibberellin", "plant pathology", "plant breeding"],
    },
    {
      id: 'xl_sec_s',
      name: 'Section S: Microbiology',
      keywords: ["bacterial morphology", "viruses", "microbial growth", "antimicrobial agents", "immunology", "antigen antibody", "microbial genetics", "fermentation"],
    },
    {
      id: 'xl_sec_t',
      name: 'Section T: Zoology',
      keywords: ["invertebrate anatomy", "vertebrate anatomy", "animal physiology", "endocrinology", "developmental biology", "parasitology", "genetics", "evolution"],
    },
    {
      id: 'xl_sec_u',
      name: 'Section U: Food Technology',
      keywords: ["food composition", "food preservation", "thermal processing", "spoilage microorganisms", "food quality", "fssai regulations", "fermented foods"],
    },
  ],
};

export const GATE_23_DISCIPLINE_SUBJECTS: SubjectTaxonomy[] = [
  GATE_AG_SUBJECT,
  GATE_AR_SUBJECT,
  GATE_BM_SUBJECT,
  GATE_BT_SUBJECT,
  GATE_CH_SUBJECT,
  GATE_CY_SUBJECT,
  GATE_ES_SUBJECT,
  GATE_EY_SUBJECT,
  GATE_GE_SUBJECT,
  GATE_GG_SUBJECT,
  GATE_IN_SUBJECT,
  GATE_MA_SUBJECT,
  GATE_MN_SUBJECT,
  GATE_MT_SUBJECT,
  GATE_NM_SUBJECT,
  GATE_PE_SUBJECT,
  GATE_PH_SUBJECT,
  GATE_PI_SUBJECT,
  GATE_ST_SUBJECT,
  GATE_TF_SUBJECT,
  GATE_XE_SUBJECT,
  GATE_XH_SUBJECT,
  GATE_XL_SUBJECT,
];

export const ALL_30_GATE_DISCIPLINE_CODES = [
  'ae', 'ag', 'ar', 'bm', 'bt', 'ce', 'ch', 'cs', 'cy', 'da',
  'ec', 'ee', 'es', 'ey', 'ge', 'gg', 'in', 'ma', 'me', 'mn',
  'mt', 'nm', 'pe', 'ph', 'pi', 'st', 'tf', 'xe', 'xh', 'xl',
] as const;

export type GateDisciplineCode = typeof ALL_30_GATE_DISCIPLINE_CODES[number];

export const GATE_DISCIPLINE_METADATA: Record<string, { code: string; name: string; subjectId: string }> = {
  ae: { code: 'ae', name: 'Aerospace Engineering', subjectId: 'aerospace_engineering' },
  ag: { code: 'ag', name: 'Agricultural Engineering', subjectId: 'agricultural_engineering' },
  ar: { code: 'ar', name: 'Architecture and Planning', subjectId: 'architecture_planning' },
  bm: { code: 'bm', name: 'Biomedical Engineering', subjectId: 'biomedical_engineering' },
  bt: { code: 'bt', name: 'Biotechnology', subjectId: 'biotechnology' },
  ce: { code: 'ce', name: 'Civil Engineering', subjectId: 'civil_engineering' },
  ch: { code: 'ch', name: 'Chemical Engineering', subjectId: 'chemical_engineering' },
  cs: { code: 'cs', name: 'Computer Science & Information Technology', subjectId: 'computer_science' },
  cy: { code: 'cy', name: 'Chemistry', subjectId: 'chemistry' },
  da: { code: 'da', name: 'Data Science & Artificial Intelligence', subjectId: 'data_science_ai' },
  ec: { code: 'ec', name: 'Electronics & Communication Engineering', subjectId: 'electronics_communication' },
  ee: { code: 'ee', name: 'Electrical Engineering', subjectId: 'electrical_engineering' },
  es: { code: 'es', name: 'Environmental Science & Engineering', subjectId: 'environmental_science' },
  ey: { code: 'ey', name: 'Ecology and Evolution', subjectId: 'ecology_evolution' },
  ge: { code: 'ge', name: 'Geomatics Engineering', subjectId: 'geomatics_engineering' },
  gg: { code: 'gg', name: 'Geology and Geophysics', subjectId: 'geology_geophysics' },
  in: { code: 'in', name: 'Instrumentation Engineering', subjectId: 'instrumentation_engineering' },
  ma: { code: 'ma', name: 'Mathematics', subjectId: 'mathematics' },
  me: { code: 'me', name: 'Mechanical Engineering', subjectId: 'mechanical_engineering' },
  mn: { code: 'mn', name: 'Mining Engineering', subjectId: 'mining_engineering' },
  mt: { code: 'mt', name: 'Metallurgical Engineering', subjectId: 'metallurgical_engineering' },
  nm: { code: 'nm', name: 'Naval Architecture and Marine Engineering', subjectId: 'naval_architecture' },
  pe: { code: 'pe', name: 'Petroleum Engineering', subjectId: 'petroleum_engineering' },
  ph: { code: 'ph', name: 'Physics', subjectId: 'physics' },
  pi: { code: 'pi', name: 'Production and Industrial Engineering', subjectId: 'production_industrial' },
  st: { code: 'st', name: 'Statistics', subjectId: 'statistics' },
  tf: { code: 'tf', name: 'Textile Engineering and Fibre Science', subjectId: 'textile_engineering' },
  xe: { code: 'xe', name: 'Engineering Sciences', subjectId: 'engineering_sciences' },
  xh: { code: 'xh', name: 'Humanities and Social Sciences', subjectId: 'humanities_social_sciences' },
  xl: { code: 'xl', name: 'Life Sciences', subjectId: 'life_sciences' },
};
