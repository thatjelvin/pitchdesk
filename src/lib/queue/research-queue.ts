/**
 * BullMQ research queue stub.
 *
 * Prerequisites:
 *   - Redis running (docker compose up)
 *   - Set REDIS_URL in env (defaults to localhost:6379)
 *
 * In production you'd run a separate worker process.
 * For dev, the queue is created but jobs are processed inline by the research service.
 */

import { Queue, Worker, Job } from 'bullmq';
import IORedis from 'ioredis';

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

let connection: IORedis | null = null;

function getConnection(): IORedis {
  if (!connection) {
    connection = new IORedis(REDIS_URL, {
      maxRetriesPerRequest: null, // Required by BullMQ
      enableReadyCheck: false,
    });
  }
  return connection;
}

// ─── Research Queue ────────────────────────────────────────────────────────

export interface ResearchJobData {
  prospectId: string;
  workspaceId: string;
  linkedinUrl?: string;
  companyWebsite?: string;
}

let researchQueue: Queue<ResearchJobData> | null = null;

export function getResearchQueue(): Queue<ResearchJobData> {
  if (!researchQueue) {
    researchQueue = new Queue<ResearchJobData>('prospect-research', {
      connection: getConnection(),
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: { count: 1000 },
        removeOnFail: { count: 5000 },
      },
    });
  }
  return researchQueue;
}

/**
 * Add a research job to the queue.
 */
export async function enqueueResearch(data: ResearchJobData): Promise<string> {
  const queue = getResearchQueue();
  const job = await queue.add('research-prospect', data, {
    priority: 1,
    jobId: `research-${data.prospectId}`,
  });
  return job.id || data.prospectId;
}

// ─── Email Generation Queue ───────────────────────────────────────────────

export interface EmailGenJobData {
  workspaceId: string;
  prospectId: string;
  variants: number;
}

let emailGenQueue: Queue<EmailGenJobData> | null = null;

export function getEmailGenQueue(): Queue<EmailGenJobData> {
  if (!emailGenQueue) {
    emailGenQueue = new Queue<EmailGenJobData>('email-generation', {
      connection: getConnection(),
      defaultJobOptions: {
        attempts: 2,
        backoff: { type: 'fixed', delay: 3000 },
        removeOnComplete: { count: 500 },
        removeOnFail: { count: 2000 },
      },
    });
  }
  return emailGenQueue;
}

/**
 * Add an email generation job to the queue.
 */
export async function enqueueEmailGeneration(data: EmailGenJobData): Promise<string> {
  const queue = getEmailGenQueue();
  const job = await queue.add('generate-emails', data, {
    priority: 2,
  });
  return job.id || `email-gen-${data.prospectId}`;
}

// ─── Graceful shutdown ────────────────────────────────────────────────────

export async function closeQueues(): Promise<void> {
  await researchQueue?.close();
  await emailGenQueue?.close();
  await connection?.quit();
  connection = null;
  researchQueue = null;
  emailGenQueue = null;
}
