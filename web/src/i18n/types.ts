export type LandingLanguage = "id" | "en";

export interface LandingInfoCard {
  title: string;
  description: string;
}

export interface LandingModeCopy {
  label: string;
  eyebrow: string;
  title: string;
  description: string;
  tip: string;
}

export interface LandingWorkerCopy {
  name: string;
  role: string;
  description: string;
  task: string;
}

export interface LandingDictionary {
  meta: {
    title: string;
    description: string;
    htmlLang: LandingLanguage;
  };
  foundation: {
    loading: string;
    sceneLabel: string;
    languageLabel: string;
  };
  scene: {
    brand: {
      name: string;
      tagline: string;
    };
    intro: {
      label: string;
      title: string;
      skip: string;
    };
    livePrefix: string;
    telemetry: {
      label: string;
      metrics: {
        battery: string;
        altitude: string;
        speed: string;
        wind: string;
        seeds: string;
        signal: string;
      };
    };
    mission: {
      label: string;
      phaseLabel: string;
    };
    assets: {
      label: string;
      detectedSuffix: string;
    };
    lab: {
      label: string;
      hoverHint: string;
      detail: {
        heading: string;
        status: string;
        workstation: string;
        hardware: string;
        tasks: string;
        close: string;
        taskStatus: {
          completed: string;
          inProgress: string;
          upcoming: string;
        };
      };
    };
    control: {
      label: string;
      mode: string;
      note: string;
    };
    legend: {
      label: string;
      key: string;
      items: LandingInfoCard[];
    };
    guide: {
      label: string;
      title: string;
      imageAlt: string;
    };
    worker: {
      selectedLabel: string;
      closeLabel: string;
    };
    sidebar: {
      label: string;
      open: string;
      close: string;
    };
    dashboard: {
      label: string;
    };
    fallbackAlt: string;
    projectTags: string[];
    contactEmail: string;
    modes: LandingModeCopy[];
    phases: string[];
    workers: {
      perakit: LandingWorkerCopy;
      web: LandingWorkerCopy;
      checker: LandingWorkerCopy;
      pimpinan: LandingWorkerCopy;
      backend: LandingWorkerCopy;
      benih: LandingWorkerCopy;
    };
  };
}
