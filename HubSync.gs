// Add to the same Apps Script project as index.html. Execute as the visiting user.
function hubStore_() {
  const email = Session.getActiveUser().getEmail();
  if (!email || email !== Session.getEffectiveUser().getEmail()) throw new Error('Sign in required');
  return PropertiesService.getUserProperties();
}

function loadRideHubs() {
  return hubStore_().getProperty('goodride.hubs.v1');
}

function saveRideHubs(payload, expected) {
  const lock = LockService.getUserLock();
  lock.waitLock(10000);
  try {
    const store = hubStore_();
    const key = 'goodride.hubs.v1';
    const old = JSON.parse(store.getProperty(key) || 'null');
    if ((old ? old.version : null) !== expected) return 'conflict';
    const value = JSON.stringify({owner: old ? old.owner : Utilities.getUuid(), version: Utilities.getUuid(), data: JSON.parse(payload)});
    if (Utilities.newBlob(value).getBytes().length > 8900) return 'full';
    store.setProperty(key, value);
    return value;
  } finally {
    lock.releaseLock();
  }
}
