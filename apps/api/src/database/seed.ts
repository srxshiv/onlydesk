import 'reflect-metadata'
import { resumeEditorTool } from '@onlydesk/tool-resume-editor'
import { smartTodoTool } from '@onlydesk/tool-smart-todo'
import { ironLogTool } from '@onlydesk/tool-iron-log'
import { socialMegaphoneTool } from '@onlydesk/tool-social-megaphone'
import { personalCrmTool } from '@onlydesk/tool-personal-crm'
import { knowledgeLoomTool } from '@onlydesk/tool-knowledge-loom'
import { sundayMirrorTool } from '@onlydesk/tool-sunday-mirror'
import { goalArchitectTool } from '@onlydesk/tool-goal-architect'
import dataSource from './data-source'
import { ToolManifestEntity } from '../tools/entities/tool-manifest.entity'
import { HealthLogEntity, ProjectEntryEntity, RelationshipEntity, SkillEntity, SocialVoiceEntity, TodoEntity, WorkLogEntity } from '../context/entities'
import { UserEntity } from '../users/entities/user.entity'

/**
 * Idempotent seed.
 *  1. Registers core tool manifests into the DB registry.
 *  2. Test data for the first user (or SEED_USER_EMAIL): an AI fullstack
 *     developer's work_log / skills / projects, plus a 6-day gym split with
 *     8 weeks of completion history so the habit matrix and streak heatmap
 *     render immediately.
 * Seeded rows are tagged 'seed' and skipped on re-run.
 */

const iso = (d: Date): string => d.toISOString().slice(0, 10)
const daysAgo = (n: number): Date => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d
}

async function seedManifests(): Promise<void> {
  const repo = dataSource.getRepository(ToolManifestEntity)
  for (const manifest of [resumeEditorTool.manifest, smartTodoTool.manifest, ironLogTool.manifest, socialMegaphoneTool.manifest, personalCrmTool.manifest, knowledgeLoomTool.manifest, sundayMirrorTool.manifest, goalArchitectTool.manifest]) {
    await repo.save(repo.create({ toolId: manifest.id, name: manifest.name, version: manifest.version, category: manifest.category, manifest, builtin: true }))
    console.info(`[seed] upserted manifest: ${manifest.id} v${manifest.version}`)
  }
}

