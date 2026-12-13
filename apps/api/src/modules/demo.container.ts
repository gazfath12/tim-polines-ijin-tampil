import { supabaseDemoRepository } from "./demo.repository.js";
import { DemoService } from "./demo.service.js";
import { evacuationService } from "./evacuation.container.js";

export const demoService = new DemoService(
  supabaseDemoRepository,
  evacuationService,
);
