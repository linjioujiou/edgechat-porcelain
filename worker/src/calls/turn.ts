import { ApiError } from '../errors.js';

export function turnConfigured(env): boolean {
  return Boolean(env.EDGECHAT_TURN_KEY_ID && env.EDGECHAT_TURN_API_TOKEN);
}

export async function generateCallIceServers(env, fetcher = fetch) {
  if (!turnConfigured(env)) throw new ApiError('TURN 尚未配置', 503);
  const response = await fetcher(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(env.EDGECHAT_TURN_KEY_ID)}/credentials/generate-ice-servers`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.EDGECHAT_TURN_API_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ttl: 3600 }),
    signal: AbortSignal.timeout(10_000)
  });
  if (!response.ok) throw new ApiError('TURN 暂时不可用', 503);
  const payload = await response.json();
  const rawServers = Array.isArray(payload.iceServers)
    ? payload.iceServers
    : payload.iceServers && typeof payload.iceServers === 'object'
      ? [payload.iceServers]
      : [];
  if (!rawServers.length) throw new ApiError('TURN 暂时不可用', 503);
  // 浏览器阻止端口 53，且国内/代理网络下 TURN UDP 大包（DTLS）容易丢包卡死；
  // 优先保留 TCP/TLS TURN（443/5349/3478/80）确保中继稳定建连传声。
  const iceServers = rawServers.map(server => {
    const rawUrls = (Array.isArray(server.urls) ? server.urls : [server.urls])
      .filter(url => typeof url === 'string' && !/:53(?:\?|$)/.test(url));
    const tcpOrTlsTurn = rawUrls.filter(url => /^turns?:/.test(url) && (/^turns:/.test(url) || /transport=tcp/i.test(url)));
    const stunUrls = rawUrls.filter(url => /^stuns?:/.test(url));
    const urls = tcpOrTlsTurn.length ? [...stunUrls, ...tcpOrTlsTurn] : rawUrls;
    return {
      urls,
      ...(server.username ? { username: server.username, credential: server.credential } : {})
    };
  }).filter(server => server.urls.length);
  if (!iceServers.some(server => server.urls.some(url => /^turns?:/.test(url)))) throw new ApiError('TURN 暂时不可用', 503);
  return { iceServers };
}
