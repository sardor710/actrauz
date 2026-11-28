// Signs a venue owner into the Telegram Mini App.
//   POST {init_data}  -> {status: "owner", token_hash, language, full_name}
//                      | {status: "visitor", language} | {status: "invalid"}

import { handleWebAppLoginRequest } from '../_shared/http.ts';
import { makeWebAppDeps } from '../_shared/supabase_deps.ts';

Deno.serve((req) => handleWebAppLoginRequest(makeWebAppDeps(), req));