async function seedProfessionalContext(userId: string): Promise<void> {
  const workRepo = dataSource.getRepository(WorkLogEntity)
  const exists = await workRepo.findOne({ where: { userId, project: 'AI Interview Platform' } })
  if (exists) {
    console.info('[seed] professional context already present — skipping')
    return
  }

  const work: Array<Partial<WorkLogEntity>> = [
    { date: iso(daysAgo(2)), project: 'AI Interview Platform', summary: 'Shipped real-time interview rooms on WebRTC with live Gemini-powered question generation and answer scoring; cut median question latency from 2.1s to 380ms with streaming', tags: ['nextjs', 'webrtc', 'gemini', 'seed'] },
    { date: iso(daysAgo(5)), project: 'AI Interview Platform', summary: 'Built the NestJS evaluation pipeline: BullMQ workers transcribe answers, run rubric-based LLM grading, and persist structured feedback to Postgres', tags: ['nestjs', 'bullmq', 'postgresql', 'seed'] },
    { date: iso(daysAgo(9)), project: 'Telecalling Dashboard', summary: 'Designed server-side telecalling dashboard with live agent status over WebSockets; virtualized call-log tables to handle 50k rows without jank', tags: ['nestjs', 'websockets', 'react', 'seed'] },
    { date: iso(daysAgo(12)), project: 'Telecalling Dashboard', summary: 'Implemented call-outcome analytics in TypeScript: conversion funnels, per-agent leaderboards, and CSV export with streamed server-side generation', tags: ['typescript', 'analytics', 'seed'] },
    { date: iso(daysAgo(16)), project: 'AI Interview Platform', summary: 'Migrated session state to Redis with optimistic locking, enabling horizontal scale-out of interview rooms across 3 nodes', tags: ['redis', 'scaling', 'seed'] },
    { date: iso(daysAgo(20)), project: 'Internal Platform', summary: 'Introduced strict TypeScript across the Next.js App Router monorepo with shared zod contracts between API and client; removed 400+ implicit anys', tags: ['typescript', 'nextjs', 'zod', 'seed'] },
    { date: iso(daysAgo(25)), project: 'Telecalling Dashboard', summary: 'Hardened auth with JWT rotation and httpOnly cookies; added CASL row-level authorization across all tenant endpoints', tags: ['security', 'nestjs', 'seed'] },
    { date: iso(daysAgo(30)), project: 'AI Interview Platform', summary: 'Prototyped retrieval over candidate resumes with pgvector embeddings to auto-suggest follow-up questions', tags: ['ai', 'pgvector', 'seed'] },
  ]
  await workRepo.save(work.map((w) => workRepo.create({ ...w, userId })))

  const skillRepo = dataSource.getRepository(SkillEntity)
  const skills: Array<Partial<SkillEntity>> = [
    { name: 'TypeScript', level: 'expert', yearsOfExperience: 5 },
    { name: 'Next.js', level: 'expert', yearsOfExperience: 4 },
    { name: 'NestJS', level: 'advanced', yearsOfExperience: 3 },
    { name: 'React', level: 'expert', yearsOfExperience: 5 },
    { name: 'PostgreSQL', level: 'advanced', yearsOfExperience: 4 },
    { name: 'Redis & BullMQ', level: 'advanced', yearsOfExperience: 3 },
    { name: 'Gemini / LLM integration', level: 'advanced', yearsOfExperience: 2 },
    { name: 'WebRTC', level: 'intermediate', yearsOfExperience: 2 },
    { name: 'Docker', level: 'advanced', yearsOfExperience: 4 },
  ]
  await skillRepo.save(skills.map((s) => skillRepo.create({ ...s, userId })))

  const projRepo = dataSource.getRepository(ProjectEntryEntity)
  const projects: Array<Partial<ProjectEntryEntity>> = [
    {
      name: 'AI Interview Platform',
      description: 'Real-time technical interview platform: WebRTC rooms, streaming Gemini question generation, rubric-graded answers, and recruiter analytics. Next.js front, NestJS + BullMQ back.',
      url: 'https://github.com/example/ai-interview',
      startDate: iso(daysAgo(220)),
      endDate: null,
      tech: ['Next.js', 'NestJS', 'TypeScript', 'WebRTC', 'Gemini', 'PostgreSQL', 'Redis'],
    },
    {
      name: 'Telecalling Dashboard',
      description: 'Server-side dashboard for telecalling teams: live agent presence over WebSockets, 50k-row virtualized call logs, conversion funnels, and streamed CSV exports.',
      url: 'https://github.com/example/telecalling-dashboard',
      startDate: iso(daysAgo(400)),
      endDate: iso(daysAgo(160)),
      tech: ['NestJS', 'React', 'TypeScript', 'WebSockets', 'PostgreSQL'],
    },
  ]
  await projRepo.save(projects.map((p) => projRepo.create({ ...p, userId })))

  console.info(`[seed] professional context: ${work.length} work-log, ${skills.length} skills, ${projects.length} projects`)
}

/** 6-day split, Mon–Sat, with ~85% completion over the past 8 weeks. */
async function seedGymSplit(userId: string): Promise<void> {
  const todoRepo = dataSource.getRepository(TodoEntity)
  const existing = await todoRepo
    .createQueryBuilder('t')
    .where('t.user_id = :userId AND :tag = ANY(t.tags)', { userId, tag: 'seed' })
    .getCount()
  if (existing > 0) {
    console.info('[seed] gym split already present — skipping')
    return
  }

  const split: Array<{ title: string; day: number }> = [
    { title: 'Push day — chest, shoulders, triceps', day: 1 },
    { title: 'Pull day — back & biceps', day: 2 },
    { title: 'Leg day — squat focus', day: 3 },
    { title: 'Push day — overhead focus', day: 4 },
    { title: 'Pull day — deadlift focus', day: 5 },
    { title: 'Cardio & core', day: 6 },
  ]

  // Deterministic "misses": skip roughly 1 in 7 scheduled sessions, plus the
  // most recent 0-2 days so today's matrix has something left to check off.
  const todos = split.map(({ title, day }, idx) => {
    const completions: string[] = []
    for (let back = 56; back >= 1; back--) {
      const d = daysAgo(back)
      if (d.getDay() !== day) continue
      const skip = (back + idx * 3) % 7 === 0
      if (!skip) completions.push(iso(d))
    }
    return todoRepo.create({
      userId,
      title,
      dueDate: null,
      time: '19:00',
      recurrence: 'weekly' as const,
      recurrenceDays: [day],
      tags: ['fitness', 'gym', 'seed'],
      completions,
      status: 'open' as const,
    })
  })
  await todoRepo.save(todos)

  // A couple of one-offs so the list view isn't only habits.
  await todoRepo.save([
    todoRepo.create({ userId, title: 'Push the database migration', dueDate: iso(new Date()), time: '21:00', recurrence: 'none' as const, recurrenceDays: [], tags: ['work', 'seed'], completions: [], status: 'open' as const }),
    todoRepo.create({ userId, title: 'Renew gym membership', dueDate: iso(daysAgo(-3)), time: null, recurrence: 'none' as const, recurrenceDays: [], tags: ['fitness', 'seed'], completions: [], status: 'open' as const }),
  ])

  console.info(`[seed] gym split: ${todos.length} recurring habits + 2 one-offs (8 weeks of history)`)
}

