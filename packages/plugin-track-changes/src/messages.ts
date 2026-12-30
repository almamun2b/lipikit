const en = {
  'track.mode': 'Suggest changes',
  'track.next': 'Next change',
  'track.accept': 'Accept change',
  'track.reject': 'Reject change',
  'track.acceptAll': 'Accept all changes',
  'track.rejectAll': 'Reject all changes',
  'track.insertion': 'Added by {author} · {date}',
  'track.deletion': 'Removed by {author} · {date}',
  'track.formatChange': 'Formatting changed by {author} · {date}',
  'track.none': 'There are no changes.',
  'track.anonymous': 'Someone',
};

const bn: Record<keyof typeof en, string> = {
  'track.mode': 'পরিবর্তন প্রস্তাব মোড',
  'track.next': 'পরের পরিবর্তন',
  'track.accept': 'পরিবর্তন গ্রহণ',
  'track.reject': 'পরিবর্তন বাতিল',
  'track.acceptAll': 'সব পরিবর্তন গ্রহণ',
  'track.rejectAll': 'সব পরিবর্তন বাতিল',
  'track.insertion': '{author} যোগ করেছেন · {date}',
  'track.deletion': '{author} মুছেছেন · {date}',
  'track.formatChange': '{author} ফরম্যাট বদলেছেন · {date}',
  'track.none': 'কোনো পরিবর্তন নেই।',
  'track.anonymous': 'কেউ একজন',
};

export const messages = { en, bn };
