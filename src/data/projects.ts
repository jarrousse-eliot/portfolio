export type Tag = {
    name:  string
    type: string
    mastery?: number
    category?: string
}


export type Project = {
    title: string
    description: string
    technologies: string[] // Tag key
    repo: string
    tags: string[] // Tag key
    demo?: string
    /** Cover picture: a path in public/ ("images/projects/x.jpg") or a full URL. */
    image?: string
    /** Describes the cover picture; the project name is used when it is empty. */
    imageAlt?: string
}

import tagJson from "./tags.json";

export type TagFile = {
    tags: Record<string, Tag>
    technologies: Record<string, Tag>
};
export const tags: Record<string, Tag> = tagJson.tags as Record<string, Tag>;

export const technologies: Record<string, Tag> = tagJson.technologies as Record<string, Tag>;

import projectJson from "./projects.json";
export const projects: Project[] = projectJson as Project[];
