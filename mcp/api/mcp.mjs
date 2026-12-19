import { createPublicHandler } from '../src/http.mjs';
const hosts=['sealedin-mcp.vercel.app',process.env.VERCEL_URL,process.env.VERCEL_PROJECT_PRODUCTION_URL].filter(Boolean);
const handler=createPublicHandler({allowedHostnames:hosts});
export default {fetch:request=>handler.fetch(request)};
