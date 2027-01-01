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

function goodRideCloudStore_() {
  const lock = LockService.getUserLock();
  lock.waitLock(10000);
  return lock;
}

function getGoodRideCloudFile_() {
  const files = DriveApp.getFilesByName('.goodride-cloud-state-v1.json');
  while (files.hasNext()) {
    const file = files.next();
    if (file.getOwner().getEmail() === Session.getEffectiveUser().getEmail()) return file;
  }
  return null;
}

function loadGoodRideCloudState() {
  const file = getGoodRideCloudFile_();
  if (!file) return null;
  const text = file.getBlob().getDataAsString();
  if (!text) return null;
  const parsed = JSON.parse(text);
  return typeof parsed === 'object' ? parsed : null;
}

function saveGoodRideCloudState(payload, expectedRevision) {
  const lock = goodRideCloudStore_();
  try {
    const old = loadGoodRideCloudState();
    if (expectedRevision && old && old.revision && expectedRevision !== old.revision) return 'conflict';
    const data = JSON.parse(payload);
    const envelope = {
      revision: Utilities.getUuid(),
      updatedAt: new Date().toISOString(),
      owner: Session.getEffectiveUser().getEmail(),
      data
    };
    const text = JSON.stringify(envelope);
    const file = getGoodRideCloudFile_();
    if (file) file.setContent(text);
    else DriveApp.createFile('.goodride-cloud-state-v1.json', text, MimeType.PLAIN_TEXT);
    return JSON.stringify(envelope);
  } finally {
    lock.releaseLock();
  }
}
