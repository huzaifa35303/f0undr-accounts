export interface ParsedDevice {
  browser: string;
  os: string;
  deviceType: 'Desktop' | 'Mobile' | 'Tablet' | 'Client';
}

export function parseUserAgent(ua: string): ParsedDevice {
  const s = ua || '';

  let os = 'Unknown OS';
  if (/Windows NT/i.test(s)) os = 'Windows';
  else if (/Mac OS X|Macintosh/i.test(s)) os = /iPhone|iPad/i.test(s) ? 'iOS' : 'macOS';
  else if (/Android/i.test(s)) os = 'Android';
  else if (/iPhone|iPad|iPod/i.test(s)) os = 'iOS';
  else if (/Linux/i.test(s)) os = 'Linux';

  let browser = 'Web Browser';
  if (/Edg\//i.test(s)) browser = 'Microsoft Edge';
  else if (/OPR\/|Opera/i.test(s)) browser = 'Opera';
  else if (/Chrome\//i.test(s) && !/Edg\//i.test(s)) browser = 'Chrome';
  else if (/Firefox\//i.test(s)) browser = 'Firefox';
  else if (/Safari\//i.test(s) && !/Chrome\//i.test(s)) browser = 'Safari';
  else if (/curl|python|node|okhttp/i.test(s)) browser = 'API / App Client';

  let deviceType: ParsedDevice['deviceType'] = 'Desktop';
  if (/iPad|Tablet/i.test(s)) deviceType = 'Tablet';
  else if (/Mobile|iPhone|Android/i.test(s)) deviceType = 'Mobile';
  else if (browser === 'API / App Client') deviceType = 'Client';

  return { browser, os, deviceType };
}
