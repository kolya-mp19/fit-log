const channelName = 'fit-log-athlete-changed';

export function notifySessionChanged() {
  const channel = new BroadcastChannel(channelName);
  channel.postMessage(null);
  channel.close();
}

export function onSessionChanged(recheck: () => void) {
  const channel = new BroadcastChannel(channelName);
  channel.onmessage = recheck;
  return () => channel.close();
}
