import type { AppServices } from "../controllers/servicesContext";
import {
  createPouchLibraryRepository,
  db,
} from "../infrastructure/persistence/pouchLibraryRepository";
import { createCouchSyncGateway } from "../infrastructure/sync/couchSyncGateway";
import { chat, testKey } from "../infrastructure/assistant/mistralGateway";
import { createDevicePreferences } from "../infrastructure/device/browserDevicePreferences";
import { browserFiles } from "../infrastructure/device/browserFiles";
import { browserSpeech } from "../infrastructure/device/browserSpeech";
/** The composition root is the only layer selecting concrete adapters. */
export function createAppServices({
  seedSamples = true,
}: { seedSamples?: boolean } = {}): AppServices {
  return {
    repository: createPouchLibraryRepository(db, { seedSamples }),
    sync: createCouchSyncGateway(),
    assistant: { chat, testKey },
    preferences: createDevicePreferences(localStorage),
    files: browserFiles,
    speech: browserSpeech,
  };
}
