export const getSessionId = () => {
  let sessionId = localStorage.getItem('mapSessionId');
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    localStorage.setItem('mapSessionId', sessionId);
  }
  return sessionId;
};
