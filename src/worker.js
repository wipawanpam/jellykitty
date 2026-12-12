// Cloudflare Worker: เสิร์ฟหน้าเว็บจากโฟลเดอร์ site/ และส่ง /api/* ไปที่ระบบบันทึก (โค้ดเดียวกับ Pages Function)
import { onRequest } from '../functions/api/[[path]].js';

export default {
  async fetch(request, env) {
    const u = new URL(request.url);
    if (u.pathname.startsWith('/api/')) {
      const path = u.pathname.slice(5).split('/').filter(Boolean);
      return onRequest({ request, env, params: { path } });
    }
    return env.ASSETS.fetch(request);
  },
};