/** Iron Log: a 6-day Push/Pull/Legs split, 4 weeks deep, with drifting progressive overload. */
async function seedIronLog(userId: string): Promise<void> {
  const repo = dataSource.getRepository(HealthLogEntity)
  const exists = await repo
    .createQueryBuilder('h')
    .where(`h.user_id = :userId AND h.payload->>'kind' = 'iron_log'`, { userId })
    .getCount()
  if (exists > 0) {
    console.info('[seed] iron-log history already present — skipping')
    return
  }

  const SPLIT: Array<{ day: number; groups: string[]; lifts: Array<[string, number, number, number]> }> = [
    { day: 1, groups: ['chest', 'shoulders', 'triceps'], lifts: [['Bench press', 80, 3, 5], ['Overhead press', 50, 3, 8], ['Dips', 20, 3, 10]] },
    { day: 2, groups: ['back', 'biceps'], lifts: [['Deadlift', 140, 3, 3], ['Barbell row', 80, 3, 8], ['Curl', 17.5, 3, 12]] },
    { day: 3, groups: ['legs'], lifts: [['Squat', 100, 3, 5], ['Leg press', 200, 4, 10], ['Calf raise', 90, 4, 12]] },
    { day: 4, groups: ['chest', 'shoulders'], lifts: [['Incline bench', 65, 4, 8], ['Lateral raise', 10, 4, 15], ['Overhead press', 47.5, 3, 10]] },
    { day: 5, groups: ['back', 'arms'], lifts: [['Weighted pull-up', 15, 4, 6], ['Cable row', 70, 3, 10], ['Hammer curl', 15, 3, 12]] },
    { day: 6, groups: ['legs', 'core'], lifts: [['Front squat', 70, 3, 6], ['Romanian deadlift', 100, 3, 8], ['Hanging leg raise', 0, 3, 15]] },
  ]

  const rows: HealthLogEntity[] = []
  for (let back = 28; back >= 1; back--) {
    const d = daysAgo(back)
    const slot = SPLIT.find((s) => s.day === d.getDay())
    if (!slot) continue
    // skip ~1 in 8 sessions; progress weights ~2.5kg per week trained
    if ((back + slot.day) % 8 === 0) continue
    const weeksIn = Math.floor((28 - back) / 7)
    const exercises = slot.lifts.map(([exercise, w, sets, reps]) => ({ exercise, weight: w + weeksIn * 2.5, sets, reps, rpe: 7 + ((back + sets) % 3) * 0.5, notes: null }))
    const volume = Math.round(exercises.reduce((v, e) => v + e.weight * e.sets * e.reps, 0))
    rows.push(repo.create({ userId, date: iso(d), type: 'workout', payload: { kind: 'iron_log', seed: true, date: iso(d), exercises, muscleGroups: slot.groups, volume } }))
  }
  await repo.save(rows)
  console.info(`[seed] iron-log: ${rows.length} PPL sessions over 4 weeks`)
}

/** Social Megaphone: deploy-flavored milestones + voice samples to clone. */
async function seedMegaphone(userId: string): Promise<void> {
  const workRepo = dataSource.getRepository(WorkLogEntity)
  const voiceRepo = dataSource.getRepository(SocialVoiceEntity)
  const exists = await workRepo.findOne({ where: { userId, project: 'Deploys' } })
  if (exists) {
    console.info('[seed] megaphone data already present — skipping')
    return
  }
  await workRepo.save([
    workRepo.create({ userId, date: iso(daysAgo(1)), project: 'Deploys', summary: 'Shipped the NestJS grants engine to production — per-tool context permissions with zero-downtime migration, p99 unchanged', tags: ['nestjs', 'deploy', 'seed'] }),
    workRepo.create({ userId, date: iso(daysAgo(3)), project: 'Deploys', summary: 'Cut Next.js first-load JS 66kB → 22kB by code-splitting tool UIs into lazy chunks', tags: ['nextjs', 'performance', 'seed'] }),
  ])
  const voiceCount = await voiceRepo.count({ where: { userId } })
  if (voiceCount === 0) {
    await voiceRepo.save([
      voiceRepo.create({ userId, platform: 'twitter', content: 'shipped it. 66kb → 22kb first load. code splitting is free real estate and nobody uses it', postedAt: daysAgo(20) }),
      voiceRepo.create({ userId, platform: 'twitter', content: 'hot take: your slow query doesn’t need a bigger db, it needs you to actually read EXPLAIN ANALYZE once in your life', postedAt: daysAgo(45) }),
      voiceRepo.create({ userId, platform: 'linkedin', content: 'Spent the week moving our tool permissions from manifest-declared to user-granted. The iOS permission model is genuinely underrated as an architecture pattern — explicit grants beat implicit trust every time.', postedAt: daysAgo(60) }),
    ])
  }
  console.info('[seed] megaphone: 2 deploy milestones + voice samples')
}

