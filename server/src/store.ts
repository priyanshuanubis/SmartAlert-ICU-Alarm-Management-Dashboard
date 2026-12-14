import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSONFilePreset } from 'lowdb/node';
import { createInitialBeds, createSeedAlarms, createSeedSurveys } from './seed.js';
import { AlarmEvent, BedProfile, DatabaseSchema, WorkloadSurvey } from './types.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = join(__dirname, '..', 'data', 'db.json');

export class SmartAlertStore {
  private db!: Awaited<ReturnType<typeof JSONFilePreset<DatabaseSchema>>>;
  public beds: BedProfile[] = [];

  async init(): Promise<void> {
    mkdirSync(dirname(DB_PATH), { recursive: true });
    this.beds = createInitialBeds();

    const defaultData: DatabaseSchema = {
      alarms: createSeedAlarms(this.beds),
      surveys: createSeedSurveys(),
    };

    this.db = await JSONFilePreset<DatabaseSchema>(DB_PATH, defaultData);

    // Ensure at least 200 historical alarms exist if db.json was empty
    if (this.db.data.alarms.length === 0) {
      this.db.data.alarms = createSeedAlarms(this.beds);
      await this.db.write();
    }
    if (this.db.data.surveys.length === 0) {
      this.db.data.surveys = createSeedSurveys();
      await this.db.write();
    }
  }

  getAlarms(): AlarmEvent[] {
    return this.db.data.alarms;
  }

  getRecentAlarms(limit = 150): AlarmEvent[] {
    return [...this.db.data.alarms]
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, limit);
  }

  async addAlarm(alarm: AlarmEvent): Promise<void> {
    this.db.data.alarms.push(alarm);
    // Keep up to 600 events in JSON store to stay fast
    if (this.db.data.alarms.length > 600) {
      this.db.data.alarms = this.db.data.alarms.slice(-600);
    }
    await this.db.write();
  }

  async updateAlarm(
    id: string,
    updater: (alarm: AlarmEvent) => void
  ): Promise<AlarmEvent | null> {
    const alarm = this.db.data.alarms.find((a) => a.id === id);
    if (!alarm) return null;
    updater(alarm);
    await this.db.write();
    return alarm;
  }

  getSurveys(): WorkloadSurvey[] {
    return [...this.db.data.surveys].sort((a, b) => b.createdAt - a.createdAt);
  }

  async addSurvey(survey: WorkloadSurvey): Promise<void> {
    this.db.data.surveys.push(survey);
    await this.db.write();
  }
}
