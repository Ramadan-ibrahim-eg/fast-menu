export async function tg(env, method, params) {
  const res = await fetch('https://api.telegram.org/bot' + env.TELEGRAM_BOT_TOKEN + '/' + method, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(params)
  });
  return res.json();
}

export function appUrl(env) {
  return 'https://www.fast-menu.workers.dev/app';
}

export function menuUrl(slug) {
  return 'https://www.fast-menu.workers.dev/m/' + slug;
}
