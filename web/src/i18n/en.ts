import type { LandingDictionary } from "./types";

export const en: LandingDictionary = {
  meta: {
    title: "ASTRA VERSA — Reforestation Command Center",
    description: "A digital twin of a reforestation field with live drone mission telemetry.",
    htmlLang: "en",
  },
  foundation: {
    loading: "Loading command center...",
    sceneLabel: "Digital twin field view with drone and telemetry",
    languageLabel: "Language",
  },
  scene: {
    brand: {
      name: "Astra Versa",
      tagline: "COMMAND CENTER",
    },
    intro: {
      label: "Astra Versa command center online",
      title: "System ready",
      skip: "Skip intro",
    },
    livePrefix: "LIVE",
    telemetry: {
      label: "Mission telemetry",
      metrics: {
        battery: "Battery",
        altitude: "Altitude",
        speed: "Speed",
        wind: "Wind",
        seeds: "Seeds",
        signal: "Signal",
      },
    },
    mission: {
      label: "Mission flow",
      phaseLabel: "MISSION PHASE",
    },
    assets: {
      label: "Team list",
      detectedSuffix: "LISTED",
    },
    lab: {
      label: "Laboratory",
      hoverHint: "Click a team member for details",
      detail: {
        heading: "Team Details",
        status: "Active Status",
        workstation: "Workstation",
        hardware: "Drone Devices / Modules",
        tasks: "Task List",
        close: "Close / Back to Lab View",
        taskStatus: {
          completed: "Completed",
          inProgress: "In Progress",
          upcoming: "Upcoming",
        },
      },
    },
    control: {
      label: "View controls",
      mode: "FIXED CAMERA",
      note: "The camera angle stays fixed so Overview and Mission remain aligned.",
    },
    legend: {
      label: "System legend",
      key: "SIGNAL KEY",
      items: [
        {
          title: "Systems online",
          description: "Drone and sensors are ready.",
        },
        {
          title: "Mission focus",
          description: "Point under observation or drop path.",
        },
        {
          title: "Telemetry data",
          description: "Live information displayed on the HUD.",
        },
      ],
    },
    guide: {
      label: "Astra Versa tour guide",
      title: "Mission guide",
      imageAlt: "Astra Versa guide",
    },
    worker: {
      selectedLabel: "TEAM MEMBER SELECTED",
      closeLabel: "Close team details",
    },
    sidebar: {
      label: "Command center mode navigation",
      open: "Open mode navigation",
      close: "Close mode navigation",
    },
    dashboard: {
      label: "Open Dashboard",
    },
    fallbackAlt: "Static illustration of the reforestation field digital twin with a drone",
    projectTags: ["Drone seeder", "Field mapping", "Live monitoring"],
    contactEmail: "halo@astraversa.id",
    modes: [
      {
        label: "Overview",
        eyebrow: "Astra Versa digital twin",
        title: "Reforestation command center",
        description: "Watch the field, drone, and team in one live operational view.",
        tip: "Scroll down to follow the drone journey into the mission.",
      },
      {
        label: "Mission",
        eyebrow: "Active mission flow",
        title: "Every step in sight",
        description: "From mapping to reporting, every mission phase stays clear in one flow.",
        tip: "Follow the mission path on the map. Telemetry cards follow the active phase.",
      },
      {
        label: "Team",
        eyebrow: "Field team",
        title: "Team and laboratory",
        description: "Select a team member to read the task, then open the laboratory from above.",
        tip: "Click a team member to see task and position details.",
      },
      {
        label: "Control",
        eyebrow: "View controls",
        title: "Fixed camera angle",
        description: "Overview and Mission share one angle so the route and environment stay connected.",
        tip: "Scroll vertically to follow the drone from Overview into the Mission.",
      },
      {
        label: "Legend",
        eyebrow: "System legend",
        title: "Read signals at a glance",
        description: "Colors and markers are designed for quick field status reading.",
        tip: "Green means systems online, orange means mission focus, blue means data.",
      },
    ],
    phases: ["MAP", "LOAD", "FLY", "DROP", "REPORT"],
    workers: {
      perakit: {
        name: "Fathan Kairu",
        role: "Mechanical engineer",
        description: "Assembles the frame and fits the rotors before takeoff.",
        task: "Assemble drone frame",
      },
      web: {
        name: "Moch Riezky Dwi Kuswanto",
        role: "Web & mobile app developer",
        description: "Builds and maintains the website and mobile app.",
        task: "Build website and mobile app",
      },
      checker: {
        name: "Najwa Hikmatyar",
        role: "Drone inspection technician",
        description: "Checks battery, propellers, and sensors before takeoff.",
        task: "Inspect sensors",
      },
      pimpinan: {
        name: "Zakhwa Aliya Maryam",
        role: "Drone division lead",
        description: "Gives direction and monitors mission progress.",
        task: "Direct the mission",
      },
      backend: {
        name: "Farhan Kamil",
        role: "Backend developer",
        description: "Maintains and updates the backend system.",
        task: "Maintain backend system",
      },
      benih: {
        name: "Gathan Gairu",
        role: "UI/UX designer",
        description: "Designs the drop mechanism prototype and maps planting points.",
        task: "Map planting points",
      },
    },
  },
};
