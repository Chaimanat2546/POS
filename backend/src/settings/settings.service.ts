import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Setting } from './setting.entity';

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(Setting)
    private settingRepo: Repository<Setting>,
  ) {}

  async get(key: string): Promise<string | null> {
    const setting = await this.settingRepo.findOne({ where: { key } });
    return setting?.value || null;
  }

  async set(key: string, value: string): Promise<Setting> {
    let setting = await this.settingRepo.findOne({ where: { key } });
    if (setting) {
      setting.value = value;
    } else {
      setting = this.settingRepo.create({ key, value });
    }
    return this.settingRepo.save(setting);
  }

  async getAll(): Promise<Setting[]> {
    return this.settingRepo.find();
  }

  async setMultiple(data: Record<string, string>): Promise<Setting[]> {
    const results: Setting[] = [];
    for (const [key, value] of Object.entries(data)) {
      results.push(await this.set(key, value));
    }
    return results;
  }
}