/** Personal CRM: 5 contacts with histories; one decayed so the ping flag fires. */
async function seedRelationships(userId: string): Promise<void> {
  const repo = dataSource.getRepository(RelationshipEntity)
  if ((await repo.count({ where: { userId } })) > 0) {
    console.info('[seed] relationships already present — skipping')
    return
  }
  const mk = (name: string, daysBack: number, decayDays: number, tags: string[], notes: Array<[number, string]>) =>
    repo.create({
      userId,
      name,
      tags,
      lastContact: iso(daysAgo(daysBack)),
      decayDays,
      interactions: notes.map(([d, note]) => ({ date: iso(daysAgo(d)), note, tags })),
      pingDraft: null,
    })
  await repo.save([
    mk('Alex Chen', 70, 60, ['ai', 'engineering'], [[70, 'Had coffee, discussed AI harnesses and agent permission models'], [120, 'Met at the LLM meetup, traded BullMQ war stories']]),
    mk('Priya Sharma', 12, 30, ['design', 'mentor'], [[12, 'Portfolio review call — she suggested warmer empty states'], [40, 'Intro call about design systems']]),
    mk('Marcus Webb', 95, 90, ['investor'], [[95, 'Pitched the desk concept; he wants to see retention numbers']]),
    mk('Sara Lindqvist', 25, 60, ['fitness', 'friend'], [[25, 'Leg day together, she hit a squat PR'], [55, 'Planned the 6-day split over ramen']]),
    mk('Dev Patel', 5, 30, ['cofounder-ish', 'engineering'], [[5, 'Whiteboarded the marketplace sandboxing model'], [15, 'Argued about monorepos vs polyrepos, again']]),
  ])
  console.info('[seed] relationships: 5 contacts (Alex Chen is decayed — ping due)')
}

/** Knowledge Loom: the dummy project the red string ties to. */
async function seedLoomProject(userId: string): Promise<void> {
  const repo = dataSource.getRepository(ProjectEntryEntity)
  if (await repo.findOne({ where: { userId, name: 'AI Dashboard Engine' } })) {
    console.info('[seed] loom project already present — skipping')
    return
  }
  await repo.save(
    repo.create({
      userId,
      name: 'AI Dashboard Engine',
      description: 'Realtime analytics dashboard with LLM-generated insights: NestJS ingest workers, Postgres + jsonb event store, Next.js front with streamed charts.',
      url: null,
      startDate: iso(daysAgo(90)),
      endDate: null,
      tech: ['NestJS', 'PostgreSQL', 'Next.js', 'BullMQ', 'Gemini'],
    }),
  )
  console.info('[seed] loom: "AI Dashboard Engine" project added')
}

async function seed(): Promise<void> {
  await dataSource.initialize()
  console.info('[seed] connected')

  await seedManifests()

  const users = dataSource.getRepository(UserEntity)
  const target = process.env.SEED_USER_EMAIL
    ? await users.findOne({ where: { email: process.env.SEED_USER_EMAIL } })
    : (await users.find({ order: { createdAt: 'ASC' }, take: 1 }))[0]

  if (!target) {
    console.info('[seed] no user found — sign up first, then re-run `pnpm db:seed` for test data')
  } else {
    console.info(`[seed] seeding test data for ${target.email}`)
    await seedProfessionalContext(target.id)
    await seedGymSplit(target.id)
    await seedIronLog(target.id)
    await seedMegaphone(target.id)
    await seedRelationships(target.id)
    await seedLoomProject(target.id)
  }

  await dataSource.destroy()
  console.info('[seed] done')
}

seed().catch((e) => {
  console.error(e)
  process.exit(1)
})
