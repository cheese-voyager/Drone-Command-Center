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
      detailBadge: string;
      detail: {
        heading: string;
        close: string;
        online: string;
        offline: string;
        nrp: string;
        cohort: string;
        onSiteRole: string;
        contribution: string;
        skills: string;
        motivation: string;
        socialInstagram: string;
        socialWhatsapp: string;
        socialLinkedin: string;
      };
    };
    contact: {
      label: string;
      eyebrow: string;
      title: string;
      description: string;
      ctaWhatsapp: string;
      socialTitle: string;
      links: {
        instagram: string;
        website: string;
        github: string;
        email: string;
      };
      locationLabel: string;
      address: string;
      hotspots: {
        server: { label: string; detail: string };
        workstation: { label: string; detail: string };
        screen: { label: string; detail: string };
        lounge: { label: string; detail: string };
        reception: { label: string; detail: string };
      };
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
    hud: {
      showInfo: string;
      hideInfo: string;
      readMore: string;
      readLess: string;
      showList: string;
      hideList: string;
      teamHint: string;
      themeLabel: string;
      themeDay: string;
      themeSunset: string;
      themeNight: string;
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
      petaniSawah: LandingWorkerCopy;
      petaniKebun: LandingWorkerCopy;
    };
  };
}
