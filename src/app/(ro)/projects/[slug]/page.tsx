import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LandOpportunityPage } from "@/components/land/land-template";
import { LandExperiencePage } from "@/components/land-experience/land-page";
import { DevelopmentProjectPage } from "@/components/project-development";
import { IncomeProjectPage } from "@/components/project-income";
import { ProgrammeProjectPage } from "@/components/project-programme";
import { getProject, listProjects } from "@/content/source";
import { landOpportunities } from "@/data/land-drochia";
import { experienceVisible, landAssetFor } from "@/data/land/registry";
import { isProductionEdition } from "@/lib/site-data";
import { projectJsonLd, projectMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/json-ld";

export const dynamicParams = false;

export function generateStaticParams() {
  return listProjects().map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return projectMetadata("ro", slug);
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();
  // independent audit P2-SEO-001: the breadcrumbs and the property as a Place
  const ld = <JsonLd data={projectJsonLd("ro", project)} />;
  // OWNER «DROCHIA · DEVELOPMENT & INVESTMENT EXPERIENCE» (2026-11-23): the v2 experience on the OWNER preview; the public edition keeps the
  // current page until the OWNER approves the v2 (LandAsset.approvals.experience)
  const asset = project.template === "land" ? landAssetFor(project.slug) : null;
  if (asset && experienceVisible(asset, !isProductionEdition)) return <>{ld}<LandExperiencePage locale="ro" project={project} asset={asset} /></>;
  if (project.template === "land" && landOpportunities[project.slug]) return <>{ld}<LandOpportunityPage locale="ro" project={project} land={landOpportunities[project.slug]} /></>;
  if (project.template === "programme") return <>{ld}<ProgrammeProjectPage locale="ro" project={project} /></>;
  return <>{ld}{project.template === "income" ? <IncomeProjectPage locale="ro" project={project} /> : <DevelopmentProjectPage locale="ro" project={project} />}</>;
}
