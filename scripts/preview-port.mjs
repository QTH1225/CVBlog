export function listenWithFallback(server, { port = 4173, host = '127.0.0.1', maxAttempts = 20, onRetry = () => {} } = {}) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('PORT must be a whole number between 0 and 65535, for example PORT=4173');
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1) throw new Error('maxAttempts must be a positive whole number');
  return new Promise((resolve, reject) => {
    let currentPort = port;
    let attempt = 1;
    const cleanup = () => { server.off('error', onError); server.off('listening', onListening); };
    const onListening = () => { cleanup(); resolve(server.address()); };
    const onError = error => {
      if (error.code === 'EADDRINUSE' && currentPort > 0 && currentPort < 65535 && attempt < maxAttempts) {
        const occupied = currentPort++;
        attempt++;
        onRetry(occupied, currentPort);
        listen();
      } else {
        cleanup();
        reject(error);
      }
    };
    const listen = () => {
      try { server.listen(currentPort, host); }
      catch (error) { cleanup(); reject(error); }
    };
    server.on('error', onError);
    server.once('listening', onListening);
    listen();
  });
}
