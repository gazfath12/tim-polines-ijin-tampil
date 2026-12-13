import { supabaseAuthRepository } from "./auth.repository.js";
import { AuthService } from "./auth.service.js";

export const authService = new AuthService(supabaseAuthRepository);
