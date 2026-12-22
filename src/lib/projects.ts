import copy from "../content/projects.json";

export const email = "kevin@robo-house.com";
export const { features, archive } = copy;
export const projects = { ...features, ...archive };
