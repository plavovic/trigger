import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Use the adapter defaults. No R2 cache binding is declared until a production
// cache bucket is provisioned; this keeps deployment self-contained.
export default defineCloudflareConfig();
