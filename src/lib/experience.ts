import jobs from "../content/experience.json";

// Keep palette and logo attribution separate from the editable copy.
const accents: Record<string, string> = {
  augment: "#006b89",
  cloudflare: "#aa4000",
  cotu: "#5239a1",
  starship: "#211e22", // public/starshiphsa.jpeg in 37e14bf
  kazoo: "#ac1424", // https://interactive.blr.com/Global/FileLib/HRDA_Campaigns/YouEarnedIt-5-Best-Practices.pdf
  homeadvisor: "#4c626c", // https://worldvectorlogo.com/logo/homeadvisor-1
  outboundengine: "#333666", // https://www.outboundengine.com/wp-content/uploads/logo_primary-horizontal.svg
  atomic: "#524895", // https://www.atomicdc.com/wp-content/uploads/2023/08/Atomic-New-Logo-BLACK.png
  rebutton: "#a02638",
  fastsigns: "#002e97", // https://commons.wikimedia.org/wiki/File:Fastsigns_logo.svg
  "central-214": "#854527",
};

export const experience = Object.entries(jobs).map(([id, job]) => ({
  id,
  ...job,
  marks: [job.companyLogoUrl].flat().filter(Boolean),
  color: accents[id] ?? "var(--ink)",
}));
