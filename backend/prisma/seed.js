import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🔄 Seeding database...');

  await prisma.task.deleteMany();
  await prisma.project.deleteMany();
  await prisma.category.deleteMany();
  await prisma.team.deleteMany();

  const engineering = await prisma.team.create({
    data: {
      name: 'Engineering',
      description: 'Owns core product delivery',
      categories: {
        create: [
          {
            name: 'Platform',
            description: 'Infrastructure and tooling',
            projects: {
              create: [
                {
                  name: 'CI/CD Revamp',
                  description: 'Automate deployment pipelines'
                },
                {
                  name: 'Observability Stack',
                  description: 'Unified logging and metrics'
                }
              ]
            }
          },
          {
            name: 'Product',
            description: 'Customer-facing features',
            projects: {
              create: [
                {
                  name: 'Mobile App 2.0',
                  description: 'New onboarding experience'
                }
              ]
            }
          }
        ]
      }
    },
    include: {
      categories: { include: { projects: true } }
    }
  });

  const finance = await prisma.team.create({
    data: {
      name: 'Finance & Accounting',
      description: 'Financial reporting and compliance',
      categories: {
        create: [
          {
            name: 'Reporting',
            description: 'Internal and regulatory reports',
            projects: {
              create: [
                {
                  name: 'Quarterly Close Automation',
                  description: 'Automate manual reconciliations'
                }
              ]
            }
          }
        ]
      }
    },
    include: {
      categories: { include: { projects: true } }
    }
  });

  const platformCategory = engineering.categories.find((category) => category.name === 'Platform');
  const productCategory = engineering.categories.find((category) => category.name === 'Product');
  const reportingCategory = finance.categories.find((category) => category.name === 'Reporting');

  const ciCdProject = platformCategory?.projects.find((project) => project.name === 'CI/CD Revamp');
  const observabilityProject = platformCategory?.projects.find((project) => project.name === 'Observability Stack');
  const mobileProject = productCategory?.projects.find((project) => project.name === 'Mobile App 2.0');
  const closeProject = reportingCategory?.projects.find((project) => project.name === 'Quarterly Close Automation');

  if (ciCdProject) {
    const foundation = await prisma.task.create({
      data: {
        name: 'Pipeline Foundation',
        description: 'Stabilize existing CI pipeline',
        projectId: ciCdProject.id,
        plannedStart: new Date('2025-01-06'),
        plannedEnd: new Date('2025-01-17'),
        actualStart: new Date('2025-01-06'),
        actualEnd: new Date('2025-01-18'),
        status: 'COMPLETED',
        progress: 100,
        focalName: 'Alex Chen',
        jiraId: 'CI-1200',
        uatDate: new Date('2025-01-19'),
        remarks: 'Baseline deployment stability achieved',
        orderIndex: 1
      }
    });

    await prisma.task.create({
      data: {
        name: 'Audit Current Pipeline',
        projectId: ciCdProject.id,
        parentId: foundation.id,
        plannedStart: new Date('2025-01-06'),
        plannedEnd: new Date('2025-01-10'),
        actualStart: new Date('2025-01-06'),
        actualEnd: new Date('2025-01-09'),
        status: 'COMPLETED',
        progress: 100,
        focalName: 'Priya Singh',
        jiraId: 'CI-1201',
        remarks: 'Findings documented in Confluence',
        orderIndex: 2
      }
    });

    await prisma.task.create({
      data: {
        name: 'Implement Parallel Stages',
        description: 'Split build and test workloads',
        projectId: ciCdProject.id,
        parentId: foundation.id,
        plannedStart: new Date('2025-01-11'),
        plannedEnd: new Date('2025-01-17'),
        actualStart: new Date('2025-01-12'),
        actualEnd: null,
        status: 'IN_PROGRESS',
        progress: 60,
        focalName: 'Emily Hart',
        jiraId: 'CI-1202',
        orderIndex: 3
      }
    });

    await prisma.task.create({
      data: {
        name: 'Deployment Automation',
        description: 'Add automated deploy flows with approvals',
        projectId: ciCdProject.id,
        plannedStart: new Date('2025-01-20'),
        plannedEnd: new Date('2025-02-07'),
        actualStart: null,
        actualEnd: null,
        status: 'PLANNED',
        progress: 10,
        focalName: 'Alex Chen',
        jiraId: 'CI-1203',
        orderIndex: 4
      }
    });
  }

  if (observabilityProject) {
    await prisma.task.createMany({
      data: [
        {
          name: 'Logging Stack Upgrade',
          projectId: observabilityProject.id,
          plannedStart: new Date('2025-02-03'),
          plannedEnd: new Date('2025-02-21'),
          focalName: 'Jordan Avery',
          jiraId: 'OBS-800',
          status: 'PLANNED',
          progress: 0,
          orderIndex: 1
        },
        {
          name: 'Metrics Instrumentation',
          projectId: observabilityProject.id,
          plannedStart: new Date('2025-02-10'),
          plannedEnd: new Date('2025-03-07'),
          focalName: 'Jordan Avery',
          jiraId: 'OBS-801',
          status: 'PLANNED',
          progress: 0,
          orderIndex: 2
        }
      ]
    });
  }

  if (mobileProject) {
    const onboarding = await prisma.task.create({
      data: {
        name: 'Design Sprint',
        projectId: mobileProject.id,
        plannedStart: new Date('2025-01-13'),
        plannedEnd: new Date('2025-01-24'),
        actualStart: new Date('2025-01-13'),
        actualEnd: new Date('2025-01-23'),
        status: 'COMPLETED',
        progress: 100,
        focalName: 'Mia Lopez',
        jiraId: 'APP-410',
        remarks: 'Stakeholder review signed off',
        orderIndex: 1
      }
    });

    await prisma.task.create({
      data: {
        name: 'User Testing',
        projectId: mobileProject.id,
        parentId: onboarding.id,
        plannedStart: new Date('2025-01-20'),
        plannedEnd: new Date('2025-01-24'),
        actualStart: new Date('2025-01-20'),
        actualEnd: new Date('2025-01-25'),
        status: 'COMPLETED',
        progress: 100,
        focalName: 'Chris Barlow',
        jiraId: 'APP-411',
        uatDate: new Date('2025-01-28'),
        orderIndex: 2
      }
    });

    await prisma.task.create({
      data: {
        name: 'Implement Guided Flow',
        projectId: mobileProject.id,
        plannedStart: new Date('2025-01-27'),
        plannedEnd: new Date('2025-02-14'),
        actualStart: new Date('2025-01-29'),
        actualEnd: null,
        status: 'IN_PROGRESS',
        progress: 40,
        focalName: 'Mia Lopez',
        jiraId: 'APP-412',
        orderIndex: 3
      }
    });
  }

  if (closeProject) {
    await prisma.task.createMany({
      data: [
        {
          name: 'Map Manual Processes',
          projectId: closeProject.id,
          plannedStart: new Date('2025-01-06'),
          plannedEnd: new Date('2025-01-17'),
          actualStart: new Date('2025-01-07'),
          actualEnd: new Date('2025-01-19'),
          focalName: 'Dana Royce',
          jiraId: 'FIN-300',
          status: 'COMPLETED',
          progress: 100,
          orderIndex: 1
        },
        {
          name: 'Prototype Bot Scripts',
          projectId: closeProject.id,
          plannedStart: new Date('2025-01-20'),
          plannedEnd: new Date('2025-02-07'),
          actualStart: new Date('2025-01-20'),
          actualEnd: null,
          focalName: 'Dana Royce',
          jiraId: 'FIN-301',
          status: 'IN_PROGRESS',
          progress: 30,
          orderIndex: 2
        }
      ]
    });
  }

  console.log('✅ Seed complete:', { engineering: engineering.id, finance: finance.id });
}

main()
  .catch((e) => {
    console.error('❌ Seed failed', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
