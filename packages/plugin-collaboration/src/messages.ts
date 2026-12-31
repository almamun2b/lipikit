const en = {
  'collab.here': 'People here',
  'collab.you': '{name} (you)',
  'collab.connected': 'Connected',
  'collab.connecting': 'Connecting…',
  'collab.disconnected': 'Offline: your changes are sent when you are back',
};

const bn: Record<keyof typeof en, string> = {
  'collab.here': 'এখানে যারা আছেন',
  'collab.you': '{name} (আপনি)',
  'collab.connected': 'সংযুক্ত',
  'collab.connecting': 'সংযোগ হচ্ছে…',
  'collab.disconnected': 'অফলাইন: সংযোগ ফিরলে আপনার বদল পাঠানো হবে',
};

export const messages = { en, bn };
