interface UploadLogoMessage {
  type: 'UPLOAD_LOGO';
  base64: string;
  symbol?: string;
  name?: string;
  description?: string;
  website?: string;
  twitter?: string;
  telegram?: string;
  creator?: string;
}

interface UploadLogoResponse {
  ok: boolean;
  logoUrl?: string;
  error?: string;
}

chrome.runtime.onMessage.addListener((msg: unknown, _sender, sendResponse) => {
  const message = msg as UploadLogoMessage;

  if (message?.type === 'UPLOAD_LOGO') {
    handleUpload(message)
      .then(data => sendResponse({ ok: true, ...data }))
      .catch(err => sendResponse({ ok: false, error: err.message }));
    return true;
  }
});

async function handleUpload(msg: UploadLogoMessage): Promise<{ logoUrl: string }> {
  const { base64, symbol, name, description, website, twitter, telegram, creator } = msg;

  const byteStr = atob(base64.split(',')[1]);
  const ab = new ArrayBuffer(byteStr.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteStr.length; i++) ia[i] = byteStr.charCodeAt(i);
  const blob = new Blob([ab], { type: 'image/png' });

  const form = new FormData();
  form.append('name',        name        || '');
  form.append('symbol',      symbol      || '');
  form.append('description', description || '');
  form.append('website',     website     || '');
  form.append('twitter',     twitter     || '');
  form.append('telegram',    telegram    || '');
  form.append('creator',     creator     || '');
  form.append('category',    'meme');
  form.append('logo', blob, `${(symbol || 'token').toLowerCase()}.png`);

  const res = await fetch('https://hodl.dance/api/token/create', {
    method: 'POST',
    body: form,
  });

  const rawText = await res.text();

  if (!res.ok) {
    throw new Error(`Upload failed: ${res.status} — ${rawText.slice(0, 200)}`);
  }

  let json: any;
  try { json = JSON.parse(rawText); }
  catch { throw new Error(`Invalid JSON: ${rawText.slice(0, 100)}`); }

  if (!json.success) throw new Error(json.error || 'API error');

  return { logoUrl: json.data?.logo || json.data?.logoUrl || json.data?.url || '' };
}